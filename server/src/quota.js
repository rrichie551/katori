import fs from 'node:fs';
import path from 'node:path';

/**
 * Counts free scans per app user and daily scans per premium user, saved to a small
 * JSON file so a restart doesn't reset free scans. Good for one server; move to
 * Redis or a database if you run several.
 */
export function createQuota({ file, freeScans = 3, dailyCap = 60, now = () => Date.now() }) {
  let data = { free: {}, daily: {} };
  if (file && fs.existsSync(file)) {
    try {
      data = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {}
  }
  let dirty = false;
  const day = () => new Date(now()).toISOString().slice(0, 10);
  const save = () => {
    if (!file || !dirty) return;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data));
    dirty = false;
  };
  const timer = file ? setInterval(save, 5000) : null;
  timer?.unref?.();

  return {
    freeLeft(id) {
      return Math.max(0, freeScans - (data.free[id] ?? 0));
    },
    useFree(id) {
      data.free[id] = (data.free[id] ?? 0) + 1;
      dirty = true;
    },
    /** True while a premium user is under the daily safety cap. */
    underDailyCap(id) {
      const d = day();
      if (data.daily._day !== d) data.daily = { _day: d };
      return (data.daily[id] ?? 0) < dailyCap;
    },
    useDaily(id) {
      const d = day();
      if (data.daily._day !== d) data.daily = { _day: d };
      data.daily[id] = (data.daily[id] ?? 0) + 1;
      dirty = true;
    },
    flush: save,
    stop() {
      if (timer) clearInterval(timer);
      save();
    },
  };
}

/** Simple per-IP limiter: at most `max` requests per `windowMs`. */
export function createIpLimiter({ max = 30, windowMs = 60_000, now = () => Date.now() } = {}) {
  const hits = new Map();
  return (ip) => {
    const t = now();
    const arr = (hits.get(ip) ?? []).filter((x) => t - x < windowMs);
    arr.push(t);
    hits.set(ip, arr);
    if (hits.size > 100000) hits.delete(hits.keys().next().value);
    return arr.length <= max;
  };
}
