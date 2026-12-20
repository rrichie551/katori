/**
 * Checks a RevenueCat customer's "premium" entitlement with the REST API.
 * Results are cached briefly so each scan doesn't cost a round trip.
 */
export function createEntitlementChecker({ secretKey, entitlement = 'premium', fetchImpl = fetch, ttlMs = 5 * 60 * 1000, now = () => Date.now() }) {
  const cache = new Map();
  return async function isPremium(appUserId) {
    if (!secretKey) return false;
    const hit = cache.get(appUserId);
    if (hit && hit.until > now()) return hit.value;
    const res = await fetchImpl(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(appUserId)}`, {
      headers: { Authorization: `Bearer ${secretKey}`, Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`revenuecat ${res.status}`);
    const data = await res.json();
    const ent = data?.subscriber?.entitlements?.[entitlement];
    const value = !!ent && (ent.expires_date === null || new Date(ent.expires_date).getTime() > now());
    cache.set(appUserId, { value, until: now() + ttlMs });
    if (cache.size > 50000) cache.delete(cache.keys().next().value);
    return value;
  };
}
