export type Sex = 'male' | 'female';
export type Goal = 'lose' | 'maintain' | 'gain';
export type Activity = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type Diet = 'veg' | 'eggetarian' | 'nonveg' | 'jain' | 'vegan';

export interface Profile {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  activity: Activity;
  goal: Goal;
  diet: Diet;
}

export interface Macros {
  calories: number;
  protein: number; // grams
  carbs: number; // grams
  fat: number; // grams
}

export const ACTIVITY_FACTORS: Record<Activity, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

/** Mifflin-St Jeor basal metabolic rate, kcal/day. */
export function bmr(p: Pick<Profile, 'sex' | 'age' | 'heightCm' | 'weightKg'>): number {
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age;
  return p.sex === 'male' ? base + 5 : base - 161;
}

export function tdee(p: Profile): number {
  return bmr(p) * ACTIVITY_FACTORS[p.activity];
}

const GOAL_ADJUST: Record<Goal, number> = { lose: -500, maintain: 0, gain: 300 };
const MIN_CALORIES: Record<Sex, number> = { male: 1500, female: 1200 };

/**
 * Daily targets. Protein is set per kg of body weight (higher when losing weight),
 * fat at 27% of calories, and carbs fill the rest — which suits Indian diets that are
 * naturally carb-forward (roti, rice, dal).
 */
export function dailyTargets(p: Profile): Macros {
  const raw = tdee(p) + GOAL_ADJUST[p.goal];
  const calories = Math.round(Math.max(raw, MIN_CALORIES[p.sex]) / 10) * 10;
  const proteinPerKg = p.goal === 'lose' ? 1.6 : p.goal === 'gain' ? 1.8 : 1.2;
  const protein = Math.round(p.weightKg * proteinPerKg);
  const fat = Math.round((calories * 0.27) / 9);
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));
  return { calories, protein, carbs, fat };
}

/** Weeks to reach the target weight at ~0.5 kg/week (lose) or ~0.25 kg/week (gain). */
export function weeksToGoal(p: Profile): number | null {
  const diff = p.targetWeightKg - p.weightKg;
  if (p.goal === 'maintain' || Math.abs(diff) < 0.5) return null;
  if (p.goal === 'lose' && diff >= 0) return null;
  if (p.goal === 'gain' && diff <= 0) return null;
  const rate = p.goal === 'lose' ? 0.5 : 0.25;
  return Math.ceil(Math.abs(diff) / rate);
}

export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}

export function sumMacros(items: Macros[]): Macros {
  return items.reduce(
    (acc, m) => ({
      calories: acc.calories + m.calories,
      protein: acc.protein + m.protein,
      carbs: acc.carbs + m.carbs,
      fat: acc.fat + m.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );
}

export function scaleMacros(m: Macros, factor: number): Macros {
  const f = Number.isFinite(factor) && factor > 0 ? factor : 0;
  return {
    calories: Math.round(m.calories * f),
    protein: Math.round(m.protein * f * 10) / 10,
    carbs: Math.round(m.carbs * f * 10) / 10,
    fat: Math.round(m.fat * f * 10) / 10,
  };
}

/** Calories implied by macros (4/4/9). Used to sanity-check AI estimates. */
export function caloriesFromMacros(m: Omit<Macros, 'calories'>): number {
  return Math.round(m.protein * 4 + m.carbs * 4 + m.fat * 9);
}

export function clampProfile(p: Profile): Profile {
  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
  return {
    ...p,
    age: clamp(Math.round(p.age), 13, 100),
    heightCm: clamp(Math.round(p.heightCm), 120, 230),
    weightKg: clamp(Math.round(p.weightKg * 10) / 10, 30, 250),
    targetWeightKg: clamp(Math.round(p.targetWeightKg * 10) / 10, 30, 250),
  };
}
