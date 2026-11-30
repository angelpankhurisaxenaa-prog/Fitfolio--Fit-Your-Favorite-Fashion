import { jsPDF } from 'jspdf';
import { cmToInches, compareFitToPreference } from './fitModel';
import {
  GarmentSpec,
  RegionAdvisory,
  RegionalEase,
  RegressionResult,
  SizeComparisonResult,
  TailoringAdvisorResult,
  UserProfile,
  WearabilityStatus,
} from '../types/fit';

export interface FitReportPdfInput {
  profile: UserProfile;
  garment: GarmentSpec;
  ease: RegionalEase;
  wearability: WearabilityStatus;
  regression: RegressionResult;
  comparison: ReturnType<typeof compareFitToPreference>;
  preferenceLabel: string;
  preferenceSourceLabel: string;
  bestSizeRow?: SizeComparisonResult;
  advisories: RegionAdvisory[];
  fabricWarning: string | null;
  tailoring: TailoringAdvisorResult;
}

function pdfSafe(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=')
    .replace(/\u00B7/g, '|')
    .replace(/\u00D7/g, 'x')
    .replace(/\u03B7/g, 'eta')
    .replace(/\u03B2/g, 'beta')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function slugifyFilePart(value: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'garment';
}

export function downloadFitReportPdf(input: FitReportPdfInput): void {
  const {
    profile,
    garment,
    ease,
    wearability,
    regression,
    comparison,
    preferenceLabel,
    preferenceSourceLabel,
    bestSizeRow,
    advisories,
    fabricWarning,
    tailoring,
  } = input;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 18;
    }
  };

  const drawSectionHeader = (title: string) => {
    ensureSpace(14);
    doc.setDrawColor(180, 178, 212);
    doc.setLineWidth(0.35);
    doc.line(margin, y, margin + contentWidth, y);
    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(61, 79, 178); // Periwinkle royal blue
    doc.text(pdfSafe(title), margin, y);
    y += 5.5;
  };

  const writeWrapped = (
    text: string,
    options?: {
      x?: number;
      maxWidth?: number;
      fontSize?: number;
      bold?: boolean;
      color?: [number, number, number];
      lineGap?: number;
    }
  ) => {
    const x = options?.x ?? margin;
    const maxWidth = options?.maxWidth ?? contentWidth;
    const fontSize = options?.fontSize ?? 9.5;
    const lineGap = options?.lineGap ?? 4.3;
    const color = options?.color ?? [45, 45, 52];

    doc.setFont('helvetica', options?.bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);

    const lines = doc.splitTextToSize(pdfSafe(text), maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(lineGap + 2);
      doc.text(line, x, y);
      y += lineGap;
    }
  };

  const formatEase = (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(1)} cm`;

  // Top Header Band (Printer-friendly light tint)
  doc.setFillColor(244, 242, 251);
  doc.setDrawColor(180, 172, 219);
  doc.roundedRect(margin, y - 5, contentWidth, 24, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(26, 24, 34);
  doc.text('Fitfolio | Personalised Fit & Tailoring Summary', margin + 4, y + 3);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(85, 82, 102);
  const generatedStamp = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  doc.text(
    pdfSafe(`Generated: ${generatedStamp} | Regional Ease & Ordinal Fit Report`),
    margin + 4,
    y + 9.5
  );
  doc.text(
    pdfSafe(
      `Profile: ${profile.profileName?.trim() || 'My Saved Profile'} | Target Fit: ${preferenceLabel} (${preferenceSourceLabel})`
    ),
    margin + 4,
    y + 14.5
  );
  y += 26;

  // 1. User Body Measurements
  drawSectionHeader('1. User Measurements & Fit Preference');
  const bodyRows: Array<[string, number]> = [
    ['Bust', profile.measurements.bust],
    ['Waist', profile.measurements.waist],
    ['Hips', profile.measurements.hips],
  ];

  const colW = contentWidth / 3;
  ensureSpace(16);
  bodyRows.forEach(([label, cm], idx) => {
    const bx = margin + idx * colW;
    doc.setFillColor(250, 249, 253);
    doc.setDrawColor(216, 212, 232);
    doc.roundedRect(bx, y, colW - 3, 14, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(61, 79, 178);
    doc.text(label, bx + 3, y + 5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(26, 24, 34);
    doc.text(
      `${cm.toFixed(1)} cm (${cmToInches(cm).toFixed(1)} in)`,
      bx + 3,
      y + 10.5
    );
  });
  y += 19;

  // 2. Selected Garment & Regional Ease Comparison
  drawSectionHeader('2. Selected Garment & Size Comparison');
  writeWrapped(
    `Garment: ${garment.productName || 'Untitled Garment'}`,
    { bold: true, fontSize: 10, color: [26, 24, 34] }
  );
  writeWrapped(
    `Category: ${garment.category} | Fabric Stretch: ${garment.fabricStretch} | Selected Size: ${garment.selectedSize}` +
      (bestSizeRow && bestSizeRow.available
        ? ` | Best Match: Size ${bestSizeRow.size} (${bestSizeRow.matchScore}% match)`
        : ''),
    { fontSize: 9, color: [75, 72, 90] }
  );
  y += 2;

  // Compact table header
  ensureSpace(26);
  doc.setFillColor(240, 238, 250);
  doc.rect(margin, y, contentWidth, 6.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(40, 38, 52);
  doc.text('Region', margin + 2.5, y + 4.5);
  doc.text('My Body', margin + 35, y + 4.5);
  doc.text(`Size ${garment.selectedSize} Garment`, margin + 76, y + 4.5);
  doc.text('Ease (Garment - Body)', margin + 126, y + 4.5);
  y += 6.5;

  const regionTable: Array<{
    region: string;
    body: number;
    spec: number;
    easeVal: number;
  }> = [
    {
      region: 'Bust',
      body: profile.measurements.bust,
      spec: garment.measurements.bust,
      easeVal: ease.bust,
    },
    {
      region: 'Waist',
      body: profile.measurements.waist,
      spec: garment.measurements.waist,
      easeVal: ease.waist,
    },
    {
      region: 'Hips',
      body: profile.measurements.hips,
      spec: garment.measurements.hips,
      easeVal: ease.hips,
    },
  ];

  regionTable.forEach((row, idx) => {
    doc.setDrawColor(225, 222, 235);
    if (idx % 2 === 1) {
      doc.setFillColor(251, 250, 254);
      doc.rect(margin, y, contentWidth, 6.5, 'F');
    }
    doc.line(margin, y + 6.5, margin + contentWidth, y + 6.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(26, 24, 34);
    doc.text(row.region, margin + 2.5, y + 4.5);

    doc.setFont('helvetica', 'normal');
    doc.text(
      `${row.body.toFixed(1)} cm (${cmToInches(row.body).toFixed(1)} in)`,
      margin + 35,
      y + 4.5
    );
    doc.text(
      `${row.spec.toFixed(1)} cm (${cmToInches(row.spec).toFixed(1)} in)`,
      margin + 76,
      y + 4.5
    );

    doc.setFont('helvetica', 'bold');
    doc.text(formatEase(row.easeVal), margin + 126, y + 4.5);
    y += 6.5;
  });
  y += 5;

  // 3. ML Fit Prediction & Wearability
  drawSectionHeader('3. Fit Prediction & Wearability Verdict');
  writeWrapped(
    `Predicted Fit: ${regression.predictedFit} (${(regression.confidence * 100).toFixed(1)}% probability) | Fit Index: ${comparison.expectedFitScore.toFixed(0)}/100 vs. Target ${preferenceLabel}`,
    { bold: true, fontSize: 9.5, color: [26, 24, 34] }
  );
  writeWrapped(
    `Probabilities -> Hugging: ${(regression.probabilities.Hugging * 100).toFixed(1)}% | Fitted: ${(regression.probabilities.Fitted * 100).toFixed(1)}% | Relaxed: ${(regression.probabilities.Relaxed * 100).toFixed(1)}% | Loose: ${(regression.probabilities.Loose * 100).toFixed(1)}%`,
    { fontSize: 8.8, color: [75, 72, 90] }
  );
  writeWrapped(`${comparison.headline}: ${comparison.guidance}`, {
    fontSize: 9,
    color: [45, 45, 52],
  });

  if (!wearability.isWearable) {
    writeWrapped(`Wearability Alert: ${wearability.summaryMessage}`, {
      bold: true,
      fontSize: 9,
      color: [168, 42, 68],
    });
  }
  y += 2;

  // 4. Tailoring & Alteration Advice
  drawSectionHeader('4. Tailoring & Alteration Advice');
  writeWrapped(
    `Overall Verdict: ${tailoring.overallBadge} | Target Ease Zone: ${tailoring.targetMinCm.toFixed(1)}-${tailoring.targetMaxCm.toFixed(1)} cm`,
    { bold: true, fontSize: 9.5, color: [26, 24, 34] }
  );
  writeWrapped(tailoring.overallMessage, {
    fontSize: 9,
    color: [45, 45, 52],
  });
  y += 1.5;

  for (const finding of tailoring.findings) {
    const postTailor =
      finding.postTailorEaseCm !== undefined
        ? ` (After -7 cm take-in: ${formatEase(finding.postTailorEaseCm)})`
        : '';
    writeWrapped(
      `- ${finding.region} [${finding.badgeTitle} | Ease ${formatEase(finding.easeCm)}${postTailor}]: ${finding.message}`,
      { x: margin + 2, maxWidth: contentWidth - 2, fontSize: 8.8 }
    );
  }
  y += 2;

  // 5. Regional & Fabric Notes
  drawSectionHeader('5. Regional Ease & Fabric Notes');
  for (const adv of advisories) {
    writeWrapped(
      `- ${adv.region} (${adv.statusLabel}, ${formatEase(adv.easeCm)}): ${adv.advice}`,
      { x: margin + 2, maxWidth: contentWidth - 2, fontSize: 8.8 }
    );
  }
  writeWrapped(
    `Fabric Assessment (${garment.fabricStretch}): ${
      fabricWarning ||
      `Selected ease profile is compatible with ${garment.fabricStretch.toLowerCase()} behavior in ${garment.category}. No fabric distortion or seam strain detected.`
    }`,
    { fontSize: 8.8, color: [65, 62, 80] }
  );

  // Footer
  ensureSpace(10);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(120, 118, 136);
  doc.text(
    'Fitfolio - Personalised Clothing Fit Analysis System | Printable Summary',
    margin,
    pageHeight - 10
  );

  const fileSlug = slugifyFilePart(garment.productName || garment.category);
  const sizeSlug = slugifyFilePart(garment.selectedSize);
  doc.save(`fitfolio-report-${fileSlug}-size-${sizeSlug}.pdf`);
}
