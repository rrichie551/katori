import http from 'node:http';
import { parseInput, RefusedError } from './analyze.js';

const MAX_BODY = 6 * 1024 * 1024;

function send(res, status, body, origin) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'Content-Type, X-App-User-Id',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error('too_large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const ID_RE = /^[A-Za-z0-9_$.:-]{3,128}$/;

/**
 * deps: { analyze(input, ctx) -> {meal}, isPremium(id), quota, ipLimit(ip), allowOrigin, log }
 */
export function createHandler(deps) {
  const origin = deps.allowOrigin ?? '*';
  const log = deps.log ?? (() => {});
  return async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://localhost');
      if (req.method === 'OPTIONS') return send(res, 204, {}, origin);
      if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, { ok: true }, origin);
      if (req.method !== 'POST' || url.pathname !== '/v1/analyze') return send(res, 404, { error: 'not_found' }, origin);

      const ip = (req.headers['x-forwarded-for']?.toString().split(',')[0] ?? req.socket.remoteAddress ?? 'unknown').trim();
      if (deps.ipLimit && !deps.ipLimit(ip)) return send(res, 429, { error: 'rate_limited' }, origin);

      const userId = req.headers['x-app-user-id']?.toString() ?? '';
      if (!ID_RE.test(userId)) return send(res, 400, { error: 'missing_user' }, origin);

      let body;
      try {
        body = JSON.parse(await readBody(req));
      } catch (e) {
        return send(res, e.status ?? 400, { error: e.status === 413 ? 'too_large' : 'invalid_json' }, origin);
      }
      const parsed = parseInput(body);
      if (!parsed.ok) return send(res, 400, { error: parsed.error }, origin);

      let premium = false;
      try {
        premium = await deps.isPremium(userId);
      } catch (e) {
        log('entitlement_error', e.message);
      }
      const q = deps.quota;
      if (premium) {
        if (!q.underDailyCap(userId)) return send(res, 429, { error: 'daily_cap' }, origin);
      } else if (q.freeLeft(userId) <= 0) {
        return send(res, 402, { error: 'paywall' }, origin);
      }

      let meal;
      try {
        ({ meal } = await deps.analyze(parsed.input, parsed.ctx));
      } catch (e) {
        if (e instanceof RefusedError) return send(res, 422, { error: 'not_food' }, origin);
        log('analyze_error', e?.constructor?.name, e?.status, e?.message);
        return send(res, 502, { error: 'analyze_failed' }, origin);
      }
      if (!meal.isFood) return send(res, 422, { error: 'not_food' }, origin);

      if (premium) q.useDaily(userId);
      else q.useFree(userId);
      return send(res, 200, { ...meal, freeScansLeft: premium ? null : q.freeLeft(userId) }, origin);
    } catch (e) {
      log('unhandled', e?.message);
      return send(res, 500, { error: 'server_error' }, origin);
    }
  };
}

export function createServer(deps) {
  return http.createServer(createHandler(deps));
}
