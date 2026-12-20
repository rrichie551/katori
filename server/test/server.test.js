import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { analyzeWithClaude, buildUserContent, MealSchema, parseInput, reconcile, RefusedError } from '../src/analyze.js';
import { createEntitlementChecker } from '../src/entitlements.js';
import { createIpLimiter, createQuota } from '../src/quota.js';
import { createServer } from '../src/server.js';

const IMG = 'A'.repeat(400);
const meal = {
  isFood: true,
  confidence: 'high',
  notes: 'Assumed home-style oil.',
  items: [
    { name: 'Roti', nameHi: 'रोटी', portion: '2 roti', quantity: 2, grams: 80, calories: 210, protein: 6, carbs: 36, fat: 5 },
    { name: 'Dal tadka', nameHi: 'दाल तड़का', portion: '1 katori (150 g)', quantity: 1, grams: 150, calories: 160, protein: 8, carbs: 20, fat: 5.5 },
  ],
};

describe('parseInput', () => {
  test('accepts a photo', () => {
    const r = parseInput({ kind: 'photo', imageBase64: IMG, mediaType: 'image/jpeg', lang: 'hi', diet: 'veg' });
    assert.equal(r.ok, true);
    assert.equal(r.ctx.lang, 'hi');
  });
  test('rejects bad media type, huge image, empty text, unknown kind', () => {
    assert.equal(parseInput({ kind: 'photo', imageBase64: IMG, mediaType: 'image/gif' }).error, 'bad_media_type');
    assert.equal(parseInput({ kind: 'photo', imageBase64: 'A'.repeat(7_000_000), mediaType: 'image/jpeg' }).error, 'image_too_large');
    assert.equal(parseInput({ kind: 'photo', imageBase64: '<script>' + 'x'.repeat(200), mediaType: 'image/jpeg' }).error, 'bad_base64');
    assert.equal(parseInput({ kind: 'text', text: '   ' }).error, 'missing_text');
    assert.equal(parseInput({ kind: 'video' }).error, 'bad_kind');
    assert.equal(parseInput(null).error, 'invalid_body');
  });
  test('trims long text to 500 characters', () => {
    const r = parseInput({ kind: 'text', text: 'roti '.repeat(300) });
    assert.equal(r.input.text.length, 500);
  });
});

describe('prompt building', () => {
  test('photo puts the image before the instruction', () => {
    const c = buildUserContent({ kind: 'photo', imageBase64: IMG, mediaType: 'image/jpeg' }, { lang: 'en' });
    assert.equal(c[0].type, 'image');
    assert.equal(c[1].type, 'text');
  });
  test('text is wrapped and asks for Hindi notes when lang is hi', () => {
    const c = buildUserContent({ kind: 'text', text: '2 roti aur dal' }, { lang: 'hi' });
    assert.match(c[0].text, /<meal>2 roti aur dal<\/meal>/);
    assert.match(c[0].text, /Hindi/);
  });
  test('the schema converts to a structured-output format', () => {
    const f = zodOutputFormat(MealSchema);
    assert.ok(f);
  });
});

describe('reconcile', () => {
  test('replaces calories that disagree badly with macros and clamps negatives', () => {
    const r = reconcile({ ...meal, items: [{ ...meal.items[0], calories: 900, fat: -3 }] });
    assert.equal(r.items[0].fat, 0);
    assert.equal(r.items[0].calories, 6 * 4 + 36 * 4);
  });
  test('keeps close estimates as they are', () => {
    assert.equal(reconcile(meal).items[1].calories, 160);
  });
  test('no items means not food', () => {
    assert.equal(reconcile({ ...meal, items: [] }).isFood, false);
  });
});

describe('analyzeWithClaude', () => {
  test('sends model, system prompt, effort and schema, and returns the parsed meal', async () => {
    let sent;
    const client = { messages: { parse: async (p) => ((sent = p), { stop_reason: 'end_turn', parsed_output: meal, usage: {} }) } };
    const r = await analyzeWithClaude(client, { kind: 'text', text: 'poha' }, { lang: 'en' }, { model: 'test-model' });
    assert.equal(sent.model, 'test-model');
    assert.equal(sent.output_config.effort, 'low');
    assert.ok(sent.output_config.format);
    assert.match(sent.system, /katori is a 150 ml bowl/);
    assert.equal(r.meal.items.length, 2);
  });
  test('throws RefusedError on a refusal', async () => {
    const client = { messages: { parse: async () => ({ stop_reason: 'refusal', parsed_output: null }) } };
    await assert.rejects(analyzeWithClaude(client, { kind: 'text', text: 'x' }, {}, { model: 'm' }), RefusedError);
  });
});

describe('entitlements', () => {
  test('active, expired and cached', async () => {
    let calls = 0;
    const future = new Date(Date.now() + 86400000).toISOString();
    const past = new Date(Date.now() - 86400000).toISOString();
    const fetchImpl = async (url) => {
      calls += 1;
      const exp = url.includes('active') ? future : past;
      return { ok: true, json: async () => ({ subscriber: { entitlements: { premium: { expires_date: exp } } } }) };
    };
    const check = createEntitlementChecker({ secretKey: 'sk', fetchImpl });
    assert.equal(await check('user-active'), true);
    assert.equal(await check('user-active'), true);
    assert.equal(await check('user-expired'), false);
    assert.equal(calls, 2);
  });
  test('no secret key means not premium', async () => {
    assert.equal(await createEntitlementChecker({ secretKey: '' })('x'), false);
  });
});

describe('quota', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'katori-')), 'q.json');
  test('free scans persist across restarts', () => {
    const q = createQuota({ file, freeScans: 3 });
    q.useFree('a');
    q.useFree('a');
    q.stop();
    const q2 = createQuota({ file, freeScans: 3 });
    assert.equal(q2.freeLeft('a'), 1);
    q2.stop();
  });
  test('daily cap resets the next day', () => {
    let t = Date.parse('2026-12-20T10:00:00Z');
    const q = createQuota({ dailyCap: 1, now: () => t });
    q.useDaily('p');
    assert.equal(q.underDailyCap('p'), false);
    t += 86400000;
    assert.equal(q.underDailyCap('p'), true);
  });
  test('ip limiter', () => {
    const lim = createIpLimiter({ max: 2 });
    assert.equal(lim('1'), true);
    assert.equal(lim('1'), true);
    assert.equal(lim('1'), false);
  });
});

describe('HTTP server', () => {
  const premiumUsers = new Set(['premium-user']);
  let analyzeCalls = 0;
  const server = createServer({
    analyze: async (input) => {
      analyzeCalls += 1;
      if (input.kind === 'text' && input.text === 'a chair') return { meal: { ...meal, isFood: false, items: [] } };
      if (input.kind === 'text' && input.text === 'boom') throw new Error('upstream');
      return { meal };
    },
    isPremium: async (id) => premiumUsers.has(id),
    quota: createQuota({ freeScans: 2, dailyCap: 100 }),
  });
  let base;
  const ready = new Promise((r) => server.listen(0, () => ((base = `http://127.0.0.1:${server.address().port}`), r())));
  after(() => server.close());

  const post = (body, user = 'free-user-1') =>
    fetch(`${base}/v1/analyze`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-App-User-Id': user }, body: JSON.stringify(body) });

  test('health', async () => {
    await ready;
    const r = await fetch(`${base}/health`);
    assert.equal(r.status, 200);
  });
  test('free user gets 2 scans then the paywall', async () => {
    await ready;
    const a = await post({ kind: 'text', text: '2 roti dal' });
    assert.equal(a.status, 200);
    assert.equal((await a.json()).freeScansLeft, 1);
    assert.equal((await post({ kind: 'text', text: 'poha' })).status, 200);
    assert.equal((await post({ kind: 'text', text: 'idli' })).status, 402);
  });
  test('premium user is not limited by free scans', async () => {
    await ready;
    for (let i = 0; i < 4; i++) assert.equal((await post({ kind: 'text', text: 'dosa' }, 'premium-user')).status, 200);
  });
  test('not food returns 422 and does not use a free scan', async () => {
    await ready;
    assert.equal((await post({ kind: 'text', text: 'a chair' }, 'free-user-2')).status, 422);
    const r = await post({ kind: 'text', text: 'rajma' }, 'free-user-2');
    assert.equal((await r.json()).freeScansLeft, 1);
  });
  test('errors: missing user, bad json, bad body, upstream failure', async () => {
    await ready;
    assert.equal((await post({ kind: 'text', text: 'x' }, '')).status, 400);
    const bad = await fetch(`${base}/v1/analyze`, { method: 'POST', headers: { 'X-App-User-Id': 'free-user-3' }, body: '{nope' });
    assert.equal(bad.status, 400);
    assert.equal((await post({ kind: 'photo', imageBase64: 'x', mediaType: 'image/jpeg' }, 'free-user-3')).status, 400);
    assert.equal((await post({ kind: 'text', text: 'boom' }, 'free-user-3')).status, 502);
    assert.equal((await fetch(`${base}/nope`)).status, 404);
  });
});
