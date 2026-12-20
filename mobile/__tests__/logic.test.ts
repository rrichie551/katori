import { addDays, dayKey, mealSlotFor, streak } from '../src/lib/date';
import { FOODS, fitsDiet, foodById, normalize, searchFoods } from '../src/lib/foods';
import { DICTS, translate } from '../src/lib/i18n';
import { bmi, bmr, caloriesFromMacros, clampProfile, dailyTargets, Profile, scaleMacros, sumMacros, weeksToGoal } from '../src/lib/nutrition';
import { analyzeMeal, NotFoodError, PaywallError, sanitizeResult } from '../src/lib/api';
import { DEMO_PLANS, normalizeCreatorCode, perMonth, savingsPct, toPlan, trialDaysOf } from '../src/lib/purchases';
import { deserialize, entryMacros, initialState, LogEntry, reducer, serialize, totalsForDay } from '../src/lib/store';

const base: Profile = { sex: 'female', age: 30, heightCm: 160, weightKg: 70, targetWeightKg: 62, activity: 'light', goal: 'lose', diet: 'veg' };

describe('nutrition', () => {
  it('BMR matches Mifflin-St Jeor', () => {
    expect(bmr({ sex: 'male', age: 30, heightCm: 175, weightKg: 75 })).toBeCloseTo(1698.75, 2);
    expect(bmr({ sex: 'female', age: 30, heightCm: 160, weightKg: 70 })).toBeCloseTo(1389, 0);
  });
  it('targets add up and respect the calorie floor', () => {
    const t = dailyTargets(base);
    expect(t.calories % 10).toBe(0);
    expect(Math.abs(caloriesFromMacros(t) - t.calories)).toBeLessThan(15);
    const tiny = dailyTargets({ ...base, weightKg: 40, heightCm: 145, age: 70, activity: 'sedentary' });
    expect(tiny.calories).toBe(1200);
    expect(dailyTargets({ ...base, sex: 'male', goal: 'gain' }).calories).toBeGreaterThan(t.calories);
  });
  it('weeks to goal', () => {
    expect(weeksToGoal(base)).toBe(16);
    expect(weeksToGoal({ ...base, goal: 'maintain' })).toBeNull();
    expect(weeksToGoal({ ...base, targetWeightKg: 75 })).toBeNull();
    expect(weeksToGoal({ ...base, goal: 'gain', targetWeightKg: 72 })).toBe(8);
  });
  it('bmi, scale, sum, clamp', () => {
    expect(bmi(70, 160)).toBe(27.3);
    expect(scaleMacros({ calories: 100, protein: 3, carbs: 18, fat: 2.4 }, 2.5)).toEqual({ calories: 250, protein: 7.5, carbs: 45, fat: 6 });
    expect(scaleMacros({ calories: 100, protein: 1, carbs: 1, fat: 1 }, NaN).calories).toBe(0);
    expect(sumMacros([{ calories: 1, protein: 1, carbs: 1, fat: 1 }, { calories: 2, protein: 2, carbs: 2, fat: 2 }]).calories).toBe(3);
    expect(clampProfile({ ...base, age: 5, heightCm: 400 })).toMatchObject({ age: 13, heightCm: 230 });
  });
});

describe('Indian food database', () => {
  it('has a sane, unique set of foods', () => {
    expect(FOODS.length).toBeGreaterThanOrEqual(100);
    expect(new Set(FOODS.map((f) => f.id)).size).toBe(FOODS.length);
    for (const f of FOODS) {
      expect(f.hi.length).toBeGreaterThan(0);
      expect(f.calories).toBeGreaterThan(0);
      // Calories should roughly agree with macros (within 30% or 40 kcal).
      const m = caloriesFromMacros(f);
      expect(Math.abs(m - f.calories)).toBeLessThanOrEqual(Math.max(40, f.calories * 0.3));
    }
  });
  it('finds foods in English, Hindi and by alias', () => {
    expect(searchFoods('roti')[0].id).toBe('roti');
    expect(searchFoods('रोटी')[0].id).toBe('roti');
    expect(searchFoods('golgappa')[0].id).toBe('pani-puri');
    expect(searchFoods('Chhole').map((f) => f.id)).toContain('chole');
    expect(searchFoods('zzzz')).toHaveLength(0);
    expect(normalize('  Dal—Tadka! ')).toBe('dal tadka');
  });
  it('filters by diet', () => {
    expect(searchFoods('chicken', { diet: 'veg' })).toHaveLength(0);
    expect(searchFoods('egg', { diet: 'eggetarian' }).length).toBeGreaterThan(0);
    expect(fitsDiet(foodById('paneer-raw')!, 'vegan')).toBe(false);
    expect(fitsDiet(foodById('aloo-sabzi')!, 'jain')).toBe(false);
    expect(fitsDiet(foodById('roti')!, 'jain')).toBe(true);
  });
});

describe('dates', () => {
  it('day keys, slots and streaks', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(mealSlotFor(new Date(2026, 0, 1, 8))).toBe('breakfast');
    expect(mealSlotFor(new Date(2026, 0, 1, 13))).toBe('lunch');
    expect(mealSlotFor(new Date(2026, 0, 1, 17))).toBe('snack');
    expect(mealSlotFor(new Date(2026, 0, 1, 21))).toBe('dinner');
    expect(streak(new Set(['2026-01-03', '2026-01-04', '2026-01-05']), '2026-01-05')).toBe(3);
    expect(streak(new Set(['2026-01-03', '2026-01-04']), '2026-01-05')).toBe(2);
    expect(streak(new Set(['2026-01-01']), '2026-01-05')).toBe(0);
  });
});

describe('i18n', () => {
  it('Hindi has every English key with the same placeholders', () => {
    const en = DICTS.en;
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      const hi = DICTS.hi[key];
      expect(hi).toBeTruthy();
      const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',');
      expect(vars(hi)).toBe(vars(en[key]));
    }
  });
  it('fills placeholders', () => {
    expect(translate('en', 'today.streak', { n: 4 })).toBe('4-day streak');
    expect(translate('hi', 'today.streak', { n: 4 })).toBe('4 दिन लगातार');
  });
});

describe('store', () => {
  const entry = (id: string, day: string, cal: number, q = 1): LogEntry => ({
    id, day, slot: 'lunch', createdAt: 0, name: 'Roti', portion: '1', quantity: q, base: { calories: cal, protein: 3, carbs: 18, fat: 2 }, source: 'search',
  });
  it('onboarding sets targets and the first weight', () => {
    const s = reducer({ ...initialState, hydrated: true }, { type: 'completeOnboarding', profile: base });
    expect(s.onboarded).toBe(true);
    expect(s.targets).toEqual(dailyTargets(base));
    expect(s.weights).toHaveLength(1);
  });
  it('logs, quantities, removal and totals', () => {
    let s = reducer(initialState, { type: 'addLogs', entries: [entry('a', '2026-01-01', 100), entry('b', '2026-01-01', 200, 2), entry('c', '2026-01-02', 50)] });
    expect(totalsForDay(s.logs, '2026-01-01').calories).toBe(500);
    s = reducer(s, { type: 'updateQuantity', id: 'a', quantity: 0 });
    expect(s.logs[0].quantity).toBe(0.25);
    s = reducer(s, { type: 'removeLog', id: 'b' });
    expect(totalsForDay(s.logs, '2026-01-01').calories).toBe(25);
    expect(entryMacros(entry('x', 'd', 100, 1.5)).calories).toBe(150);
  });
  it('weight log updates targets; reset keeps language', () => {
    let s = reducer({ ...initialState, lang: 'hi' }, { type: 'completeOnboarding', profile: base });
    s = reducer(s, { type: 'logWeight', entry: { day: '2999-01-01', kg: 60 } });
    expect(s.profile!.weightKg).toBe(60);
    expect(s.targets!.calories).toBeLessThanOrEqual(dailyTargets(base).calories);
    s = reducer(s, { type: 'reset' });
    expect(s.onboarded).toBe(false);
    expect(s.lang).toBe('hi');
  });
  it('serializes and survives bad saved data', () => {
    const s = reducer({ ...initialState, hydrated: true }, { type: 'completeOnboarding', profile: base });
    const back = deserialize(serialize(s));
    expect(back.profile).toEqual(base);
    expect(back).not.toHaveProperty('hydrated');
    expect(deserialize('{bad json')).toEqual({});
    expect(deserialize(null)).toEqual({});
    expect(deserialize('{"logs": "nope", "lang": "fr"}')).toMatchObject({ logs: [], lang: 'en' });
  });
});

describe('api', () => {
  it('sanitizes AI output', () => {
    const r = sanitizeResult({ confidence: 'weird', items: [{ name: '', calories: -5, protein: 'x', quantity: 0 }] });
    expect(r.confidence).toBe('medium');
    expect(r.items[0]).toMatchObject({ name: 'Food', calories: 0, protein: 0, quantity: 1 });
    expect(sanitizeResult(null).items).toEqual([]);
  });
  const res = (status: number, body: unknown) => Promise.resolve({ status, ok: status < 300, json: async () => body } as Response);
  it('maps 402 to the paywall and 422 to not food', async () => {
    await expect(analyzeMeal({ kind: 'text', text: 'x' }, { lang: 'en', appUserId: 'u' }, () => res(402, {}))).rejects.toBeInstanceOf(PaywallError);
    await expect(analyzeMeal({ kind: 'text', text: 'x' }, { lang: 'en', appUserId: 'u' }, () => res(422, {}))).rejects.toBeInstanceOf(NotFoodError);
    await expect(analyzeMeal({ kind: 'text', text: 'x' }, { lang: 'en', appUserId: 'u' }, () => res(500, {}))).rejects.toThrow('500');
  });
  it('sends the user id header and body', async () => {
    let init: RequestInit | undefined;
    const fake = (_: unknown, i?: RequestInit) => ((init = i), res(200, { isFood: true, items: [{ name: 'Poha', calories: 250, quantity: 1 }] }));
    const r = await analyzeMeal({ kind: 'text', text: 'poha' }, { lang: 'hi', diet: 'veg', appUserId: 'u1' }, fake as typeof fetch);
    expect(r.items[0].name).toBe('Poha');
    expect((init!.headers as Record<string, string>)['X-App-User-Id']).toBe('u1');
    expect(JSON.parse(init!.body as string)).toMatchObject({ kind: 'text', lang: 'hi', diet: 'veg' });
  });
});

describe('purchases helpers', () => {
  it('reads trials on iOS and Android shapes', () => {
    expect(trialDaysOf({ introPrice: { price: 0, periodUnit: 'DAY', periodNumberOfUnits: 3 } })).toBe(3);
    expect(trialDaysOf({ introPrice: { price: 0, periodUnit: 'WEEK', periodNumberOfUnits: 1 } })).toBe(7);
    expect(trialDaysOf({ introPrice: null, defaultOption: { freePhase: { billingPeriod: { unit: 'DAY', value: 3 } } } })).toBe(3);
    expect(trialDaysOf({ introPrice: { price: 99, periodUnit: 'MONTH', periodNumberOfUnits: 1 } })).toBe(0);
  });
  it('builds plans and price maths', () => {
    expect(toPlan(null, 'yearly')).toBeNull();
    const p = toPlan({ product: { identifier: 'y', priceString: '₹1,499.00', price: 1499, currencyCode: 'INR' } }, 'yearly')!;
    expect(p.trialDays).toBe(0);
    expect(perMonth(p)).toBe('₹125');
    expect(perMonth({ ...p, priceString: '$29.99', price: 29.99 })).toBe('$2.50');
    expect(savingsPct(DEMO_PLANS.yearly!, DEMO_PLANS.offer!)).toBe(50);
    expect(perMonth(DEMO_PLANS.offer!)).toBe('₹62');
    expect(normalizeCreatorCode(' fit-with priya!! ')).toBe('FITWITHPRIYA');
  });
});
