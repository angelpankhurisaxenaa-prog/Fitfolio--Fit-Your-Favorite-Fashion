import { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CATEGORY_MODEL_PARAMS,
  FIT_LEVELS,
  GARMENT_CATEGORIES,
  compareFitToPreference,
  evaluateEaseTailoringStatus,
  getFitPreferenceBlend,
  runOrdinalFitModel,
  sigmoid,
} from '../engine/fitModel';
import {
  BodyMeasurements,
  GarmentCategory,
  RegionalEase,
  TailoringTone,
} from '../types/fit';
import { LotusEmblem } from './DesiMotif';
import { FitPreferenceSlider } from './FitPreferenceSlider';
import { SilhouetteSvg } from './SilhouetteSvg';

const LAB_REFERENCE_MANNEQUIN: BodyMeasurements = {
  bust: 90,
  waist: 74,
  hips: 98,
};

const DEFAULT_LAB_CATEGORY: GarmentCategory = 'Kurtis';
const DEFAULT_LAB_EASE: RegionalEase = { bust: 6.0, waist: 6.0, hips: 6.0 };
const DEFAULT_LAB_FIT_SCORE = 33;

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

export function TabSimulator() {
  const [category, setCategory] = useState<GarmentCategory>(DEFAULT_LAB_CATEGORY);
  const [ease, setEase] = useState<RegionalEase>(DEFAULT_LAB_EASE);
  const [targetFitScore, setTargetFitScore] = useState<number>(
    DEFAULT_LAB_FIT_SCORE
  );

  const params = CATEGORY_MODEL_PARAMS[category];
  const minEase = params.minEaseCm;
  const maxEase = 24.0;

  const handleCategoryChange = (nextCategory: GarmentCategory) => {
    const nextMin = CATEGORY_MODEL_PARAMS[nextCategory].minEaseCm;
    setCategory(nextCategory);
    setEase((prev) => ({
      bust: Math.max(nextMin, prev.bust),
      waist: Math.max(nextMin, prev.waist),
      hips: Math.max(nextMin, prev.hips),
    }));
  };

  const handleEaseChange = (region: keyof RegionalEase, raw: string) => {
    const val = parseFloat(raw);
    if (Number.isNaN(val)) return;
    const clamped = Math.max(minEase, Math.min(maxEase, val));
    setEase((prev) => ({ ...prev, [region]: clamped }));
  };

  const handleResetLabDefaults = () => {
    setCategory(DEFAULT_LAB_CATEGORY);
    setEase(DEFAULT_LAB_EASE);
    setTargetFitScore(DEFAULT_LAB_FIT_SCORE);
  };

  const applyScenario = (target: RegionalEase) => {
    setEase({
      bust: Math.max(minEase, Math.min(maxEase, target.bust)),
      waist: Math.max(minEase, Math.min(maxEase, target.waist)),
      hips: Math.max(minEase, Math.min(maxEase, target.hips)),
    });
  };

  // Computed strictly from Tab 4's own slider state
  const result = runOrdinalFitModel(category, ease);
  const fitBlend = getFitPreferenceBlend(targetFitScore);
  const comparison = compareFitToPreference(
    result.probabilities,
    result.predictedFit,
    targetFitScore
  );
  const tailoring = evaluateEaseTailoringStatus(
    category,
    ease,
    targetFitScore
  );
  const tailoringPalette = TAILORING_TONE_STYLES[tailoring.overallTone];

  const scenarios: Array<{ label: string; ease: RegionalEase }> = [
    {
      label:
        category === 'Tops / T-shirts'
          ? 'Body-Con Knit (-3/-2/-3)'
          : 'Close Woven (+1/+2/+2)',
      ease:
        category === 'Tops / T-shirts'
          ? { bust: -3, waist: -2, hips: -3 }
          : { bust: 1, waist: 2, hips: 2 },
    },
    {
      label: 'Tailored Fitted (+5/+6/+6)',
      ease: { bust: 5, waist: 6, hips: 6 },
    },
    {
      label: 'Breezy Relaxed (+10/+12/+12)',
      ease: { bust: 10, waist: 12, hips: 12 },
    },
    {
      label: 'Oversized Drape (+18/+20/+18)',
      ease: { bust: 18, waist: 20, hips: 18 },
    },
  ];

  // Generate ordinal regression curves across eta in [-3, 18]
  const etaMin = -3;
  const etaMax = 18;
  const plotW = 460;
  const plotH = 190;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const innerW = plotW - padL - padR;
  const innerH = plotH - padT - padB;

  const etaToX = (e: number) =>
    padL +
    ((Math.max(etaMin, Math.min(etaMax, e)) - etaMin) / (etaMax - etaMin)) *
      innerW;
  const probToY = (p: number) => padT + (1 - p) * innerH;

  const sampleEtas = Array.from(
    { length: 71 },
    (_, i) => etaMin + (i / 70) * (etaMax - etaMin)
  );

  const buildCurvePath = (fn: (etaVal: number) => number) =>
    sampleEtas
      .map(
        (e, idx) =>
          `${idx === 0 ? 'M' : 'L'} ${etaToX(e).toFixed(1)} ${probToY(fn(e)).toFixed(1)}`
      )
      .join(' ');

  const pathHugging = buildCurvePath((e) => sigmoid(params.cut1 - e));
  const pathFitted = buildCurvePath(
    (e) => sigmoid(params.cut2 - e) - sigmoid(params.cut1 - e)
  );
  const pathRelaxed = buildCurvePath(
    (e) => sigmoid(params.cut3 - e) - sigmoid(params.cut2 - e)
  );
  const pathLoose = buildCurvePath((e) => 1 - sigmoid(params.cut3 - e));

  const markerX = etaToX(result.eta);
  const formatEase = (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(1)} cm`;

  const simulatedFabric =
    category === 'Tops / T-shirts'
      ? 'High Stretch (Knit/Spandex)'
      : 'Non-Stretch (Woven Cotton/Silk)';

  const matchCardTone =
    comparison.status === 'match'
      ? 'bg-sage-soft border-sage-ok/40'
      : comparison.status === 'tighter'
        ? 'bg-rose-soft border-rose-tight/40'
        : 'bg-lavender-soft border-royal/35 dark:border-lavender/40';

  return (
    <section aria-labelledby="simulator-heading" className="space-y-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-hairline pb-6">
        <div className="max-w-2xl">
          <p className="text-xs font-mono text-zari tracking-wide mb-2 flex items-center gap-1.5">
            <LotusEmblem className="w-3.5 h-3.5 shrink-0" />
            <span>Step 04 · Interactive Ease Simulator (Isolated Research Lab)</span>
          </p>
          <h1
            id="simulator-heading"
            className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink text-balance"
          >
            Ordinal Logistic Regression Lab
          </h1>
          <p className="mt-2 text-base text-muted leading-relaxed">
            Test regional ease combinations and target fit preferences independently from your Body Profile. All probabilities, match scores, and alteration verdicts below update exclusively from Tab 4’s sliders.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetLabDefaults}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-hairline bg-surface text-ink rounded-md hover:border-royal dark:hover:border-lavender transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset Lab Sliders
        </button>
      </div>

      {/* Category Switcher & Clamping Notice */}
      <div className="bg-surface border border-hairline rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-ink">
            Select Garment Regression Model
          </h2>
          <p className="text-xs text-muted">
            {category === 'Tops / T-shirts'
              ? 'Minimum slider bound clamped to -5.0 cm (knit stretch allowance).'
              : 'Minimum slider bound automatically clamped to 0.0 cm (woven wearability constraint).'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Category regression model"
          className="inline-flex flex-wrap items-center gap-1.5 p-1 bg-elevated border border-hairline rounded-lg shrink-0"
        >
          {GARMENT_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleCategoryChange(cat)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-royal text-white shadow-xs'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Ease Sliders + Simulator Target Fit Preference + Verdict + Probability Bars + Curve */}
        <div className="lg:col-span-7 space-y-6">
          {/* 3 Ease Sliders */}
          <div className="bg-surface border border-hairline rounded-lg p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">
                Regional Ease Controls ({minEase.toFixed(1)} cm to +
                {maxEase.toFixed(1)} cm)
              </h2>
              <span className="font-mono text-xs text-royal dark:text-lavender tabular-nums">
                η = {result.eta.toFixed(3)}
              </span>
            </div>

            <div className="space-y-5">
              {(
                [
                  { key: 'bust', label: 'Bust Ease', beta: params.bBust },
                  { key: 'waist', label: 'Waist Ease', beta: params.bWaist },
                  { key: 'hips', label: 'Hips Ease', beta: params.bHips },
                ] as const
              ).map((item) => {
                const value = ease[item.key];
                const contribution = item.beta * value;
                return (
                  <div key={item.key} className="space-y-2">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-baseline gap-2.5">
                        <label
                          htmlFor={`sim-${item.key}`}
                          className="text-sm font-medium text-ink"
                        >
                          {item.label}
                        </label>
                        <span className="font-mono text-[11px] text-subtle tabular-nums">
                          β = {item.beta.toFixed(4)} · Δ ={' '}
                          {contribution >= 0 ? '+' : ''}
                          {contribution.toFixed(2)}
                        </span>
                      </div>

                      <span className="font-mono text-sm font-semibold text-ink tabular-nums">
                        {formatEase(value)}
                      </span>
                    </div>

                    <input
                      id={`sim-${item.key}`}
                      type="range"
                      min={minEase}
                      max={maxEase}
                      step={0.5}
                      value={value}
                      onChange={(e) => handleEaseChange(item.key, e.target.value)}
                      className="w-full fit-slider"
                    />
                    <div className="flex justify-between text-[11px] font-mono text-subtle tabular-nums">
                      <span>{minEase.toFixed(1)} cm</span>
                      <span>+{(maxEase / 2).toFixed(1)} cm</span>
                      <span>+{maxEase.toFixed(1)} cm</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Scenarios */}
            <div className="pt-4 border-t border-hairline space-y-2">
              <span className="text-xs font-medium text-muted block">
                Quick Ease Scenarios
              </span>
              <div className="flex flex-wrap gap-2">
                {scenarios.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => applyScenario(s.ease)}
                    className="px-3 py-1.5 text-xs font-medium bg-elevated border border-hairline text-ink rounded-md hover:border-royal dark:hover:border-lavender transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Dedicated Simulator Target Fit Preference Slider */}
          <div className="bg-surface border border-zari/35 rounded-lg p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <label
                  htmlFor="sim-target-fit"
                  className="text-sm font-semibold text-ink flex items-center gap-2"
                >
                  <SlidersHorizontal
                    className="w-4 h-4 text-royal dark:text-lavender shrink-0"
                    aria-hidden="true"
                  />
                  <span>Simulator Target Fit Preference</span>
                </label>
                <p className="text-xs text-muted">
                  Independent target for this lab ({fitBlend.shortLabel}). Desirable Ease Zone:{' '}
                  <strong className="font-mono text-ink tabular-nums">
                    {tailoring.targetMinCm.toFixed(1)}–{tailoring.targetMaxCm.toFixed(1)} cm
                  </strong>
                  .
                </p>
              </div>
              <span className="font-mono text-xs text-zari font-semibold tabular-nums">
                {fitBlend.score}/100
              </span>
            </div>

            <FitPreferenceSlider
              id="sim-target-fit"
              ariaLabel="Simulator Target Fit Preference"
              score={targetFitScore}
              onChange={setTargetFitScore}
            />
          </div>

          {/* Simulator Fit Match Verdict */}
          <div className="bg-surface border border-hairline rounded-lg p-6 space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-hairline pb-3">
              <div>
                <h2 className="font-display text-xl font-medium text-ink">
                  Simulator Fit Match Verdict
                </h2>
                <p className="text-xs text-muted">
                  Compares Tab 4’s regression fit against your Simulator Target Fit Preference ({fitBlend.shortLabel}).
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-royal dark:text-lavender tabular-nums">
                {comparison.matchScore}% Match
              </span>
            </div>

            {/* Alignment Callout */}
            <div className={`p-4 rounded-lg border space-y-1.5 ${matchCardTone}`}>
              <div className="flex items-start gap-2.5">
                {comparison.status === 'match' ? (
                  <CheckCircle2
                    className="w-4 h-4 text-sage-ok shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      comparison.status === 'tighter'
                        ? 'text-rose-tight'
                        : 'text-royal dark:text-lavender'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-semibold text-ink">
                    {comparison.headline}
                  </p>
                  <p className="text-xs text-muted leading-relaxed">
                    {comparison.guidance}
                  </p>
                </div>
              </div>
            </div>

            {/* Fair vs Major Alteration Verdict (Strictly from Tab 4 Sliders) */}
            <div className={`p-4 rounded-lg border space-y-3 ${tailoringPalette.card}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Scissors
                    className={`w-4 h-4 shrink-0 ${tailoringPalette.accent}`}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold text-ink">
                    Alteration Status · {tailoring.overallBadge}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-muted tabular-nums">
                  Target Max: +{tailoring.targetMaxCm.toFixed(1)} cm
                </span>
              </div>

              <p className="text-xs text-ink leading-relaxed">
                {tailoring.overallMessage}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                {tailoring.findings.map((f) => {
                  const p = TAILORING_TONE_STYLES[f.tone];
                  return (
                    <div
                      key={f.region}
                      className="p-2.5 rounded-md bg-surface/85 border border-hairline space-y-1"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-ink">
                          {f.region}
                        </span>
                        <span className="font-mono text-[11px] text-muted tabular-nums">
                          {formatEase(f.easeCm)}
                        </span>
                      </div>
                      <span
                        className={`inline-block text-[11px] font-medium px-2 py-0.5 rounded border ${p.pill}`}
                      >
                        {f.badgeTitle}
                      </span>
                      {f.postTailorEaseCm !== undefined && (
                        <p className="font-mono text-[10px] text-muted tabular-nums">
                          After −7 cm take-in: {formatEase(f.postTailorEaseCm)}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live Fit Probabilities */}
          <div className="bg-surface border border-hairline rounded-lg p-6 space-y-5">
            <div className="flex items-baseline justify-between border-b border-hairline pb-3">
              <div>
                <h2 className="font-display text-xl font-medium text-ink">
                  Live Fit Class Probabilities
                </h2>
                <p className="text-xs text-muted">
                  Predicted Dominant Class:{' '}
                  <strong className="text-royal dark:text-lavender">
                    {result.predictedFit}
                  </strong>
                  {' · '}Target:{' '}
                  <strong className="text-ink">{fitBlend.shortLabel}</strong>
                </p>
              </div>
              <span className="font-mono text-xs text-muted tabular-nums">
                Peak: {(result.confidence * 100).toFixed(1)}%
              </span>
            </div>

            <div className="space-y-3">
              {FIT_LEVELS.map((level) => {
                const prob = result.probabilities[level];
                const targetWeight = fitBlend.weights[level];
                const isPeak = result.predictedFit === level;
                return (
                  <div key={level} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span
                        className={
                          isPeak ? 'font-semibold text-ink' : 'text-muted'
                        }
                      >
                        {level}
                        {targetWeight > 0.05 && (
                          <span className="ml-2 font-mono text-[10px] text-zari">
                            (Target {(targetWeight * 100).toFixed(0)}%)
                          </span>
                        )}
                      </span>
                      <span className="font-mono font-medium text-ink tabular-nums">
                        {(prob * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="relative h-2.5 w-full bg-elevated rounded-sm overflow-hidden border border-hairline">
                      <motion.div
                        animate={{ scaleX: Math.max(0.004, prob) }}
                        transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                        style={{ transformOrigin: 'left center' }}
                        className={`h-full w-full ${
                          isPeak
                            ? 'bg-royal dark:bg-lavender'
                            : 'bg-ink/30 dark:bg-ink/35'
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Live Probability Response Curve across eta */}
            <div className="pt-4 border-t border-hairline space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">
                  Probability Response vs. Linear Predictor (η)
                </span>
                <span className="font-mono text-muted tabular-nums">
                  Current η = {result.eta.toFixed(2)}
                </span>
              </div>

              <svg
                viewBox={`0 0 ${plotW} ${plotH}`}
                role="img"
                aria-label="Ordinal logistic probability curves across linear predictor eta"
                className="w-full h-auto"
              >
                <rect
                  x={padL}
                  y={padT}
                  width={innerW}
                  height={innerH}
                  fill="var(--svg-board-bg)"
                  stroke="var(--border-hairline)"
                  strokeWidth="1"
                />

                {/* Y axis ticks */}
                {[0, 0.5, 1].map((tick) => (
                  <g key={tick}>
                    <line
                      x1={padL}
                      y1={probToY(tick)}
                      x2={padL + innerW}
                      y2={probToY(tick)}
                      stroke="var(--svg-grid)"
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 6}
                      y={probToY(tick) + 3.5}
                      textAnchor="end"
                      fill="var(--text-subtle)"
                      fontSize="9"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {(tick * 100).toFixed(0)}%
                    </text>
                  </g>
                ))}

                {/* Cutpoint vertical markers */}
                {[
                  { label: 'c1', val: params.cut1 },
                  { label: 'c2', val: params.cut2 },
                  { label: 'c3', val: params.cut3 },
                ].map((c) => (
                  <g key={c.label}>
                    <line
                      x1={etaToX(c.val)}
                      y1={padT}
                      x2={etaToX(c.val)}
                      y2={padT + innerH}
                      stroke="var(--svg-mannequin-stroke)"
                      strokeWidth="1"
                      strokeDasharray="2 2"
                    />
                    <text
                      x={etaToX(c.val)}
                      y={padT - 5}
                      textAnchor="middle"
                      fill="var(--text-subtle)"
                      fontSize="8.5"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {c.label}
                    </text>
                  </g>
                ))}

                {/* Curves */}
                <path
                  d={pathHugging}
                  fill="none"
                  stroke="var(--svg-tight-stroke)"
                  strokeWidth="1.8"
                />
                <path
                  d={pathFitted}
                  fill="none"
                  stroke="var(--svg-ideal-stroke)"
                  strokeWidth="1.8"
                />
                <path
                  d={pathRelaxed}
                  fill="none"
                  stroke="var(--svg-loose-stroke)"
                  strokeWidth="1.8"
                />
                <path
                  d={pathLoose}
                  fill="none"
                  stroke="var(--text-ink)"
                  strokeWidth="1.8"
                />

                {/* Live eta cursor */}
                <line
                  x1={markerX}
                  y1={padT}
                  x2={markerX}
                  y2={padT + innerH}
                  stroke="var(--text-ink)"
                  strokeWidth="1.5"
                />
                <circle
                  cx={markerX}
                  cy={padT + 4}
                  r="3.2"
                  fill="var(--royal-accent)"
                />

                {/* X axis ticks */}
                {[-3, 0, 3, 6, 9, 12, 15, 18].map((val) => (
                  <text
                    key={val}
                    x={etaToX(val)}
                    y={plotH - 8}
                    textAnchor="middle"
                    fill="var(--text-subtle)"
                    fontSize="9"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {val}
                  </text>
                ))}
              </svg>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-rose-tight inline-block" /> Hugging
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-royal inline-block" /> Fitted
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-lavender inline-block" /> Relaxed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-ink inline-block" /> Loose
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Silhouette + Mathematical Specification */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="bg-surface border border-hairline rounded-lg p-6 space-y-4">
            <div className="flex items-baseline justify-between border-b border-hairline pb-3">
              <div>
                <h2 className="font-display text-lg font-medium text-ink">
                  Live Drape Preview
                </h2>
                <p className="text-[11px] text-muted">
                  Reference mannequin (90/74/98 cm) + Tab 4 ease sliders
                </p>
              </div>
              <span className="text-xs font-mono text-muted">{category}</span>
            </div>

            <SilhouetteSvg
              body={LAB_REFERENCE_MANNEQUIN}
              ease={ease}
              category={category}
              fabricStretch={simulatedFabric}
              compact
            />
          </div>

          <div className="bg-surface border border-hairline rounded-lg p-6 space-y-4">
            <div className="flex items-baseline justify-between gap-2 border-b border-hairline pb-3">
              <h2 className="text-sm font-semibold text-ink">
                Model Coefficients, Equations &amp; Logic
              </h2>
              <span className="font-mono text-[11px] text-zari">
                {category}
              </span>
            </div>

            <div className="space-y-3 text-xs leading-relaxed">
              <div className="p-3 rounded-md bg-canvas border border-hairline space-y-1.5">
                <p className="font-semibold text-royal dark:text-lavender">
                  1. Coefficients &amp; Terms Used
                </p>
                <ul className="space-y-1 text-muted">
                  <li>
                    <strong className="text-ink font-mono">E_bust, E_waist, E_hips</strong>: Regional ease in cm (<span className="font-mono text-ink">Garment − Body</span>). Positive = roominess; negative = stretch grip.
                  </li>
                  <li>
                    <strong className="text-ink font-mono">
                      β_bust ({params.bBust}), β_waist ({params.bWaist}), β_hips ({params.bHips})
                    </strong>
                    : Learned ordinal slope weights per 1 cm of ease in {category}. Larger β means that zone shifts fit toward looser classes more strongly.
                  </li>
                  <li>
                    <strong className="text-ink font-mono">
                      Cutpoints c₁ ({params.cut1.toFixed(2)}), c₂ ({params.cut2.toFixed(2)}), c₃ ({params.cut3.toFixed(2)})
                    </strong>
                    : Threshold boundaries separating Hugging, Fitted, Relaxed, and Loose on the logit scale.
                  </li>
                </ul>
              </div>

              <div className="p-3 rounded-md bg-canvas border border-hairline space-y-1.5">
                <p className="font-semibold text-royal dark:text-lavender">
                  2. Core Equations &amp; Brief Logic
                </p>
                <ul className="space-y-1 text-muted">
                  <li>
                    <strong className="text-ink">Linear Predictor:</strong>{' '}
                    <span className="font-mono text-ink">η = β_bust·E_bust + β_waist·E_waist + β_hips·E_hips</span>
                  </li>
                  <li>
                    <strong className="text-ink">Logistic Sigmoid:</strong>{' '}
                    <span className="font-mono text-ink">σ(z) = 1 / (1 + e⁻ᶻ)</span> turns distance from each cutpoint into a smooth probability.
                  </li>
                  <li>
                    <strong className="text-ink">Tier Split:</strong>{' '}
                    <span className="font-mono text-ink">P(Y ≤ k) = σ(cₖ − η)</span>; each class gets the probability slice between neighboring cutpoints (summing to 100%), while knit tops allow ease down to −5 cm vs. ≥ 0 cm for woven kurtis/kurtas and 6–8 cm marks fair tailoring.
                  </li>
                </ul>
              </div>

              <div className="p-3 rounded-md bg-lavender-soft/65 border border-lavender/40 space-y-1">
                <p className="font-semibold text-royal dark:text-lavender">
                  3. In Plain English (Layman Logic)
                </p>
                <p className="text-ink/90">
                  Think of <strong>ease</strong> as the breathing room between your body and the fabric. We multiply how roomy the bust, waist, and hips are by how much each area matters (<span className="font-mono">β</span>) to get one overall roominess score (<span className="font-mono">η</span>). Then we compare that score against three invisible fence posts (<span className="font-mono">c₁, c₂, c₃</span>): low scores mean <strong>Hugging</strong>, middle scores mean <strong>Fitted</strong> or <strong>Relaxed</strong>, and high scores mean <strong>Loose</strong>—with smooth percentages when a garment sits near a border.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-surface border border-hairline rounded-lg p-6 space-y-4">
            <h2 className="text-sm font-semibold text-ink border-b border-hairline pb-3">
              Regression Equation & Cumulative Cutpoints
            </h2>

            <div className="p-3 bg-canvas border border-hairline rounded-md font-mono text-xs text-ink leading-relaxed tabular-nums">
              <div>
                η = ({params.bBust} × {ease.bust.toFixed(1)}) + ({params.bWaist} ×{' '}
                {ease.waist.toFixed(1)}) + ({params.bHips} × {ease.hips.toFixed(1)}) ={' '}
                <strong>{result.eta.toFixed(4)}</strong>
              </div>
            </div>

            <dl className="divide-y divide-hairline text-xs font-mono tabular-nums">
              <div className="py-2 flex justify-between">
                <dt className="text-muted">
                  P(Y ≤ Hugging) = σ({params.cut1.toFixed(4)} − η)
                </dt>
                <dd className="text-ink font-medium">
                  {(result.cumulative.leqHugging * 100).toFixed(2)}%
                </dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-muted">
                  P(Y ≤ Fitted) = σ({params.cut2.toFixed(4)} − η)
                </dt>
                <dd className="text-ink font-medium">
                  {(result.cumulative.leqFitted * 100).toFixed(2)}%
                </dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-muted">
                  P(Y ≤ Relaxed) = σ({params.cut3.toFixed(4)} − η)
                </dt>
                <dd className="text-ink font-medium">
                  {(result.cumulative.leqRelaxed * 100).toFixed(2)}%
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </section>
  );
}
