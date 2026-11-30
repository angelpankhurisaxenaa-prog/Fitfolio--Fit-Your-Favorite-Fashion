import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clipboard,
  ExternalLink,
  ImageUp,
  Info,
  Link2,
  Loader2,
  Ruler,
  X,
} from 'lucide-react';
import {
  DEFAULT_CHARTS_BY_CATEGORY,
  DEMO_PRODUCTS,
  FABRIC_STRETCH_TYPES,
  GARMENT_CATEGORIES,
  classifyRegionEase,
  cmToInches,
  computeRegionalEase,
  evaluateWearability,
  getFitPreferenceBlend,
  inchesToCm,
  normalizeExtractedChartToFullSpectrum,
} from '../engine/fitModel';
import {
  BodyMeasurements,
  ExtractGarmentApiResponse,
  FULL_SIZE_SPECTRUM,
  FabricStretchType,
  GarmentCategory,
  GarmentSpec,
  GroundingSource,
  MeasurementUnit,
  SizeCode,
} from '../types/fit';

import { LotusEmblem } from './DesiMotif';
import { FitPreferenceSlider } from './FitPreferenceSlider';

interface TabGarmentProps {
  body: BodyMeasurements;
  bodyFitScore: number;
  garment: GarmentSpec;
  onUpdateGarment: (next: GarmentSpec) => void;
  onAnalyzeFit: () => void;
}

export function TabGarment({
  body,
  bodyFitScore,
  garment,
  onUpdateGarment,
  onAnalyzeFit,
}: TabGarmentProps) {
  const [urlInput, setUrlInput] = useState(
    garment.sourceUrl || DEMO_PRODUCTS[1].sourceUrl || ''
  );
  const [showManualBackup, setShowManualBackup] = useState(false);
  const [hasExtractedReview, setHasExtractedReview] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractStatus, setExtractStatus] = useState<{
    kind: 'lavender' | 'success' | 'error';
    text: string;
  } | null>(null);
  const [groundingSources, setGroundingSources] = useState<GroundingSource[]>([]);

  const [pasteText, setPasteText] = useState('');
  const [screenshotFile, setScreenshotFile] = useState<{
    name: string;
    mimeType: string;
    base64: string;
    previewUrl: string;
  } | null>(null);
  const pasteTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const ease = computeRegionalEase(garment.measurements, body);
  const wearability = evaluateWearability(garment.category, ease);

  const handleSelectDemoProduct = (preset: GarmentSpec) => {
    setUrlInput(preset.sourceUrl || '');
    setGroundingSources([]);
    setHasExtractedReview(true);
    setExtractStatus({
      kind: 'success',
      text: `${preset.productName} loaded (${preset.sizeChart.filter((r) => r.available).map((r) => r.size).join(', ')} available). Crosscheck the cloth type, fabric stretch, and measurements below, then click Proceed to Fit Report.`,
    });
    onUpdateGarment({
      ...preset,
      preferredFitScore: garment.preferredFitScore,
      measurements: { ...preset.measurements },
      sizeChart: preset.sizeChart.map((r) => ({ ...r })),
    });
  };

  const applyApiExtractionResult = (
    data: ExtractGarmentApiResponse,
    fallbackName?: string
  ): boolean => {
    const nextCategory = data.category || garment.category;
    const nextFabric = data.fabricStretch || garment.fabricStretch;
    setGroundingSources(data.groundingSources || []);

    if (data.extractedChart && data.extractedChart.length > 0) {
      const { chart } = normalizeExtractedChartToFullSpectrum(
        data.extractedChart,
        nextCategory,
        'cm',
        false
      );

      const firstAvailable = chart.find((r) => r.available) || chart[3];
      onUpdateGarment({
        ...garment,
        id: undefined,
        productName: data.productName || fallbackName || garment.productName,
        marketplace: data.marketplace,
        sourceUrl: data.sourceUrl || garment.sourceUrl,
        category: nextCategory,
        fabricStretch: nextFabric,
        displayUnit: data.detectedUnit || garment.displayUnit,
        selectedSize: firstAvailable.size,
        measurements: {
          bust: firstAvailable.bust,
          waist: firstAvailable.waist,
          hips: firstAvailable.hips,
        },
        sizeChart: chart,
        provenance: data.usedGemini ? 'gemini-extracted' : 'live-verified',
        provenanceNote: data.message,
      });

      setExtractStatus({
        kind: 'success',
        text: `${data.message} Crosscheck the garment category, fabric stretch, and measurements below, then click Proceed to Fit Report.`,
      });
      setHasExtractedReview(true);
      return true;
    }

    let nextChart = DEFAULT_CHARTS_BY_CATEGORY[nextCategory].map((r) => ({
      ...r,
    }));

    if (data.availableSizes && data.availableSizes.length > 0) {
      const availSet = new Set(data.availableSizes);
      nextChart = nextChart.map((r) => ({
        ...r,
        available: availSet.has(r.size),
      }));
    }

    const firstAvailable = nextChart.find((r) => r.available) || nextChart[3];

    onUpdateGarment({
      ...garment,
      id: undefined,
      productName: data.productName || fallbackName || garment.productName,
      marketplace: data.marketplace,
      sourceUrl: data.sourceUrl || garment.sourceUrl,
      category: nextCategory,
      fabricStretch: nextFabric,
      selectedSize: firstAvailable.size,
      measurements: {
        bust: firstAvailable.bust,
        waist: firstAvailable.waist,
        hips: firstAvailable.hips,
      },
      sizeChart: nextChart,
      provenance: 'live-partial',
      provenanceNote: data.message,
    });

    setExtractStatus({
      kind: 'lavender',
      text: data.message,
    });
    setShowManualBackup(true);
    setTimeout(() => pasteTextareaRef.current?.focus(), 60);
    return false;
  };

  const runExtraction = async (overrides?: {
    url?: string;
    pastedText?: string;
    imageBase64?: string;
    imageMimeType?: string;
  }) => {
    const activeUrl = (overrides?.url ?? urlInput).trim();
    const activePaste = (overrides?.pastedText ?? pasteText).trim();
    const activeImageB64 = overrides?.imageBase64 ?? screenshotFile?.base64;
    const activeImageMime =
      overrides?.imageMimeType ?? screenshotFile?.mimeType;

    if (!activeUrl && !activePaste && !activeImageB64) {
      setExtractStatus({
        kind: 'lavender',
        text: 'Paste a product URL above to automatically extract sizing and jump to your Fit Report.',
      });
      return;
    }

    setIsExtracting(true);
    setExtractStatus(null);

    try {
      const response = await fetch('/api/extract-garment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: activeUrl || undefined,
          pastedText: activePaste || undefined,
          imageBase64: activeImageB64 || undefined,
          imageMimeType: activeImageMime || undefined,
          unitHint: garment.autoDetectInches ? 'auto' : garment.displayUnit,
          autoDetectInches: garment.autoDetectInches,
        }),
      });

      const data = (await response.json()) as ExtractGarmentApiResponse;

      if (!response.ok || data.status === 'error') {
        setExtractStatus({
          kind: 'error',
          text:
            data.message ||
            'Gemini extraction could not complete. Try entering dimensions manually below.',
        });
        setShowManualBackup(true);
        return;
      }

      applyApiExtractionResult(data);
    } catch {
      setExtractStatus({
        kind: 'lavender',
        text: 'Could not reach the extraction server. You can enter dimensions manually or upload a size chart screenshot below.',
      });
      setShowManualBackup(true);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleExtractUrlForm = (e: React.FormEvent) => {
    e.preventDefault();
    runExtraction();
  };

  const processImageFile = async (file: File, fallbackName?: string) => {
    const readBlobAsDataUrl = (blob: Blob): Promise<string> =>
      new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read image data.'));
        reader.readAsDataURL(blob);
      });

    let targetBlob: Blob = file;
    let targetMime = file.type;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(targetMime)) {
      if (!targetMime.startsWith('image/')) {
        setExtractStatus({
          kind: 'error',
          text: 'Please upload or paste a PNG, JPEG, or WebP screenshot of the size chart.',
        });
        return;
      }
      // Normalize non-standard clipboard image MIME (e.g. BMP/TIFF) to PNG
      try {
        const objectUrl = URL.createObjectURL(file);
        const img = new Image();
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Invalid clipboard image'));
          img.src = objectUrl;
        });
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0);
        URL.revokeObjectURL(objectUrl);
        const pngBlob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), 'image/png')
        );
        if (pngBlob) {
          targetBlob = pngBlob;
          targetMime = 'image/png';
        }
      } catch {
        setExtractStatus({
          kind: 'error',
          text: 'Please paste or upload a PNG, JPEG, or WebP screenshot of the size chart.',
        });
        return;
      }
    }

    const dataUrl = await readBlobAsDataUrl(targetBlob);
    const base64 = dataUrl.split(',')[1] || '';
    if (!base64) return;

    setScreenshotFile({
      name: file.name || fallbackName || 'pasted-size-chart.png',
      mimeType: targetMime,
      base64,
      previewUrl: dataUrl,
    });

    await runExtraction({
      url: urlInput.trim() || undefined,
      pastedText: pasteText.trim() || undefined,
      imageBase64: base64,
      imageMimeType: targetMime,
    });
  };

  const processImageRef = useRef(processImageFile);
  processImageRef.current = processImageFile;

  useEffect(() => {
    const handleWindowPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            void processImageRef.current(blob, 'pasted-size-chart.png');
            return;
          }
        }
      }
    };

    window.addEventListener('paste', handleWindowPaste);
    return () => window.removeEventListener('paste', handleWindowPaste);
  }, []);

  const handlePasteFromClipboardClick = async () => {
    try {
      if (navigator.clipboard && 'read' in navigator.clipboard) {
        const clipboardItems = await navigator.clipboard.read();
        for (const clipItem of clipboardItems) {
          const imgType = clipItem.types.find((t) => t.startsWith('image/'));
          if (imgType) {
            const blob = await clipItem.getType(imgType);
            const file = new File([blob], 'pasted-size-chart.png', {
              type: imgType,
            });
            await processImageFile(file, 'pasted-size-chart.png');
            return;
          }
        }
        setShowManualBackup(true);
        setExtractStatus({
          kind: 'lavender',
          text: 'No image found on clipboard yet — copy a size chart screenshot and press Ctrl+V (or Cmd+V), or upload it below.',
        });
        return;
      }
    } catch {
      // Clipboard API permission denied or unsupported in iframe -> smooth Ctrl+V fallback
    }

    setShowManualBackup(true);
    setExtractStatus({
      kind: 'lavender',
      text: 'Press Ctrl+V (or Cmd+V) anywhere here to paste your copied size chart screenshot, or select an image file below.',
    });
    setTimeout(() => pasteTextareaRef.current?.focus(), 60);
  };

  const handleScreenshotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    void processImageFile(file);
  };

  const handleUnitToggle = (nextUnit: MeasurementUnit) => {
    onUpdateGarment({
      ...garment,
      displayUnit: nextUnit,
    });
  };

  const handleCategoryChange = (nextCategory: GarmentCategory) => {
    const nextChart = DEFAULT_CHARTS_BY_CATEGORY[nextCategory].map((r) => ({
      ...r,
    }));
    const activeRow =
      nextChart.find((r) => r.size === garment.selectedSize && r.available) ||
      nextChart.find((r) => r.available) ||
      nextChart[3];
    onUpdateGarment({
      ...garment,
      id: undefined,
      category: nextCategory,
      selectedSize: activeRow.size,
      sizeChart: nextChart,
      measurements: {
        bust: activeRow.bust,
        waist: activeRow.waist,
        hips: activeRow.hips,
      },
      provenance: 'manual',
      provenanceNote: 'Category baseline updated manually.',
    });
  };

  const handleSelectSize = (size: SizeCode) => {
    const row = garment.sizeChart.find((r) => r.size === size);
    if (!row || !row.available) return;
    onUpdateGarment({
      ...garment,
      selectedSize: size,
      measurements: {
        bust: row.bust,
        waist: row.waist,
        hips: row.hips,
      },
    });
  };

  const handleToggleSizeAvailability = (size: SizeCode) => {
    const updatedChart = garment.sizeChart.map((row) =>
      row.size === size ? { ...row, available: !row.available } : row
    );

    const nextActiveRow =
      updatedChart.find(
        (r) => r.size === garment.selectedSize && r.available
      ) || updatedChart.find((r) => r.available);

    onUpdateGarment({
      ...garment,
      sizeChart: updatedChart,
      selectedSize: nextActiveRow ? nextActiveRow.size : garment.selectedSize,
      measurements: nextActiveRow
        ? {
            bust: nextActiveRow.bust,
            waist: nextActiveRow.waist,
            hips: nextActiveRow.hips,
          }
        : garment.measurements,
    });
  };

  const convertManualInputToCm = (
    rawNum: number
  ): { cm: number; autoConverted: boolean } => {
    if (garment.displayUnit === 'in') {
      return { cm: inchesToCm(rawNum), autoConverted: false };
    }
    if (garment.autoDetectInches && rawNum > 15 && rawNum < 60) {
      return { cm: inchesToCm(rawNum), autoConverted: true };
    }
    return { cm: Number(rawNum.toFixed(1)), autoConverted: false };
  };

  const handleSizeChartCellChange = (
    size: SizeCode,
    field: keyof BodyMeasurements,
    raw: string
  ) => {
    const parsed = parseFloat(raw);
    if (Number.isNaN(parsed)) return;

    const { cm, autoConverted } = convertManualInputToCm(parsed);
    const clampedCm = Math.max(45, Math.min(190, cm));

    const updatedChart = garment.sizeChart.map((row) =>
      row.size === size ? { ...row, [field]: clampedCm } : row
    );

    const updatedMeasurements =
      garment.selectedSize === size
        ? { ...garment.measurements, [field]: clampedCm }
        : garment.measurements;

    if (autoConverted) {
      setExtractStatus({
        kind: 'lavender',
        text: `Auto-detected inches (${parsed} < 60) and converted × 2.54 to ${clampedCm.toFixed(1)} cm.`,
      });
    }

    onUpdateGarment({
      ...garment,
      id: undefined,
      displayUnit: autoConverted ? 'in' : garment.displayUnit,
      sizeChart: updatedChart,
      measurements: updatedMeasurements,
      provenance: 'manual',
      provenanceNote: autoConverted
        ? `Auto-converted inch entry (${parsed} in → ${clampedCm.toFixed(1)} cm).`
        : 'Size chart edited manually.',
    });
  };

  const handleGarmentMeasurement = (
    field: keyof BodyMeasurements,
    raw: string
  ) => {
    const parsed = parseFloat(raw);
    if (Number.isNaN(parsed)) return;

    const { cm, autoConverted } = convertManualInputToCm(parsed);
    const clampedCm = Math.max(45, Math.min(190, cm));

    const updatedChart = garment.sizeChart.map((row) =>
      row.size === garment.selectedSize ? { ...row, [field]: clampedCm } : row
    );

    if (autoConverted) {
      setExtractStatus({
        kind: 'lavender',
        text: `Auto-detected inches (${parsed} < 60) and converted × 2.54 to ${clampedCm.toFixed(1)} cm.`,
      });
    }

    onUpdateGarment({
      ...garment,
      id: undefined,
      displayUnit: autoConverted ? 'in' : garment.displayUnit,
      sizeChart: updatedChart,
      measurements: {
        ...garment.measurements,
        [field]: clampedCm,
      },
      provenance: 'manual',
      provenanceNote: autoConverted
        ? `Auto-converted inch entry (${parsed} in → ${clampedCm.toFixed(1)} cm).`
        : 'Garment measurements entered manually.',
    });
  };

  const availableSizes = garment.sizeChart.filter((r) => r.available);
  const formatEase = (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(1)} cm`;
  const isInchesMode = garment.displayUnit === 'in';
  const isGarmentPriorityActive = garment.preferredFitScore !== undefined;
  const activeGarmentFitScore = garment.preferredFitScore ?? bodyFitScore;
  const garmentFitBlend = getFitPreferenceBlend(activeGarmentFitScore);
  const bodyFitBlend = getFitPreferenceBlend(bodyFitScore);

  const easeRows: Array<{
    region: 'Bust' | 'Waist' | 'Hips';
    bodyVal: number;
    garmentVal: number;
    easeVal: number;
  }> = [
    {
      region: 'Bust',
      bodyVal: body.bust,
      garmentVal: garment.measurements.bust,
      easeVal: ease.bust,
    },
    {
      region: 'Waist',
      bodyVal: body.waist,
      garmentVal: garment.measurements.waist,
      easeVal: ease.waist,
    },
    {
      region: 'Hips',
      bodyVal: body.hips,
      garmentVal: garment.measurements.hips,
      easeVal: ease.hips,
    },
  ];

  return (
    <section aria-labelledby="garment-heading" className="space-y-8">
      <div className="border-b border-hairline pb-6">
        <p className="text-xs font-mono text-zari tracking-wide mb-2 flex items-center gap-1.5">
          <LotusEmblem className="w-3.5 h-3.5 shrink-0" />
          <span>Step 02 · Automated Product URL Extraction</span>
        </p>
        <h1
          id="garment-heading"
          className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink text-balance"
        >
          Paste Product URL
        </h1>
        <p className="mt-2 text-base text-muted leading-relaxed max-w-2xl">
          Drop any Amazon, Myntra, or Ajio product link—or paste a screenshot (`Ctrl+V`). Crosscheck the extracted garment category, fabric stretch, and size measurements before proceeding to your Fit Report.
        </p>
      </div>

      {/* Primary Clean Screen: ONLY Paste Product URL bar & Extract button by default */}
      <div className="bg-surface border border-hairline border-t-2 border-t-zari/60 rounded-2xl p-6 sm:p-8 space-y-5">
        <form onSubmit={handleExtractUrlForm} className="space-y-3">
          <label
            htmlFor="product-url-input"
            className="text-xs font-semibold text-ink flex items-center gap-2"
          >
            <Link2 className="w-3.5 h-3.5 text-royal dark:text-lavender" aria-hidden="true" />
            <span>Paste Product URL (amazon.in, amzn.in/d/..., myntra.com, ajio.com)</span>
          </label>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="product-url-input"
              type="text"
              placeholder="https://www.amazon.in/dp/... or https://amzn.in/d/..."
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              className="flex-1 px-4 py-3 text-sm bg-canvas border border-hairline rounded-lg text-ink placeholder:text-subtle focus:outline-none focus:border-royal dark:focus:border-lavender"
            />
            <button
              type="submit"
              disabled={isExtracting}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium bg-royal text-white rounded-lg hover:opacity-90 disabled:opacity-60 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isExtracting && (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              )}
              {isExtracting
                ? 'Extracting Size Chart...'
                : 'Extract & Convert Size Chart'}
            </button>
          </div>
        </form>

        {extractStatus && (
          <div
            role="status"
            className={`p-3.5 rounded-lg border text-xs leading-relaxed flex items-start gap-2.5 ${
              extractStatus.kind === 'error'
                ? 'bg-rose-soft border-rose-tight/40 text-ink'
                : extractStatus.kind === 'success'
                  ? 'bg-royal-soft border-royal/30 text-ink'
                  : 'bg-lavender-soft border-lavender/45 text-ink'
            }`}
          >
            <Info
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                extractStatus.kind === 'error'
                  ? 'text-rose-tight'
                  : 'text-royal dark:text-lavender'
              }`}
              aria-hidden="true"
            />
            <div className="space-y-1.5">
              <span>{extractStatus.text}</span>
              {groundingSources.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px] text-muted">
                  <span className="font-medium text-ink">Search sources:</span>
                  {groundingSources.map((src) => (
                    <a
                      key={src.uri}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-royal dark:text-lavender hover:underline"
                    >
                      <span className="truncate max-w-[180px]">{src.title}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Subtle collapsible backup & screenshot paste links */}
        <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              aria-expanded={showManualBackup}
              onClick={() => setShowManualBackup((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-royal dark:hover:text-lavender transition-colors cursor-pointer"
            >
              <span>Can&apos;t find your link? Enter dimensions manually</span>
              {showManualBackup ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={handlePasteFromClipboardClick}
              className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-royal dark:hover:text-lavender transition-colors cursor-pointer"
            >
              <Clipboard className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Paste a screenshot (Ctrl+V)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onAnalyzeFit}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-royal dark:text-lavender hover:underline cursor-pointer"
          >
            <span>Proceed to Fit Report ({garment.category} · {garment.selectedSize})</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Garment-Specific Fit Preference Slider (Takes Priority in Fit Report) */}
      <div className="bg-surface border border-hairline rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-ink">
                Garment-Specific Fit Preference ({garment.category})
              </h2>
              <span className="font-mono text-[11px] font-medium text-royal dark:text-lavender">
                {isGarmentPriorityActive
                  ? '· Priority Override Active'
                  : '· Synced to Body Baseline'}
              </span>
            </div>
            <p className="text-xs text-muted mt-1 leading-relaxed">
              Dial how you want this specific piece to fit (for example, Hugging for a kurta or Loose for an oversized top). The Fit Report prioritizes this setting over your Body Profile baseline ({bodyFitBlend.shortLabel}, {bodyFitScore}/100).
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono text-xs text-royal dark:text-lavender font-medium tabular-nums">
              Target {garmentFitBlend.score} / 100
            </span>
            {isGarmentPriorityActive && (
              <button
                type="button"
                onClick={() =>
                  onUpdateGarment({
                    ...garment,
                    preferredFitScore: undefined,
                  })
                }
                className="px-2.5 py-1 text-xs font-medium text-muted border border-hairline bg-canvas rounded-md hover:text-ink hover:border-royal dark:hover:border-lavender transition-colors whitespace-nowrap cursor-pointer"
              >
                Use Body Baseline
              </button>
            )}
          </div>
        </div>

        <FitPreferenceSlider
          id="garment-fit-slider"
          ariaLabel="Garment-specific fit preference slider from 0 Hugging to 100 Loose"
          score={activeGarmentFitScore}
          onChange={(nextScore) =>
            onUpdateGarment({
              ...garment,
              preferredFitScore: nextScore,
            })
          }
        />
      </div>

      {/* Collapsible Backup Panel: Manual Presets & Screenshot Upload */}
      {showManualBackup && (
        <div className="space-y-6 pt-2">
          {/* Quick-Fill Demo Presets + Unit Toggle */}
          <div className="bg-surface border border-hairline rounded-lg p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-hairline pb-4">
              <div>
                <h2 className="text-sm font-semibold text-ink">
                  Manual Entry, Sample Presets &amp; Screenshot Backup
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Load a marketplace sample, upload a size chart screenshot, or edit dimensions directly.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div
                  role="group"
                  aria-label="Garment measurement unit"
                  className="inline-flex items-center p-1 bg-elevated border border-hairline rounded-md"
                >
                  <button
                    type="button"
                    onClick={() => handleUnitToggle('in')}
                    className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                      isInchesMode
                        ? 'bg-royal text-white shadow-xs'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    Inches (in)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUnitToggle('cm')}
                    className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                      !isInchesMode
                        ? 'bg-royal text-white shadow-xs'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    Centimeters (cm)
                  </button>
                </div>
              </div>
            </div>

            {/* 3 Amazon.in Demo Products */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {DEMO_PRODUCTS.map((preset) => {
                const isActive = garment.id === preset.id;
                const availList = preset.sizeChart
                  .filter((r) => r.available)
                  .map((r) => r.size)
                  .join(', ');
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectDemoProduct(preset)}
                    className={`text-left p-3.5 rounded-lg border transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-lavender-soft border-royal dark:border-lavender shadow-xs'
                        : 'bg-elevated/50 border-hairline hover:bg-surface hover:border-royal/60 dark:hover:border-lavender/60'
                    }`}
                  >
                    <span className="text-[11px] font-mono text-royal dark:text-lavender block">
                      {preset.category} · Inches
                    </span>
                    <span className="text-xs font-semibold text-ink mt-1 block leading-snug">
                      {preset.productName}
                    </span>
                    <span className="mt-2 text-[11px] font-mono text-muted block leading-tight">
                      Stocked: {availList}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Screenshot & Paste Backup */}
            <div className="p-4 rounded-lg bg-lavender-soft/60 border border-lavender/45 space-y-3">
              <div className="space-y-1">
                <h3 className="text-xs font-semibold text-ink">
                  Upload Size Chart Screenshot / Paste Text
                </h3>
                <p className="text-xs text-muted">
                  Upload a screenshot of a size chart or paste size rows below—Gemini multimodal reads the table and converts inches to cm automatically.
                </p>
              </div>

              {screenshotFile && (
                <div className="flex items-center justify-between gap-3 p-2.5 rounded-md bg-surface border border-hairline">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={screenshotFile.previewUrl}
                      alt="Uploaded size chart screenshot preview"
                      className="w-12 h-12 object-cover rounded border border-hairline shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-ink truncate">
                        {screenshotFile.name}
                      </p>
                      <p className="text-[11px] text-muted">
                        Ready for Gemini multimodal extraction
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Remove screenshot"
                    onClick={() => setScreenshotFile(null)}
                    className="p-1 text-muted hover:text-rose-tight cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}

              <textarea
                ref={pasteTextareaRef}
                rows={3}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={`Paste size guide text here, e.g.:\nAnouk Cotton Straight Kurti\nSize  Bust  Waist  Hip (Inches)\nXS    34    30     37\nS     36    32     39`}
                className="w-full p-2.5 text-xs font-mono bg-surface border border-hairline rounded-md text-ink placeholder:text-subtle focus:outline-none focus:border-royal dark:focus:border-lavender"
              />

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-surface border border-hairline rounded-md text-ink hover:border-royal dark:hover:border-lavender cursor-pointer">
                  <ImageUp className="w-3.5 h-3.5 text-royal dark:text-lavender" aria-hidden="true" />
                  <span>
                    {screenshotFile
                      ? 'Replace Screenshot'
                      : 'Upload Size Chart Screenshot'}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleScreenshotChange}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  disabled={isExtracting}
                  onClick={() => runExtraction()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium bg-royal text-white rounded-md hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer whitespace-nowrap"
                >
                  {isExtracting && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  )}
                  Extract From Screenshot / Text
                </button>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-muted cursor-pointer select-none">
              <input
                type="checkbox"
                checked={garment.autoDetectInches}
                onChange={(e) =>
                  onUpdateGarment({
                    ...garment,
                    autoDetectInches: e.target.checked,
                  })
                }
                className="w-4 h-4 accent-royal cursor-pointer"
              />
              <span>
                Auto-Detect Inches (values &lt; 60 convert × 2.54 to cm)
              </span>
            </label>
          </div>
        </div>
      )}

      {/* Crosscheck & Verification Workspace (auto-opens after URL/screenshot extraction or manual toggle) */}
      {(showManualBackup || hasExtractedReview) && (
        <div className="space-y-6 pt-2">
          <div className="bg-lavender-soft/60 border border-lavender/45 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="text-sm font-semibold text-ink">
                Crosscheck Extracted Garment Details
              </h2>
              <p className="text-xs text-muted">
                Verify cloth category ({garment.category}), fabric stretch ({garment.fabricStretch}), stocked sizes, and Bust/Waist/Hips measurements before generating your Fit Report.
              </p>
            </div>
            {!showManualBackup && (
              <div
                role="group"
                aria-label="Crosscheck display unit"
                className="inline-flex items-center p-1 bg-surface border border-hairline rounded-md shrink-0 self-start sm:self-auto"
              >
                <button
                  type="button"
                  onClick={() => handleUnitToggle('in')}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                    isInchesMode
                      ? 'bg-royal text-white shadow-xs'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  Inches (in)
                </button>
                <button
                  type="button"
                  onClick={() => handleUnitToggle('cm')}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                    !isInchesMode
                      ? 'bg-royal text-white shadow-xs'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  Centimeters (cm)
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Garment Category, Stretch, Available Sizes & Chart */}
            <div className="lg:col-span-7 space-y-6">
              {/* Pick From Available Sizes (XXXS - XXXL) */}
              <div className="bg-surface border border-hairline rounded-lg p-6 space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-ink">
                      Available Sizes Offered ({FULL_SIZE_SPECTRUM[0]}–
                      {FULL_SIZE_SPECTRUM[FULL_SIZE_SPECTRUM.length - 1]})
                    </h2>
                    <p className="text-xs text-muted mt-0.5">
                      Click any stocked size to inspect its fit. Unavailable sizes are disabled.
                    </p>
                  </div>
                  <span className="font-mono text-xs text-royal dark:text-lavender tabular-nums">
                    {availableSizes.length} of 9 sizes in stock
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {garment.sizeChart.map((row) => {
                    const isSelected =
                      garment.selectedSize === row.size && row.available;
                    return (
                      <button
                        key={row.size}
                        type="button"
                        disabled={!row.available}
                        title={
                          row.available
                            ? `Inspect size ${row.size}`
                            : 'Not available for this item'
                        }
                        onClick={() => handleSelectSize(row.size)}
                        className={`px-3 py-1.5 text-xs font-mono font-semibold rounded-md border transition-all whitespace-nowrap ${
                          !row.available
                            ? 'bg-canvas border-hairline text-subtle line-through opacity-45 cursor-not-allowed'
                            : isSelected
                              ? 'bg-royal text-white border-royal shadow-xs cursor-pointer'
                              : 'bg-canvas border-hairline text-ink hover:border-royal dark:hover:border-lavender cursor-pointer'
                        }`}
                      >
                        {row.size}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Editable Garment Specifications */}
              <div className="bg-surface border border-hairline rounded-lg p-6 space-y-6">
                <div className="flex items-baseline justify-between border-b border-hairline pb-3">
                  <h2 className="text-sm font-semibold text-ink">
                    Garment Specifications
                  </h2>
                  <span className="text-xs text-subtle">
                    Editing Size{' '}
                    <strong className="text-ink font-mono">
                      {garment.selectedSize}
                    </strong>{' '}
                    ({isInchesMode ? 'Inches → cm' : 'cm'})
                  </span>
                </div>

                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="garment-name"
                      className="text-xs font-medium text-ink block mb-1.5"
                    >
                      Product Name
                    </label>
                    <input
                      id="garment-name"
                      type="text"
                      value={garment.productName}
                      onChange={(e) =>
                        onUpdateGarment({
                          ...garment,
                          productName: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded-md text-ink focus:outline-none focus:border-royal dark:focus:border-lavender"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="garment-category"
                        className="text-xs font-medium text-ink block mb-1.5"
                      >
                        Garment Category
                      </label>
                      <select
                        id="garment-category"
                        value={garment.category}
                        onChange={(e) =>
                          handleCategoryChange(e.target.value as GarmentCategory)
                        }
                        className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded-md text-ink focus:outline-none focus:border-royal dark:focus:border-lavender cursor-pointer"
                      >
                        {GARMENT_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="garment-fabric"
                        className="text-xs font-medium text-ink block mb-1.5"
                      >
                        Fabric Stretch Type
                      </label>
                      <select
                        id="garment-fabric"
                        value={garment.fabricStretch}
                        onChange={(e) =>
                          onUpdateGarment({
                            ...garment,
                            fabricStretch: e.target.value as FabricStretchType,
                          })
                        }
                        className="w-full px-3 py-2 text-sm bg-canvas border border-hairline rounded-md text-ink focus:outline-none focus:border-royal dark:focus:border-lavender cursor-pointer"
                      >
                        {FABRIC_STRETCH_TYPES.map((stretch) => (
                          <option key={stretch} value={stretch}>
                            {stretch}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Active Size Sliders */}
                <div className="pt-2 border-t border-hairline space-y-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-ink">
                      Size {garment.selectedSize} Circumferences
                    </span>
                    <span className="text-xs font-mono text-subtle">
                      Model always computes in cm
                    </span>
                  </div>

                  {(['bust', 'waist', 'hips'] as const).map((regionKey) => {
                    const label =
                      regionKey === 'bust'
                        ? 'Garment Bust'
                        : regionKey === 'waist'
                          ? 'Garment Waist'
                          : 'Garment Hips';
                    const cmVal = garment.measurements[regionKey];
                    const inVal = cmToInches(cmVal);
                    const inputVal = isInchesMode ? inVal : cmVal;
                    const minVal = isInchesMode ? 22 : 55;
                    const maxVal = isInchesMode ? 65 : 165;

                    return (
                      <div key={regionKey} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <label
                              htmlFor={`garment-${regionKey}`}
                              className="text-sm text-ink block"
                            >
                              {label}
                            </label>
                            <span className="font-mono text-[11px] text-muted tabular-nums">
                              {inVal.toFixed(1)} in ({cmVal.toFixed(1)} cm)
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <input
                              id={`garment-${regionKey}`}
                              type="number"
                              min={minVal}
                              max={maxVal}
                              step={0.5}
                              value={inputVal}
                              onChange={(e) =>
                                handleGarmentMeasurement(regionKey, e.target.value)
                              }
                              className="w-20 px-2.5 py-1 text-right font-mono text-sm font-medium text-ink bg-canvas border border-hairline rounded-md tabular-nums focus:outline-none focus:border-royal dark:focus:border-lavender"
                            />
                            <span className="text-xs font-mono text-muted">
                              {isInchesMode ? 'in' : 'cm'}
                            </span>
                          </div>
                        </div>
                        <input
                          type="range"
                          aria-label={label}
                          min={minVal}
                          max={maxVal}
                          step={0.5}
                          value={inputVal}
                          onChange={(e) =>
                            handleGarmentMeasurement(regionKey, e.target.value)
                          }
                          className="w-full fit-slider"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Full 9-Size Chart Table (XXXS - XXXL) */}
              <div className="bg-surface border border-hairline rounded-lg p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-hairline pb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-ink">
                      Full Size Chart &amp; Stock Availability (XXXS-XXXL)
                    </h2>
                    <p className="text-xs text-subtle mt-0.5">
                      Check sizes offered. Table displays both inches and converted cm.
                    </p>
                  </div>
                  <span className="font-mono text-xs text-royal dark:text-lavender shrink-0">
                    Editing in {isInchesMode ? 'Inches (in)' : 'Centimeters (cm)'}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-hairline text-xs font-mono text-muted">
                        <th className="py-2 pr-2 font-medium">Available</th>
                        <th className="py-2 px-2 font-medium">Size</th>
                        <th className="py-2 px-2 font-medium">Bust</th>
                        <th className="py-2 px-2 font-medium">Waist</th>
                        <th className="py-2 px-2 font-medium">Hips</th>
                        <th className="py-2 pl-2 text-right font-medium">Pick</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                      {garment.sizeChart.map((row) => {
                        const isSelected =
                          garment.selectedSize === row.size && row.available;
                        return (
                          <tr
                            key={row.size}
                            className={
                              !row.available
                                ? 'opacity-50'
                                : isSelected
                                  ? 'bg-lavender-soft/60'
                                  : 'hover:bg-elevated/40'
                            }
                          >
                            <td className="py-2.5 pr-2">
                              <input
                                type="checkbox"
                                aria-label={`Size ${row.size} available`}
                                checked={row.available}
                                onChange={() =>
                                  handleToggleSizeAvailability(row.size)
                                }
                                className="w-4 h-4 accent-royal cursor-pointer"
                              />
                            </td>
                            <td className="py-2.5 px-2 font-mono font-semibold text-ink">
                              {row.size}
                            </td>
                            {(['bust', 'waist', 'hips'] as const).map((col) => {
                              const cmVal = row[col];
                              const inVal = cmToInches(cmVal);
                              const displayVal = isInchesMode ? inVal : cmVal;
                              return (
                                <td key={col} className="py-2 px-2">
                                  <div className="space-y-0.5">
                                    <input
                                      type="number"
                                      aria-label={`Size ${row.size} ${col} in ${isInchesMode ? 'inches' : 'cm'}`}
                                      min={isInchesMode ? 20 : 50}
                                      max={isInchesMode ? 70 : 180}
                                      step={0.5}
                                      value={displayVal}
                                      onChange={(e) =>
                                        handleSizeChartCellChange(
                                          row.size,
                                          col,
                                          e.target.value
                                        )
                                      }
                                      className="w-16 px-1.5 py-1 font-mono text-xs text-ink bg-canvas border border-hairline rounded tabular-nums focus:outline-none focus:border-royal dark:focus:border-lavender"
                                    />
                                    <div className="font-mono text-[10px] text-muted tabular-nums whitespace-nowrap">
                                      {inVal.toFixed(1)} in ({cmVal.toFixed(1)} cm)
                                    </div>
                                  </div>
                                </td>
                              );
                            })}
                            <td className="py-2 pl-2 text-right">
                              <button
                                type="button"
                                disabled={!row.available}
                                onClick={() => handleSelectSize(row.size)}
                                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                                  !row.available
                                    ? 'border border-hairline text-subtle cursor-not-allowed'
                                    : isSelected
                                      ? 'bg-royal text-white cursor-pointer'
                                      : 'border border-hairline bg-canvas text-ink hover:border-royal dark:hover:border-lavender cursor-pointer'
                                }`}
                              >
                                {isSelected ? 'Active' : 'Pick'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Right Column: Live Regional Ease & Wearability Rules */}
            <aside className="lg:col-span-5 space-y-6">
              <div className="bg-surface border border-hairline rounded-lg p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-hairline pb-4">
                  <div>
                    <h2 className="font-display text-xl font-medium text-ink">
                      Live Regional Ease (Size {garment.selectedSize})
                    </h2>
                    <p className="text-xs font-mono text-muted mt-0.5">
                      Ease (cm) = Garment (cm) − Body (cm)
                    </p>
                  </div>
                  <Ruler className="w-5 h-5 text-muted" aria-hidden="true" />
                </div>

                <div className="divide-y divide-hairline">
                  {easeRows.map((row) => {
                    const { band, statusLabel } = classifyRegionEase(
                      row.easeVal,
                      garment.category,
                      garment.fabricStretch
                    );

                    const isViolation = row.easeVal < wearability.minAllowedEase;

                    const statusColor =
                      isViolation || band === 'tight'
                        ? 'text-rose-tight'
                        : band === 'ideal'
                          ? 'text-royal dark:text-lavender'
                          : 'text-lavender';

                    return (
                      <div key={row.region} className="py-3.5 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-ink">
                            {row.region}
                          </span>
                          <span
                            className={`font-mono text-sm font-semibold tabular-nums ${statusColor}`}
                          >
                            {formatEase(row.easeVal)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono text-muted tabular-nums">
                            {row.garmentVal.toFixed(1)} cm (
                            {cmToInches(row.garmentVal).toFixed(1)} in) −{' '}
                            {row.bodyVal.toFixed(1)} cm
                          </span>
                          <span className={`font-medium ${statusColor}`}>
                            {isViolation
                              ? garment.category === 'Tops / T-shirts'
                                ? 'Too Tight / Unwearable'
                                : 'Size Mismatch (< 0 cm)'
                              : statusLabel}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Physical Wearability Rule Check */}
                <div
                  role="status"
                  className={`p-4 rounded-md border text-xs leading-relaxed ${
                    wearability.isWearable
                      ? 'bg-royal-soft border-royal/30 text-ink'
                      : 'bg-rose-soft border-rose-tight/40 text-ink'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {wearability.isWearable ? (
                      <CheckCircle2
                        className="w-4 h-4 text-royal dark:text-lavender shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    ) : (
                      <AlertTriangle
                        className="w-4 h-4 text-rose-tight shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    )}
                    <div className="space-y-1">
                      <p className="font-semibold">
                        {wearability.isWearable
                          ? `Wearability Verified (${garment.category})`
                          : garment.category === 'Tops / T-shirts'
                            ? 'Too Tight / Unwearable'
                            : 'Size Mismatch — Woven garments require >= 0 cm ease'}
                      </p>
                      {wearability.isWearable ? (
                        <p className="text-muted">
                          {garment.category === 'Tops / T-shirts'
                            ? 'All regions sit above the -5.0 cm stretch threshold.'
                            : 'All regions satisfy >= 0.0 cm woven clearance.'}
                        </p>
                      ) : (
                        <ul className="space-y-1 text-rose-tight font-medium">
                          {wearability.violations.map((v) => (
                            <li key={v.region}>{v.message}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onAnalyzeFit}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium bg-royal text-white rounded-md hover:opacity-90 transition-opacity cursor-pointer"
                >
                  Proceed to Fit Report
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </aside>
          </div>

          {/* Bottom End-of-Review CTA */}
          <div className="bg-surface border border-hairline rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-ink">
                Ready for ordinal fit scoring &amp; tailoring analysis?
              </p>
              <p className="text-xs text-muted">
                Active: {garment.productName} · {garment.category} · {garment.fabricStretch} · Size {garment.selectedSize}
              </p>
            </div>
            <button
              type="button"
              onClick={onAnalyzeFit}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium bg-royal text-white rounded-lg hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
            >
              Proceed to Fit Report
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
