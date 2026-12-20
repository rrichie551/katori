import Anthropic from '@anthropic-ai/sdk';
import { analyzeWithClaude } from './analyze.js';
import { createEntitlementChecker } from './entitlements.js';
import { createIpLimiter, createQuota } from './quota.js';
import { createServer } from './server.js';

const env = process.env;
const PORT = Number(env.PORT ?? 8787);
// Default to the lowest-cost current model: a scan then costs a fraction of a US cent.
// Set VISION_MODEL=claude-sonnet-5-5 for higher accuracy at roughly 20x the cost per scan.
const MODEL = env.VISION_MODEL ?? 'claude-haiku-5-5';

const client = new Anthropic(); // reads ANTHROPIC_API_KEY
const quota = createQuota({
  file: env.QUOTA_FILE ?? './data/quota.json',
  freeScans: Number(env.FREE_SCANS ?? 3),
  dailyCap: Number(env.DAILY_SCAN_CAP ?? 60),
});
const isPremium = createEntitlementChecker({ secretKey: env.REVENUECAT_SECRET_KEY ?? '' });

const server = createServer({
  analyze: (input, ctx) => analyzeWithClaude(client, input, ctx, { model: MODEL }),
  isPremium,
  quota,
  ipLimit: createIpLimiter({ max: Number(env.IP_LIMIT_PER_MIN ?? 30) }),
  allowOrigin: env.ALLOW_ORIGIN ?? '*',
  log: (...a) => console.log(new Date().toISOString(), ...a),
});

server.listen(PORT, () => console.log(`katori server on :${PORT} using ${MODEL}`));
const stop = () => {
  quota.stop();
  server.close(() => process.exit(0));
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
