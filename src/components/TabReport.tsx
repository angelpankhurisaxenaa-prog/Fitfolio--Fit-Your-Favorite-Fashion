import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Download,
  FlaskConical,
  Info,
  Scissors,
  SlidersHorizontal,
  Star,
} from 'lucide-react';
import {
  CATEGORY_MODEL_PARAMS,
  FIT_LEVELS,
  cmToInches,
  compareFitToPreference,
  computeRegionalEase,
  evaluateSizeChart,
  evaluateTailoringAdvisor,
  evaluateWearability,
  generateRegionalAdvisories,
  getFabricWarning,
  getFitPreferenceBlend,
  runOrdinalFitModel,
} from '../engine/fitModel';
import {
  EaseBand,
  FULL_SIZE_SPECTRUM,
  GarmentSpec,
  SizeCode,
  TailoringTone,
  UserProfile,
} from '../types/fit';
import { downloadFitReportPdf } from '../engine/pdfReport';
import { LotusEmblem } from './DesiMotif';
import { SilhouetteSvg } from './SilhouetteSvg';

interface TabReportProps {
  profile: UserProfile;
  garment: GarmentSpec;
  onSelectSize: (size: SizeCode) => void;
  onEditGarment: () => void;
  onOpenSimulator: () => void;
}

const BAND_STYLES: Record<EaseBand, { text: string; bg: string }> = {
  tight: {
    text: 'text-rose-tight',
    bg: 'bg-rose-soft',
  },
  ideal: {
    text: 'text-royal dark:text-lavender',
    bg: 'bg-royal-soft',
  },
  loose: {
    text: 'text-lavender',
    bg: 'bg-lavender-soft',
  },
};

const TAILORING_TONE_STYLES: Record<
  TailoringTone,
  { card: string; pill: string; accent: string }
> = {
  amber: {
    card: 'bg-amber-soft border-amber-warn/45',
    pill: 'bg-amber-warn/15 border-amber-warn/40 text-amber-warn',
    accent: 'text-amber-warn',
  },
  lavender: {
    card: 'bg-lavender-soft border-lavender/45',
    pill: 'bg-lavender/15 border-lavender/40 text-royal dark:text-lavender',
    accent: 'text-royal dark:text-lavender',
  },
  rose: {
    card: 'bg-rose-soft border-rose-tight/45',
    pill: 'bg-rose-tight/15 border-rose-tight/40 text-rose-tight',
    accent: 'text-rose-tight',
  },
  royal: {
    card: 'bg-royal-soft border-royal/40',
    pill: 'bg-royal/15 border-royal/35 text-royal dark:text-lavender',
    accent: 'text-royal dark:text-lavender',
  },
  sage: {
    card: 'bg-sage-soft border-sage-ok/40',
    pill: 'bg-sage-ok/15 border-sage-ok/40 text-sage-ok',
    accent: 'text-sage-ok',
  },
};

export function TabReport({
  profile,
  garment,
  onSelectSize,
  onEditGarment,
  onOpenSimulator,
}: TabReportProps) {
  const isGarmentPriority = garment.preferredFitScore !== undefined;
  const effectiveFitScore =
    garment.preferredFitScore ?? profile.preferredFitScore;
  const baselineBlend = getFitPreferenceBlend(profile.preferredFitScore);

  const ease = computeRegionalEase(garment.measurements, profile.measurements);
  const wearability = evaluateWearability(garment.category, ease);
  const regression = runOrdinalFitModel(garment.category, ease);
  const comparison = compareFitToPreference(
    regression.probabilities,
    regression.predictedFit,
    effectiveFitScore
  );
  const preferenceBlend = getFitPreferenceBlend(effectiveFitScore);
  const sizeComparisons = evaluateSizeChart(
    profile.measurements,
    garment,
    effectiveFitScore
  );
  const bestSizeRow = sizeComparisons.find((s) => s.isBestMatch);
  const advisories = generateRegionalAdvisories(
    profile.measurements,
    garment,
    ease
  );
  const fabricWarning = getFabricWarning(garment, ease);
  const tailoring = evaluateTailoringAdvisor(
    profile.measurements,
    garment,
    ease,
    effectiveFitScore
  );
  const modelParams = CATEGORY_MODEL_PARAMS[garment.category];

  const formatEase = (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(1)} cm`;

  const rowMap = new Map(sizeComparisons.map((r) => [r.size, r]));

  const handleDownloadPdf = () => {
    downloadFitReportPdf({
      profile,
      garment,
      ease,
      wearability,
      regression,
      comparison,
      preferenceLabel: preferenceBlend.shortLabel,
      preferenceSourceLabel: isGarmentPriority
        ? 'Priority: Garment Input'
        : 'Body Baseline',
      bestSizeRow,
      advisories,
      fabricWarning,
      tailoring,
    });
  };

  return (
    <section aria-labelledby="report-heading" className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-hairline pb-6">
        <div className="max-w-2xl">
          <p className="text-xs font-mono text-zari tracking-wide mb-2 flex items-center gap-1.5">
            <LotusEmblem className="w-3.5 h-3.5 shrink-0" />
            <span>Step 03 · Personalised Fit Report &amp; Interactive Size Comparison</span>
          </p>
          <h1
            id="report-heading"
            className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink text-balance"
          >
            {garment.productName || 'Untitled Garment Analysis'}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted">
            <span>{garment.category}</span>
            <span aria-hidden="true">·</span>
            <span>{garment.fabricStretch}</span>
            <span aria-hidden="true">·</span>
            <span>
              Target:{' '}
              <strong className="text-royal dark:text-lavender font-medium">
                {preferenceBlend.shortLabel}
              </strong>{' '}
              <span className="text-xs font-mono text-subtle">
                ({isGarmentPriority ? 'Priority: Garment Input' : 'Body Baseline'})
              </span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-lavender/50 bg-lavender-soft text-royal dark:text-lavender rounded-md hover:border-royal dark:hover:border-lavender transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download PDF Summary
          </button>
          <button
            type="button"
            onClick={onEditGarment}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-hairline bg-surface text-ink rounded-md hover:border-royal dark:hover:border-lavender transition-colors whitespace-nowrap cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            Edit Size Chart
          </button>
          <button
            type="button"
            onClick={onOpenSimulator}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-royal text-white rounded-md hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
          >
            <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
            Test in Ease Lab
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Prominent Row of Interactive Size Selector Buttons (XXXS -> XXXL) */}
      <div className="bg-surface border border-hairline rounded-lg p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-medium text-ink">
              Test Any Available Size (XXXS-XXXL)
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Click any stocked size to test &ldquo;Me vs. Selected Size&rdquo;. Sizes not offered by this item are crossed out.
            </p>
          </div>
          {bestSizeRow && bestSizeRow.available && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-lavender-soft to-zari-soft border border-zari/45 text-xs font-semibold text-ink shrink-0">
              <Star
                className="w-3.5 h-3.5 text-zari fill-current"
                aria-hidden="true"
              />
              <span>
                Recommended Best Match: Size {bestSizeRow.size} ({bestSizeRow.matchScore}% match)
              </span>
            </div>
          )}
        </div>

        <div
          role="group"
          aria-label="Full size spectrum selector (XXXS-XXXL)"
          className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5"
        >
          {FULL_SIZE_SPECTRUM.map((size) => {
            const row = rowMap.get(size);
            const isAvailable = Boolean(row?.available);
            const isSelected = garment.selectedSize === size && isAvailable;
            const isBest = Boolean(row?.isBestMatch && isAvailable);

            return (
              <button
                key={size}
                type="button"
                disabled={!isAvailable}
                title={
                  isAvailable
                    ? `Compare Me vs. Size ${size} (${row?.matchScore ?? 0}% match)`
                    : 'Not available for this item'
                }
                onClick={() => isAvailable && onSelectSize(size)}
                className={`relative flex flex-col items-center justify-center py-2.5 px-2 rounded-md border transition-all duration-150 ${
                  !isAvailable
                    ? 'bg-canvas border-hairline text-subtle opacity-45 cursor-not-allowed'
                    : isSelected
                      ? 'bg-royal text-white border-royal shadow-xs cursor-pointer'
                      : isBest
                        ? 'bg-lavender-soft border-royal dark:border-lavender text-ink hover:opacity-95 cursor-pointer'
                        : 'bg-canvas border-hairline text-ink hover:border-royal dark:hover:border-lavender cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-1 font-mono text-sm font-semibold">
                  <span className={!isAvailable ? 'line-through' : ''}>{size}</span>
                  {isBest && (
                    <Star
                      className={`w-3 h-3 fill-current ${
                        isSelected ? 'text-white' : 'text-royal dark:text-lavender'
                      }`}
                      aria-label="Best Match"
                    />
                  )}
                </div>
                <span
                  className={`mt-0.5 text-[10px] font-mono tabular-nums ${
                    !isAvailable
                      ? 'text-subtle'
                      : isSelected
                        ? 'text-white/90'
                        : 'text-muted'
                  }`}
                >
                  {!isAvailable
                    ? 'Not available'
                    : isBest
                      ? `Best · ${row?.matchScore}%`
                      : `${row?.regression.predictedFit}`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Me vs. Selected Size Side-by-Side Comparison Header */}
        <div className="pt-4 border-t border-hairline">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
            <h3 className="font-display text-xl font-medium text-ink">
              Me vs. Size {garment.selectedSize}
            </h3>
            <span className="font-mono text-xs text-muted">
              Side-by-side circumference comparison (cm &amp; inches)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(
              [
                {
                  region: 'Bust',
                  bodyCm: profile.measurements.bust,
                  garmentCm: garment.measurements.bust,
                  easeCm: ease.bust,
                },
                {
                  region: 'Waist',
                  bodyCm: profile.measurements.waist,
                  garmentCm: garment.measurements.waist,
                  easeCm: ease.waist,
                },
                {
                  region: 'Hips',
                  bodyCm: profile.measurements.hips,
                  garmentCm: garment.measurements.hips,
                  easeCm: ease.hips,
                },
              ] as const
            ).map((item) => {
              const isViolation = item.easeCm < wearability.minAllowedEase;
              const bandClass = isViolation
                ? 'text-rose-tight'
                : item.easeCm < 0
                  ? 'text-rose-tight'
                  : item.easeCm <= 10
                    ? 'text-royal dark:text-lavender'
                    : 'text-lavender';

              return (
                <div
                  key={item.region}
                  className="p-4 rounded-md bg-canvas border border-hairline space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink">
                      {item.region}
                    </span>
                    <span
                      className={`font-mono text-sm font-semibold tabular-nums ${bandClass}`}
                    >
                      Ease {formatEase(item.easeCm)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums pt-1 border-t border-hairline">
                    <div>
                      <span className="text-[10px] text-subtle block">
                        My Body
                      </span>
                      <span className="text-ink font-medium">
                        {item.bodyCm.toFixed(1)} cm
                      </span>
                      <span className="text-[10px] text-muted block">
                        ({cmToInches(item.bodyCm).toFixed(1)} in)
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-subtle block">
                        Size {garment.selectedSize}
                      </span>
                      <span className="text-ink font-medium">
                        {item.garmentCm.toFixed(1)} cm
                      </span>
                      <span className="text-[10px] text-muted block">
                        ({cmToInches(item.garmentCm).toFixed(1)} in)
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Wearability Violation Alert */}
      {!wearability.isWearable && (
        <div
          role="alert"
          className="p-5 rounded-lg border border-rose-tight/45 bg-rose-soft flex items-start gap-3.5"
        >
          <AlertTriangle
            className="w-5 h-5 text-rose-tight shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-ink">
              {garment.category === 'Tops / T-shirts'
                ? `Size ${garment.selectedSize} Alert — Too Tight / Unwearable`
                : `Size ${garment.selectedSize} Alert — Size Mismatch (Woven Minimum >= 0 cm)`}
            </h2>
            <p className="text-sm text-ink/90 leading-relaxed">
              {wearability.summaryMessage}
            </p>
            <ul className="text-xs font-mono text-rose-tight space-y-0.5 pt-1">
              {wearability.violations.map((v) => (
                <li key={v.region}>• {v.message}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Primary Two-Column Output: Technical SVG Flat-Sketch + Fit Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Dynamic 2D Technical SVG Illustration */}
        <div className="lg:col-span-5 bg-surface border border-hairline rounded-lg p-6 space-y-4">
          <div className="flex items-baseline justify-between border-b border-hairline pb-3">
            <div>
              <h2 className="font-display text-lg font-medium text-ink">
                Me vs. Size {garment.selectedSize} Silhouette
              </h2>
              <p className="text-xs text-muted">
                Scaled garment silhouette over dress-form torso
              </p>
            </div>
            <span className="font-mono text-xs text-muted tabular-nums">
              {profile.measurements.bust}/{profile.measurements.waist}/
              {profile.measurements.hips} cm
            </span>
          </div>

          <SilhouetteSvg
            body={profile.measurements}
            ease={ease}
            category={garment.category}
            fabricStretch={garment.fabricStretch}
          />
        </div>

        {/* Right: Probability Breakdown + Preference Match + Regional Notes */}
        <div className="lg:col-span-7 space-y-6">
          {/* Verdict & Continuous Preference Match */}
          <div className="bg-surface border border-hairline rounded-lg p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-hairline pb-4">
              <div>
                <span className="text-xs font-mono text-muted block">
                  Ordinal Model Verdict (Size {garment.selectedSize})
                </span>
                <div className="mt-1 flex items-baseline gap-3">
                  <span className="font-display text-3xl font-medium text-ink">
                    {regression.predictedFit}
                  </span>
                  <span className="font-mono text-sm text-royal dark:text-lavender font-medium tabular-nums">
                    {(regression.confidence * 100).toFixed(1)}% probability
                  </span>
                </div>
              </div>

              <div className="text-left sm:text-right font-mono text-xs text-muted tabular-nums">
                <div>Linear predictor η = {regression.eta.toFixed(3)}</div>
                <div>
                  Fit Index: {comparison.expectedFitScore.toFixed(0)}/100 · Target:{' '}
                  {preferenceBlend.score}/100
                </div>
              </div>
            </div>

            {/* Preference Alignment Callout */}
            <div
              className={`p-4 rounded-md border flex items-start gap-3 ${
                comparison.status === 'match'
                  ? 'bg-royal-soft border-royal/35'
                  : comparison.status === 'tighter'
                    ? 'bg-rose-soft border-rose-tight/35'
                    : 'bg-lavender-soft border-lavender/35'
              }`}
            >
              {comparison.status === 'match' ? (
                <CheckCircle2
                  className="w-5 h-5 text-royal dark:text-lavender shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              ) : (
                <Info
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    comparison.status === 'tighter'
                      ? 'text-rose-tight'
                      : 'text-lavender'
                  }`}
                  aria-hidden="true"
                />
              )}
              <div className="space-y-1">
                <p className="text-sm font-semibold text-ink">
                  {comparison.headline}
                </p>
                <p className="text-xs text-muted leading-relaxed">
                  {comparison.guidance}
                </p>
                {isGarmentPriority &&
                  effectiveFitScore !== profile.preferredFitScore && (
                    <p className="text-[11px] font-mono text-royal dark:text-lavender pt-0.5 tabular-nums">
                      Prioritizing Garment Input ({effectiveFitScore}/100{' '}
                      {preferenceBlend.shortLabel}) over Body Profile baseline (
                      {profile.preferredFitScore}/100 {baselineBlend.shortLabel}).
                    </p>
                  )}
              </div>
            </div>

            {/* Horizontal Animated Fit Probability Bars */}
            <div className="space-y-3.5 pt-1">
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-semibold text-ink">
                  Fit Probability Distribution
                </h3>
                <span className="text-xs text-subtle">Sum = 100.0%</span>
              </div>

              <div className="space-y-3">
                {FIT_LEVELS.map((level) => {
                  const prob = regression.probabilities[level];
                  const pct = prob * 100;
                  const targetWeight = preferenceBlend.weights[level];
                  const isPredicted = regression.predictedFit === level;

                  return (
                    <div key={level} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-medium ${
                              isPredicted
                                ? 'text-ink font-semibold'
                                : 'text-muted'
                            }`}
                          >
                            {level}
                          </span>
                          {isPredicted && (
                            <span className="text-[11px] font-mono text-royal dark:text-lavender">
                              · Predicted
                            </span>
                          )}
                          {targetWeight > 0.05 && (
                            <span className="text-[11px] font-mono text-subtle tabular-nums">
                              · Target {(targetWeight * 100).toFixed(0)}%
                            </span>
                          )}
                        </div>
                        <span className="font-mono font-medium text-ink tabular-nums">
                          {pct.toFixed(1)}%
                        </span>
                      </div>

                      <div className="h-3 w-full bg-elevated rounded-sm overflow-hidden border border-hairline">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: Math.max(0.005, prob) }}
                          transition={{
                            duration: 0.35,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          style={{ transformOrigin: 'left center' }}
                          className={`h-full w-full ${
                            isPredicted
                              ? 'bg-royal dark:bg-lavender'
                              : targetWeight > 0.25
                                ? 'bg-lavender dark:bg-royal'
                                : 'bg-ink/25 dark:bg-ink/30'
                          }`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-hairline flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-muted tabular-nums">
                <span>
                  Model ({garment.category}): β = [{modelParams.bBust},{' '}
                  {modelParams.bWaist}, {modelParams.bHips}]
                </span>
                <span>
                  Cutpoints: {modelParams.cut1.toFixed(2)} ·{' '}
                  {modelParams.cut2.toFixed(2)} · {modelParams.cut3.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Region-Wise Ease & Tailoring Notes */}
          <div className="bg-surface border border-hairline rounded-lg p-6 space-y-5">
            <div className="flex items-baseline justify-between border-b border-hairline pb-3">
              <h2 className="font-display text-xl font-medium text-ink">
                Region-Wise Ease &amp; Tailoring Notes
              </h2>
              <span className="text-xs text-subtle">
                Garment − Body Allowance
              </span>
            </div>

            <div className="divide-y divide-hairline">
              {advisories.map((item) => {
                const bandStyle = BAND_STYLES[item.band];
                return (
                  <div
                    key={item.region}
                    className="py-4 first:pt-1 last:pb-1 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-ink w-12">
                          {item.region}
                        </span>
                        <span className="font-mono text-xs text-muted tabular-nums">
                          Body {item.bodyCm.toFixed(1)} cm → Size {garment.selectedSize}{' '}
                          {item.garmentCm.toFixed(1)} cm ({cmToInches(item.garmentCm).toFixed(1)} in)
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span
                          className={`text-xs font-medium ${bandStyle.text}`}
                        >
                          {item.statusLabel}
                        </span>
                        <span
                          className={`font-mono text-sm font-semibold tabular-nums ${bandStyle.text}`}
                        >
                          {formatEase(item.easeCm)}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-muted leading-relaxed">
                      {item.advice}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Fabric / Stretch Advisory */}
            <div className="pt-3 border-t border-hairline">
              <p className="text-xs font-semibold text-ink mb-1">
                Fabric &amp; Stretch Assessment ({garment.fabricStretch})
              </p>
              <p className="text-xs text-muted leading-relaxed">
                {fabricWarning ||
                  `Selected ease profile is compatible with ${garment.fabricStretch.toLowerCase()} behavior in ${garment.category}. No fabric distortion or seam strain detected.`}
              </p>
            </div>
          </div>

          {/* Tailoring & Alteration Advisor */}
          <div className="bg-surface border border-hairline rounded-lg p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
              <div>
                <h2 className="font-display text-xl font-medium text-ink">
                  Tailoring &amp; Alteration Advisor
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Desirable Target Ease Zone ({preferenceBlend.shortLabel} ·{' '}
                  {isGarmentPriority ? 'Garment Priority' : 'Body Baseline'}):{' '}
                  <span className="font-mono font-semibold text-royal dark:text-lavender tabular-nums">
                    {tailoring.targetMinCm.toFixed(1)}–{tailoring.targetMaxCm.toFixed(1)} cm
                  </span>
                </p>
              </div>
              <Scissors
                className="w-5 h-5 text-royal dark:text-lavender shrink-0"
                aria-hidden="true"
              />
            </div>

            {/* Primary Tailoring Verdict Banner */}
            <div
              className={`p-4 rounded-md border space-y-2 ${
                TAILORING_TONE_STYLES[tailoring.overallTone].card
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-semibold ${
                    TAILORING_TONE_STYLES[tailoring.overallTone].pill
                  }`}
                >
                  {tailoring.overallBadge}
                </span>
                {tailoring.gradeConflict && (
                  <span className="font-mono text-[11px] text-royal dark:text-lavender font-medium">
                    Next size down ({tailoring.gradeConflict.nextSizeDown}) unwearable
                  </span>
                )}
              </div>
              <p className="text-xs text-ink leading-relaxed font-medium">
                {tailoring.overallMessage}
              </p>
            </div>

            {/* Per-Region Tailoring Breakdown */}
            <div className="divide-y divide-hairline">
              {tailoring.findings.map((finding) => {
                const style = TAILORING_TONE_STYLES[finding.tone];
                return (
                  <div
                    key={finding.region}
                    className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-ink w-11">
                          {finding.region}
                        </span>
                        <span
                          className={`font-mono text-xs font-semibold tabular-nums ${style.accent}`}
                        >
                          {formatEase(finding.easeCm)}
                        </span>
                        {finding.postTailorEaseCm !== undefined && (
                          <span className="font-mono text-[11px] text-muted tabular-nums">
                            → Post-tailor (−7 cm): {formatEase(finding.postTailorEaseCm)}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-muted leading-snug">
                        {finding.message}
                      </p>
                    </div>

                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-md border text-[11px] font-semibold whitespace-nowrap self-start sm:self-center shrink-0 ${style.pill}`}
                    >
                      {finding.badgeTitle}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
