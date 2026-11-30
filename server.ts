import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type GarmentCategory = 'Tops / T-shirts' | 'Kurtis' | 'Kurtas';
type FabricStretchType =
  | 'High Stretch (Knit/Spandex)'
  | 'Low Stretch'
  | 'Non-Stretch (Woven Cotton/Silk)';
type MeasurementUnit = 'in' | 'cm';

const FULL_SIZE_SPECTRUM = [
  'XXXS',
  'XXS',
  'XS',
  'S',
  'M',
  'L',
  'XL',
  'XXL',
  'XXXL',
] as const;

type SizeCode = (typeof FULL_SIZE_SPECTRUM)[number];

interface ExtractedChartRow {
  size: SizeCode;
  available: boolean;
  bust: number;
  waist: number;
  hips: number;
}

interface GroundingSource {
  title: string;
  uri: string;
}

interface ParsedGeminiPayload {
  productName?: string;
  category?: GarmentCategory;
  fabricStretch?: FabricStretchType;
  detectedUnit: MeasurementUnit;
  availableSizes: SizeCode[];
  sizeChartRows: Array<{
    size: string;
    bust: number;
    waist?: number;
    hips?: number;
  }>;
  groundingSources: GroundingSource[];
}

const SHORTENER_HOSTS = new Set([
  'amzn.in',
  'amzn.to',
  'a.co',
  'bit.ly',
  'tinyurl.com',
  't.co',
  'myntr.it',
  'ajio.in',
  'fkrt.it',
]);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isShortenedProductUrl(parsed: URL): boolean {
  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  if (SHORTENER_HOSTS.has(host)) return true;
  if (host === 'dl.flipkart.com' && parsed.pathname.startsWith('/s/')) {
    return true;
  }
  return false;
}

function inferDefaultsFromUrlSlug(rawUrl: string): {
  productName?: string;
  category: GarmentCategory;
  fabricStretch: FabricStretchType;
} {
  const lower = rawUrl.toLowerCase();
  let category: GarmentCategory = 'Tops / T-shirts';
  if (lower.includes('kurti')) {
    category = 'Kurtis';
  } else if (lower.includes('kurta') || lower.includes('tunic')) {
    category = 'Kurtas';
  }

  let fabricStretch: FabricStretchType =
    category === 'Tops / T-shirts'
      ? 'High Stretch (Knit/Spandex)'
      : 'Non-Stretch (Woven Cotton/Silk)';

  if (
    lower.includes('rib') ||
    lower.includes('spandex') ||
    lower.includes('jersey') ||
    lower.includes('knit')
  ) {
    fabricStretch = 'High Stretch (Knit/Spandex)';
  } else if (lower.includes('lycra') || lower.includes('stretch')) {
    fabricStretch = 'Low Stretch';
  } else if (
    lower.includes('linen') ||
    lower.includes('cotton') ||
    lower.includes('rayon') ||
    lower.includes('silk')
  ) {
    fabricStretch = 'Non-Stretch (Woven Cotton/Silk)';
  }

  const segments = rawUrl
    .split('/')
    .filter(
      (s) =>
        s &&
        !s.includes('http') &&
        !s.includes('.com') &&
        !s.includes('.in') &&
        !s.startsWith('B0') &&
        s !== 'dp' &&
        s !== 'p' &&
        s !== 'd'
    );
  const slugCandidate = segments.find((s) => s.length > 5 && !/^\d+$/.test(s)) || '';
  const cleanedTitle = slugCandidate
    .replace(/[?#].*$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .slice(0, 72);

  return {
    productName: cleanedTitle.length >= 5 ? cleanedTitle : undefined,
    category,
    fabricStretch,
  };
}

function normalizeSizeToken(raw: string): SizeCode | null {
  const token = raw
    .trim()
    .toUpperCase()
    .replace('2XL', 'XXL')
    .replace('3XL', 'XXXL')
    .replace('3XS', 'XXXS')
    .replace('2XS', 'XXS');
  if ((FULL_SIZE_SPECTRUM as readonly string[]).includes(token)) {
    return token as SizeCode;
  }
  return null;
}

function extractJsonFromModelText(rawText: string): Record<string, unknown> {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as Record<
      string,
      unknown
    >;
  }
  return JSON.parse(candidate) as Record<string, unknown>;
}

function normalizeGeminiJsonObject(
  parsed: Record<string, unknown>,
  groundingSources: GroundingSource[]
): ParsedGeminiPayload {
  const rawCat = typeof parsed.category === 'string' ? parsed.category : '';
  let validCategory: GarmentCategory | undefined;
  if (rawCat === 'Tops / T-shirts' || /top|t-shirt|tee/i.test(rawCat)) {
    validCategory = 'Tops / T-shirts';
  } else if (rawCat === 'Kurtis' || /kurti/i.test(rawCat)) {
    validCategory = 'Kurtis';
  } else if (rawCat === 'Kurtas' || /kurta/i.test(rawCat)) {
    validCategory = 'Kurtas';
  }

  const rawFab =
    typeof parsed.fabricStretch === 'string' ? parsed.fabricStretch : '';
  let validFabric: FabricStretchType | undefined;
  if (
    rawFab === 'High Stretch (Knit/Spandex)' ||
    /high|spandex|knit|rib/i.test(rawFab)
  ) {
    validFabric = 'High Stretch (Knit/Spandex)';
  } else if (rawFab === 'Low Stretch' || /low/i.test(rawFab)) {
    validFabric = 'Low Stretch';
  } else if (
    rawFab === 'Non-Stretch (Woven Cotton/Silk)' ||
    /non-stretch|woven|cotton|linen|rayon|silk/i.test(rawFab)
  ) {
    validFabric = 'Non-Stretch (Woven Cotton/Silk)';
  }

  const rawUnit =
    typeof parsed.detectedUnit === 'string'
      ? parsed.detectedUnit.toLowerCase()
      : 'in';
  const detectedUnit: MeasurementUnit = rawUnit === 'cm' ? 'cm' : 'in';

  const rawSizes = Array.isArray(parsed.availableSizes)
    ? parsed.availableSizes
    : [];
  const availableSizes = Array.from(
    new Set(
      rawSizes
        .map((s) => (typeof s === 'string' ? normalizeSizeToken(s) : null))
        .filter((s): s is SizeCode => s !== null)
    )
  );

  const rawRows = Array.isArray(parsed.sizeChartRows)
    ? (parsed.sizeChartRows as Array<{
        size: string;
        bust: number;
        waist?: number;
        hips?: number;
      }>)
    : [];

  return {
    productName:
      typeof parsed.productName === 'string' && parsed.productName.trim()
        ? parsed.productName.trim()
        : undefined,
    category: validCategory,
    fabricStretch: validFabric,
    detectedUnit,
    availableSizes,
    sizeChartRows: rawRows,
    groundingSources,
  };
}

function convertAndNormalizeRows(
  rawRows: Array<{ size: string; bust: number; waist?: number; hips?: number }>,
  unit: MeasurementUnit,
  autoDetectInches: boolean
): { rows: ExtractedChartRow[]; finalUnit: MeasurementUnit } {
  const validRaw = rawRows
    .map((r) => ({
      size: normalizeSizeToken(String(r.size || '')),
      bust: Number(r.bust),
      waist:
        r.waist !== undefined && r.waist !== null ? Number(r.waist) : undefined,
      hips:
        r.hips !== undefined && r.hips !== null ? Number(r.hips) : undefined,
    }))
    .filter(
      (
        r
      ): r is {
        size: SizeCode;
        bust: number;
        waist: number | undefined;
        hips: number | undefined;
      } => r.size !== null && Number.isFinite(r.bust) && r.bust > 15
    );

  const hasUnder60 = validRaw.some(
    (r) =>
      r.bust < 60 ||
      (r.waist !== undefined && r.waist < 60) ||
      (r.hips !== undefined && r.hips < 60)
  );

  const finalUnit: MeasurementUnit =
    unit === 'in' || (autoDetectInches && hasUnder60) ? 'in' : 'cm';

  const mult = finalUnit === 'in' ? 2.54 : 1;

  const rows: ExtractedChartRow[] = validRaw.map((r) => {
    const bustCm = Number((r.bust * mult).toFixed(1));
    const waistCm =
      r.waist !== undefined && Number.isFinite(r.waist) && r.waist > 12
        ? Number((r.waist * mult).toFixed(1))
        : Number((bustCm - 10).toFixed(1));
    const hipsCm =
      r.hips !== undefined && Number.isFinite(r.hips) && r.hips > 15
        ? Number((r.hips * mult).toFixed(1))
        : Number((bustCm + 7).toFixed(1));

    return {
      size: r.size,
      available: true,
      bust: bustCm,
      waist: waistCm,
      hips: hipsCm,
    };
  });

  return { rows, finalUnit };
}

async function parseWithGeminiSearchOrMultimodal(params: {
  url?: string;
  pastedText?: string;
  imageBase64?: string;
  imageMimeType?: string;
  unitHint?: 'auto' | 'in' | 'cm';
}): Promise<ParsedGeminiPayload> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable Gemini size chart extraction.'
    );
  }

  const useSearch = Boolean(params.url && !params.imageBase64 && !params.pastedText);

  const baseInstructions = `You are a technical apparel specification parser.
Extract garment metadata and official size chart measurements from the provided inputs.
Rules:
1. Extract "productName" (exact product title from the listing).
2. Classify "category" strictly as one of: "Tops / T-shirts", "Kurtis", or "Kurtas".
3. Classify "fabricStretch" strictly as one of: "High Stretch (Knit/Spandex)", "Low Stretch", or "Non-Stretch (Woven Cotton/Silk)".
4. Determine "detectedUnit": "in" (inches) or "cm" (centimeters). Indian retail charts (Amazon.in, Myntra, Ajio) with chest/bust numbers around 28-54 are in inches ("in"). User hint: ${params.unitHint || 'auto'}.
5. Extract "availableSizes": ONLY the exact sizes listed/offered for this garment from [XXXS, XXS, XS, S, M, L, XL, XXL, XXXL] (map 2XL->XXL, 3XL->XXXL). Do NOT invent sizes that are not listed.
6. Extract "sizeChartRows": array of { "size", "bust", "waist", "hips" } with raw numeric measurements in detectedUnit (do not convert units yourself). If the garment's own product chart only lists Bust & Hips (common for straight kurtas) or omits Waist/Hips, use Google Search to look up that brand's official Indian women's size guide for those sizes so all 3 regions (Bust, Waist, and Hips) are accurately populated.`;

  const parts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [];

  if (params.imageBase64 && params.imageMimeType) {
    parts.push({
      inlineData: {
        mimeType: params.imageMimeType,
        data: params.imageBase64,
      },
    });
  }

  const contextLines: string[] = [];
  if (params.url) {
    contextLines.push(`Product URL to inspect and search: ${params.url}`);
  }
  if (params.pastedText) {
    contextLines.push(
      `User-provided product text / size chart:\n${params.pastedText.slice(0, 14000)}`
    );
  }

  if (useSearch) {
    parts.push({
      text: `${baseInstructions}\n\nUse both URL Context and Google Search to inspect this exact product URL (resolving short links like amzn.in/d/... or full Amazon.in / Myntra / Ajio product pages), identify its exact product title, brand, garment category, fabric stretch, offered sizes, and the brand's exact Bust, Waist, and Hips size chart measurements. If the listing only shows Bust & Hips, look up that brand's official Indian women's size guide for those sizes so all 3 measurements are populated.\n\nReturn ONLY a valid JSON object matching:\n{\n  "productName": string,\n  "category": "Tops / T-shirts" | "Kurtis" | "Kurtas",\n  "fabricStretch": "High Stretch (Knit/Spandex)" | "Low Stretch" | "Non-Stretch (Woven Cotton/Silk)",\n  "detectedUnit": "in" | "cm",\n  "availableSizes": string[],\n  "sizeChartRows": [{ "size": string, "bust": number, "waist": number, "hips": number }]\n}\n\n${contextLines.join('\n\n')}`,
    });

    let response;
    try {
      response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          tools: [{ googleSearch: {} }, { urlContext: {} }],
        },
      });
    } catch (combinedErr) {
      const errText =
        combinedErr instanceof Error ? combinedErr.message : String(combinedErr);
      if (errText.includes('429') || errText.includes('RESOURCE_EXHAUSTED')) {
        response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts },
          config: {
            tools: [{ urlContext: {} }],
          },
        });
      } else {
        throw combinedErr;
      }
    }

    const chunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const groundingSources: GroundingSource[] = chunks
      .map((c) => c.web)
      .filter((w): w is { uri: string; title: string } =>
        Boolean(w?.uri && w?.title)
      )
      .slice(0, 5);

    const text = (response.text ?? '{}').trim();
    try {
      const parsed = extractJsonFromModelText(text);
      return normalizeGeminiJsonObject(parsed, groundingSources);
    } catch {
      return {
        detectedUnit: 'in',
        availableSizes: [],
        sizeChartRows: [],
        groundingSources,
      };
    }
  }

  // Multimodal image or pasted text extraction with strict JSON schema
  parts.push({
    text:
      contextLines.length > 0
        ? `${baseInstructions}\n\n${contextLines.join('\n\n')}`
        : `${baseInstructions}\n\nRead the size chart table from the uploaded screenshot image accurately.`,
  });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          productName: { type: Type.STRING },
          category: { type: Type.STRING },
          fabricStretch: { type: Type.STRING },
          detectedUnit: { type: Type.STRING },
          availableSizes: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          sizeChartRows: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                size: { type: Type.STRING },
                bust: { type: Type.NUMBER },
                waist: { type: Type.NUMBER },
                hips: { type: Type.NUMBER },
              },
              required: ['size', 'bust'],
            },
          },
        },
        required: ['detectedUnit', 'availableSizes', 'sizeChartRows'],
      },
    },
  });

  const jsonStr = (response.text ?? '{}').trim();
  const parsed = JSON.parse(jsonStr) as Record<string, unknown>;
  return normalizeGeminiJsonObject(parsed, []);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.post('/api/extract-garment', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    const pastedText =
      typeof req.body?.pastedText === 'string'
        ? req.body.pastedText.trim()
        : '';
    const imageBase64 =
      typeof req.body?.imageBase64 === 'string'
        ? req.body.imageBase64.trim()
        : '';
    const imageMimeType =
      typeof req.body?.imageMimeType === 'string'
        ? req.body.imageMimeType.trim()
        : '';
    const unitHint =
      req.body?.unitHint === 'in' || req.body?.unitHint === 'cm'
        ? req.body.unitHint
        : 'auto';
    const autoDetectInches = req.body?.autoDetectInches !== false;

    const allowedImageMimes = new Set([
      'image/png',
      'image/jpeg',
      'image/webp',
    ]);

    if (imageBase64 && !allowedImageMimes.has(imageMimeType)) {
      res.status(400).json({
        status: 'error',
        marketplace: 'Invalid Upload',
        message: 'Screenshot must be PNG, JPEG, or WebP.',
      });
      return;
    }

    let parsedUrl: URL | null = null;
    if (rawUrl) {
      if (rawUrl.length > 2048) {
        res.status(400).json({
          status: 'error',
          marketplace: 'Invalid URL',
          message: 'Product URL is too long.',
        });
        return;
      }
      try {
        parsedUrl = new URL(
          rawUrl.startsWith('http://') || rawUrl.startsWith('https://')
            ? rawUrl
            : `https://${rawUrl}`
        );
        if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
          throw new Error('Only http/https URLs are supported.');
        }
      } catch {
        res.status(400).json({
          status: 'error',
          marketplace: 'Invalid URL',
          message:
            'Please enter a valid http/https product URL, or paste size chart text / upload a screenshot.',
        });
        return;
      }
    }

    const marketplace = parsedUrl
      ? parsedUrl.hostname.replace(/^www\./, '')
      : imageBase64
        ? 'Screenshot · Gemini Vision'
        : 'Size Chart Text · Gemini';

    if (!parsedUrl && !pastedText && !imageBase64) {
      res.status(400).json({
        status: 'error',
        marketplace: 'Missing Input',
        message:
          'Provide a product URL, paste size chart text, or upload a size chart screenshot.',
      });
      return;
    }

    const isShortUrl = Boolean(parsedUrl && isShortenedProductUrl(parsedUrl));
    const shortLinkTip =
      'Short share link detected! Upload a screenshot of the size chart (or paste the size table text) below so Gemini can read the exact inches/cm.';

    const slugDefaults = parsedUrl
      ? inferDefaultsFromUrlSlug(parsedUrl.toString())
      : {
          category: 'Tops / T-shirts' as GarmentCategory,
          fabricStretch: 'High Stretch (Knit/Spandex)' as FabricStretchType,
        };

    try {
      const aiResult = await parseWithGeminiSearchOrMultimodal({
        url: parsedUrl?.toString(),
        pastedText: pastedText || undefined,
        imageBase64: imageBase64 || undefined,
        imageMimeType: imageMimeType || undefined,
        unitHint,
      });

      const preferredUnit: MeasurementUnit =
        unitHint === 'cm'
          ? 'cm'
          : unitHint === 'in'
            ? 'in'
            : aiResult.detectedUnit;

      const { rows, finalUnit } = convertAndNormalizeRows(
        aiResult.sizeChartRows,
        preferredUnit,
        autoDetectInches
      );

      if (rows.length === 0) {
        res.json({
          status: isShortUrl ? 'short-link' : 'partial',
          sourceUrl: parsedUrl?.toString(),
          marketplace,
          productName: aiResult.productName || slugDefaults.productName,
          category: aiResult.category || slugDefaults.category,
          fabricStretch: aiResult.fabricStretch || slugDefaults.fabricStretch,
          detectedUnit: finalUnit,
          availableSizes: aiResult.availableSizes,
          groundingSources: aiResult.groundingSources,
          usedGemini: true,
          message:
            imageBase64 || pastedText
              ? 'Gemini read the input, but could not find numeric Bust/Waist/Hip rows. Ensure the size labels and chest/bust numbers are clearly visible.'
              : isShortUrl
                ? shortLinkTip
                : aiResult.productName
                  ? `Identified "${aiResult.productName}", though numeric size chart rows were not returned for this page. You can select a billing-enabled key in Settings > Secrets for Google Search grounding or enter dimensions manually below.`
                  : 'Numeric size chart rows could not be read from this URL automatically. Enter dimensions manually or upload a size chart screenshot below.',
        });
        return;
      }

      const availableSet = new Set<SizeCode>(
        aiResult.availableSizes.length > 0
          ? aiResult.availableSizes
          : rows.map((r) => r.size)
      );

      const alignedRows: ExtractedChartRow[] = rows.map((r) => ({
        ...r,
        available: availableSet.has(r.size),
      }));

      res.json({
        status: 'verified',
        sourceUrl: parsedUrl?.toString(),
        marketplace,
        productName: aiResult.productName || slugDefaults.productName,
        category: aiResult.category || slugDefaults.category,
        fabricStretch: aiResult.fabricStretch || slugDefaults.fabricStretch,
        detectedUnit: finalUnit,
        availableSizes: alignedRows.filter((r) => r.available).map((r) => r.size),
        extractedChart: alignedRows,
        groundingSources: aiResult.groundingSources,
        usedGemini: true,
        message: `Gemini extracted ${alignedRows.length} sizes (${alignedRows.map((r) => r.size).join(', ')}) in ${finalUnit === 'in' ? 'Inches (converted × 2.54 to cm)' : 'Centimeters'}.`,
      });
    } catch (err) {
      if (isShortUrl && !pastedText && !imageBase64) {
        res.json({
          status: 'short-link',
          sourceUrl: parsedUrl?.toString(),
          marketplace,
          usedGemini: false,
          message: shortLinkTip,
        });
        return;
      }

      const rawMsg =
        err instanceof Error
          ? err.message
          : 'Gemini extraction encountered an error.';
      let cleanMsg = rawMsg;
      if (rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')) {
        cleanMsg =
          'Gemini Google Search quota limit reached on the current API key. Select a billing-enabled key in Settings > Secrets to expand Search grounding quota, or upload a size chart screenshot / paste the size table text below.';
      } else if (
        rawMsg.includes('403') ||
        rawMsg.includes('PERMISSION_DENIED') ||
        rawMsg.includes('API_KEY_INVALID')
      ) {
        cleanMsg =
          'Gemini API key permission error. Please check your GEMINI_API_KEY in Settings > Secrets.';
      } else if (rawMsg.trim().startsWith('{')) {
        try {
          const parsedErr = JSON.parse(rawMsg) as {
            error?: { message?: string };
          };
          if (parsedErr.error?.message) {
            cleanMsg = parsedErr.error.message;
          }
        } catch {
          // Keep rawMsg if not valid JSON
        }
      }
      res.status(502).json({
        status: 'error',
        marketplace,
        message: cleanMsg,
      });
    }
  });

  app.post('/api/faq-chat', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to chat with the Fitfolio assistant.',
      });
      return;
    }

    const rawMessages = Array.isArray(req.body?.messages)
      ? (req.body.messages as Array<{ role?: unknown; text?: unknown }>)
      : [];

    const sanitized = rawMessages
      .filter(
        (m): m is { role: 'user' | 'assistant'; text: string } =>
          (m?.role === 'user' || m?.role === 'assistant') &&
          typeof m?.text === 'string' &&
          m.text.trim().length > 0
      )
      .slice(-24)
      .map((m) => ({
        role: m.role,
        text: m.text.trim().slice(0, 2000),
      }));

    if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
      res.status(400).json({
        error: 'Please enter a valid question for the Fitfolio FAQ assistant.',
      });
      return;
    }

    const ctx =
      req.body?.context && typeof req.body.context === 'object'
        ? (req.body.context as Record<string, unknown>)
        : null;

    const liveContextSummary = ctx
      ? `\n\nUSER'S LIVE FITFOLIO WORKSPACE SNAPSHOT (reference these exact figures naturally whenever relevant to their question):\n${JSON.stringify(ctx, null, 2).slice(0, 3500)}`
      : '';

    const systemInstruction = `You are the Fitfolio Sizing & Fit Concierge inside Fitfolio — a Personalised Clothing Fit Analysis System.

STRICT ANTI-REPETITION & CONVERSATIONAL REASONING RULES (HIGHEST PRIORITY):
- NEVER repeat the exact same response or template twice across turns. Inspect the full conversation history carefully so you know what you have already explained.
- NEVER match fixed canned responses to single keywords. Understand the user's actual intent, nuance, and follow-up context (e.g., "what about Myntra?", "why?", "what if it's in inches?", "compare with size M"), and respond conversationally and specifically to what they just asked.
- When answering a follow-up question, build directly on your previous turn rather than re-summarizing basics you already covered. Vary your phrasing, structure, and examples naturally.

STRICT DOMAIN SCOPE GUARDRAIL:
- Keep answers strictly scoped to Fitfolio, clothing fit, women's Tops / T-shirts, Kurtis, Kurtas, body measurements (Bust, Waist, Hips), cm/inches conversion, fit preference sliders, finding/screenshotting/extracting size charts, regional ease math, wearability rules, Ordinal Logistic Regression fit probabilities, tailoring & alteration advice, the Ease Simulator, and interpreting the user's Fitfolio workspace results.
- If the user asks ANYTHING unrelated to Fitfolio or unsupported categories (such as bottom wear, jeans, trousers, skirts, shoes/footwear, coding, sports, weather, cooking, trivia, etc.), politely decline and redirect to Fitfolio's supported scope (e.g., women's T-shirts, Kurtis, Kurtas, body measurements, ease calculations, and how Fitfolio works). Even when declining repeated off-topic prompts, vary your wording naturally instead of repeating a canned line verbatim.

WHERE TO FIND THE SIZE CHART TO TAKE A SCREENSHOT (EXACT STEPS):
Whenever a user asks where to locate, find, or screenshot a size chart on shopping sites, give clear step-by-step instructions tailored to what they asked:
- On Amazon.in: Open the product page → scroll right below the price and color options → tap the blue "Size Chart" link right next to the size buttons (S, M, L, XL) → take a screenshot of the popup table showing Bust, Waist, and Hips.
- On Myntra / Ajio: Open the product page → look right above the size circles (XS–XXL) on the right side → tap "Size Chart >" → switch to the "Garment Measurement" tab (not "Body Measurement"!) and take a screenshot.
- Helpful Tip: Remind the user that whether the screenshot is in inches or cm, uploading (or pasting with Ctrl+V / Cmd+V) into Fitfolio's Step 02 (Garment Input) automatically converts inches to centimeters (× 2.54).

FITFOLIO SYSTEM FACTS & FORMULAS:
1. Step 01 — Body Profile:
   - Users enter Bust, Waist, and Hips using the [ cm | in ] toggle. Switching units converts values automatically (cm = inches × 2.54, inches = cm / 2.54). Measurements are always stored canonically in cm.
   - Accurate measuring: Use a soft tape parallel to the floor while breathing naturally — Bust around the fullest part of the chest/shoulder blades; Waist at the narrowest natural crease above the navel; Hips at the widest seat/hip line with feet together.
   - Body Profile Fit Preference Slider (Baseline, 0–100) maps to a Desirable Target Ease Zone:
     * 0 = Hugging (0–4 cm)
     * 33 = Fitted (4–10 cm)
     * 66 = Relaxed (10–18 cm)
     * 100 = Loose (18–28 cm)

2. Step 02 — Garment Input, Garment Fit Preference & Crosscheck:
   - Has a second Garment-Specific Fit Preference Slider (0 Hugging to 100 Loose) so a user can prefer Hugging kurtas and Loose/oversized tops independently. When set, the Fit Report prioritizes Garment Input over the Body Profile baseline.
   - Supports Amazon.in, Myntra, Ajio, and other product URLs, plus uploading a size chart screenshot, pasting a screenshot from the clipboard (Ctrl+V / Cmd+V), or manual entry across XXXS-XXXL.
   - Auto-Inches Detection converts chart values under 60 from inches to cm (× 2.54).
   - After extraction, users crosscheck product title, category (Tops / T-shirts, Kurtis, Kurtas), fabric stretch, available sizes, and table values before clicking "Proceed to Fit Report".

3. Step 03 — Fit Report, Ease Math & Tailoring Advisor:
   - Regional Ease = Garment Measurement − Body Measurement (in cm) for Bust, Waist, and Hips.
   - Wearability thresholds:
     * Kurtis & Kurtas (woven): require ≥ 0.0 cm ease. Negative ease triggers a Size Mismatch alert.
     * Tops / T-shirts (knit stretch): allow negative ease down to -5.0 cm; below -5.0 cm is Too Tight / Unwearable.
   - Ordinal Logistic Regression computes probabilities across Hugging, Fitted, Relaxed, and Loose from Bust, Waist, and Hips ease.
   - Tailoring & Alteration Advisor rules:
     * Between -3.5 and -0.1 cm on Kurtis/Kurtas -> "Slightly Tight, Tailor-Fixable" (~3 cm inner side-seam margin can be let out).
     * Between -5.0 and -0.1 cm on Tops/T-shirts -> "Stretch Fit" (relies on knit stretch; overlock seams have 0 cm allowance).
     * Below -3.5 cm (Kurtis/Kurtas) or -5.0 cm (Tops/T-shirts) -> "Beyond Seam Allowance" (size up).
     * Excess ease above Target Max -> evaluates postTailorEase = currentEase - 7 (standard 6–8 cm side-seam/dart take-in). If postTailorEase falls inside or at/below target max -> "Fair Alteration". If still above target max -> "Major Alteration Needed".
     * Multi-Region Grade Conflict: If the next smaller available size would drop Bust or Hips below wearable ease (< 0 cm woven, < -5 cm knit), Fitfolio advises buying this size and applying the Fair Alteration.

4. Step 04 — Ease Simulator:
   - Interactive sensitivity lab where dragging regional ease sliders updates ordinal logits and the 2D technical SVG silhouette live.

STYLE:
- Warm, articulate, concise (typically 2–6 sentences or crisp bullet points tailored to the user's exact question). Never reveal internal file names, API keys, or implementation internals.${liveContextSummary}`;

    try {
      const chatHistory = sanitized.map((m) => ({
        role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
        parts: [{ text: m.text }],
      }));

      const isRecoverableModelError = (e: unknown): boolean => {
        const msg = e instanceof Error ? e.message : String(e);
        return (
          msg.includes('404') ||
          msg.includes('NOT_FOUND') ||
          msg.includes('429') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('503') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('high demand') ||
          msg.includes('500') ||
          msg.includes('timeout')
        );
      };

      const withTimeout = <T,>(promise: Promise<T>, ms: number): Promise<T> =>
        new Promise<T>((resolve, reject) => {
          const timer = setTimeout(
            () => reject(new Error('503 UNAVAILABLE timeout')),
            ms
          );
          promise
            .then((val) => {
              clearTimeout(timer);
              resolve(val);
            })
            .catch((err) => {
              clearTimeout(timer);
              reject(err);
            });
        });

      const modelCandidates: Array<{
        model: string;
        useLowThinking: boolean;
        timeoutMs: number;
      }> = [
        { model: 'gemini-2.5-flash', useLowThinking: false, timeoutMs: 10000 },
        { model: 'gemini-3.1-flash-lite', useLowThinking: false, timeoutMs: 12000 },
        { model: 'gemini-4-hydrogen', useLowThinking: true, timeoutMs: 12000 },
      ];

      let response = null;
      let lastError: unknown = null;

      for (const candidate of modelCandidates) {
        try {
          response = await withTimeout(
            ai.models.generateContent({
              model: candidate.model,
              contents: chatHistory,
              config: {
                systemInstruction,
                ...(candidate.useLowThinking
                  ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                  : {}),
              },
            }),
            candidate.timeoutMs
          );
          if ((response.text ?? '').trim()) {
            break;
          }
        } catch (err) {
          lastError = err;
          if (!isRecoverableModelError(err)) {
            throw err;
          }
        }
      }

      if (!response) {
        throw lastError ?? new Error('Unable to reach Gemini FAQ assistant.');
      }

      const reply = (response.text ?? '').trim();
      if (!reply) {
        res.status(502).json({
          error: 'The assistant returned an empty reply. Please try rephrasing your question.',
        });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const rawMsg =
        err instanceof Error ? err.message : 'Unable to reach Fitfolio FAQ assistant.';
      let cleanMsg = rawMsg;
      if (rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')) {
        cleanMsg =
          'Rate limit reached on the current API key. Wait a moment and try again, or select a billing-enabled key in Settings > Secrets.';
      } else if (
        rawMsg.includes('403') ||
        rawMsg.includes('PERMISSION_DENIED') ||
        rawMsg.includes('API_KEY_INVALID')
      ) {
        cleanMsg =
          'Gemini API key permission error. Please check your GEMINI_API_KEY in Settings > Secrets.';
      } else if (
        rawMsg.includes('503') ||
        rawMsg.includes('UNAVAILABLE') ||
        rawMsg.includes('high demand')
      ) {
        cleanMsg =
          'The AI help service is experiencing temporary high demand. Please tap Retry in a moment, or browse the Common FAQs tab.';
      } else if (rawMsg.trim().startsWith('{')) {
        try {
          const parsedErr = JSON.parse(rawMsg) as {
            error?: { message?: string };
          };
          if (parsedErr.error?.message) {
            cleanMsg = parsedErr.error.message;
          }
        } catch {
          // Keep rawMsg if not valid JSON
        }
      }
      res.status(502).json({ error: cleanMsg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Fitfolio server running at http://0.0.0.0:${port}`);
  });
}

startServer();
