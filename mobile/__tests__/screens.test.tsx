import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import React from 'react';
import Today from '../src/app/(tabs)/index';
import Progress from '../src/app/(tabs)/progress';
import Settings from '../src/app/(tabs)/settings';
import Onboarding from '../src/app/onboarding';
import Paywall from '../src/app/paywall';
import Scan from '../src/app/scan';
import Search from '../src/app/search';
import { dayKey } from '../src/lib/date';
import { dailyTargets, Profile } from '../src/lib/nutrition';
import { PremiumProvider, usePremium } from '../src/lib/premium';
import { resetDemoPurchases } from '../src/lib/purchases';
import { State, StoreProvider, useStore } from '../src/lib/store';

const expoRouter = jest.requireMock('expo-router');
const profile: Profile = { sex: 'male', age: 32, heightCm: 172, weightKg: 82, targetWeightKg: 74, activity: 'moderate', goal: 'lose', diet: 'veg' };
const seeded: Partial<State> = { onboarded: true, profile, targets: dailyTargets(profile), weights: [{ day: dayKey(), kg: 82 }] };

let spy: { state?: State; premium?: boolean } = {};
function Spy() {
  spy.state = useStore().state;
  spy.premium = usePremium().premium;
  return null;
}
async function wrap(ui: React.ReactElement, seed: Partial<State> = seeded, lang: 'en' | 'hi' = 'en') {
  return await render(
    <StoreProvider seed={seed} initialLang={lang}>
      <PremiumProvider>
        {ui}
        <Spy />
      </PremiumProvider>
    </StoreProvider>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  spy = {};
  expoRouter.__setParams({});
  resetDemoPurchases();
});

test('onboarding walks every step and saves the plan', async () => {
  await wrap(<Onboarding />, { onboarded: false });
  await fireEvent.press(screen.getByTestId('lang-hi'));
  expect(screen.getByText('शुरू करें')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('lang-en'));
  await fireEvent.press(screen.getByTestId('onb-start'));
  await fireEvent.press(screen.getByTestId('goal-lose'));
  await fireEvent.press(screen.getByTestId('onb-next'));
  await fireEvent.press(screen.getByTestId('sex-male'));
  await fireEvent.press(screen.getByTestId('onb-next'));
  await fireEvent.press(screen.getByTestId('weight-plus'));
  expect(screen.getByTestId('weight-value').props.children).toBe('68.5 kg');
  await fireEvent.press(screen.getByTestId('onb-next'));
  await fireEvent.press(screen.getByTestId('act-active'));
  await fireEvent.press(screen.getByTestId('onb-next'));
  await fireEvent.press(screen.getByTestId('diet-jain'));
  await fireEvent.press(screen.getByTestId('onb-next'));
  await fireEvent.press(screen.getByTestId('src-instagram'));
  await fireEvent.changeText(screen.getByTestId('creator-code'), ' priya-10 ');
  await fireEvent.press(screen.getByTestId('onb-next'));
  expect(screen.getByTestId('plan-calories')).toBeTruthy();
  expect(screen.getByTestId('plan-summary').props.children).toMatch(/weeks/);
  await fireEvent.press(screen.getByTestId('onb-finish'));
  expect(spy.state!.onboarded).toBe(true);
  expect(spy.state!.profile).toMatchObject({ sex: 'male', activity: 'active', diet: 'jain', weightKg: 68.5 });
  expect(spy.state!.attribution).toEqual({ source: 'instagram', code: 'PRIYA10' });
  expect(router.replace).toHaveBeenCalledWith('/paywall?from=onboarding');
  await fireEvent.press(screen.getByTestId('onb-back'));
});

test('paywall: yearly trial purchase unlocks premium', async () => {
  expoRouter.__setParams({ from: 'onboarding' });
  await wrap(<Paywall />);
  await screen.findByTestId('plan-yearly');
  expect(screen.getByText(/3-day free trial/)).toBeTruthy();
  expect(screen.getByText('Start free trial')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('plan-monthly'));
  expect(screen.getByText('Continue')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('pw-buy'));
  expect(spy.premium).toBe(true);
  expect(router.replace).toHaveBeenCalledWith('/(tabs)');
});

test('paywall: closing shows the one-time offer once, then leaves', async () => {
  expoRouter.__setParams({ from: 'onboarding' });
  await wrap(<Paywall />);
  await screen.findByTestId('plan-yearly');
  await fireEvent.press(screen.getByTestId('pw-close'));
  expect(screen.getByTestId('offer-price').props.children).toBe('₹749');
  expect(screen.getByText('Save 50%')).toBeTruthy();
  expect(spy.state!.offerShown).toBe(true);
  await fireEvent.press(screen.getByTestId('offer-skip'));
  expect(router.replace).toHaveBeenCalledWith('/(tabs)');
});

test('paywall: no second offer after it was shown', async () => {
  await wrap(<Paywall />, { ...seeded, offerShown: true });
  await screen.findByTestId('plan-yearly');
  await fireEvent.press(screen.getByTestId('pw-close'));
  expect(screen.queryByTestId('offer')).toBeNull();
  expect(router.back).toHaveBeenCalled();
});

test('today shows totals, streak and lets you remove a meal', async () => {
  const today = dayKey();
  await wrap(<Today />, {
    ...seeded,
    logs: [
      { id: 'a', day: today, slot: 'lunch', createdAt: 1, name: 'Roti', nameHi: 'रोटी', portion: '1 medium', quantity: 2, base: { calories: 104, protein: 3.1, carbs: 18, fat: 2.4 }, source: 'search' },
      { id: 'b', day: today, slot: 'lunch', createdAt: 2, name: 'Dal tadka', portion: '1 katori', quantity: 1, base: { calories: 160, protein: 8, carbs: 20, fat: 5.5 }, source: 'photo' },
    ],
  });
  const target = dailyTargets(profile).calories;
  expect(screen.getByTestId('cal-left').props.children).toBe((target - 368).toLocaleString('en-IN'));
  expect(screen.getByTestId('streak')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('del-a'));
  expect(screen.queryByTestId('log-a')).toBeNull();
  await fireEvent.press(screen.getByTestId('btn-scan'));
  expect(router.push).toHaveBeenCalledWith('/scan?mode=camera');
});

test('today in Hindi with no meals shows the empty state', async () => {
  await wrap(<Today />, seeded, 'hi');
  expect(screen.getByTestId('empty').props.children).toMatch(/अभी कुछ नहीं/);
});

test('search finds veg foods and adds them to the log', async () => {
  await wrap(<Search />);
  await fireEvent.changeText(screen.getByTestId('search-input'), 'chicken');
  expect(screen.getByTestId('search-none')).toBeTruthy();
  await fireEvent.changeText(screen.getByTestId('search-input'), 'idli');
  await fireEvent.press(screen.getByTestId('add-idli'));
  await fireEvent.press(screen.getByTestId('add-idli'));
  expect(spy.state!.logs.filter((l) => l.name === 'Idli')).toHaveLength(2);
  expect(screen.getByText('2')).toBeTruthy();
});

describe('scan by text', () => {
  const realFetch = global.fetch;
  afterEach(() => (global.fetch = realFetch));
  const reply = (status: number, body: unknown) => jest.fn(async () => ({ status, ok: status < 300, json: async () => body })) as unknown as typeof fetch;

  test('shows results, lets you change portions and saves to the log', async () => {
    global.fetch = reply(200, {
      isFood: true,
      confidence: 'high',
      notes: 'Assumed home-style oil.',
      items: [
        { name: 'Roti', nameHi: 'रोटी', portion: '2 roti', quantity: 2, grams: 80, calories: 210, protein: 6, carbs: 36, fat: 5 },
        { name: 'Rajma', nameHi: 'राजमा', portion: '1 katori', quantity: 1, grams: 150, calories: 210, protein: 9, carbs: 28, fat: 7 },
      ],
      freeScansLeft: 2,
    });
    await wrap(<Scan />);
    await fireEvent.changeText(screen.getByTestId('scan-text'), '2 roti aur rajma');
    await fireEvent.press(screen.getByTestId('scan-analyze'));
    await screen.findByTestId('scan-result');
    await fireEvent.press(screen.getByTestId('qty-0-plus'));
    expect(screen.getByTestId('qty-0-value').props.children).toBe('×2.5');
    await fireEvent.press(screen.getByTestId('scan-save'));
    const logs = spy.state!.logs;
    expect(logs).toHaveLength(2);
    expect(logs[0].quantity).toBe(1.25);
    expect(Math.round(logs[0].base.calories * logs[0].quantity)).toBe(263);
    expect(router.back).toHaveBeenCalled();
  });

  test('402 shows a calm limit note instead of forcing the paywall', async () => {
    global.fetch = reply(402, { error: 'paywall' });
    await wrap(<Scan />);
    await fireEvent.changeText(screen.getByTestId('scan-text'), 'poha');
    await fireEvent.press(screen.getByTestId('scan-analyze'));
    await screen.findByTestId('scan-limit');
    expect(router.push).not.toHaveBeenCalled();
    expect(spy.state!.freeScansLeft).toBe(0);
    await fireEvent.press(screen.getByTestId('limit-premium'));
    expect(router.push).toHaveBeenCalledWith('/paywall');
  });

  test('shows free scans left after a scan', async () => {
    global.fetch = reply(200, { isFood: true, confidence: 'high', notes: '', items: [{ name: 'Poha', nameHi: 'पोहा', portion: '1 plate', quantity: 1, grams: 150, calories: 250, protein: 5, carbs: 42, fat: 7 }], freeScansLeft: 2 });
    await wrap(<Scan />);
    await fireEvent.changeText(screen.getByTestId('scan-text'), 'poha');
    await fireEvent.press(screen.getByTestId('scan-analyze'));
    await screen.findByTestId('scan-result');
    expect(spy.state!.freeScansLeft).toBe(2);
  });

  test('not food shows a friendly error', async () => {
    global.fetch = reply(422, { error: 'not_food' });
    await wrap(<Scan />);
    await fireEvent.changeText(screen.getByTestId('scan-text'), 'a chair');
    await fireEvent.press(screen.getByTestId('scan-analyze'));
    expect((await screen.findByTestId('scan-error')).props.children).toMatch(/does not look like food/);
  });
});

test('progress logs a weight', async () => {
  await wrap(<Progress />);
  await fireEvent.press(screen.getByTestId('w-minus'));
  await fireEvent.press(screen.getByTestId('log-weight'));
  expect(spy.state!.weights.at(-1)!.kg).toBe(81.9);
  expect(spy.state!.profile!.weightKg).toBe(81.9);
});

test('settings switches language and opens the paywall', async () => {
  await wrap(<Settings />);
  await fireEvent.press(screen.getByTestId('set-lang-hi'));
  expect(screen.getByText('सेटिंग')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('upgrade'));
  expect(router.push).toHaveBeenCalledWith('/paywall');
});
