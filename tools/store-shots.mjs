// Captures real app screens from the web build with sample data, then frames them
// into App Store, Google Play and iPad screenshots with headlines (English and Hindi).
// On GitHub Actions the normal Playwright Chromium is used; here a bundled one is used
// because this build machine can't download browsers.
const chromium = process.env.CI ? null : (await import('@sparticuz/chromium')).default;
import { chromium as pw } from 'playwright';
import fs from 'node:fs';

const BASE = process.env.BASE ?? 'http://127.0.0.1:8081';
const OUT = process.argv[2];
const RAW = `${OUT}/raw`;
fs.mkdirSync(RAW, { recursive: true });

const pad = (n) => String(n).padStart(2, '0');
const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return key(d); };

const profile = { sex: 'female', age: 29, heightCm: 160, weightKg: 66.5, targetWeightKg: 60, activity: 'light', goal: 'lose', diet: 'veg' };
const targets = { calories: 1420, protein: 106, carbs: 145, fat: 43 };
let id = 0;
const e = (day, slot, name, nameHi, portion, quantity, calories, protein, carbs, fat) => ({ id: `s${id++}`, day, slot, createdAt: 1, name, nameHi, portion, quantity, base: { calories, protein, carbs, fat }, source: 'photo' });
const logs = [];
const week = [1310, 1460, 1380, 1250, 1520, 1390];
week.forEach((cal, i) => { logs.push(e(daysAgo(6 - i), 'lunch', 'Meals', 'खाना', 'day', 1, cal, 80, 150, 45)); });
const today = daysAgo(0);
logs.push(e(today, 'breakfast', 'Poha', 'पोहा', '1 plate (150 g)', 1, 250, 5, 42, 7));
logs.push(e(today, 'breakfast', 'Masala chai', 'मसाला चाय', '1 cup', 1, 90, 2.5, 13, 3));
logs.push(e(today, 'lunch', 'Roti', 'रोटी', '1 medium', 2, 104, 3.1, 18, 2.4));
logs.push(e(today, 'lunch', 'Rajma', 'राजमा', '1 katori (150 g)', 1, 210, 9, 28, 7));
logs.push(e(today, 'lunch', 'Curd', 'दही', '1 katori', 1, 90, 5, 7, 4.5));
logs.push(e(today, 'snack', 'Roasted makhana', 'भुना मखाना', '1 cup', 1, 110, 3, 20, 2));
const weights = [68.4, 68.1, 67.9, 67.6, 67.2, 66.9, 66.5].map((kg, i) => ({ day: daysAgo((6 - i) * 7), kg }));
const seed = (lang) => JSON.stringify({ lang, onboarded: true, profile, targets, logs, weights, offerShown: true, attribution: null });

const MEAL = {
  isFood: true, confidence: 'high', freeScansLeft: null,
  items: [
    { name: 'Roti with ghee', nameHi: 'घी वाली रोटी', portion: '2 roti', quantity: 2, grams: 90, calories: 280, protein: 6.2, carbs: 36, fat: 12.8 },
    { name: 'Rajma', nameHi: 'राजमा', portion: '1 katori (150 g)', quantity: 1, grams: 150, calories: 210, protein: 9, carbs: 28, fat: 7 },
    { name: 'Jeera rice', nameHi: 'जीरा राइस', portion: '1 katori (150 g)', quantity: 1, grams: 150, calories: 250, protein: 4.5, carbs: 42, fat: 7 },
    { name: 'Kachumber salad', nameHi: 'कचूमर सलाद', portion: '1 bowl (100 g)', quantity: 1, grams: 100, calories: 30, protein: 1.2, carbs: 6, fat: 0.2 },
  ],
};
const MEAL_HI = { ...MEAL, items: MEAL.items.map((it, i) => ({ ...it, portion: ['2 रोटी', '1 कटोरी (150 ग्रा)', '1 कटोरी (150 ग्रा)', '1 कटोरी (100 ग्रा)'][i] })) };

const browser = chromium ? await pw.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true }) : await pw.launch({ headless: true });

async function capture(lang, tablet = false) {
  const ctx = await browser.newContext(tablet ? { viewport: { width: 1032, height: 1376 }, deviceScaleFactor: 2, hasTouch: true } : { viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const tag = tablet ? 'tab-' : '';
  const page = await ctx.newPage();
  await page.route('**/v1/analyze', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(lang === 'hi' ? MEAL_HI : MEAL) }));
  // a real thali photo isn't available here, so the result screen is shown for a typed meal
  const shot = async (name) => { await page.waitForTimeout(400); await page.screenshot({ path: `${RAW}/${tag}${lang}-${name}.png` }); };
  // plan screen: fresh onboarding
  await page.goto(BASE + '/');
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + '/');
  await page.getByTestId(`lang-${lang}`).click();
  await page.getByTestId('onb-start').click();
  await page.getByTestId('goal-lose').click(); await page.getByTestId('onb-next').click();
  await page.getByTestId('sex-female').click(); await page.getByTestId('onb-next').click();
  for (let i = 0; i < 4; i++) await page.getByTestId('age-plus').click();
  await page.getByTestId('height-minus').click(); await page.getByTestId('height-minus').click();
  for (let i = 0; i < 3; i++) await page.getByTestId('weight-minus').click();
  await page.getByTestId('onb-next').click();
  await page.getByTestId('act-light').click(); await page.getByTestId('onb-next').click();
  await page.getByTestId('diet-veg').click(); await page.getByTestId('onb-next').click();
  await page.getByTestId('src-instagram').click(); await page.getByTestId('onb-next').click();
  await shot('plan');
  await page.getByTestId('onb-finish').click();
  await page.getByTestId('plan-yearly').waitFor();
  await shot('paywall');
  // seeded app
  await page.evaluate((s) => localStorage.setItem('katori:v1', s), seed(lang));
  await page.goto(BASE + '/');
  await page.getByTestId('today').waitFor();
  await shot('today');
  await page.getByTestId('btn-type').click();
  await page.getByTestId('scan-text').fill(lang === 'hi' ? '2 घी वाली रोटी, 1 कटोरी राजमा, जीरा राइस और सलाद' : '2 roti with ghee, 1 katori rajma, jeera rice aur salad');
  await shot('type');
  await page.getByTestId('scan-analyze').click();
  await page.getByTestId('scan-result').waitFor();
  await shot('result');
  await page.getByTestId('close').click();
  await page.getByTestId('btn-search').click();
  await page.getByTestId('search-input').fill(lang === 'hi' ? 'दाल' : 'dal');
  await page.getByTestId('add-dal-tadka').click();
  await shot('search');
  await page.getByTestId('close').click();
  await page.getByTestId('tab-progress').click();
  await page.getByTestId('progress').waitFor();
  await shot('progress');
  await ctx.close();
}

await capture('en');
await capture('hi');
await capture('en', true);
await capture('hi', true);

const SETS = {
  en: [
    ['result', 'Snap your thali.', 'Know your calories in seconds.'],
    ['today', 'Hit your goal, one meal at a time', 'Calories and protein for Indian diets'],
    ['type', 'Type it the way you say it', '"2 roti aur 1 katori rajma" just works'],
    ['search', 'Made for roti, dal and dosa', '100+ Indian dishes in katoris and rotis'],
    ['plan', 'Your plan in 1 minute', 'Built for veg, Jain, egg and non-veg diets'],
    ['progress', 'Watch the scale move', 'Weekly charts and weight tracking'],
  ],
  hi: [
    ['result', 'थाली की फ़ोटो लो।', 'सेकंडों में कैलोरी जानो।'],
    ['today', 'हर खाने के साथ लक्ष्य की ओर', 'भारतीय खाने के लिए कैलोरी और प्रोटीन'],
    ['type', 'जैसे बोलते हैं, वैसे लिखें', '"2 रोटी और 1 कटोरी राजमा" बस चल जाता है'],
    ['search', 'रोटी, दाल और डोसा के लिए बना', 'कटोरी और रोटी में 100+ भारतीय खाने'],
    ['plan', '1 मिनट में आपका प्लान', 'शाकाहारी, जैन, अंडा और नॉन-वेज के लिए'],
    ['progress', 'वज़न घटता देखें', 'हफ़्ते के चार्ट और वज़न ट्रैकिंग'],
  ],
};

const FORMATS = [
  { name: 'appstore-iphone-6.9', w: 430, h: 932, dpr: 3 }, // 1290 x 2796
  { name: 'play-phone', w: 414, h: 736, dpr: 3 }, // 1242 x 2208
  { name: 'appstore-ipad-13', w: 1032, h: 1376, dpr: 2, tablet: true }, // 2064 x 2752, real tablet layout
];

const SERIF = fs.readFileSync(new URL('../landing/fonts/InstrumentSerif_400Regular.ttf', import.meta.url)).toString('base64');
const INTER = fs.readFileSync(new URL('../landing/fonts/Inter_400Regular.ttf', import.meta.url)).toString('base64');
const FONTS = `@font-face{font-family:KSerif;src:url(data:font/ttf;base64,${SERIF})}@font-face{font-family:KInter;src:url(data:font/ttf;base64,${INTER})}`;
const frame = (img, title, sub, f) => {
  const phoneH = f.h * (f.tablet ? 0.74 : 0.68);
  const phoneW = phoneH * (f.tablet ? 1032 / 1376 : 393 / 852);
  return `<html><head><meta charset="utf-8"><style>${FONTS}
  body{margin:0;width:${f.w}px;height:${f.h}px;background:linear-gradient(180deg,#F7F4EE 0%,#EFE6D8 100%);font-family:KInter,system-ui,"Noto Sans Devanagari",sans-serif;color:#1A1714;display:flex;flex-direction:column;align-items:center;overflow:hidden}
  h1{font-family:KSerif,Georgia,'Noto Serif Devanagari',serif;font-size:${f.w > 700 ? 76 : 42}px;line-height:1.05;margin:${f.h * 0.06}px 24px 12px;text-align:center;font-weight:400;letter-spacing:-.01em}
  p{font-size:${f.w > 700 ? 28 : 16}px;margin:0 24px;color:#6B625A;text-align:center}
  .ph{margin-top:${f.h * 0.04}px;width:${phoneW}px;height:${phoneH}px;border-radius:${phoneW * (f.tablet ? 0.05 : 0.12)}px;border:${Math.round(phoneW * (f.tablet ? 0.015 : 0.03))}px solid #1A1714;overflow:hidden;box-shadow:0 24px 60px rgba(26,23,20,.18);background:#F7F4EE}
  .ph img{width:100%;display:block}
  </style></head><body><h1>${title}</h1><p>${sub}</p><div class="ph"><img src="data:image/png;base64,${img}"></div></body></html>`;
};

for (const f of FORMATS) {
  const ctx = await browser.newContext({ viewport: { width: f.w, height: f.h }, deviceScaleFactor: f.dpr });
  const page = await ctx.newPage();
  for (const lang of ['en', 'hi']) {
    fs.mkdirSync(`${OUT}/${f.name}/${lang}`, { recursive: true });
    for (const [i, [shot, title, sub]] of SETS[lang].entries()) {
      const img = fs.readFileSync(`${RAW}/${f.tablet ? 'tab-' : ''}${lang}-${shot}.png`).toString('base64');
      await page.setContent(frame(img, title, sub, f));
      await page.waitForTimeout(100);
      await page.screenshot({ path: `${OUT}/${f.name}/${lang}/${i + 1}-${shot}.png` });
    }
  }
  await ctx.close();
}

// Play feature graphic 1024x500 and a social preview image 1200x630
const icon = fs.readFileSync(new URL('../mobile/assets/icon.png', import.meta.url)).toString('base64');
const res = fs.readFileSync(`${RAW}/en-result.png`).toString('base64');
for (const [name, w, h, lang] of [['play-feature-graphic', 1024, 500, 'en'], ['og-image', 1200, 630, 'en'], ['play-feature-graphic-hi', 1024, 500, 'hi']]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const t = lang === 'hi' ? ['थाली की फ़ोटो लो।<br>कैलोरी जानो।', 'भारतीय खाने के लिए बना AI कैलोरी काउंटर'] : ['Snap your thali.<br>Know your calories.', 'The AI calorie counter made for Indian food'];
  await page.setContent(`<html><head><meta charset="utf-8"><style>${FONTS}</style></head><body style="margin:0;width:${w}px;height:${h}px;background:linear-gradient(120deg,#F7F4EE,#EFE6D8);font-family:KInter,system-ui,'Noto Sans Devanagari',sans-serif;color:#1A1714;display:flex;align-items:center;overflow:hidden">
    <div style="flex:1;padding-left:${w * 0.07}px"><div style="display:flex;align-items:center;gap:14px;font-family:KSerif,serif;font-size:${h * 0.08}px"><img src="data:image/png;base64,${icon}" style="width:${h * 0.13}px;border-radius:16px">${lang === 'hi' ? 'कटोरी' : 'Katori'}</div>
    <div style="font-family:KSerif,serif;font-size:${h * 0.13}px;line-height:1.02;margin-top:${h * 0.05}px">${t[0]}</div><div style="font-size:${h * 0.05}px;color:#6B625A;margin-top:${h * 0.03}px">${t[1]}</div></div>
    <div style="width:${h * 0.42}px;height:${h * 0.9}px;margin:0 ${w * 0.06}px 0 0;align-self:flex-end;border-radius:28px 28px 0 0;border:8px solid #1A1714;border-bottom:0;overflow:hidden"><img src="data:image/png;base64,${res}" style="width:100%"></div></body></html>`);
  await page.waitForTimeout(100);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  await ctx.close();
}
await browser.close();
console.log('store screenshots done');
