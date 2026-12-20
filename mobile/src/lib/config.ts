/** Public website that hosts the landing page, privacy policy and terms (see /landing in the repo). */
export const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL ?? 'https://katori.app').replace(/\/$/, '');
export const PRIVACY_URL = `${SITE_URL}/privacy.html`;
export const TERMS_URL = `${SITE_URL}/terms.html`;
export const SUPPORT_EMAIL = process.env.EXPO_PUBLIC_SUPPORT_EMAIL ?? 'support@katori.app';
/** Free AI scans before the paywall. The server enforces the same number. */
export const FREE_SCANS = 3;
