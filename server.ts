import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type, type GenerateContentConfig } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getCliArg(flag: string): string | undefined {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === flag && args[i + 1]) return args[i + 1];
    if (args[i].startsWith(`${flag}=`)) return args[i].slice(flag.length + 1);
  }
  return undefined;
}

const PORT = Number(getCliArg('--port') || process.env.PORT || 3000);
const HOST = getCliArg('--host') || '0.0.0.0';
const app = express();

app.use(express.json({ limit: '15mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractReadableErrorMessage(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as { error?: { message?: string }; message?: string };
      if (parsed?.error?.message) return parsed.error.message;
      if (parsed?.message) return parsed.message;
    } catch {
      // ignore non-JSON error text
    }
  }
  return trimmed;
}

function isTransientGeminiError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  return (
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('deadline_exceeded') ||
    lower.includes('timed out') ||
    lower.includes('timeout') ||
    lower.includes('econnreset') ||
    lower.includes('fetch failed') ||
    lower.includes('429') ||
    lower.includes('resource_exhausted')
  );
}

function normalizeGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const readable = extractReadableErrorMessage(raw);
  const lower = `${raw} ${readable}`.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('not configured')) {
    return {
      status: 403,
      message: 'Gemini API key is missing or invalid. Please check your API key in Settings > Secrets.',
    };
  }
  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand') || lower.includes('overloaded')) {
    return {
      status: 503,
      message: 'Gemini Vision is experiencing temporary high demand right now. Please tap Retry in a few seconds, or use Offline Manual Search.',
    };
  }
  if (lower.includes('timeout') || lower.includes('timed out') || lower.includes('deadline_exceeded') || lower.includes('abort')) {
    return {
      status: 504,
      message: 'Photo classification timed out while waiting for Gemini. Please tap Retry or try a clearer photo.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please wait a moment and try again, or log foods offline.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 502,
      message: 'The vision model is temporarily unreachable. Please try again in a moment.',
    };
  }
  return {
    status: 500,
    message: readable || 'Unexpected error communicating with Gemini.',
  };
}

function parseJsonResponse<T>(rawText: string | undefined): T {
  const trimmed = (rawText ?? '').trim();
  if (!trimmed) {
    throw new Error('Gemini returned an empty response. Please try again.');
  }
  const stripped = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(stripped) as T;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface ModelAttempt {
  model: 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite';
  useLowThinking: boolean;
  timeoutMs: number;
}

async function generateJsonWithResilience<T>(
  ai: GoogleGenAI,
  contents: Parameters<GoogleGenAI['models']['generateContent']>[0]['contents'],
  baseConfig: GenerateContentConfig,
  req: Request
): Promise<T> {
  const attempts: ModelAttempt[] = [
    { model: 'gemini-4-hydrogen', useLowThinking: true, timeoutMs: 18_000 },
    { model: 'gemini-3.1-flash-lite', useLowThinking: false, timeoutMs: 15_000 },
    { model: 'gemini-4-hydrogen', useLowThinking: true, timeoutMs: 18_000 },
  ];

  let clientClosed = false;
  const onClose = () => {
    clientClosed = true;
  };
  req.once('aborted', onClose);

  let lastError: unknown = null;

  try {
    for (let i = 0; i < attempts.length; i++) {
      if (clientClosed) {
        throw new Error('Request cancelled by client.');
      }

      const attempt = attempts[i];
      const controller = new AbortController();
      const onClientAbort = () => controller.abort(new Error('Client aborted request'));
      req.once('aborted', onClientAbort);

      const timer = setTimeout(() => {
        controller.abort(new Error(`Gemini request timed out after ${attempt.timeoutMs}ms`));
      }, attempt.timeoutMs);

      try {
        const config: GenerateContentConfig = {
          ...baseConfig,
          abortSignal: controller.signal,
          ...(attempt.useLowThinking
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
        };

        const response = await ai.models.generateContent({
          model: attempt.model,
          contents,
          config,
        });

        return parseJsonResponse<T>(response.text);
      } catch (err) {
        lastError = err;
        const canRetry = i < attempts.length - 1 && isTransientGeminiError(err) && !clientClosed;
        if (!canRetry) {
          throw err;
        }
        const backoffMs = 700 * (i + 1);
        await sleep(backoffMs);
      } finally {
        clearTimeout(timer);
        req.removeListener('aborted', onClientAbort);
      }
    }

    throw lastError ?? new Error('Unable to complete Gemini analysis.');
  } finally {
    req.removeListener('aborted', onClose);
  }
}

function safeNumber(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function sanitizeNutrientVector(raw: Record<string, unknown> | undefined) {
  return {
    calories: Math.round(safeNumber(raw?.calories)),
    protein: +safeNumber(raw?.protein).toFixed(1),
    iron: +safeNumber(raw?.iron).toFixed(2),
    calcium: Math.round(safeNumber(raw?.calcium)),
    carbs: +safeNumber(raw?.carbs).toFixed(1),
    fat: +safeNumber(raw?.fat).toFixed(1),
    fiber: +safeNumber(raw?.fiber).toFixed(1),
    vitaminC: +safeNumber(raw?.vitaminC).toFixed(1),
    potassium: Math.round(safeNumber(raw?.potassium)),
    sodium: Math.round(safeNumber(raw?.sodium)),
  };
}

const nutrientSchemaProperties = {
  calories: { type: Type.NUMBER, description: 'Energy in kcal per 100g' },
  protein: { type: Type.NUMBER, description: 'Protein in grams per 100g' },
  iron: { type: Type.NUMBER, description: 'Iron in milligrams per 100g' },
  calcium: { type: Type.NUMBER, description: 'Calcium in milligrams per 100g' },
  carbs: { type: Type.NUMBER, description: 'Total carbohydrates in grams per 100g' },
  fat: { type: Type.NUMBER, description: 'Total fat in grams per 100g' },
  fiber: { type: Type.NUMBER, description: 'Dietary fiber in grams per 100g' },
  vitaminC: { type: Type.NUMBER, description: 'Vitamin C in milligrams per 100g' },
  potassium: { type: Type.NUMBER, description: 'Potassium in milligrams per 100g' },
  sodium: { type: Type.NUMBER, description: 'Sodium in milligrams per 100g' },
};

// 1. Photo Recognition -> Per-100g Nutrition + Weight Hints for Unbarcoded Foods (Dal, Roti, Sabzi, etc.)
app.post('/api/analyze-meal', async (req: Request, res: Response) => {
  try {
    const { imageBase64, mimeType, note } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      note?: string;
    };

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ error: 'Please provide a food photo to analyze.' });
      return;
    }

    const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    if (!cleanBase64 || cleanBase64.length < 32) {
      res.status(400).json({ error: 'The uploaded photo appears empty or invalid. Please select another image.' });
      return;
    }

    const safeMime = mimeType && mimeType.startsWith('image/') ? mimeType : 'image/jpeg';
    const ai = getGeminiClient();

    const promptText = [
      'Identify every distinct edible food item visible in this photo, with special expertise in Indian home-cooked meals (such as dal tadka, phulka roti, paratha, sabzi, paneer, rice, curd, idli, dosa, poha, chutney, chai, fruits, snacks) as well as everyday global dishes.',
      'The user will weigh each recognized food on a scale or confirm its gram weight in the next step, so accuracy of the dish identity and its realistic PER 100 GRAMS (cooked/ready-to-eat) nutritional profile is critical.',
      'For each item, provide:',
      '1. Clear dish name (e.g., "Yellow Dal Tadka", "Phulka Roti", "Aloo Gobi", "Steamed White Rice").',
      '2. Optional common Hindi/regional alias (e.g., "Chapati", "Dahi", "Chawal").',
      '3. Accurate per-100g nutrition values (calories kcal, protein g, iron mg, calcium mg, carbs g, fat g, fiber g, vitaminC mg, potassium mg, sodium mg) based on standard ICMR-NIN / USDA cooked food composition.',
      '4. A helpful visual estimated weight in grams (`estimatedGrams`) as a reference hint.',
      '5. Two or three practical Indian household quick-weight shortcuts (`quickWeights`) tailored to that dish (e.g., for roti: "1 roti" 35g, "2 rotis" 70g; for dal/sabzi/curd: "1 katori" 150g, "½ katori" 75g; for rice: "1 katori" 140g, "1 plate" 250g).',
      note ? `User note about the meal: "${String(note).slice(0, 300)}". Factor this into the dish identification and per-100g profile (e.g. extra ghee, homemade low oil, etc.).` : '',
      'If no food is clearly visible in the image, return an empty items array and explain briefly in mealTitle.',
    ]
      .filter(Boolean)
      .join('\n');

    const rawParsed = await generateJsonWithResilience<{
      mealTitle?: string;
      mealTypeGuess?: string;
      items?: Array<{
        name?: string;
        hindiAlias?: string;
        category?: string;
        estimatedGrams?: number;
        quickWeights?: Array<{ label?: string; grams?: number }>;
        per100g?: Record<string, unknown>;
        note?: string;
      }>;
    }>(
      ai,
      {
        parts: [
          {
            inlineData: {
              mimeType: safeMime,
              data: cleanBase64,
            },
          },
          { text: promptText },
        ],
      },
      {
        systemInstruction:
          'You are an expert clinical nutritionist specializing in Indian and everyday home-cooked food composition (ICMR-NIN / IFCT & USDA). Always return accurate cooked per-100g values with realistic iron, calcium, fiber, potassium, vitamin C, and sodium figures. Never invent zero values for micronutrients when a food naturally contains them.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            mealTitle: {
              type: Type.STRING,
              description: 'Short natural title for the meal, e.g. "Dal, Roti & Aloo Gobi Thali"',
            },
            mealTypeGuess: {
              type: Type.STRING,
              description: 'One of: morning, afternoon, evening, night',
            },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: 'Clear recognized food name' },
                  hindiAlias: { type: Type.STRING, description: 'Common regional/Hindi name or empty string' },
                  category: { type: Type.STRING, description: 'Food group such as Dal & Legumes, Roti & Breads, Sabzi & Curries, Rice & Biryani, Dairy, Fruit, Snack' },
                  estimatedGrams: { type: Type.NUMBER, description: 'Visual weight estimate in grams for what is shown on the plate' },
                  quickWeights: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        label: { type: Type.STRING, description: 'Short label like "1 roti", "2 rotis", "1 katori"' },
                        grams: { type: Type.NUMBER, description: 'Weight in grams for that shortcut' },
                      },
                      required: ['label', 'grams'],
                    },
                  },
                  per100g: {
                    type: Type.OBJECT,
                    properties: nutrientSchemaProperties,
                    required: ['calories', 'protein', 'iron', 'calcium', 'carbs', 'fat', 'fiber', 'vitaminC', 'potassium', 'sodium'],
                  },
                  note: { type: Type.STRING, description: 'Brief 5-10 word visual cue, e.g. "Homestyle yellow dal with light tadka"' },
                },
                required: ['name', 'estimatedGrams', 'quickWeights', 'per100g'],
              },
            },
          },
          required: ['mealTitle', 'mealTypeGuess', 'items'],
        },
      },
      req
    );

    const sanitizedItems = Array.isArray(rawParsed.items)
      ? rawParsed.items
          .filter((item) => item && typeof item.name === 'string' && item.name.trim().length > 0)
          .slice(0, 20)
          .map((item) => ({
            name: String(item.name).trim(),
            hindiAlias: typeof item.hindiAlias === 'string' ? item.hindiAlias.trim() : '',
            category: typeof item.category === 'string' ? item.category.trim() : 'Meal',
            estimatedGrams: Math.max(10, Math.round(safeNumber(item.estimatedGrams, 100))),
            quickWeights: Array.isArray(item.quickWeights)
              ? item.quickWeights
                  .filter((q) => q && typeof q.label === 'string' && safeNumber(q.grams) > 0)
                  .slice(0, 4)
                  .map((q) => ({ label: String(q.label).trim(), grams: Math.round(safeNumber(q.grams, 100)) }))
              : [],
            per100g: sanitizeNutrientVector(item.per100g),
            note: typeof item.note === 'string' ? item.note.trim() : '',
          }))
      : [];

    res.json({
      mealTitle: typeof rawParsed.mealTitle === 'string' && rawParsed.mealTitle.trim()
        ? rawParsed.mealTitle.trim()
        : 'Snapped Meal',
      mealTypeGuess: typeof rawParsed.mealTypeGuess === 'string' ? rawParsed.mealTypeGuess.trim() : '',
      items: sanitizedItems,
    });
  } catch (err) {
    if (res.headersSent) return;
    const { status, message } = normalizeGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 2. Nutrition Facts Label Reader (Barcode Fallback via Gemini Vision)
app.post('/api/analyze-label', async (req: Request, res: Response) => {
  try {
    const { imageBase64, mimeType } = req.body as {
      imageBase64?: string;
      mimeType?: string;
    };

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ error: 'Please provide a nutrition label photo.' });
      return;
    }

    const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    const safeMime = mimeType && mimeType.startsWith('image/') ? mimeType : 'image/jpeg';

    const ai = getGeminiClient();

    const parsed = await generateJsonWithResilience<{
      productName?: string;
      brand?: string;
      servingSizeGrams?: number;
      servingLabel?: string;
      per100g?: Record<string, unknown>;
      notes?: string;
    }>(
      ai,
      {
        parts: [
          {
            inlineData: {
              mimeType: safeMime,
              data: cleanBase64,
            },
          },
          {
            text:
              'Read the printed Nutrition Facts / Nutritional Information table from this packaged food label. Extract the product name (if visible, else a sensible label like "Packaged Food"), brand (if visible), serving size in grams (default 30 if unclear), serving label (e.g. "1 pack (40g)" or "1 serving (30g)"), and normalize all nutrition values to PER 100 GRAMS (convert from per-serving or % Daily Value if needed, using standard DV: Iron 18mg, Calcium 1000mg, Vitamin C 90mg, Potassium 3500mg, Sodium 2300mg). Set unreadable micronutrients to 0.',
          },
        ],
      },
      {
        systemInstruction:
          'You are an accurate OCR nutrition label parser for Indian (FSSAI) and international packaged food labels. Convert kJ to kcal if needed (divide kJ by 4.184) and always normalize the output to per 100g.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            productName: { type: Type.STRING },
            brand: { type: Type.STRING },
            servingSizeGrams: { type: Type.NUMBER },
            servingLabel: { type: Type.STRING },
            per100g: {
              type: Type.OBJECT,
              properties: nutrientSchemaProperties,
              required: ['calories', 'protein', 'iron', 'calcium', 'carbs', 'fat', 'fiber', 'vitaminC', 'potassium', 'sodium'],
            },
            notes: { type: Type.STRING },
          },
          required: ['productName', 'servingSizeGrams', 'servingLabel', 'per100g'],
        },
      },
      req
    );

    res.json({
      productName: parsed.productName?.trim() || 'Packaged Food',
      brand: parsed.brand?.trim() || '',
      servingSizeGrams: Math.max(1, Math.round(safeNumber(parsed.servingSizeGrams, 30))),
      servingLabel: parsed.servingLabel?.trim() || '1 serving (30g)',
      per100g: sanitizeNutrientVector(parsed.per100g),
      notes: parsed.notes?.trim() || '',
    });
  } catch (err) {
    if (res.headersSent) return;
    const { status, message } = normalizeGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 3. On-Demand Gemini AI Daily Personalized Health Review
app.post('/api/daily-insights', async (req: Request, res: Response) => {
  try {
    const { userName, date, totals, targets, meals } = req.body as {
      userName?: string;
      date?: string;
      totals?: Record<string, number>;
      targets?: Record<string, number>;
      meals?: Array<{ mealType: string; title: string; calories: number; items: string[] }>;
    };

    if (!totals || !targets) {
      res.status(400).json({ error: 'Daily totals and targets are required.' });
      return;
    }

    const ai = getGeminiClient();

    const mealLines = (meals || [])
      .map((m) => `- ${m.mealType}: ${m.title} (${Math.round(m.calories)} kcal) [${m.items.join(', ')}]`)
      .join('\n');

    const prompt = `User: ${userName || 'User'}
Date: ${date || 'Today'}

Daily Intake vs Targets:
- Calories: ${Math.round(totals.calories || 0)} / ${Math.round(targets.calories || 2000)} kcal
- Protein: ${(totals.protein || 0).toFixed(1)} / ${targets.protein || 65} g
- Iron: ${(totals.iron || 0).toFixed(1)} / ${targets.iron || 18} mg
- Calcium: ${Math.round(totals.calcium || 0)} / ${Math.round(targets.calcium || 1000)} mg
- Carbs: ${(totals.carbs || 0).toFixed(1)} / ${targets.carbs || 250} g
- Fat: ${(totals.fat || 0).toFixed(1)} / ${targets.fat || 65} g
- Fiber: ${(totals.fiber || 0).toFixed(1)} / ${targets.fiber || 30} g
- Vitamin C: ${Math.round(totals.vitaminC || 0)} / ${Math.round(targets.vitaminC || 80)} mg
- Potassium: ${Math.round(totals.potassium || 0)} / ${Math.round(targets.potassium || 3500)} mg
- Sodium: ${Math.round(totals.sodium || 0)} / ${Math.round(targets.sodium || 2300)} mg

Logged Meals Today:
${mealLines || 'No meals logged yet.'}

Provide a warm, practical, non-judgmental nutrition review tailored to everyday Indian & home-cooked eating habits. Return:
1. A crisp 2-sentence overall summary addressing the user by first name.
2. Two brief highlights of what went well today.
3. Three specific, actionable suggestions (mentioning familiar foods like curd, paneer, lemon/amla for iron absorption, roasted chana, leafy sabzis, guava, buttermilk, or portion balance) focusing on their largest nutrient gaps or excesses.`;

    const parsed = await generateJsonWithResilience<Record<string, unknown>>(
      ai,
      prompt,
      {
        systemInstruction:
          'You are a supportive, evidence-based nutrition coach familiar with Indian home-cooked meals. Keep advice concise, grounded in the exact numbers provided, and free of medical diagnoses.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            highlights: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            tips: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  body: { type: Type.STRING },
                  nutrientFocus: { type: Type.STRING },
                },
                required: ['title', 'body', 'nutrientFocus'],
              },
            },
          },
          required: ['summary', 'highlights', 'tips'],
        },
      },
      req
    );

    res.json(parsed);
  } catch (err) {
    if (res.headersSent) return;
    const { status, message } = normalizeGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// 4. Open Food Facts Barcode Lookup Proxy
app.get('/api/barcode/:code', async (req: Request, res: Response) => {
  try {
    const rawCode = String(req.params.code || '').replace(/[^0-9A-Za-z]/g, '');
    if (!rawCode || rawCode.length < 4 || rawCode.length > 24) {
      res.status(400).json({ error: 'Please enter a valid barcode number (4–24 digits).' });
      return;
    }

    const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(rawCode)}.json`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'SnapCal/1.0 (https://snapcal.local)',
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      res.json({ found: false, barcode: rawCode });
      return;
    }

    const data = (await response.json()) as {
      status?: number;
      product?: {
        product_name?: string;
        product_name_en?: string;
        brands?: string;
        serving_size?: string;
        serving_quantity?: number | string;
        image_front_small_url?: string;
        nutriments?: Record<string, number | string | undefined>;
      };
    };

    if (data.status !== 1 || !data.product) {
      res.json({ found: false, barcode: rawCode });
      return;
    }

    const p = data.product;
    const n = p.nutriments || {};

    const num = (key: string): number => {
      const val = n[key];
      const parsed = typeof val === 'number' ? val : parseFloat(String(val ?? ''));
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    };

    // Open Food Facts stores iron/calcium/vitamin-c/potassium/sodium either in g or mg depending on suffix;
    // standard *_100g for minerals in OFF is in grams (e.g. sodium_100g = 0.4 means 400mg), while *_value + *_unit gives exact unit.
    const mineralMg = (baseKey: string): number => {
      const unit = String(n[`${baseKey}_unit`] || '').toLowerCase();
      const raw100 = num(`${baseKey}_100g`);
      if (raw100 === 0) return 0;
      if (unit === 'mg') {
        // OFF *_100g is normalized to grams in v2 API even when *_unit is mg!
        // Heuristic: if sodium_100g < 15, it's in grams -> multiply by 1000. Same for calcium/potassium (< 20 -> grams).
        if (baseKey === 'sodium' || baseKey === 'potassium' || baseKey === 'calcium') {
          return raw100 < 25 ? +(raw100 * 1000).toFixed(1) : +raw100.toFixed(1);
        }
        // For iron & vitamin-c, 100g rarely exceeds 1g (1000mg), so if raw100 < 0.5 it's in grams
        return raw100 < 0.5 ? +(raw100 * 1000).toFixed(2) : +raw100.toFixed(2);
      }
      if (unit === 'g' || !unit) {
        if (baseKey === 'sodium' || baseKey === 'potassium' || baseKey === 'calcium') {
          return raw100 < 25 ? +(raw100 * 1000).toFixed(1) : +raw100.toFixed(1);
        }
        return raw100 < 0.5 ? +(raw100 * 1000).toFixed(2) : +raw100.toFixed(2);
      }
      return +raw100.toFixed(2);
    };

    let calories = num('energy-kcal_100g');
    if (calories === 0 && num('energy_100g') > 0) {
      calories = Math.round(num('energy_100g') / 4.184);
    }

    let sodiumMg = mineralMg('sodium');
    if (sodiumMg === 0 && num('salt_100g') > 0) {
      sodiumMg = +(num('salt_100g') * 393.4).toFixed(1);
    }

    const per100g = {
      calories: Math.round(calories),
      protein: +num('proteins_100g').toFixed(1),
      iron: mineralMg('iron'),
      calcium: mineralMg('calcium'),
      carbs: +num('carbohydrates_100g').toFixed(1),
      fat: +num('fat_100g').toFixed(1),
      fiber: +num('fiber_100g').toFixed(1),
      vitaminC: mineralMg('vitamin-c'),
      potassium: mineralMg('potassium'),
      sodium: Math.round(sodiumMg),
    };

    const servingQty = parseFloat(String(p.serving_quantity ?? ''));
    const servingSizeGrams = Number.isFinite(servingQty) && servingQty > 0 ? Math.round(servingQty) : 30;
    const hasIncompleteMicros = per100g.iron === 0 && per100g.calcium === 0 && per100g.vitaminC === 0;

    res.json({
      found: true,
      barcode: rawCode,
      productName: (p.product_name_en || p.product_name || 'Packaged Product').trim(),
      brand: (p.brands || '').trim(),
      servingSizeGrams,
      servingLabel: p.serving_size || `${servingSizeGrams} g serving`,
      imageUrl: p.image_front_small_url || '',
      per100g,
      hasIncompleteMicros,
    });
  } catch (err) {
    res.status(502).json({
      error: 'Could not reach Open Food Facts right now. Try scanning the nutrition label photo instead.',
    });
  }
});

// Ensure Angular build output exists (handles cold starts where dist/ is gitignored)
const browserDistDir = path.resolve(__dirname, 'dist', 'snapcal', 'browser');
const indexHtmlPath = path.join(browserDistDir, 'index.html');

if (!fs.existsSync(indexHtmlPath)) {
  console.log('Angular build missing; building SnapCal frontend...');
  execSync('npx ng build --configuration development', {
    cwd: __dirname,
    stdio: 'inherit',
  });
}

const publicDir = path.resolve(__dirname, 'public');
if (fs.existsSync(publicDir)) {
  app.use(express.static(publicDir, { index: false }));
}
app.use(express.static(browserDistDir, { index: false }));
app.get('*', (req: Request, res: Response) => {
  if (req.path.startsWith('/api/')) {
    res.status(404).json({ error: 'API route not found' });
    return;
  }
  res.sendFile(indexHtmlPath);
});

app.listen(PORT, HOST, () => {
  console.log(`SnapCal server listening on http://${HOST}:${PORT}`);
});
