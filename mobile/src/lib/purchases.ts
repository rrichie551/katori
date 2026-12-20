import { Platform } from 'react-native';

/**
 * Thin wrapper around RevenueCat. Products, prices and the free trial are set in
 * App Store Connect / Google Play Console and attached to RevenueCat offerings:
 *   offering "default": packages $rc_annual (yearly, 3-day trial) and $rc_monthly
 *   offering "winback": package $rc_annual (discounted yearly), shown once on dismiss
 *   entitlement "premium" attached to all of them.
 * Without API keys (web preview, tests, Expo Go) it runs in demo mode with sample prices.
 */

export const ENTITLEMENT = 'premium';
export const WINBACK_OFFERING = 'winback';

export interface Plan {
  id: string;
  period: 'yearly' | 'monthly';
  priceString: string;
  price: number;
  currencyCode: string;
  trialDays: number;
  /** RevenueCat package, opaque to the UI. */
  pkg: unknown;
}

export interface Plans {
  yearly: Plan | null;
  monthly: Plan | null;
  offer: Plan | null;
}

const IOS_KEY = process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? '';
const ANDROID_KEY = process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? '';

function apiKey(): string {
  if (Platform.OS === 'ios') return IOS_KEY;
  if (Platform.OS === 'android') return ANDROID_KEY;
  return '';
}

export function isDemoMode(): boolean {
  return !apiKey();
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let RC: any = null;
let configured = false;
let demoPremium = false;
const DEMO_USER = `demo-${Math.random().toString(36).slice(2, 10)}`;

function rc() {
  if (!RC) RC = require('react-native-purchases').default;
  return RC;
}

export function configurePurchases(): void {
  if (configured || isDemoMode()) return;
  rc().configure({ apiKey: apiKey() });
  configured = true;
}

export async function getAppUserId(): Promise<string> {
  if (isDemoMode()) return DEMO_USER;
  configurePurchases();
  return rc().getAppUserID();
}

export async function hasPremium(): Promise<boolean> {
  if (isDemoMode()) return demoPremium;
  configurePurchases();
  const info = await rc().getCustomerInfo();
  return !!info?.entitlements?.active?.[ENTITLEMENT];
}

function periodToDays(unit: string | undefined, n: number | undefined): number {
  if (!unit || !n) return 0;
  const u = unit.toUpperCase();
  if (u === 'DAY') return n;
  if (u === 'WEEK') return n * 7;
  if (u === 'MONTH') return n * 30;
  return 0;
}

/** Reads the free trial from iOS introPrice or the Android subscription option. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function trialDaysOf(product: any): number {
  if (product?.introPrice && product.introPrice.price === 0) {
    return periodToDays(product.introPrice.periodUnit, product.introPrice.periodNumberOfUnits);
  }
  const free = product?.defaultOption?.freePhase?.billingPeriod;
  if (free) return periodToDays(free.unit, free.value);
  return 0;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function toPlan(pkg: any, period: Plan['period']): Plan | null {
  if (!pkg?.product) return null;
  const p = pkg.product;
  return {
    id: p.identifier,
    period,
    priceString: p.priceString,
    price: p.price,
    currencyCode: p.currencyCode,
    trialDays: trialDaysOf(p),
    pkg,
  };
}

export const DEMO_PLANS: Plans = {
  yearly: { id: 'katori_premium_yearly', period: 'yearly', priceString: '₹1,499', price: 1499, currencyCode: 'INR', trialDays: 3, pkg: null },
  monthly: { id: 'katori_premium_monthly', period: 'monthly', priceString: '₹299', price: 299, currencyCode: 'INR', trialDays: 0, pkg: null },
  offer: { id: 'katori_premium_yearly_offer', period: 'yearly', priceString: '₹749', price: 749, currencyCode: 'INR', trialDays: 0, pkg: null },
};

export async function getPlans(): Promise<Plans> {
  if (isDemoMode()) return DEMO_PLANS;
  configurePurchases();
  const offerings = await rc().getOfferings();
  const current = offerings?.current;
  const winback = offerings?.all?.[WINBACK_OFFERING];
  return {
    yearly: toPlan(current?.annual, 'yearly'),
    monthly: toPlan(current?.monthly, 'monthly'),
    offer: toPlan(winback?.annual, 'yearly'),
  };
}

export type PurchaseOutcome = 'purchased' | 'cancelled' | 'failed';

export async function purchase(plan: Plan): Promise<PurchaseOutcome> {
  if (isDemoMode()) {
    demoPremium = true;
    return 'purchased';
  }
  try {
    const { customerInfo } = await rc().purchasePackage(plan.pkg);
    return customerInfo?.entitlements?.active?.[ENTITLEMENT] ? 'purchased' : 'failed';
  } catch (e: unknown) {
    if ((e as { userCancelled?: boolean })?.userCancelled) return 'cancelled';
    return 'failed';
  }
}

/** Tags the RevenueCat customer with where they heard about Katori, so creator revenue share can be counted. */
export async function setAttribution(source: string, code: string): Promise<void> {
  const cleanCode = normalizeCreatorCode(code);
  if (isDemoMode()) return;
  configurePurchases();
  await rc().setAttributes({ acquisition_source: source || null, creator_code: cleanCode || null });
  if (cleanCode) await rc().setCampaign(cleanCode);
}

export function normalizeCreatorCode(code: string): string {
  return code.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, 24);
}

export async function restore(): Promise<boolean> {
  if (isDemoMode()) return demoPremium;
  const info = await rc().restorePurchases();
  return !!info?.entitlements?.active?.[ENTITLEMENT];
}

/** Yearly price shown as a per-month figure, in the same currency style as the store string. */
export function perMonth(plan: Plan): string {
  const monthly = plan.price / 12;
  const symbol = plan.priceString.replace(/[\d.,\s]/g, '').trim() || plan.currencyCode + ' ';
  const rounded = monthly >= 10 ? Math.round(monthly).toLocaleString('en-IN') : monthly.toFixed(2);
  return `${symbol}${rounded}`;
}

export function savingsPct(full: Plan, offer: Plan): number {
  if (!full.price) return 0;
  return Math.max(0, Math.round((1 - offer.price / full.price) * 100));
}

/** Test helper: forget a demo-mode purchase. */
export function resetDemoPurchases(): void {
  demoPremium = false;
}
