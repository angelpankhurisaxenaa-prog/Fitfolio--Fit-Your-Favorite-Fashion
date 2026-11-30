import {
  BodyMeasurements,
  CategoryModelParams,
  EaseBand,
  FULL_SIZE_SPECTRUM,
  FabricStretchType,
  FitLevel,
  FitPreferenceBlend,
  FitProbabilities,
  GarmentCategory,
  GarmentSpec,
  MeasurementUnit,
  RegionalEase,
  RegionAdvisory,
  RegressionResult,
  SizeChartRow,
  SizeCode,
  SizeComparisonResult,
  TailoringAdvisorResult,
  TailoringGradeConflict,
  TailoringRegionFinding,
  WearabilityStatus,
  WearabilityViolation,
} from '../types/fit';

export const FIT_LEVELS: FitLevel[] = ['Hugging', 'Fitted', 'Relaxed', 'Loose'];

export const FIT_ANCHORS: Array<{ level: FitLevel; score: number }> = [
  { level: 'Hugging', score: 0 },
  { level: 'Fitted', score: 33 },
  { level: 'Relaxed', score: 66 },
  { level: 'Loose', score: 100 },
];

export const GARMENT_CATEGORIES: GarmentCategory[] = [
  'Tops / T-shirts',
  'Kurtis',
  'Kurtas',
];

export const FABRIC_STRETCH_TYPES: FabricStretchType[] = [
  'High Stretch (Knit/Spandex)',
  'Low Stretch',
  'Non-Stretch (Woven Cotton/Silk)',
];

export const INCH_TO_CM = 2.54;

export function inchesToCm(inches: number): number {
  return Number((inches * INCH_TO_CM).toFixed(1));
}

export function cmToInches(cm: number): number {
  return Number((cm / INCH_TO_CM).toFixed(1));
}

export const CATEGORY_MODEL_PARAMS: Record<GarmentCategory, CategoryModelParams> = {
  'Tops / T-shirts': {
    category: 'Tops / T-shirts',
    bBust: 0.2947,
    bWaist: 0.1787,
    bHips: 0.1187,
    cut1: 2.9656,
    cut2: 2.9656 + Math.exp(1.4199),
    cut3: 2.9656 + Math.exp(1.4199) + Math.exp(1.5569),
    minEaseCm: -5.0,
  },
  Kurtis: {
    category: 'Kurtis',
    bBust: 0.3258,
    bWaist: 0.1585,
    bHips: 0.0961,
    cut1: 2.6999,
    cut2: 2.6999 + Math.exp(1.4363),
    cut3: 2.6999 + Math.exp(1.4363) + Math.exp(1.5076),
    minEaseCm: 0.0,
  },
  Kurtas: {
    category: 'Kurtas',
    bBust: 0.3998,
    bWaist: 0.1043,
    bHips: 0.0602,
    cut1: 2.6764,
    cut2: 2.6764 + Math.exp(1.0617),
    cut3: 2.6764 + Math.exp(1.0617) + Math.exp(1.6132),
    minEaseCm: 0.0,
  },
};

export interface BodyPreset {
  name: string;
  description: string;
  measurements: BodyMeasurements;
}

export const BODY_PRESETS: BodyPreset[] = [
  {
    name: 'Petite',
    description: 'Compact upper frame with narrower shoulder-to-hip proportion',
    measurements: { bust: 82, waist: 64, hips: 88 },
  },
  {
    name: 'Average',
    description: 'Balanced baseline proportions (standard sample block)',
    measurements: { bust: 90, waist: 74, hips: 98 },
  },
  {
    name: 'Curvy',
    description: 'Fuller bust and hip curve with defined waist drop',
    measurements: { bust: 104, waist: 84, hips: 112 },
  },
];

function buildFullChartFromInches(
  rowsInInches: Partial<Record<SizeCode, { bust: number; waist: number; hips: number }>>,
  availableSet: Set<SizeCode>,
  category: GarmentCategory
): SizeChartRow[] {
  // Realistic baseline progression in inches across XXXS -> XXXL
  const fallbackInches: Record<GarmentCategory, Record<SizeCode, { bust: number; waist: number; hips: number }>> = {
    'Tops / T-shirts': {
      XXXS: { bust: 28.0, waist: 22.5, hips: 31.0 },
      XXS: { bust: 30.0, waist: 24.5, hips: 33.0 },
      XS: { bust: 32.0, waist: 26.5, hips: 35.0 },
      S: { bust: 34.0, waist: 28.5, hips: 37.0 },
      M: { bust: 36.0, waist: 30.5, hips: 39.0 },
      L: { bust: 38.0, waist: 32.5, hips: 41.0 },
      XL: { bust: 40.5, waist: 35.0, hips: 43.5 },
      XXL: { bust: 43.0, waist: 37.5, hips: 46.0 },
      XXXL: { bust: 46.0, waist: 40.5, hips: 49.0 },
    },
    Kurtis: {
      XXXS: { bust: 30.0, waist: 26.0, hips: 33.0 },
      XXS: { bust: 32.0, waist: 28.0, hips: 35.0 },
      XS: { bust: 34.0, waist: 30.0, hips: 37.0 },
      S: { bust: 36.0, waist: 32.0, hips: 39.0 },
      M: { bust: 38.5, waist: 34.5, hips: 41.5 },
      L: { bust: 41.0, waist: 37.0, hips: 44.0 },
      XL: { bust: 43.5, waist: 39.5, hips: 46.5 },
      XXL: { bust: 46.0, waist: 42.0, hips: 49.0 },
      XXXL: { bust: 49.0, waist: 45.0, hips: 52.0 },
    },
    Kurtas: {
      XXXS: { bust: 31.0, waist: 27.0, hips: 34.0 },
      XXS: { bust: 33.0, waist: 29.0, hips: 36.0 },
      XS: { bust: 35.0, waist: 31.0, hips: 38.0 },
      S: { bust: 37.0, waist: 33.0, hips: 40.0 },
      M: { bust: 39.0, waist: 35.0, hips: 42.0 },
      L: { bust: 41.5, waist: 37.5, hips: 44.5 },
      XL: { bust: 44.0, waist: 40.0, hips: 47.0 },
      XXL: { bust: 46.5, waist: 42.5, hips: 49.5 },
      XXXL: { bust: 49.0, waist: 45.0, hips: 52.0 },
    },
  };

  return FULL_SIZE_SPECTRUM.map((size) => {
    const src = rowsInInches[size] || fallbackInches[category][size];
    return {
      size,
      available: availableSet.has(size),
      bust: inchesToCm(src.bust),
      waist: inchesToCm(src.waist),
      hips: inchesToCm(src.hips),
    };
  });
}

export const DEFAULT_CHARTS_BY_CATEGORY: Record<GarmentCategory, SizeChartRow[]> = {
  'Tops / T-shirts': buildFullChartFromInches(
    {},
    new Set<SizeCode>(['XS', 'S', 'M', 'L', 'XL']),
    'Tops / T-shirts'
  ),
  Kurtis: buildFullChartFromInches(
    {},
    new Set<SizeCode>(['XS', 'S', 'M', 'L', 'XL', 'XXL']),
    'Kurtis'
  ),
  Kurtas: buildFullChartFromInches(
    {},
    new Set<SizeCode>(['S', 'M', 'L', 'XL', 'XXL', 'XXXL']),
    'Kurtas'
  ),
};

export const DEMO_PRODUCTS: GarmentSpec[] = (() => {
  const teeAvailable = new Set<SizeCode>(['XXXS', 'XXS', 'XS', 'S', 'M', 'L']);
  const teeChart = buildFullChartFromInches(
    {
      XXXS: { bust: 28.0, waist: 22.5, hips: 31.0 },
      XXS: { bust: 30.0, waist: 24.5, hips: 33.0 },
      XS: { bust: 32.0, waist: 26.5, hips: 35.0 },
      S: { bust: 34.0, waist: 28.5, hips: 37.0 },
      M: { bust: 36.0, waist: 30.5, hips: 39.0 },
      L: { bust: 38.0, waist: 32.5, hips: 41.0 },
    },
    teeAvailable,
    'Tops / T-shirts'
  );
  const teeM = teeChart.find((r) => r.size === 'M')!;

  const kurtiAvailable = new Set<SizeCode>(['XS', 'S', 'M', 'L', 'XL', 'XXL']);
  const kurtiChart = buildFullChartFromInches(
    {
      XS: { bust: 34.0, waist: 30.0, hips: 37.0 },
      S: { bust: 36.0, waist: 32.0, hips: 39.0 },
      M: { bust: 38.5, waist: 34.5, hips: 41.5 },
      L: { bust: 41.0, waist: 37.0, hips: 44.0 },
      XL: { bust: 43.5, waist: 39.5, hips: 46.5 },
      XXL: { bust: 46.0, waist: 42.0, hips: 49.0 },
    },
    kurtiAvailable,
    'Kurtis'
  );
  const kurtiM = kurtiChart.find((r) => r.size === 'M')!;

  const kurtaAvailable = new Set<SizeCode>(['S', 'M', 'L', 'XL', 'XXL', 'XXXL']);
  const kurtaChart = buildFullChartFromInches(
    {
      S: { bust: 37.0, waist: 33.0, hips: 40.0 },
      M: { bust: 39.0, waist: 35.0, hips: 42.0 },
      L: { bust: 41.5, waist: 37.5, hips: 44.5 },
      XL: { bust: 44.0, waist: 40.0, hips: 47.0 },
      XXL: { bust: 46.5, waist: 42.5, hips: 49.5 },
      XXXL: { bust: 49.0, waist: 45.0, hips: 52.0 },
    },
    kurtaAvailable,
    'Kurtas'
  );
  const kurtaM = kurtaChart.find((r) => r.size === 'M')!;

  return [
    {
      id: 'amazon-ribbed-tee',
      productName: "Amazon.in: Women's Ribbed Knit T-Shirt",
      marketplace: 'Amazon India Demo (Inches)',
      sourceUrl: 'https://www.amazon.in/dp/B09RIBTEE1/womens-ribbed-knit-tshirt',
      category: 'Tops / T-shirts',
      fabricStretch: 'High Stretch (Knit/Spandex)',
      displayUnit: 'in',
      autoDetectInches: true,
      selectedSize: 'M',
      provenance: 'sample-preset',
      provenanceNote:
        'Loaded Amazon.in Indian size chart in Inches (available in XXXS, XXS, XS, S, M, L), automatically converted × 2.54 to cm for fit modeling.',
      measurements: { bust: teeM.bust, waist: teeM.waist, hips: teeM.hips },
      sizeChart: teeChart,
    },
    {
      id: 'amazon-printed-kurti',
      productName: 'Amazon.in: Straight Cotton Printed Kurti',
      marketplace: 'Amazon India Demo (Inches)',
      sourceUrl: 'https://www.amazon.in/dp/B08KURTI22/straight-cotton-printed-kurti',
      category: 'Kurtis',
      fabricStretch: 'Non-Stretch (Woven Cotton/Silk)',
      displayUnit: 'in',
      autoDetectInches: true,
      selectedSize: 'M',
      provenance: 'sample-preset',
      provenanceNote:
        'Loaded Amazon.in Indian size chart in Inches (available in XS, S, M, L, XL, XXL), automatically converted × 2.54 to cm for fit modeling.',
      measurements: { bust: kurtiM.bust, waist: kurtiM.waist, hips: kurtiM.hips },
      sizeChart: kurtiChart,
    },
    {
      id: 'amazon-anouk-kurta',
      productName: 'Amazon.in: Anouk Rayon Straight Kurta',
      marketplace: 'Amazon India Demo (Inches)',
      sourceUrl: 'https://www.amazon.in/dp/B07KURTA33/anouk-rayon-straight-kurta',
      category: 'Kurtas',
      fabricStretch: 'Non-Stretch (Woven Cotton/Silk)',
      displayUnit: 'in',
      autoDetectInches: true,
      selectedSize: 'M',
      provenance: 'sample-preset',
      provenanceNote:
        'Loaded Amazon.in Indian size chart in Inches (available in S, M, L, XL, XXL, XXXL), automatically converted × 2.54 to cm for fit modeling.',
      measurements: { bust: kurtaM.bust, waist: kurtaM.waist, hips: kurtaM.hips },
      sizeChart: kurtaChart,
    },
  ];
})();

export function normalizeExtractedChartToFullSpectrum(
  extractedRows: Array<{
    size: string;
    available?: boolean;
    bust: number;
    waist: number;
    hips: number;
  }>,
  category: GarmentCategory,
  unit: MeasurementUnit,
  autoDetectInches: boolean
): {
  chart: SizeChartRow[];
  convertedFromInches: boolean;
} {
  let convertedFromInches = unit === 'in';
  if (!convertedFromInches && autoDetectInches) {
    // If any measurement is under 60, treat the extracted/pasted chart as inches
    const hasUnder60 = extractedRows.some(
      (r) => r.bust < 60 || r.waist < 60 || r.hips < 60
    );
    if (hasUnder60) {
      convertedFromInches = true;
    }
  }

  const rowMap = new Map<
    SizeCode,
    { bust: number; waist: number; hips: number; available: boolean }
  >();

  for (const r of extractedRows) {
    const normalizedSize = r.size.trim().toUpperCase().replace('2XL', 'XXL').replace('3XL', 'XXXL') as SizeCode;
    if (!FULL_SIZE_SPECTRUM.includes(normalizedSize)) continue;

    const bustCm = convertedFromInches ? inchesToCm(r.bust) : Number(r.bust.toFixed(1));
    const waistCm = convertedFromInches ? inchesToCm(r.waist) : Number(r.waist.toFixed(1));
    const hipsCm = convertedFromInches ? inchesToCm(r.hips) : Number(r.hips.toFixed(1));

    rowMap.set(normalizedSize, {
      bust: bustCm,
      waist: waistCm,
      hips: hipsCm,
      available: r.available !== false,
    });
  }

  const fallback = DEFAULT_CHARTS_BY_CATEGORY[category];
  const chart: SizeChartRow[] = FULL_SIZE_SPECTRUM.map((size) => {
    const hit = rowMap.get(size);
    if (hit) {
      return {
        size,
        available: hit.available,
        bust: hit.bust,
        waist: hit.waist,
        hips: hit.hips,
      };
    }
    const base = fallback.find((f) => f.size === size)!;
    return {
      size,
      available: false,
      bust: base.bust,
      waist: base.waist,
      hips: base.hips,
    };
  });

  return { chart, convertedFromInches };
}

export function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

export function getFitPreferenceBlend(rawScore: number): FitPreferenceBlend {
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));
  const weights: FitProbabilities = {
    Hugging: 0,
    Fitted: 0,
    Relaxed: 0,
    Loose: 0,
  };

  if (score === 0) {
    weights.Hugging = 1;
    return { score, headline: 'Hugging', shortLabel: 'Hugging', weights };
  }
  if (score === 33) {
    weights.Fitted = 1;
    return { score, headline: 'Fitted', shortLabel: 'Fitted', weights };
  }
  if (score === 66) {
    weights.Relaxed = 1;
    return { score, headline: 'Relaxed', shortLabel: 'Relaxed', weights };
  }
  if (score === 100) {
    weights.Loose = 1;
    return { score, headline: 'Loose', shortLabel: 'Loose', weights };
  }

  if (score < 33) {
    const t = score / 33;
    const pHugging = Math.round((1 - t) * 100);
    const pFitted = 100 - pHugging;
    weights.Hugging = 1 - t;
    weights.Fitted = t;
    return {
      score,
      headline: `Between Hugging & Fitted — ${pHugging}% Hugging / ${pFitted}% Fitted`,
      shortLabel: `${pHugging}% Hugging / ${pFitted}% Fitted`,
      weights,
    };
  }

  if (score < 66) {
    const t = (score - 33) / 33;
    const pFitted = Math.round((1 - t) * 100);
    const pRelaxed = 100 - pFitted;
    weights.Fitted = 1 - t;
    weights.Relaxed = t;
    return {
      score,
      headline: `Between Fitted & Relaxed — ${pFitted}% Fitted / ${pRelaxed}% Relaxed`,
      shortLabel: `${pFitted}% Fitted / ${pRelaxed}% Relaxed`,
      weights,
    };
  }

  const t = (score - 66) / 34;
  const pRelaxed = Math.round((1 - t) * 100);
  const pLoose = 100 - pRelaxed;
  weights.Relaxed = 1 - t;
  weights.Loose = t;
  return {
    score,
    headline: `Between Relaxed & Loose — ${pRelaxed}% Relaxed / ${pLoose}% Loose`,
    shortLabel: `${pRelaxed}% Relaxed / ${pLoose}% Loose`,
    weights,
  };
}

export function computeRegionalEase(
  garment: BodyMeasurements,
  body: BodyMeasurements
): RegionalEase {
  return {
    bust: Number((garment.bust - body.bust).toFixed(1)),
    waist: Number((garment.waist - body.waist).toFixed(1)),
    hips: Number((garment.hips - body.hips).toFixed(1)),
  };
}

export function evaluateWearability(
  category: GarmentCategory,
  ease: RegionalEase
): WearabilityStatus {
  const minAllowedEase = CATEGORY_MODEL_PARAMS[category].minEaseCm;
  const regions: Array<{ name: 'Bust' | 'Waist' | 'Hips'; value: number }> = [
    { name: 'Bust', value: ease.bust },
    { name: 'Waist', value: ease.waist },
    { name: 'Hips', value: ease.hips },
  ];

  const violations: WearabilityViolation[] = [];

  for (const r of regions) {
    if (r.value < minAllowedEase) {
      if (category === 'Tops / T-shirts') {
        violations.push({
          region: r.name,
          ease: r.value,
          minAllowed: minAllowedEase,
          message: `${r.name} ease (${r.value.toFixed(1)} cm) is below -5.0 cm — Too Tight / Unwearable`,
        });
      } else {
        violations.push({
          region: r.name,
          ease: r.value,
          minAllowed: minAllowedEase,
          message: `${r.name} ease (${r.value.toFixed(1)} cm) is negative — Size Mismatch — Woven garments require >= 0 cm ease`,
        });
      }
    }
  }

  const isWearable = violations.length === 0;
  let summaryMessage = 'All regional ease values meet physical wearability constraints.';
  if (!isWearable) {
    summaryMessage =
      category === 'Tops / T-shirts'
        ? 'Too Tight / Unwearable: Knit stretch cannot recover comfortably beyond -5.0 cm ease.'
        : 'Size Mismatch — Woven garments require >= 0 cm ease across Bust, Waist, and Hips.';
  }

  return {
    isWearable,
    minAllowedEase,
    violations,
    summaryMessage,
  };
}

export function runOrdinalFitModel(
  category: GarmentCategory,
  ease: RegionalEase
): RegressionResult {
  const params = CATEGORY_MODEL_PARAMS[category];
  const eta =
    params.bBust * ease.bust +
    params.bWaist * ease.waist +
    params.bHips * ease.hips;

  const leqHugging = sigmoid(params.cut1 - eta);
  const leqFitted = sigmoid(params.cut2 - eta);
  const leqRelaxed = sigmoid(params.cut3 - eta);

  const probabilities: FitProbabilities = {
    Hugging: Math.max(0, leqHugging),
    Fitted: Math.max(0, leqFitted - leqHugging),
    Relaxed: Math.max(0, leqRelaxed - leqFitted),
    Loose: Math.max(0, 1 - leqRelaxed),
  };

  let predictedFit: FitLevel = 'Hugging';
  let highest = -1;
  for (const level of FIT_LEVELS) {
    if (probabilities[level] > highest) {
      highest = probabilities[level];
      predictedFit = level;
    }
  }

  return {
    eta,
    cumulative: {
      leqHugging,
      leqFitted,
      leqRelaxed,
    },
    probabilities,
    predictedFit,
    confidence: highest,
  };
}

export function computeExpectedFitScore(probabilities: FitProbabilities): number {
  return (
    probabilities.Hugging * 0 +
    probabilities.Fitted * 33 +
    probabilities.Relaxed * 66 +
    probabilities.Loose * 100
  );
}

export function scoreFitAgainstPreference(
  probabilities: FitProbabilities,
  preferredFitScore: number,
  isWearable: boolean
): { matchScore: number; expectedFitScore: number } {
  const blend = getFitPreferenceBlend(preferredFitScore);
  const expectedFitScore = computeExpectedFitScore(probabilities);

  const overlap =
    Math.min(probabilities.Hugging, blend.weights.Hugging) +
    Math.min(probabilities.Fitted, blend.weights.Fitted) +
    Math.min(probabilities.Relaxed, blend.weights.Relaxed) +
    Math.min(probabilities.Loose, blend.weights.Loose);

  const diff = Math.abs(expectedFitScore - blend.score);
  const proximity = Math.max(0, 1 - diff / 65);

  let matchScore = Math.round((0.65 * proximity + 0.35 * overlap) * 100);
  if (!isWearable) {
    matchScore = Math.min(matchScore, 24);
  }

  return {
    matchScore: Math.max(0, Math.min(100, matchScore)),
    expectedFitScore,
  };
}

export function compareFitToPreference(
  probabilities: FitProbabilities,
  predicted: FitLevel,
  preferredFitScore: number
): {
  status: 'match' | 'tighter' | 'looser';
  matchScore: number;
  expectedFitScore: number;
  headline: string;
  guidance: string;
} {
  const blend = getFitPreferenceBlend(preferredFitScore);
  const { matchScore, expectedFitScore } = scoreFitAgainstPreference(
    probabilities,
    preferredFitScore,
    true
  );

  const delta = expectedFitScore - blend.score;

  if (Math.abs(delta) <= 9) {
    return {
      status: 'match',
      matchScore,
      expectedFitScore,
      headline: `Matches your '${blend.shortLabel}' preference (${matchScore}% match)`,
      guidance: `Predicted silhouette profile (fit index ${expectedFitScore.toFixed(0)}/100) aligns directly with your continuous preference (${blend.score}/100).`,
    };
  }

  if (delta > 9) {
    const stepText = delta > 25 ? 'Runs noticeably looser' : 'Runs looser';
    return {
      status: 'looser',
      matchScore,
      expectedFitScore,
      headline: `${stepText} than your '${blend.shortLabel}' target — consider sizing down`,
      guidance: `Expected drape sits at ${expectedFitScore.toFixed(0)}/100 (${predicted}) versus your ${blend.score}/100 preference. Sizing down brings ease closer to your target.`,
    };
  }

  const stepText = delta < -25 ? 'Runs noticeably tighter' : 'Runs tighter';
  return {
    status: 'tighter',
    matchScore,
    expectedFitScore,
    headline: `${stepText} than your '${blend.shortLabel}' target — consider sizing up`,
    guidance: `Expected drape sits at ${expectedFitScore.toFixed(0)}/100 (${predicted}) versus your ${blend.score}/100 preference. Sizing up adds comfort across tighter regions.`,
  };
}

export function evaluateSizeChart(
  body: BodyMeasurements,
  garment: GarmentSpec,
  preferredFitScore: number
): SizeComparisonResult[] {
  const results = garment.sizeChart.map((row) => {
    const measurements: BodyMeasurements = {
      bust: row.bust,
      waist: row.waist,
      hips: row.hips,
    };
    const ease = computeRegionalEase(measurements, body);
    const minEase = Math.min(ease.bust, ease.waist, ease.hips);
    const wearability = evaluateWearability(garment.category, ease);
    const regression = runOrdinalFitModel(garment.category, ease);
    const { matchScore, expectedFitScore } = scoreFitAgainstPreference(
      regression.probabilities,
      preferredFitScore,
      wearability.isWearable
    );

    return {
      size: row.size,
      available: row.available,
      measurements,
      ease,
      minEase,
      wearability,
      regression,
      matchScore,
      expectedFitScore,
      isBestMatch: false,
    };
  });

  const availableRows = results.filter((r) => r.available);
  const availableWearable = availableRows.filter((r) => r.wearability.isWearable);
  const candidates =
    availableWearable.length > 0
      ? availableWearable
      : availableRows.length > 0
        ? availableRows
        : results;

  let best = candidates[0];
  for (const candidate of candidates) {
    if (candidate.matchScore > best.matchScore) {
      best = candidate;
    } else if (
      candidate.matchScore === best.matchScore &&
      Math.abs(candidate.expectedFitScore - preferredFitScore) <
        Math.abs(best.expectedFitScore - preferredFitScore)
    ) {
      best = candidate;
    }
  }

  return results.map((r) => ({
    ...r,
    isBestMatch: best ? r.size === best.size : false,
  }));
}

export function parsePastedSizeChartText(
  rawText: string,
  unit: MeasurementUnit,
  autoDetectInches: boolean
): { rows: Array<{ size: SizeCode; bust: number; waist: number; hips: number }>; detectedUnit: MeasurementUnit } {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const rawParsed: Array<{ size: SizeCode; bust: number; waist: number; hips: number }> = [];

  for (const line of lines) {
    const sizeMatch = line.match(
      /^(XXXS|XXXL|XXS|XXL|2XL|3XL|XS|S|M|L|XL)\b/i
    );
    if (!sizeMatch) continue;
    const rawSize = sizeMatch[1]
      .toUpperCase()
      .replace('2XL', 'XXL')
      .replace('3XL', 'XXXL') as SizeCode;
    if (!FULL_SIZE_SPECTRUM.includes(rawSize)) continue;

    const rest = line.slice(sizeMatch[0].length);
    const numbers = Array.from(rest.matchAll(/(\d+(?:\.\d+)?)/g)).map((m) =>
      parseFloat(m[1])
    );

    if (numbers.length >= 3) {
      rawParsed.push({
        size: rawSize,
        bust: numbers[0],
        waist: numbers[1],
        hips: numbers[2],
      });
    }
  }

  const lowerAll = rawText.toLowerCase();
  const textSaysInches =
    lowerAll.includes('inch') || lowerAll.includes(' in ') || lowerAll.includes('"');
  const hasUnder60 = rawParsed.some(
    (r) => r.bust < 60 || r.waist < 60 || r.hips < 60
  );

  const detectedUnit: MeasurementUnit =
    unit === 'in' || (autoDetectInches && (textSaysInches || hasUnder60))
      ? 'in'
      : 'cm';

  return { rows: rawParsed, detectedUnit };
}

export function classifyRegionEase(
  easeCm: number,
  category: GarmentCategory,
  stretch: FabricStretchType
): { band: EaseBand; statusLabel: string } {
  const isWoven =
    category !== 'Tops / T-shirts' ||
    stretch === 'Non-Stretch (Woven Cotton/Silk)';

  if (easeCm < 0) {
    if (
      category === 'Tops / T-shirts' &&
      easeCm >= -5.0 &&
      stretch !== 'Non-Stretch (Woven Cotton/Silk)'
    ) {
      return { band: 'tight', statusLabel: 'Negative Ease (Stretch)' };
    }
    return { band: 'tight', statusLabel: 'Unwearable / Too Tight' };
  }

  if (isWoven && easeCm < 2.0) {
    return { band: 'tight', statusLabel: 'Restrictive Ease' };
  }

  if (easeCm <= 10.0) {
    return { band: 'ideal', statusLabel: 'Balanced Ease' };
  }

  return { band: 'loose', statusLabel: 'Generous / Loose Ease' };
}

export function generateRegionalAdvisories(
  body: BodyMeasurements,
  garment: GarmentSpec,
  ease: RegionalEase
): RegionAdvisory[] {
  const regions: Array<{
    region: 'Bust' | 'Waist' | 'Hips';
    bodyCm: number;
    garmentCm: number;
    easeCm: number;
  }> = [
    {
      region: 'Bust',
      bodyCm: body.bust,
      garmentCm: garment.measurements.bust,
      easeCm: ease.bust,
    },
    {
      region: 'Waist',
      bodyCm: body.waist,
      garmentCm: garment.measurements.waist,
      easeCm: ease.waist,
    },
    {
      region: 'Hips',
      bodyCm: body.hips,
      garmentCm: garment.measurements.hips,
      easeCm: ease.hips,
    },
  ];

  return regions.map(({ region, bodyCm, garmentCm, easeCm }) => {
    const { band, statusLabel } = classifyRegionEase(
      easeCm,
      garment.category,
      garment.fabricStretch
    );

    let advice = '';
    if (region === 'Bust') {
      if (easeCm < 0 && garment.category !== 'Tops / T-shirts') {
        advice =
          'Garment chest circumference is smaller than your bust. Woven fabric will pull across plackets or armscye seams; size up immediately.';
      } else if (easeCm < -5) {
        advice =
          'Exceeds safe knit recovery limit (-5.0 cm). Expect fabric shearing and restricted ribcage expansion.';
      } else if (easeCm < 0) {
        advice =
          'Relies on knit elasticity to conform closely to the chest. Suitable for form-fitting ribbed layers only.';
      } else if (easeCm < 3 && garment.category !== 'Tops / T-shirts') {
        advice =
          'Minimal woven chest clearance. Watch for pulling when lifting arms or sitting.';
      } else if (easeCm <= 10) {
        advice =
          'Well-proportioned chest allowance allowing natural shoulder movement without excess armhole gaping.';
      } else {
        advice =
          'High chest volume creates a relaxed, boxy drape across the upper torso and shoulder seam.';
      }
    } else if (region === 'Waist') {
      if (easeCm < 0 && garment.category !== 'Tops / T-shirts') {
        advice =
          'Negative waist ease on a woven cut restricts seated comfort and pulls across side seams.';
      } else if (easeCm < -5) {
        advice =
          'Waist circumference sits below minimum knit tolerance (-5.0 cm).';
      } else if (easeCm < 0) {
        advice =
          'Close waist compression that accentuates torso taper via stretch recovery.';
      } else if (easeCm <= 10) {
        advice =
          garment.category === 'Tops / T-shirts'
            ? 'Clean mid-torso skim with comfortable seated ease.'
            : 'Moderate waist shaping; skims the midriff comfortably while preserving a clean vertical fall.';
      } else {
        advice =
          'Generous mid-section ease suitable for straight-cut airflow or optional dart/belt tailoring.';
      }
    } else {
      if (easeCm < 0 && garment.category !== 'Tops / T-shirts') {
        advice =
          'Insufficient hip allowance for sitting or stride—even with side slits (chaak), woven hems will flare or ride up.';
      } else if (easeCm < -5) {
        advice =
          'Hem circumference is below minimum stretch tolerance (-5.0 cm) and will ride upward.';
      } else if (easeCm < 0) {
        advice =
          'Tight lower-hem grip that holds close to the hip line; verify hem length to prevent riding up.';
      } else if (easeCm <= 10) {
        advice =
          garment.category === 'Tops / T-shirts'
            ? 'Balanced hem drop without clinging over the upper hip.'
            : 'Comfortable hip clearance for walking and sitting; side slits hang cleanly without flaring.';
      } else {
        advice =
          'Ample lower-body drape with effortless airflow and unrestricted stride.';
      }
    }

    return {
      region,
      bodyCm,
      garmentCm,
      easeCm,
      band,
      statusLabel,
      advice,
    };
  });
}

export function getFabricWarning(
  garment: GarmentSpec,
  ease: RegionalEase
): string | null {
  const minEase = Math.min(ease.bust, ease.waist, ease.hips);

  if (
    garment.fabricStretch === 'Non-Stretch (Woven Cotton/Silk)' &&
    minEase >= 0 &&
    minEase < 3.0
  ) {
    return 'Non-stretch woven textiles (Cotton, Mulmul, Silk) do not yield under tension. With less than +3.0 cm ease at the tightest point, expect seam strain during sitting or arm movement.';
  }

  if (
    garment.category === 'Tops / T-shirts' &&
    garment.fabricStretch === 'Non-Stretch (Woven Cotton/Silk)' &&
    minEase < 0
  ) {
    return 'You selected a Non-Stretch Woven fabric for a Top with negative ease. Even though knit T-shirts allow down to -5.0 cm, non-stretch woven tops require >= 0 cm ease to put on comfortably.';
  }

  if (garment.fabricStretch === 'Low Stretch' && minEase < -2.0) {
    return 'Low-stretch blends generally lose comfort and crease excessively beyond -2.0 cm negative ease. Verify elastane percentage (>= 4%) before choosing a tight size.';
  }

  return null;
}

export function getDesirableTargetEaseRange(preferredFitScore: number): {
  minCm: number;
  maxCm: number;
} {
  const s = Math.max(0, Math.min(100, preferredFitScore));
  let minCm: number;
  let maxCm: number;

  if (s <= 33) {
    const t = s / 33;
    minCm = 0 + t * (4 - 0);
    maxCm = 4 + t * (10 - 4);
  } else if (s <= 66) {
    const t = (s - 33) / 33;
    minCm = 4 + t * (10 - 4);
    maxCm = 10 + t * (18 - 10);
  } else {
    const t = (s - 66) / 34;
    minCm = 10 + t * (18 - 10);
    maxCm = 18 + t * (28 - 18);
  }

  return {
    minCm: Number(minCm.toFixed(1)),
    maxCm: Number(maxCm.toFixed(1)),
  };
}

export function evaluateEaseTailoringStatus(
  category: GarmentCategory,
  ease: RegionalEase,
  preferredFitScore: number
): Omit<TailoringAdvisorResult, 'gradeConflict'> {
  const { minCm: targetMinCm, maxCm: targetMaxCm } =
    getDesirableTargetEaseRange(preferredFitScore);

  const regions: Array<{ region: 'Bust' | 'Waist' | 'Hips'; easeCm: number }> = [
    { region: 'Bust', easeCm: ease.bust },
    { region: 'Waist', easeCm: ease.waist },
    { region: 'Hips', easeCm: ease.hips },
  ];

  const findings: TailoringRegionFinding[] = regions.map(({ region, easeCm }) => {
    const beyondSeamAllowance =
      category === 'Tops / T-shirts' ? easeCm < -5.0 : easeCm < -3.5;

    if (beyondSeamAllowance) {
      return {
        region,
        easeCm,
        tone: 'rose',
        badgeTitle: 'Beyond Seam Allowance',
        message:
          'Beyond Seam Allowance — Too tight to let out without adding fabric panels; recommend sizing up.',
        severity: 5,
      };
    }

    if (easeCm <= -0.1) {
      if (category === 'Kurtis' || category === 'Kurtas') {
        return {
          region,
          easeCm,
          tone: 'amber',
          badgeTitle: 'Slightly Tight, Tailor-Fixable',
          message:
            'Slightly Tight, Tailor-Fixable — Ready-made kurtis/kurtas usually include ~3 cm of inner side-seam margin that a tailor can let out.',
          severity: 4,
        };
      }
      return {
        region,
        easeCm,
        tone: 'lavender',
        badgeTitle: 'Stretch Fit',
        message:
          'Stretch Fit — Knit tops rely on fabric stretch; overlock seams have 0 cm allowance to let out.',
        severity: 2,
      };
    }

    if (easeCm > targetMaxCm) {
      const postTailorEaseCm = Number((easeCm - 7).toFixed(1));
      if (postTailorEaseCm <= targetMaxCm) {
        return {
          region,
          easeCm,
          postTailorEaseCm,
          tone: 'royal',
          badgeTitle: 'Fair Alteration',
          message:
            'Fair Alteration — Reducing ease by 6–8 cm via side-seam tapering or waist darts brings this right into your desirable fit zone.',
          severity: 1,
        };
      }
      return {
        region,
        easeCm,
        postTailorEaseCm,
        tone: 'amber',
        badgeTitle: 'Major Alteration Needed',
        message:
          'Major Alteration Needed — Even after reducing ease by 6–8 cm, this region remains looser than your target zone (may require re-cutting armholes/structure; consider sizing down).',
        severity: 3,
      };
    }

    return {
      region,
      easeCm,
      tone: 'sage',
      badgeTitle: 'Ready to Wear',
      message: 'Ready to Wear — No tailoring alterations needed!',
      severity: 0,
    };
  });

  const primary = findings.reduce(
    (best, cur) => (cur.severity > best.severity ? cur : best),
    findings[0]
  );

  return {
    targetMinCm,
    targetMaxCm,
    overallTone: primary.tone,
    overallBadge: primary.badgeTitle,
    overallMessage: primary.message,
    findings,
  };
}

export function evaluateTailoringAdvisor(
  body: BodyMeasurements,
  garment: GarmentSpec,
  ease: RegionalEase,
  preferredFitScore: number
): TailoringAdvisorResult {
  const { category } = garment;
  const baseStatus = evaluateEaseTailoringStatus(
    category,
    ease,
    preferredFitScore
  );
  const { targetMinCm, targetMaxCm, findings } = baseStatus;

  // Multi-Region Grade Conflict check against the next smaller available size
  const minAllowed = category === 'Tops / T-shirts' ? -5.0 : 0.0;
  const currentIdx = garment.sizeChart.findIndex(
    (r) => r.size === garment.selectedSize
  );
  const smallerAvailable =
    currentIdx > 0
      ? garment.sizeChart
          .slice(0, currentIdx)
          .reverse()
          .find((r) => r.available)
      : undefined;

  let gradeConflict: TailoringGradeConflict | null = null;
  const hasExcessRegion = findings.some((f) => f.easeCm > targetMaxCm);
  const currentBustHipsWearable =
    ease.bust >= minAllowed && ease.hips >= minAllowed;

  if (smallerAvailable && hasExcessRegion && currentBustHipsWearable) {
    const nextBustEase = Number((smallerAvailable.bust - body.bust).toFixed(1));
    const nextHipsEase = Number((smallerAvailable.hips - body.hips).toFixed(1));
    const blockedDetails: string[] = [];

    if (nextBustEase < minAllowed) {
      blockedDetails.push(
        `Bust ${nextBustEase >= 0 ? '+' : ''}${nextBustEase.toFixed(1)} cm`
      );
    }
    if (nextHipsEase < minAllowed) {
      blockedDetails.push(
        `Hips ${nextHipsEase >= 0 ? '+' : ''}${nextHipsEase.toFixed(1)} cm`
      );
    }

    if (blockedDetails.length > 0) {
      gradeConflict = {
        nextSizeDown: smallerAvailable.size,
        blockedDetails,
        message: `Multi-Region Grade Conflict: Sizing down to ${smallerAvailable.size} leaves ${blockedDetails.join(' and ')} unwearably tight (< ${minAllowed.toFixed(1)} cm). Buy Size ${garment.selectedSize} and apply the Fair Alteration (6–8 cm take-in) for the best fit.`,
      };
    }
  }

  const primary = findings.reduce(
    (best, cur) => (cur.severity > best.severity ? cur : best),
    findings[0]
  );

  return {
    targetMinCm,
    targetMaxCm,
    overallTone: gradeConflict && primary.severity === 3 ? 'royal' : primary.tone,
    overallBadge:
      gradeConflict && primary.severity === 3
        ? 'Multi-Region Grade Conflict · Buy & Tailor'
        : primary.badgeTitle,
    overallMessage: gradeConflict ? gradeConflict.message : primary.message,
    findings,
    gradeConflict,
  };
}
