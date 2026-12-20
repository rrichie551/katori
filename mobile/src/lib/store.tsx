import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { dayKey, MealSlot } from './date';
import { Lang, TKey, translate } from './i18n';
import { dailyTargets, Macros, Profile, scaleMacros, sumMacros } from './nutrition';

export const STORAGE_KEY = 'katori:v1';

export type LogSource = 'photo' | 'text' | 'search';

export interface LogEntry {
  id: string;
  day: string;
  slot: MealSlot;
  createdAt: number;
  name: string;
  nameHi?: string;
  portion: string;
  quantity: number;
  /** Nutrition for quantity = 1. */
  base: Macros;
  source: LogSource;
}

export interface WeightEntry {
  day: string;
  kg: number;
}

export interface Attribution {
  source: string;
  code: string;
}

export interface State {
  hydrated: boolean;
  attribution: Attribution | null;
  /** Last count reported by the server; null until the first scan. */
  freeScansLeft: number | null;
  lang: Lang;
  onboarded: boolean;
  profile: Profile | null;
  targets: Macros | null;
  logs: LogEntry[];
  weights: WeightEntry[];
  offerShown: boolean;
}

export const initialState: State = {
  hydrated: false,
  attribution: null,
  freeScansLeft: null,
  lang: 'en',
  onboarded: false,
  profile: null,
  targets: null,
  logs: [],
  weights: [],
  offerShown: false,
};

export type Action =
  | { type: 'hydrate'; state: Partial<State> }
  | { type: 'setLang'; lang: Lang }
  | { type: 'completeOnboarding'; profile: Profile; attribution?: Attribution }
  | { type: 'addLogs'; entries: LogEntry[] }
  | { type: 'updateQuantity'; id: string; quantity: number }
  | { type: 'removeLog'; id: string }
  | { type: 'logWeight'; entry: WeightEntry }
  | { type: 'markOfferShown' }
  | { type: 'setFreeScans'; n: number | null }
  | { type: 'reset' };

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'hydrate':
      return { ...state, ...action.state, hydrated: true };
    case 'setLang':
      return { ...state, lang: action.lang };
    case 'completeOnboarding': {
      const p = action.profile;
      const weights = upsertWeight(state.weights, { day: dayKey(), kg: p.weightKg });
      return { ...state, onboarded: true, profile: p, targets: dailyTargets(p), weights, attribution: action.attribution ?? state.attribution };
    }
    case 'addLogs':
      return { ...state, logs: [...state.logs, ...action.entries] };
    case 'updateQuantity':
      return {
        ...state,
        logs: state.logs.map((l) => (l.id === action.id ? { ...l, quantity: Math.max(0.25, action.quantity) } : l)),
      };
    case 'removeLog':
      return { ...state, logs: state.logs.filter((l) => l.id !== action.id) };
    case 'logWeight': {
      const weights = upsertWeight(state.weights, action.entry);
      const profile = state.profile ? { ...state.profile, weightKg: action.entry.kg } : null;
      return { ...state, weights, profile, targets: profile ? dailyTargets(profile) : state.targets };
    }
    case 'markOfferShown':
      return { ...state, offerShown: true };
    case 'setFreeScans':
      return { ...state, freeScansLeft: action.n };
    case 'reset':
      return { ...initialState, hydrated: true, lang: state.lang };
  }
}

function upsertWeight(list: WeightEntry[], entry: WeightEntry): WeightEntry[] {
  const rest = list.filter((w) => w.day !== entry.day);
  return [...rest, entry].sort((a, b) => a.day.localeCompare(b.day));
}

export function entryMacros(e: LogEntry): Macros {
  return scaleMacros(e.base, e.quantity);
}

export function totalsForDay(logs: LogEntry[], day: string): Macros {
  return sumMacros(logs.filter((l) => l.day === day).map(entryMacros));
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Fields that are saved to the phone. `hydrated` is runtime only. */
export function serialize(s: State): string {
  const { hydrated: _h, ...rest } = s;
  return JSON.stringify(rest);
}

export function deserialize(raw: string | null): Partial<State> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return {};
    return {
      lang: parsed.lang === 'hi' ? 'hi' : 'en',
      onboarded: !!parsed.onboarded,
      profile: parsed.profile ?? null,
      targets: parsed.targets ?? null,
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      weights: Array.isArray(parsed.weights) ? parsed.weights : [],
      offerShown: !!parsed.offerShown,
      freeScansLeft: typeof parsed.freeScansLeft === 'number' ? parsed.freeScansLeft : null,
      attribution: parsed.attribution && typeof parsed.attribution === 'object' ? parsed.attribution : null,
    };
  } catch {
    return {};
  }
}

interface Ctx {
  state: State;
  dispatch: React.Dispatch<Action>;
  t: (key: TKey, vars?: Record<string, string | number>) => string;
}

const StoreContext = createContext<Ctx | null>(null);

export function StoreProvider({
  children,
  initialLang = 'en',
  seed,
}: {
  children: React.ReactNode;
  initialLang?: Lang;
  /** Tests and screenshots can start from a known state. */
  seed?: Partial<State>;
}) {
  const [state, dispatch] = useReducer(
    reducer,
    seed ? { ...initialState, lang: initialLang, ...seed, hydrated: true } : { ...initialState, lang: initialLang }
  );
  const loaded = useRef(!!seed);

  useEffect(() => {
    if (seed) return;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => dispatch({ type: 'hydrate', state: deserialize(raw) }))
      .catch(() => dispatch({ type: 'hydrate', state: {} }))
      .finally(() => {
        loaded.current = true;
      });
  }, [seed]);

  useEffect(() => {
    if (!state.hydrated || !loaded.current) return;
    AsyncStorage.setItem(STORAGE_KEY, serialize(state)).catch(() => {});
  }, [state]);

  const t = useCallback(
    (key: TKey, vars?: Record<string, string | number>) => translate(state.lang, key, vars),
    [state.lang]
  );
  const value = useMemo(() => ({ state, dispatch, t }), [state, t]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Ctx {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
