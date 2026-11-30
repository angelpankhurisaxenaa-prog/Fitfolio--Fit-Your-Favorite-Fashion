import { classifyRegionEase } from '../engine/fitModel';
import {
  BodyMeasurements,
  EaseBand,
  FabricStretchType,
  GarmentCategory,
  RegionalEase,
} from '../types/fit';

interface SilhouetteSvgProps {
  body: BodyMeasurements;
  ease: RegionalEase;
  category: GarmentCategory;
  fabricStretch: FabricStretchType;
  compact?: boolean;
}

const BAND_VARS: Record<EaseBand, { stroke: string; text: string; bg: string }> = {
  tight: {
    stroke: 'var(--svg-tight-stroke)',
    text: 'var(--svg-tight-text)',
    bg: 'var(--svg-tight-bg)',
  },
  ideal: {
    stroke: 'var(--svg-ideal-stroke)',
    text: 'var(--svg-ideal-text)',
    bg: 'var(--svg-ideal-bg)',
  },
  loose: {
    stroke: 'var(--svg-loose-stroke)',
    text: 'var(--svg-loose-text)',
    bg: 'var(--svg-loose-bg)',
  },
};

export function SilhouetteSvg({
  body,
  ease,
  category,
  fabricStretch,
  compact = false,
}: SilhouetteSvgProps) {
  const cx = 188;

  const bodyScale = 1.04;
  const clampHalf = (val: number, min: number, max: number) =>
    Math.max(min, Math.min(max, val));

  const bodyBustHalf = clampHalf((body.bust / 2) * bodyScale, 36, 74);
  const bodyWaistHalf = clampHalf((body.waist / 2) * bodyScale, 28, 70);
  const bodyHipHalf = clampHalf((body.hips / 2) * bodyScale, 40, 80);
  const shoulderHalf = clampHalf(bodyBustHalf + 7, 45, 79);

  // Scale horizontal garment width around the dress-form torso from ease
  const easePxPerCm = 1.05;
  const gBustHalf = clampHalf(bodyBustHalf + ease.bust * easePxPerCm, 31, 106);
  const gWaistHalf = clampHalf(bodyWaistHalf + ease.waist * easePxPerCm, 25, 102);
  const gHipHalf = clampHalf(bodyHipHalf + ease.hips * easePxPerCm, 34, 110);

  // Anatomical mannequin landmarks
  const yNeckStandTop = 34;
  const yNeckCollar = 54;
  const yNeckBase = 72;
  const yShoulder = 88;
  const yArmhole = 148;
  const yBust = 180;
  const yWaist = 258;
  const yHip = 338;
  const yMannequinEnd = 382;

  // Category-specific garment hem & sleeve geometry
  const hemY =
    category === 'Tops / T-shirts'
      ? 336
      : category === 'Kurtis'
        ? 426
        : 494;

  const hemHalf =
    category === 'Tops / T-shirts'
      ? Math.max(gHipHalf * 0.96, gWaistHalf + 4)
      : category === 'Kurtis'
        ? gHipHalf + 4
        : gHipHalf + 8;

  const gShoulderHalf = Math.max(shoulderHalf, gBustHalf + 2);

  const sleeveTipXOffset =
    category === 'Tops / T-shirts'
      ? 34
      : category === 'Kurtis'
        ? 48
        : 58;

  const sleeveTipY =
    category === 'Tops / T-shirts'
      ? 162
      : category === 'Kurtis'
        ? 240
        : 292;

  const sleeveCuffXOffset =
    category === 'Tops / T-shirts'
      ? 23
      : category === 'Kurtis'
        ? 35
        : 44;

  const sleeveCuffY =
    category === 'Tops / T-shirts'
      ? 186
      : category === 'Kurtis'
        ? 258
        : 310;

  const sideSlitStartY = category === 'Tops / T-shirts' ? hemY : 326;

  // Proportional Female Dress-Form / Mannequin Outline
  const mannequinPath = `
    M ${cx - 14} ${yNeckStandTop + 10}
    L ${cx - 14} ${yNeckCollar}
    Q ${cx} ${yNeckBase - 2}, ${cx + 14} ${yNeckCollar}
    L ${cx + 14} ${yNeckStandTop + 10}
    M ${cx - 15} ${yNeckCollar}
    Q ${cx - 26} ${yShoulder - 10}, ${cx - shoulderHalf} ${yShoulder}
    Q ${cx - shoulderHalf + 5} ${yArmhole - 12}, ${cx - bodyBustHalf} ${yArmhole}
    C ${cx - bodyBustHalf - 2} ${yBust + 22}, ${cx - bodyWaistHalf - 2} ${yWaist - 26}, ${cx - bodyWaistHalf} ${yWaist}
    C ${cx - bodyWaistHalf} ${yWaist + 28}, ${cx - bodyHipHalf} ${yHip - 30}, ${cx - bodyHipHalf} ${yHip}
    L ${cx - bodyHipHalf + 6} ${yMannequinEnd}
    Q ${cx} ${yMannequinEnd + 12}, ${cx + bodyHipHalf - 6} ${yMannequinEnd}
    L ${cx + bodyHipHalf} ${yHip}
    C ${cx + bodyHipHalf} ${yHip - 30}, ${cx + bodyWaistHalf} ${yWaist + 28}, ${cx + bodyWaistHalf} ${yWaist}
    C ${cx + bodyWaistHalf + 2} ${yWaist - 26}, ${cx + bodyBustHalf + 2} ${yBust + 22}, ${cx + bodyBustHalf} ${yArmhole}
    Q ${cx + shoulderHalf - 5} ${yArmhole - 12}, ${cx + shoulderHalf} ${yShoulder}
    Q ${cx + 26} ${yShoulder - 10}, ${cx + 15} ${yNeckCollar}
  `;

  // Princess-seam mannequin contour lines for realistic dress-form depth
  const leftPrincessLine = `
    M ${cx - 15} ${yNeckCollar + 14}
    Q ${cx - bodyBustHalf * 0.45} ${yBust}, ${cx - bodyWaistHalf * 0.42} ${yWaist}
    Q ${cx - bodyHipHalf * 0.44} ${yHip}, ${cx - bodyHipHalf * 0.42} ${yMannequinEnd}
  `;
  const rightPrincessLine = `
    M ${cx + 15} ${yNeckCollar + 14}
    Q ${cx + bodyBustHalf * 0.45} ${yBust}, ${cx + bodyWaistHalf * 0.42} ${yWaist}
    Q ${cx + bodyHipHalf * 0.44} ${yHip}, ${cx + bodyHipHalf * 0.42} ${yMannequinEnd}
  `;

  // Garment silhouette outer path
  const leftSleeveOuterX = cx - gShoulderHalf - sleeveTipXOffset;
  const rightSleeveOuterX = cx + gShoulderHalf + sleeveTipXOffset;
  const leftSleeveInnerX = cx - gBustHalf - sleeveCuffXOffset;
  const rightSleeveInnerX = cx + gBustHalf + sleeveCuffXOffset;

  const neckDip =
    category === 'Tops / T-shirts' ? 16 : category === 'Kurtis' ? 24 : 18;

  const garmentOuterPath = `
    M ${cx - 22} ${yNeckCollar + 4}
    Q ${cx} ${yNeckBase + neckDip}, ${cx + 22} ${yNeckCollar + 4}
    L ${cx + gShoulderHalf} ${yShoulder - 1}
    L ${rightSleeveOuterX} ${sleeveTipY}
    L ${rightSleeveInnerX} ${sleeveCuffY}
    L ${cx + gBustHalf} ${yArmhole + 7}
    C ${cx + gBustHalf} ${yBust + 22}, ${cx + gWaistHalf + 2} ${yWaist - 24}, ${cx + gWaistHalf} ${yWaist}
    C ${cx + gWaistHalf} ${yWaist + 26}, ${cx + gHipHalf} ${yHip - 28}, ${cx + gHipHalf} ${yHip}
    L ${cx + hemHalf} ${hemY}
    L ${cx - hemHalf} ${hemY}
    L ${cx - gHipHalf} ${yHip}
    C ${cx - gHipHalf} ${yHip - 28}, ${cx - gWaistHalf} ${yWaist + 26}, ${cx - gWaistHalf} ${yWaist}
    C ${cx - gWaistHalf - 2} ${yWaist - 24}, ${cx - gBustHalf} ${yBust + 22}, ${cx - gBustHalf} ${yArmhole + 7}
    L ${leftSleeveInnerX} ${sleeveCuffY}
    L ${leftSleeveOuterX} ${sleeveTipY}
    L ${cx - gShoulderHalf} ${yShoulder - 1}
    Z
  `;

  const bustClass = classifyRegionEase(ease.bust, category, fabricStretch);
  const waistClass = classifyRegionEase(ease.waist, category, fabricStretch);
  const hipsClass = classifyRegionEase(ease.hips, category, fabricStretch);

  const callouts = [
    {
      label: 'Bust',
      y: yBust,
      gHalf: gBustHalf,
      gCm: Number((body.bust + ease.bust).toFixed(1)),
      easeCm: ease.bust,
      band: bustClass.band,
      statusText:
        ease.bust < 0 && category !== 'Tops / T-shirts'
          ? 'Mismatch'
          : ease.bust < -5
            ? 'Unwearable'
            : bustClass.band === 'tight'
              ? 'Tight'
              : bustClass.band === 'ideal'
                ? 'Balanced'
                : 'Loose',
    },
    {
      label: 'Waist',
      y: yWaist,
      gHalf: gWaistHalf,
      gCm: Number((body.waist + ease.waist).toFixed(1)),
      easeCm: ease.waist,
      band: waistClass.band,
      statusText:
        ease.waist < 0 && category !== 'Tops / T-shirts'
          ? 'Mismatch'
          : ease.waist < -5
            ? 'Unwearable'
            : waistClass.band === 'tight'
              ? 'Tight'
              : waistClass.band === 'ideal'
                ? 'Balanced'
                : 'Loose',
    },
    {
      label: 'Hips',
      y: yHip,
      gHalf: gHipHalf,
      gCm: Number((body.hips + ease.hips).toFixed(1)),
      easeCm: ease.hips,
      band: hipsClass.band,
      statusText:
        ease.hips < 0 && category !== 'Tops / T-shirts'
          ? 'Mismatch'
          : ease.hips < -5
            ? 'Unwearable'
            : hipsClass.band === 'tight'
              ? 'Tight'
              : hipsClass.band === 'ideal'
                ? 'Balanced'
                : 'Loose',
    },
  ];

  const formatEase = (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(1)} cm`;

  // Helper to compute sleeve cuff hem stitch line inset
  const lerpPt = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    t: number
  ) => ({
    x: x1 + (x2 - x1) * t,
    y: y1 + (y2 - y1) * t,
  });

  const rCuffA = lerpPt(cx + gShoulderHalf, yShoulder - 1, rightSleeveOuterX, sleeveTipY, 0.85);
  const rCuffB = lerpPt(cx + gBustHalf, yArmhole + 7, rightSleeveInnerX, sleeveCuffY, 0.85);
  const lCuffA = lerpPt(cx - gShoulderHalf, yShoulder - 1, leftSleeveOuterX, sleeveTipY, 0.85);
  const lCuffB = lerpPt(cx - gBustHalf, yArmhole + 7, leftSleeveInnerX, sleeveCuffY, 0.85);

  return (
    <div className="w-full flex flex-col items-center">
      <svg
        viewBox="0 0 468 552"
        role="img"
        aria-label={`Detailed technical fashion flat-sketch for ${category} overlaid on proportional dress form`}
        className={`w-full h-auto ${compact ? 'max-w-[360px]' : 'max-w-[445px]'}`}
      >
        <defs>
          <pattern
            id="fitfolio-draft-grid"
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 20 0 L 0 0 0 20"
              fill="none"
              stroke="var(--svg-grid)"
              strokeWidth="0.7"
            />
          </pattern>
        </defs>

        {/* Drafting board background */}
        <rect
          x="10"
          y="10"
          width="448"
          height="532"
          rx="6"
          fill="var(--svg-board-bg)"
          stroke="var(--border-hairline)"
          strokeWidth="1"
        />
        <rect
          x="10"
          y="10"
          width="448"
          height="532"
          rx="6"
          fill="url(#fitfolio-draft-grid)"
          opacity="0.85"
        />

        {/* Top technical plate label */}
        <text
          x="24"
          y="30"
          fill="var(--text-subtle)"
          fontSize="9.5"
          fontFamily="IBM Plex Mono, monospace"
        >
          {category.toUpperCase()} FLAT SKETCH ·{' '}
          {category === 'Tops / T-shirts'
            ? 'RIBBED CREW / UPPER-HIP HEM'
            : category === 'Kurtis'
              ? 'MANDARIN V-NECK / 3-4 SLEEVE / CHAAK'
              : 'EMBROIDERED PLACKET / KNEE HEM'}
        </text>

        {/* Center front datum line */}
        <line
          x1={cx}
          y1="38"
          x2={cx}
          y2="516"
          stroke="var(--svg-grid)"
          strokeWidth="1"
          strokeDasharray="3 4"
        />

        {/* Dress-form finial neck cap & waist tape */}
        <ellipse
          cx={cx}
          cy={yNeckStandTop + 8}
          rx="14"
          ry="3.5"
          fill="none"
          stroke="var(--svg-mannequin-stroke)"
          strokeWidth="1.1"
        />
        <line
          x1={cx}
          y1={yNeckStandTop}
          x2={cx}
          y2={yNeckStandTop + 5}
          stroke="var(--svg-mannequin-stroke)"
          strokeWidth="1.5"
        />

        {/* Garment Flat Fill & Crisp Outline */}
        <path
          d={garmentOuterPath}
          fill="var(--svg-garment-fill)"
          fillOpacity="0.72"
          stroke="var(--svg-garment-stroke)"
          strokeWidth="1.75"
          strokeLinejoin="round"
          className="transition-all duration-200"
        />

        {/* Set-in Armhole Seams */}
        <path
          d={`M ${cx - gShoulderHalf} ${yShoulder - 1} Q ${cx - gBustHalf - 5} ${yArmhole - 14}, ${cx - gBustHalf} ${yArmhole + 7}`}
          fill="none"
          stroke="var(--svg-stitch)"
          strokeWidth="1"
          strokeDasharray="2.5 2"
        />
        <path
          d={`M ${cx + gShoulderHalf} ${yShoulder - 1} Q ${cx + gBustHalf + 5} ${yArmhole - 14}, ${cx + gBustHalf} ${yArmhole + 7}`}
          fill="none"
          stroke="var(--svg-stitch)"
          strokeWidth="1"
          strokeDasharray="2.5 2"
        />

        {/* Sleeve cuff twin-needle stitch lines */}
        <line
          x1={rCuffA.x}
          y1={rCuffA.y}
          x2={rCuffB.x}
          y2={rCuffB.y}
          stroke="var(--svg-stitch)"
          strokeWidth="0.9"
          strokeDasharray="2.5 2"
        />
        <line
          x1={lCuffA.x}
          y1={lCuffA.y}
          x2={lCuffB.x}
          y2={lCuffB.y}
          stroke="var(--svg-stitch)"
          strokeWidth="0.9"
          strokeDasharray="2.5 2"
        />

        {/* Category-Specific Technical Details */}
        {category === 'Tops / T-shirts' && (
          <g>
            {/* Ribbed Crew-Neck Trim */}
            <path
              d={`M ${cx - 22} ${yNeckCollar + 4} Q ${cx} ${yNeckBase + neckDip}, ${cx + 22} ${yNeckCollar + 4}`}
              fill="none"
              stroke="var(--svg-garment-stroke)"
              strokeWidth="1.3"
            />
            <path
              d={`M ${cx - 25} ${yNeckCollar + 6} Q ${cx} ${yNeckBase + neckDip + 7}, ${cx + 25} ${yNeckCollar + 6}`}
              fill="none"
              stroke="var(--svg-stitch)"
              strokeWidth="1"
              strokeDasharray="1.8 1.8"
            />
            {/* Back neck tape arc */}
            <path
              d={`M ${cx - 21} ${yNeckCollar + 4} Q ${cx} ${yNeckCollar + 12}, ${cx + 21} ${yNeckCollar + 4}`}
              fill="none"
              stroke="var(--svg-stitch)"
              strokeWidth="0.9"
            />
            {/* Subtle fabric drape / tension folds near side bust & waist */}
            <path
              d={`M ${cx - gBustHalf + 6} ${yArmhole + 18} Q ${cx - gBustHalf + 18} ${yBust + 18}, ${cx - gWaistHalf + 14} ${yWaist - 10}`}
              fill="none"
              stroke="var(--svg-stitch)"
              strokeWidth="0.85"
              opacity="0.65"
            />
            <path
              d={`M ${cx + gBustHalf - 6} ${yArmhole + 18} Q ${cx + gBustHalf - 18} ${yBust + 18}, ${cx + gWaistHalf - 14} ${yWaist - 10}`}
              fill="none"
              stroke="var(--svg-stitch)"
              strokeWidth="0.85"
              opacity="0.65"
            />
            {/* Twin-needle coverstitch bottom hem */}
            <line
              x1={cx - hemHalf + 2}
              y1={hemY - 5}
              x2={cx + hemHalf - 2}
              y2={hemY - 5}
              stroke="var(--svg-stitch)"
              strokeWidth="0.9"
              strokeDasharray="3 2"
            />
          </g>
        )}

        {category === 'Kurtis' && (
          <g>
            {/* Mandarin V-Notch Collar & Placket */}
            <path
              d={`M ${cx - 22} ${yNeckCollar + 4} L ${cx - 10} ${yNeckBase + 8} L ${cx} ${yNeckBase + 28} L ${cx + 10} ${yNeckBase + 8} L ${cx + 22} ${yNeckCollar + 4}`}
              fill="none"
              stroke="var(--svg-garment-stroke)"
              strokeWidth="1.25"
            />
            <rect
              x={cx - 5}
              y={yNeckBase + 28}
              width="10"
              height="68"
              fill="none"
              stroke="var(--svg-garment-stroke)"
              strokeWidth="1"
            />
            {/* Placket decorative stitching & buttons */}
            {[0, 1, 2, 3].map((i) => (
              <g key={i}>
                <circle
                  cx={cx}
                  cy={yNeckBase + 38 + i * 15}
                  r="1.8"
                  fill="var(--svg-garment-stroke)"
                />
                <line
                  x1={cx - 3.5}
                  y1={yNeckBase + 38 + i * 15}
                  x2={cx + 3.5}
                  y2={yNeckBase + 38 + i * 15}
                  stroke="var(--svg-stitch)"
                  strokeWidth="0.7"
                />
              </g>
            ))}
            {/* Side slits (chaak) starting near hip with bar-tack marks */}
            <line
              x1={cx - hemHalf}
              y1={sideSlitStartY}
              x2={cx - hemHalf}
              y2={hemY}
              stroke="var(--svg-ideal-stroke)"
              strokeWidth="1.4"
              strokeDasharray="3 2"
            />
            <line
              x1={cx + hemHalf}
              y1={sideSlitStartY}
              x2={cx + hemHalf}
              y2={hemY}
              stroke="var(--svg-ideal-stroke)"
              strokeWidth="1.4"
              strokeDasharray="3 2"
            />
            <line
              x1={cx - hemHalf - 3}
              y1={sideSlitStartY}
              x2={cx - hemHalf + 3}
              y2={sideSlitStartY}
              stroke="var(--svg-garment-stroke)"
              strokeWidth="1.2"
            />
            <line
              x1={cx + hemHalf - 3}
              y1={sideSlitStartY}
              x2={cx + hemHalf + 3}
              y2={sideSlitStartY}
              stroke="var(--svg-garment-stroke)"
              strokeWidth="1.2"
            />
            {/* Subtle vertical drape folds */}
            <line
              x1={cx - gWaistHalf * 0.52}
              y1={yWaist + 38}
              x2={cx - hemHalf * 0.56}
              y2={hemY - 14}
              stroke="var(--svg-stitch)"
              strokeWidth="0.8"
              opacity="0.55"
            />
            <line
              x1={cx + gWaistHalf * 0.52}
              y1={yWaist + 38}
              x2={cx + hemHalf * 0.56}
              y2={hemY - 14}
              stroke="var(--svg-stitch)"
              strokeWidth="0.8"
              opacity="0.55"
            />
            {/* Hem fold stitch */}
            <line
              x1={cx - hemHalf + 2}
              y1={hemY - 6}
              x2={cx + hemHalf - 2}
              y2={hemY - 6}
              stroke="var(--svg-stitch)"
              strokeWidth="0.9"
              strokeDasharray="3 2"
            />
          </g>
        )}

        {category === 'Kurtas' && (
          <g>
            {/* Structured Mandarin Collar Band */}
            <path
              d={`M ${cx - 22} ${yNeckCollar + 3} Q ${cx} ${yNeckCollar + 14}, ${cx + 22} ${yNeckCollar + 3} L ${cx + 20} ${yNeckBase - 2} Q ${cx} ${yNeckBase + 9}, ${cx - 20} ${yNeckBase - 2} Z`}
              fill="var(--svg-board-bg)"
              fillOpacity="0.6"
              stroke="var(--svg-garment-stroke)"
              strokeWidth="1.2"
            />
            {/* Embroidered Center Placket */}
            <rect
              x={cx - 7}
              y={yNeckBase + 4}
              width="14"
              height="92"
              fill="none"
              stroke="var(--svg-garment-stroke)"
              strokeWidth="1.1"
            />
            <rect
              x={cx - 4.5}
              y={yNeckBase + 7}
              width="9"
              height="86"
              fill="none"
              stroke="var(--svg-stitch)"
              strokeWidth="0.7"
              strokeDasharray="2 1.5"
            />
            {/* Diamond embroidery & buttons */}
            {[0, 1, 2, 3, 4].map((i) => {
              const py = yNeckBase + 16 + i * 16;
              return (
                <g key={i}>
                  <path
                    d={`M ${cx} ${py - 3} L ${cx + 3} ${py} L ${cx} ${py + 3} L ${cx - 3} ${py} Z`}
                    fill="none"
                    stroke="var(--svg-ideal-stroke)"
                    strokeWidth="0.9"
                  />
                  <circle cx={cx} cy={py} r="1" fill="var(--svg-garment-stroke)" />
                </g>
              );
            })}
            {/* Deep side slits (chaak) */}
            <line
              x1={cx - hemHalf}
              y1={sideSlitStartY}
              x2={cx - hemHalf}
              y2={hemY}
              stroke="var(--svg-ideal-stroke)"
              strokeWidth="1.5"
              strokeDasharray="3 2"
            />
            <line
              x1={cx + hemHalf}
              y1={sideSlitStartY}
              x2={cx + hemHalf}
              y2={hemY}
              stroke="var(--svg-ideal-stroke)"
              strokeWidth="1.5"
              strokeDasharray="3 2"
            />
            {/* Flowing vertical drape lines & decorative bottom border */}
            <line
              x1={cx - gWaistHalf * 0.55}
              y1={yWaist + 46}
              x2={cx - hemHalf * 0.62}
              y2={hemY - 18}
              stroke="var(--svg-stitch)"
              strokeWidth="0.8"
              opacity="0.5"
            />
            <line
              x1={cx + gWaistHalf * 0.55}
              y1={yWaist + 46}
              x2={cx + hemHalf * 0.62}
              y2={hemY - 18}
              stroke="var(--svg-stitch)"
              strokeWidth="0.8"
              opacity="0.5"
            />
            <line
              x1={cx - hemHalf + 2}
              y1={hemY - 12}
              x2={cx + hemHalf - 2}
              y2={hemY - 12}
              stroke="var(--svg-stitch)"
              strokeWidth="0.9"
              strokeDasharray="3 2"
            />
            <line
              x1={cx - hemHalf + 2}
              y1={hemY - 5}
              x2={cx + hemHalf - 2}
              y2={hemY - 5}
              stroke="var(--svg-garment-stroke)"
              strokeWidth="1"
            />
          </g>
        )}

        {/* Inner Proportional Dress-Form / Mannequin Outline (Dotted) */}
        <path
          d={mannequinPath}
          fill="none"
          stroke="var(--svg-mannequin-stroke)"
          strokeWidth="1.4"
          strokeDasharray="4 3"
          strokeLinejoin="round"
          className="transition-all duration-200"
        />
        {/* Princess seam dress-form lines */}
        <path
          d={leftPrincessLine}
          fill="none"
          stroke="var(--svg-mannequin-stroke)"
          strokeWidth="0.85"
          strokeDasharray="2 3"
          opacity="0.7"
        />
        <path
          d={rightPrincessLine}
          fill="none"
          stroke="var(--svg-mannequin-stroke)"
          strokeWidth="0.85"
          strokeDasharray="2 3"
          opacity="0.7"
        />

        {/* Horizontal Measurement Arrows & Color-Coded Ease Badges */}
        {callouts.map((c) => {
          const palette = BAND_VARS[c.band];
          const xLeft = cx - c.gHalf;
          const xRight = cx + c.gHalf;
          const leaderEnd = 330;

          return (
            <g key={c.label}>
              {/* Measurement line */}
              <line
                x1={xLeft + 3}
                y1={c.y}
                x2={xRight - 3}
                y2={c.y}
                stroke={palette.stroke}
                strokeWidth="1.75"
              />
              {/* Left arrowhead */}
              <polygon
                points={`${xLeft},${c.y} ${xLeft + 6},${c.y - 3.2} ${xLeft + 6},${c.y + 3.2}`}
                fill={palette.stroke}
              />
              {/* Right arrowhead */}
              <polygon
                points={`${xRight},${c.y} ${xRight - 6},${c.y - 3.2} ${xRight - 6},${c.y + 3.2}`}
                fill={palette.stroke}
              />

              {/* Leader connector to ease badge */}
              <line
                x1={xRight}
                y1={c.y}
                x2={leaderEnd}
                y2={c.y}
                stroke={palette.stroke}
                strokeWidth="1"
                strokeDasharray="2 2"
              />

              {/* Ease badge box */}
              <rect
                x={leaderEnd + 4}
                y={c.y - 20}
                width="112"
                height="40"
                rx="4"
                fill={palette.bg}
                stroke={palette.stroke}
                strokeWidth="0.9"
              />
              <text
                x={leaderEnd + 11}
                y={c.y - 4.5}
                fill="var(--text-ink)"
                fontSize="10.5"
                fontWeight="600"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {c.label}: {formatEase(c.easeCm)}
              </text>
              <text
                x={leaderEnd + 11}
                y={c.y + 11.5}
                fill={palette.text}
                fontSize="9.5"
                fontFamily="IBM Plex Mono, monospace"
              >
                {c.statusText} · {c.gCm}cm
              </text>
            </g>
          );
        })}

        {/* Technical Key Footer inside SVG */}
        <g transform="translate(24, 524)">
          <line
            x1="0"
            y1="0"
            x2="18"
            y2="0"
            stroke="var(--svg-mannequin-stroke)"
            strokeWidth="1.4"
            strokeDasharray="4 3"
          />
          <text
            x="23"
            y="3.5"
            fill="var(--text-muted)"
            fontSize="9.5"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Dress Form
          </text>

          <line
            x1="84"
            y1="0"
            x2="102"
            y2="0"
            stroke="var(--svg-garment-stroke)"
            strokeWidth="1.75"
          />
          <text
            x="107"
            y="3.5"
            fill="var(--text-ink)"
            fontSize="9.5"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Garment
          </text>

          <rect x="164" y="-4" width="8" height="8" rx="1.5" fill="var(--svg-tight-stroke)" />
          <text
            x="176"
            y="3.5"
            fill="var(--text-muted)"
            fontSize="9.5"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Tight
          </text>

          <rect x="218" y="-4" width="8" height="8" rx="1.5" fill="var(--svg-ideal-stroke)" />
          <text
            x="230"
            y="3.5"
            fill="var(--text-muted)"
            fontSize="9.5"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Ideal
          </text>

          <rect x="272" y="-4" width="8" height="8" rx="1.5" fill="var(--svg-loose-stroke)" />
          <text
            x="284"
            y="3.5"
            fill="var(--text-muted)"
            fontSize="9.5"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Loose
          </text>
        </g>
      </svg>
    </div>
  );
}
