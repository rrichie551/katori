import type { Lang } from './i18n';
import type { Diet } from './nutrition';

export interface AnalyzedItem {
  name: string;
  nameHi: string;
  portion: string;
  quantity: number;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface AnalyzeResult {
  isFood: boolean;
  confidence: 'high' | 'medium' | 'low';
  items: AnalyzedItem[];
  notes: string;
  freeScansLeft: number | null;
}

export type AnalyzeInput =
  | { kind: 'photo'; imageBase64: string; mediaType: 'image/jpeg' | 'image/png' | 'image/webp' }
  | { kind: 'text'; text: string };

export class PaywallError extends Error {
  constructor() {
    super('paywall');
  }
}
export class NotFoodError extends Error {
  constructor() {
    super('not_food');
  }
}

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8787').replace(/\/$/, '');

/** Keeps AI numbers sane before they reach the log: no negatives, no absurd portions. */
export function sanitizeResult(raw: unknown): AnalyzeResult {
  const r = (raw ?? {}) as Record<string, unknown>;
  const num = (v: unknown, max: number) => {
    const n = typeof v === 'number' ? v : Number(v);
    return Number.isFinite(n) ? Math.min(Math.max(n, 0), max) : 0;
  };
  const items = Array.isArray(r.items) ? r.items : [];
  const conf = r.confidence === 'high' || r.confidence === 'low' ? r.confidence : 'medium';
  return {
    isFood: r.isFood !== false,
    confidence: conf,
    notes: typeof r.notes === 'string' ? r.notes : '',
    freeScansLeft: typeof r.freeScansLeft === 'number' ? r.freeScansLeft : null,
    items: items.slice(0, 15).map((it) => {
      const i = (it ?? {}) as Record<string, unknown>;
      return {
        name: typeof i.name === 'string' && i.name.trim() ? i.name.trim() : 'Food',
        nameHi: typeof i.nameHi === 'string' ? i.nameHi.trim() : '',
        portion: typeof i.portion === 'string' ? i.portion.trim() : '',
        quantity: Math.max(0.25, num(i.quantity, 20) || 1),
        grams: num(i.grams, 3000),
        calories: Math.round(num(i.calories, 5000)),
        protein: Math.round(num(i.protein, 300) * 10) / 10,
        carbs: Math.round(num(i.carbs, 600) * 10) / 10,
        fat: Math.round(num(i.fat, 300) * 10) / 10,
      };
    }),
  };
}

export async function analyzeMeal(
  input: AnalyzeInput,
  ctx: { lang: Lang; diet?: Diet; appUserId: string },
  fetchImpl: typeof fetch = fetch
): Promise<AnalyzeResult> {
  const res = await fetchImpl(`${API_URL}/v1/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-App-User-Id': ctx.appUserId },
    body: JSON.stringify({ ...input, lang: ctx.lang, diet: ctx.diet }),
  });
  if (res.status === 402) throw new PaywallError();
  if (res.status === 422) throw new NotFoodError();
  if (!res.ok) throw new Error(`analyze failed: ${res.status}`);
  const result = sanitizeResult(await res.json());
  if (!result.isFood || result.items.length === 0) throw new NotFoodError();
  return result;
}
