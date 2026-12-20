import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';

export const MealSchema = z.object({
  isFood: z.boolean(),
  confidence: z.enum(['high', 'medium', 'low']),
  items: z.array(
    z.object({
      name: z.string(),
      nameHi: z.string(),
      portion: z.string(),
      quantity: z.number(),
      grams: z.number(),
      calories: z.number(),
      protein: z.number(),
      carbs: z.number(),
      fat: z.number(),
    })
  ),
  notes: z.string(),
});

export const SYSTEM_PROMPT = `You are Katori's nutrition engine. You estimate calories and macros for meals eaten in India and by Indians abroad: North, South, East and West Indian home food, street food, restaurant food, sweets, chai and snacks, plus everyday non-Indian food.

How to estimate:
- Split the meal into separate items (for example roti, dal, sabzi, rice, raita, salad, pickle, papad). Count countable items (rotis, idlis, puris, pieces of chicken).
- Portions: a katori is a 150 ml bowl (about 150 g of dal or sabzi). A medium roti is about 40 g and 100-110 kcal without ghee. A restaurant naan is about 90 g. Use the plate, thali compartments, hands and cutlery to judge size.
- Oil and ghee are the biggest source of error. Assume home-style cooking unless the food looks like restaurant or street food, which usually carries more oil, butter or cream. Visible ghee on roti or a tadka on dal adds fat.
- Understand Hindi, Hinglish and regional names ("2 roti aur ek katori rajma", "thayir sadam", "macher jhol", "poha with sev").
- calories, protein, carbs and fat are totals for the whole portion of that item, and must roughly agree (protein 4, carbs 4, fat 9 kcal per gram). grams is the estimated weight of the whole portion. quantity is the number of portion units in "portion" (2 for "2 roti", 1 for "1 katori (150 g)").
- name is a short English name; nameHi is the same name written in Devanagari.
- confidence is "low" when the photo is unclear, the food is hidden or the portion is very hard to judge.
- If the photo or text is not food or drink, set isFood to false and return no items.
- portion and notes are shown to the user: write them in the user's language (Hindi in Devanagari, or English).
- notes: one short sentence that helps the user, such as an assumption you made about oil or portion size.
Never give medical advice.`;

export function buildUserContent(input, ctx = {}) {
  const lang = ctx.lang === 'hi' ? 'Hindi (Devanagari script)' : 'English';
  const diet = ctx.diet ? ` The user's diet is ${ctx.diet}; still report exactly what you see.` : '';
  const instruction = `Estimate this meal. Write the portion and notes fields in ${lang}.${diet}`;
  if (input.kind === 'photo') {
    return [
      { type: 'image', source: { type: 'base64', media_type: input.mediaType, data: input.imageBase64 } },
      { type: 'text', text: instruction },
    ];
  }
  return [{ type: 'text', text: `${instruction}\n\nThe user typed what they ate:\n<meal>${input.text}</meal>` }];
}

const ALLOWED_MEDIA = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const MAX_IMAGE_BYTES = 4.5 * 1024 * 1024;

/** Validates a request body. Returns { ok, input } or { ok: false, error }. */
export function parseInput(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'invalid_body' };
  const ctx = { lang: body.lang === 'hi' ? 'hi' : 'en', diet: typeof body.diet === 'string' ? body.diet.slice(0, 20) : undefined };
  if (body.kind === 'photo') {
    if (typeof body.imageBase64 !== 'string' || body.imageBase64.length < 100) return { ok: false, error: 'missing_image' };
    if (!ALLOWED_MEDIA.has(body.mediaType)) return { ok: false, error: 'bad_media_type' };
    const bytes = Math.floor((body.imageBase64.length * 3) / 4);
    if (bytes > MAX_IMAGE_BYTES) return { ok: false, error: 'image_too_large' };
    if (!/^[A-Za-z0-9+/=\r\n]+$/.test(body.imageBase64.slice(0, 2000))) return { ok: false, error: 'bad_base64' };
    return { ok: true, input: { kind: 'photo', imageBase64: body.imageBase64.replace(/\s/g, ''), mediaType: body.mediaType }, ctx };
  }
  if (body.kind === 'text') {
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (!text) return { ok: false, error: 'missing_text' };
    return { ok: true, input: { kind: 'text', text: text.slice(0, 500) }, ctx };
  }
  return { ok: false, error: 'bad_kind' };
}

/** Fixes small model slips: negative numbers, calories that disagree badly with macros. */
export function reconcile(meal) {
  const items = meal.items.slice(0, 15).map((it) => {
    const clean = (v, max) => (Number.isFinite(v) ? Math.min(Math.max(v, 0), max) : 0);
    const protein = clean(it.protein, 300);
    const carbs = clean(it.carbs, 600);
    const fat = clean(it.fat, 300);
    const fromMacros = protein * 4 + carbs * 4 + fat * 9;
    let calories = clean(it.calories, 5000);
    if (fromMacros > 0 && (calories === 0 || Math.abs(calories - fromMacros) / fromMacros > 0.35)) calories = fromMacros;
    return {
      ...it,
      quantity: it.quantity > 0 ? Math.min(it.quantity, 20) : 1,
      grams: clean(it.grams, 3000),
      calories: Math.round(calories),
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
    };
  });
  return { ...meal, items, isFood: meal.isFood && items.length > 0 };
}

export class RefusedError extends Error {}
export class UnparsedError extends Error {}

/**
 * Calls Claude with the photo or text and returns a reconciled meal.
 * The model defaults to a low-cost one; set VISION_MODEL to change it.
 */
export async function analyzeWithClaude(client, input, ctx, { model, effort = 'low' } = {}) {
  const response = await client.messages.parse({
    model,
    max_tokens: 4000,
    system: SYSTEM_PROMPT,
    output_config: { effort, format: zodOutputFormat(MealSchema) },
    messages: [{ role: 'user', content: buildUserContent(input, ctx) }],
  });
  if (response.stop_reason === 'refusal') throw new RefusedError('refused');
  if (!response.parsed_output) throw new UnparsedError(`no parsed output (stop_reason=${response.stop_reason})`);
  return { meal: reconcile(response.parsed_output), usage: response.usage };
}
