// Drives the web build through every main screen on many phone and tablet sizes,
// in English and Hindi, and fails if anything spills off screen or errors.
// On GitHub Actions the normal Playwright Chromium is used; here a bundled one is used
// because this build machine can't download browsers.
const chromium = process.env.CI ? null : (await import('@sparticuz/chromium')).default;
import { chromium as pw } from 'playwright';
import fs from 'node:fs';

const BASE = process.env.BASE ?? 'http://127.0.0.1:8081';
const OUT = process.argv[2] ?? './device-shots';
fs.mkdirSync(OUT, { recursive: true });

export const DEVICES = [
  { name: 'galaxy-fold-folded', width: 280, height: 653, dpr: 3 },
  { name: 'iphone-se-1', width: 320, height: 568, dpr: 2 },
  { name: 'android-small', width: 360, height: 640, dpr: 3 },
  { name: 'iphone-se-3', width: 375, height: 667, dpr: 2 },
  { name: 'iphone-13-mini', width: 375, height: 812, dpr: 3 },
  { name: 'galaxy-s23', width: 360, height: 780, dpr: 3 },
  { name: 'iphone-15', width: 393, height: 852, dpr: 3 },
  { name: 'pixel-8', width: 412, height: 915, dpr: 2.625 },
  { name: 'iphone-15-pro-max', width: 430, height: 932, dpr: 3 },
  { name: 'ipad-mini', width: 744, height: 1133, dpr: 2 },
  { name: 'android-tablet', width: 800, height: 1280, dpr: 2 },
  { name: 'ipad-pro-13', width: 1024, height: 1366, dpr: 2 },
];

const MOCK_MEAL = {
  isFood: true,
  confidence: 'high',
  notes: 'Assumed home-style cooking with 1 tsp ghee on the roti.',
  freeScansLeft: 2,
  items: [
    { name: 'Roti with ghee', nameHi: 'घी वाली रोटी', portion: '2 roti', quantity: 2, grams: 90, calories: 280, protein: 6.2, carbs: 36, fat: 12.8 },
    { name: 'Rajma', nameHi: 'राजमा', portion: '1 katori (150 g)', quantity: 1, grams: 150, calories: 210, protein: 9, carbs: 28, fat: 7 },
    { name: 'Jeera rice', nameHi: 'जीरा राइस', portion: '1 katori (150 g)', quantity: 1, grams: 150, calories: 250, protein: 4.5, carbs: 42, fat: 7 },
    { name: 'Kachumber salad', nameHi: 'कचूमर सलाद', portion: '1 bowl', quantity: 1, grams: 100, calories: 30, protein: 1.2, carbs: 6, fat: 0.2 },
  ],
};

async function overflowIssues(page) {
  return page.evaluate(() => {
    const W = window.innerWidth;
    const issues = [];
    if (document.documentElement.scrollWidth > W + 1) issues.push(`page scrollWidth ${document.documentElement.scrollWidth} > ${W}`);
    for (const el of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.right > W + 1 || r.left < -1) {
        // text that is cut short by numberOfLines is fine; report real spill only
        const label = (el.getAttribute('data-testid') || el.textContent || el.tagName).trim().slice(0, 40);
        issues.push(`${label} [${Math.round(r.left)}..${Math.round(r.right)}]`);
      }
      if (el.scrollWidth > el.clientWidth + 2 && cs.overflowX === 'visible' && el.children.length === 0 && el.textContent.trim()) {
        issues.push(`text clipped: ${el.textContent.trim().slice(0, 40)}`);
      }
    }
    // tab bar labels and pinned footer buttons must sit fully inside the screen
    const H = window.innerHeight;
    for (const el of document.querySelectorAll('[role="tab"] *, [data-testid="onb-next"], [data-testid="onb-finish"], [data-testid="onb-start"], [data-testid="pw-buy"], [data-testid="scan-save"], [data-testid="offer-claim"]')) {
      const r = el.getBoundingClientRect();
      if (r.height && (r.bottom > H + 1 || r.top < -1)) issues.push(`cut off vertically: ${(el.getAttribute('data-testid') || el.textContent).trim().slice(0, 30)} [${Math.round(r.top)}..${Math.round(r.bottom)} of ${H}]`);
    }
    // tab labels must have room for their full glyph height (catches clipped descenders)
    for (const el of document.querySelectorAll('[role="tablist"] *')) {
      if (el.children.length || !el.textContent.trim()) continue;
      const fs = parseFloat(getComputedStyle(el).fontSize);
      const r = el.getBoundingClientRect();
      if (r.height === 0 || r.width === 0) continue;
      let clip = el.parentElement, bottom = H;
      while (clip) { const cs = getComputedStyle(clip); if (cs.overflow !== 'visible' || cs.overflowY !== 'visible') bottom = Math.min(bottom, clip.getBoundingClientRect().bottom); clip = clip.parentElement; }
      if (r.height < fs * 1.15 || r.bottom > bottom + 0.5) issues.push(`tab label squeezed: ${el.textContent.trim()} (h ${r.height.toFixed(1)} for ${fs}px font, bottom ${r.bottom.toFixed(1)} / clip ${bottom.toFixed(1)})`);
    }
    return [...new Set(issues)].slice(0, 10);
  });
}

async function tapTarget(page, testId) {
  const box = await page.getByTestId(testId).first().boundingBox();
  return box;
}

async function run() {
  const browser = chromium ? await pw.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true }) : await pw.launch({ headless: true });
  const results = [];
  for (const lang of (process.env.LANGS ?? 'en,hi').split(',')) {
    for (const d of DEVICES.filter((x) => !process.env.ONLY || process.env.ONLY.split(',').includes(x.name))) {
      const ctx = await browser.newContext({ viewport: { width: d.width, height: d.height }, deviceScaleFactor: d.dpr, isMobile: d.width < 700, hasTouch: true, locale: lang === 'hi' ? 'hi-IN' : 'en-IN' });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
      page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errors.push(`console: ${m.text().slice(0, 160)}`); });
      await page.route('**/v1/analyze', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_MEAL) }));
      const issues = {};
      const shot = async (label) => {
        await page.waitForTimeout(250);
        const o = await overflowIssues(page);
        if (o.length) issues[label] = o;
        await page.screenshot({ path: `${OUT}/${lang}-${d.name}-${label}.png` });
      };
      const click = async (id) => { await page.getByTestId(id).first().click(); };
      try {
        await page.goto(BASE + '/', { waitUntil: 'networkidle' });
        await page.getByTestId('onb-welcome').waitFor();
        await click(`lang-${lang}`);
        await shot('01-welcome');
        await click('onb-start');
        await shot('02-goal');
        await click('goal-lose'); await click('onb-next');
        await click('sex-female'); await click('onb-next');
        await shot('03-body');
        // the steppers must be reachable and tappable at this size
        const box = await tapTarget(page, 'weight-plus');
        if (!box || box.width < 30 || box.height < 30) issues['03-body-tap'] = [`weight + button too small: ${JSON.stringify(box)}`];
        await click('weight-plus'); await click('onb-next');
        await click('act-light'); await click('onb-next');
        await click('diet-veg'); await click('onb-next');
        await click('src-instagram'); await page.getByTestId('creator-code').fill('PRIYA10');
        await shot('035-source');
        await click('onb-next');
        await shot('04-plan');
        await click('onb-finish');
        await page.getByTestId('paywall').waitFor();
        await page.getByTestId('plan-yearly').waitFor();
        await shot('05-paywall');
        await click('pw-close');
        await page.getByTestId('offer').waitFor();
        await shot('06-offer');
        await click('offer-skip');
        await page.getByTestId('today').waitFor();
        await shot('07-today-empty');
        await click('btn-search');
        await page.getByTestId('search').waitFor();
        await page.getByTestId('search-input').fill(lang === 'hi' ? 'रोटी' : 'roti');
        await click('add-roti'); await click('add-roti');
        await shot('08-search');
        await click('close');
        await click('btn-type');
        await page.getByTestId('scan').waitFor();
        await page.getByTestId('scan-text').fill('2 roti, 1 katori rajma, jeera rice aur salad');
        await shot('09-scan');
        await click('scan-analyze');
        await page.getByTestId('scan-result').waitFor();
        await shot('10-result');
        await click('qty-1-plus');
        await click('scan-save');
        await page.getByTestId('today').waitFor();
        await shot('11-today-logged');
        const left = await page.getByTestId('cal-left').textContent();
        await page.getByText(lang === 'hi' ? 'प्रोग्रेस' : 'Progress', { exact: true }).last().click();
        await page.getByTestId('progress').waitFor();
        await click('log-weight');
        await shot('12-progress');
        await page.getByText(lang === 'hi' ? 'सेटिंग' : 'Settings', { exact: true }).last().click();
        await page.getByTestId('settings').waitFor();
        await shot('13-settings');
        results.push({ lang, device: d.name, ok: !Object.keys(issues).length && !errors.length, calLeft: left, issues, errors });
      } catch (e) {
        await page.screenshot({ path: `${OUT}/${lang}-${d.name}-FAIL.png` }).catch(() => {});
        results.push({ lang, device: d.name, ok: false, issues, errors: [...errors, `flow: ${e.message.split('\n')[0]}`] });
      }
      await ctx.close();
    }
  }
  await browser.close();
  fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 2));
  for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'} ${r.lang} ${r.device}${r.ok ? '' : ' ' + JSON.stringify({ issues: r.issues, errors: r.errors })}`);
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} device runs passed`);
  process.exit(failed ? 1 : 0);
}
run();
