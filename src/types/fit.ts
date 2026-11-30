export type FitLevel = 'Hugging' | 'Fitted' | 'Relaxed' | 'Loose';

export const FULL_SIZE_SPECTRUM = [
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

export type SizeCode = (typeof FULL_SIZE_SPECTRUM)[number];

export type MeasurementUnit = 'in' | 'cm';

export type GarmentCategory = 'Tops / T-shirts' | 'Kurtis' | 'Kurtas';

export type FabricStretchType =
  | 'High Stretch (Knit/Spandex)'
  | 'Low Stretch'
  | 'Non-Stretch (Woven Cotton/Silk)';

export type ActiveTab =
  | 'profile'
  | 'garment'
  | 'report'
  | 'simulator'
  | 'creators';

export type GarmentInputMode = 'url' | 'manual';

export type DataProvenance =
  | 'sample-preset'
  | 'live-verified'
  | 'live-partial'
  | 'gemini-extracted'
  | 'manual';

export interface BodyMeasurements {
  bust: number;
  waist: number;
  hips: number;
}

export interface UserProfile {
  profileName?: string;
  measurements: BodyMeasurements;
  /** Continuous fit preference slider from 0 (Hugging) to 100 (Loose) */
  preferredFitScore: number;
  activePresetName?: string;
}

export interface SharedFriendProfile {
  name: string;
  measurements: BodyMeasurements;
  preferredFitScore: number;
  sourceCode: string;
}

export interface SizeChartRow {
  size: SizeCode;
  available: boolean;
  /** Always stored canonically in centimeters for ease & regression math */
  bust: number;
  waist: number;
  hips: number;
}

export interface GarmentSpec {
  id?: string;
  productName: string;
  marketplace?: string;
  sourceUrl?: string;
  category: GarmentCategory;
  fabricStretch: FabricStretchType;
  displayUnit: MeasurementUnit;
  autoDetectInches: boolean;
  /** Canonical active size measurements in cm */
  measurements: BodyMeasurements;
  selectedSize: SizeCode;
  sizeChart: SizeChartRow[];
  /** Optional garment-specific fit target (0 Hugging - 100 Loose); takes priority over body profile baseline */
  preferredFitScore?: number;
  provenance: DataProvenance;
  provenanceNote?: string;
}

export interface RegionalEase {
  bust: number;
  waist: number;
  hips: number;
}

export interface WearabilityViolation {
  region: 'Bust' | 'Waist' | 'Hips';
  ease: number;
  minAllowed: number;
  message: string;
}

export interface WearabilityStatus {
  isWearable: boolean;
  minAllowedEase: number;
  violations: WearabilityViolation[];
  summaryMessage: string;
}

export interface FitProbabilities {
  Hugging: number;
  Fitted: number;
  Relaxed: number;
  Loose: number;
}

export interface RegressionResult {
  eta: number;
  cumulative: {
    leqHugging: number;
    leqFitted: number;
    leqRelaxed: number;
  };
  probabilities: FitProbabilities;
  predictedFit: FitLevel;
  confidence: number;
}

export type EaseBand = 'tight' | 'ideal' | 'loose';

export interface RegionAdvisory {
  region: 'Bust' | 'Waist' | 'Hips';
  bodyCm: number;
  garmentCm: number;
  easeCm: number;
  band: EaseBand;
  statusLabel: string;
  advice: string;
}

export interface CategoryModelParams {
  category: GarmentCategory;
  bBust: number;
  bWaist: number;
  bHips: number;
  cut1: number;
  cut2: number;
  cut3: number;
  minEaseCm: number;
}

export interface FitPreferenceBlend {
  score: number;
  headline: string;
  shortLabel: string;
  weights: FitProbabilities;
}

export interface SizeComparisonResult {
  size: SizeCode;
  available: boolean;
  measurements: BodyMeasurements;
  ease: RegionalEase;
  minEase: number;
  wearability: WearabilityStatus;
  regression: RegressionResult;
  matchScore: number;
  expectedFitScore: number;
  isBestMatch: boolean;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ExtractGarmentApiResponse {
  status: 'verified' | 'partial' | 'short-link' | 'error';
  sourceUrl?: string;
  marketplace: string;
  productName?: string;
  category?: GarmentCategory;
  fabricStretch?: FabricStretchType;
  detectedUnit?: MeasurementUnit;
  availableSizes?: SizeCode[];
  extractedChart?: SizeChartRow[];
  usedGemini?: boolean;
  groundingSources?: GroundingSource[];
  message: string;
}

export type TailoringTone = 'amber' | 'lavender' | 'rose' | 'sage' | 'royal';

export interface TailoringRegionFinding {
  region: 'Bust' | 'Waist' | 'Hips';
  easeCm: number;
  postTailorEaseCm?: number;
  tone: TailoringTone;
  badgeTitle: string;
  message: string;
  severity: number;
}

export interface TailoringGradeConflict {
  nextSizeDown: SizeCode;
  blockedDetails: string[];
  message: string;
}

export interface TailoringAdvisorResult {
  targetMinCm: number;
  targetMaxCm: number;
  overallTone: TailoringTone;
  overallBadge: string;
  overallMessage: string;
  findings: TailoringRegionFinding[];
  gradeConflict: TailoringGradeConflict | null;
}

export interface FaqChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

export interface FaqChatContext {
  activeTab: ActiveTab;
  bodyCm: BodyMeasurements;
  preferredFitScore: number;
  preferredFitLabel: string;
  preferenceSource?: 'garment' | 'profile';
  bodyBaselineFitScore?: number;
  targetEaseRangeCm: { minCm: number; maxCm: number };
  garment: {
    productName: string;
    category: GarmentCategory;
    fabricStretch: FabricStretchType;
    selectedSize: SizeCode;
    measurementsCm: BodyMeasurements;
    availableSizes: SizeCode[];
  };
  easeCm: RegionalEase;
  predictedFit: FitLevel;
  wearable: boolean;
  tailoringBadge: string;
  tailoringMessage: string;
}

