/** Local calendar day as YYYY-MM-DD (not UTC, so late-night meals land on the right day). */
export function dayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + n);
  return dayKey(dt);
}

/** Consecutive days with at least one log, counting back from today (or yesterday). */
export function streak(loggedDays: Set<string>, today: string = dayKey()): number {
  let cursor = loggedDays.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (loggedDays.has(cursor)) {
    n += 1;
    cursor = addDays(cursor, -1);
  }
  return n;
}

export type MealSlot = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export function mealSlotFor(d: Date = new Date()): MealSlot {
  const h = d.getHours();
  if (h < 11) return 'breakfast';
  if (h < 16) return 'lunch';
  if (h < 19) return 'snack';
  return 'dinner';
}
