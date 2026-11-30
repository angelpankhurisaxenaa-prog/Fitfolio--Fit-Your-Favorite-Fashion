import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Gift,
  Link2,
  MessageCircle,
  RotateCcw,
  Share2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  BODY_PRESETS,
  cmToInches,
  getFitPreferenceBlend,
  inchesToCm,
} from '../engine/fitModel';
import {
  buildProfileShareCode,
  buildProfileShareUrl,
  buildWhatsAppShareHref,
  parseSharedProfileFromUrlOrCode,
} from '../engine/profileShare';
import {
  BodyMeasurements,
  MeasurementUnit,
  SharedFriendProfile,
  UserProfile,
} from '../types/fit';
import { LotusEmblem } from './DesiMotif';
import { FitPreferenceSlider } from './FitPreferenceSlider';

interface TabProfileProps {
  profile: UserProfile;
  profileContextKey: string;
  isFriendMode: boolean;
  onUpdateProfile: (next: UserProfile) => void;
  onSaveProfile: () => void;
  onLoadFriendProfile: (friend: SharedFriendProfile) => void;
  onContinue: () => void;
}

function formatDraftNumber(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

export function TabProfile({
  profile,
  profileContextKey,
  isFriendMode,
  onUpdateProfile,
  onSaveProfile,
  onLoadFriendProfile,
  onContinue,
}: TabProfileProps) {
  const [savedNotice, setSavedNotice] = useState(false);
  const [unit, setUnit] = useState<MeasurementUnit>('cm');
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isLoadFriendOpen, setIsLoadFriendOpen] = useState(false);
  const [copiedTarget, setCopiedTarget] = useState<'link' | 'code' | null>(null);
  const [friendPasteInput, setFriendPasteInput] = useState('');
  const [friendParseError, setFriendParseError] = useState<string | null>(null);
  const [draftInputs, setDraftInputs] = useState<
    Record<keyof BodyMeasurements, string>
  >({
    bust: formatDraftNumber(profile.measurements.bust),
    waist: formatDraftNumber(profile.measurements.waist),
    hips: formatDraftNumber(profile.measurements.hips),
  });

  const syncDraftsFromCm = (
    measurementsCm: BodyMeasurements,
    targetUnit: MeasurementUnit
  ) => {
    setDraftInputs({
      bust: formatDraftNumber(
        targetUnit === 'in'
          ? cmToInches(measurementsCm.bust)
          : measurementsCm.bust
      ),
      waist: formatDraftNumber(
        targetUnit === 'in'
          ? cmToInches(measurementsCm.waist)
          : measurementsCm.waist
      ),
      hips: formatDraftNumber(
        targetUnit === 'in'
          ? cmToInches(measurementsCm.hips)
          : measurementsCm.hips
      ),
    });
  };

  useEffect(() => {
    syncDraftsFromCm(profile.measurements, unit);
    // Sync displayed number inputs whenever switching between own profile and a friend's shared profile
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileContextKey]);

  useEffect(() => {
    if (!isShareModalOpen && !isLoadFriendOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsShareModalOpen(false);
        setIsLoadFriendOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isShareModalOpen, isLoadFriendOpen]);

  const handleUnitSwitch = (nextUnit: MeasurementUnit) => {
    if (nextUnit === unit) return;

    const convertField = (field: keyof BodyMeasurements): {
      displayStr: string;
      cmValue: number;
    } => {
      const typed = parseFloat(draftInputs[field]);
      const validTyped = !Number.isNaN(typed) && typed > 0 ? typed : null;

      if (nextUnit === 'in') {
        const cmVal =
          validTyped !== null ? validTyped : profile.measurements[field];
        const inVal = cmToInches(cmVal);
        return {
          displayStr: inVal.toFixed(1),
          cmValue: Number(Math.max(45, Math.min(170, cmVal)).toFixed(1)),
        };
      } else {
        const inVal =
          validTyped !== null
            ? validTyped
            : cmToInches(profile.measurements[field]);
        const cmVal = inchesToCm(inVal);
        return {
          displayStr: cmVal.toFixed(1),
          cmValue: Number(Math.max(45, Math.min(170, cmVal)).toFixed(1)),
        };
      }
    };

    const nextBust = convertField('bust');
    const nextWaist = convertField('waist');
    const nextHips = convertField('hips');

    setUnit(nextUnit);
    setDraftInputs({
      bust: nextBust.displayStr,
      waist: nextWaist.displayStr,
      hips: nextHips.displayStr,
    });

    onUpdateProfile({
      ...profile,
      measurements: {
        bust: nextBust.cmValue,
        waist: nextWaist.cmValue,
        hips: nextHips.cmValue,
      },
    });
  };

  const handleMeasurementInputChange = (
    field: keyof BodyMeasurements,
    rawValue: string
  ) => {
    setDraftInputs((prev) => ({
      ...prev,
      [field]: rawValue,
    }));

    const parsed = parseFloat(rawValue);
    if (Number.isNaN(parsed) || parsed <= 0) return;

    const rawCm = unit === 'in' ? inchesToCm(parsed) : parsed;
    if (rawCm < 45 || rawCm > 170) return;

    onUpdateProfile({
      ...profile,
      activePresetName: undefined,
      measurements: {
        ...profile.measurements,
        [field]: Number(rawCm.toFixed(1)),
      },
    });
  };

  const handleMeasurementBlur = (field: keyof BodyMeasurements) => {
    const parsed = parseFloat(draftInputs[field]);
    if (Number.isNaN(parsed) || parsed <= 0) {
      syncDraftsFromCm(profile.measurements, unit);
      return;
    }

    const rawCm = unit === 'in' ? inchesToCm(parsed) : parsed;
    const clampedCm = Number(Math.max(45, Math.min(170, rawCm)).toFixed(1));
    const nextDisplay =
      unit === 'in' ? cmToInches(clampedCm).toFixed(1) : formatDraftNumber(clampedCm);

    setDraftInputs((prev) => ({
      ...prev,
      [field]: nextDisplay,
    }));

    if (clampedCm !== profile.measurements[field]) {
      onUpdateProfile({
        ...profile,
        activePresetName: undefined,
        measurements: {
          ...profile.measurements,
          [field]: clampedCm,
        },
      });
    }
  };

  const handleSliderChange = (
    field: keyof BodyMeasurements,
    rawSliderValue: string
  ) => {
    const parsed = parseFloat(rawSliderValue);
    if (Number.isNaN(parsed)) return;

    const cmVal =
      unit === 'in'
        ? inchesToCm(parsed)
        : Number(parsed.toFixed(1));
    const clampedCm = Number(Math.max(45, Math.min(170, cmVal)).toFixed(1));

    setDraftInputs((prev) => ({
      ...prev,
      [field]: unit === 'in' ? parsed.toFixed(1) : formatDraftNumber(clampedCm),
    }));

    onUpdateProfile({
      ...profile,
      activePresetName: undefined,
      measurements: {
        ...profile.measurements,
        [field]: clampedCm,
      },
    });
  };

  const handleApplyPreset = (presetName: string) => {
    const preset = BODY_PRESETS.find((p) => p.name === presetName);
    if (!preset) return;
    syncDraftsFromCm(preset.measurements, unit);
    onUpdateProfile({
      ...profile,
      activePresetName: preset.name,
      measurements: { ...preset.measurements },
    });
  };

  const handleFitScoreChange = (nextScore: number) => {
    onUpdateProfile({
      ...profile,
      preferredFitScore: Math.max(0, Math.min(100, nextScore)),
    });
  };

  const handleReset = () => {
    const defaultMeasurements: BodyMeasurements = {
      bust: 90,
      waist: 74,
      hips: 98,
    };
    syncDraftsFromCm(defaultMeasurements, unit);
    onUpdateProfile({
      measurements: defaultMeasurements,
      preferredFitScore: 33,
      activePresetName: 'Average',
    });
  };

  const handleSave = () => {
    onSaveProfile();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleProfileNameChange = (nextName: string) => {
    onUpdateProfile({
      ...profile,
      profileName: nextName,
    });
  };

  const handleCopyText = async (text: string, target: 'link' | 'code') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      setTimeout(() => setCopiedTarget(null), 2200);
    } catch {
      setCopiedTarget(null);
    }
  };

  const parsedFriendPreview = friendPasteInput.trim()
    ? parseSharedProfileFromUrlOrCode(friendPasteInput)
    : null;

  const handleSubmitFriendProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseSharedProfileFromUrlOrCode(friendPasteInput);
    if (!parsed) {
      setFriendParseError(
        'Could not read that link or code. Paste a Fitfolio Magic Link (?profileName=...) or a code like FITFOLIO-ANANYA-88-70-96-25.'
      );
      return;
    }
    setFriendParseError(null);
    setFriendPasteInput('');
    setIsLoadFriendOpen(false);
    onLoadFriendProfile(parsed);
  };

  const { bust, waist, hips } = profile.measurements;
  const waistToBust = (bust - waist).toFixed(1);
  const hipToWaist = (hips - waist).toFixed(1);
  const fitBlend = getFitPreferenceBlend(profile.preferredFitScore);
  const shareUrl = buildProfileShareUrl(profile);
  const shareCode = buildProfileShareCode(profile);
  const whatsAppHref = buildWhatsAppShareHref(profile, shareUrl, shareCode);
  const displayProfileTitle =
    (profile.profileName ?? '').trim() || 'My Fitfolio Profile';

  const measurementFields: Array<{
    key: keyof BodyMeasurements;
    label: string;
    helper: string;
    minCm: number;
    maxCm: number;
  }> = [
    {
      key: 'bust',
      label: 'Bust Circumference',
      helper: 'Measure horizontally around the fullest part of the chest.',
      minCm: 68,
      maxCm: 145,
    },
    {
      key: 'waist',
      label: 'Waist Circumference',
      helper: 'Measure at the narrowest natural crease above the navel.',
      minCm: 54,
      maxCm: 135,
    },
    {
      key: 'hips',
      label: 'Hip Circumference',
      helper: 'Measure around the fullest seat line with feet together.',
      minCm: 72,
      maxCm: 155,
    },
  ];

  return (
    <section aria-labelledby="profile-heading" className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-hairline pb-6">
        <div className="max-w-2xl">
          <p className="text-xs font-mono text-zari tracking-wide mb-2 flex items-center gap-1.5">
            <LotusEmblem className="w-3.5 h-3.5 shrink-0" />
            <span>Step 01 · Anthropometric Baseline</span>
          </p>
          <h1
            id="profile-heading"
            className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink text-balance"
          >
            Your Body Measurements &amp; Fit Preference
          </h1>
          <p className="mt-2 text-base text-muted leading-relaxed">
            Establish your baseline circumferences in centimetres or inches and dial in your continuous silhouette preference along the fit spectrum.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setFriendParseError(null);
              setIsLoadFriendOpen(true);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-royal dark:text-lavender border border-royal/35 dark:border-lavender/45 bg-lavender-soft rounded-md hover:bg-royal hover:text-white dark:hover:bg-lavender dark:hover:text-ink transition-colors whitespace-nowrap cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
            Load a Friend&apos;s Profile
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-muted border border-hairline bg-surface rounded-md hover:text-ink hover:border-royal dark:hover:border-lavender transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Defaults
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left column: Profile name, Quick presets, measurement sliders, and continuous fit slider */}
        <div className="lg:col-span-7 space-y-8">
          {/* Optional Profile Name */}
          <div className="bg-surface border border-hairline rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <label
                htmlFor="profile-name-input"
                className="text-sm font-semibold text-ink block"
              >
                Profile Name{' '}
                <span className="font-normal text-xs text-subtle">
                  (Optional)
                </span>
              </label>
              <p className="text-xs text-subtle mt-0.5">
                Used on your shareable Fitfolio profile card &amp; gift-shopping link
              </p>
            </div>
            <input
              id="profile-name-input"
              type="text"
              maxLength={36}
              value={profile.profileName ?? ''}
              onChange={(e) => handleProfileNameChange(e.target.value)}
              placeholder="Add your name/nickname :)"
              className="w-full sm:w-64 px-3.5 py-2 text-sm text-ink bg-canvas border border-hairline rounded-md placeholder:text-subtle focus:outline-none focus:border-royal dark:focus:border-lavender"
            />
          </div>

          {/* Quick-Fill Presets */}
          <div>
            <div className="flex items-baseline justify-between mb-3">
              <h2 className="text-sm font-semibold text-ink">
                Quick-Fill Body Profiles
              </h2>
              <span className="text-xs text-subtle">
                Select a reference frame or adjust manually below
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {BODY_PRESETS.map((preset) => {
                const isSelected =
                  profile.activePresetName === preset.name ||
                  (bust === preset.measurements.bust &&
                    waist === preset.measurements.waist &&
                    hips === preset.measurements.hips);

                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => handleApplyPreset(preset.name)}
                    className={`text-left p-4 rounded-lg border transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal ${
                      isSelected
                        ? 'bg-surface border-royal dark:border-lavender shadow-xs'
                        : 'bg-elevated/60 border-hairline hover:bg-surface hover:border-royal/60 dark:hover:border-lavender/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink">
                        {preset.name}
                      </span>
                      {isSelected && (
                        <Check
                          className="w-4 h-4 text-royal dark:text-lavender shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <p className="mt-1.5 font-mono text-xs text-ink tabular-nums">
                      {preset.measurements.bust} / {preset.measurements.waist} /{' '}
                      {preset.measurements.hips} cm
                    </p>
                    <p className="mt-1 text-xs text-muted leading-snug">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Body Measurements with Dual-Unit Toggle & Live Converter */}
          <div className="bg-surface border border-hairline rounded-lg p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-ink">
                  Body Measurements
                </h2>
                <p className="text-xs text-subtle mt-0.5">
                  Toggle cm / in anytime — internally stored in cm for consistent fit math
                </p>
              </div>

              <div
                role="group"
                aria-label="Body measurement unit toggle"
                className="inline-flex items-center p-1 bg-elevated border border-hairline rounded-md shrink-0"
              >
                <button
                  type="button"
                  aria-pressed={unit === 'cm'}
                  onClick={() => handleUnitSwitch('cm')}
                  className={`px-3 py-1 text-xs font-mono font-semibold rounded transition-colors cursor-pointer ${
                    unit === 'cm'
                      ? 'bg-royal text-white shadow-xs'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  cm
                </button>
                <button
                  type="button"
                  aria-pressed={unit === 'in'}
                  onClick={() => handleUnitSwitch('in')}
                  className={`px-3 py-1 text-xs font-mono font-semibold rounded transition-colors cursor-pointer ${
                    unit === 'in'
                      ? 'bg-royal text-white shadow-xs'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  in
                </button>
              </div>
            </div>

            <div className="space-y-6">
              {measurementFields.map((field) => {
                const cmValue = profile.measurements[field.key];
                const rawDraft = draftInputs[field.key];
                const parsedTyped = parseFloat(rawDraft);
                const activeNum =
                  !Number.isNaN(parsedTyped) && parsedTyped > 0
                    ? parsedTyped
                    : unit === 'in'
                      ? cmToInches(cmValue)
                      : cmValue;

                const oppositeLabel =
                  unit === 'cm'
                    ? `= ${cmToInches(activeNum).toFixed(1)} in`
                    : `= ${inchesToCm(activeNum).toFixed(1)} cm`;

                const sliderMin =
                  unit === 'in' ? cmToInches(field.minCm) : field.minCm;
                const sliderMax =
                  unit === 'in' ? cmToInches(field.maxCm) : field.maxCm;
                const sliderVal =
                  unit === 'in' ? cmToInches(cmValue) : cmValue;

                return (
                  <div key={field.key} className="space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <label
                          htmlFor={`body-${field.key}`}
                          className="text-sm font-medium text-ink block"
                        >
                          {field.label}
                        </label>
                        <span className="text-xs text-subtle">{field.helper}</span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center gap-1.5">
                          <input
                            id={`body-${field.key}`}
                            type="number"
                            min={unit === 'in' ? 17.7 : 45}
                            max={unit === 'in' ? 66.9 : 170}
                            step={0.1}
                            value={rawDraft}
                            onChange={(e) =>
                              handleMeasurementInputChange(
                                field.key,
                                e.target.value
                              )
                            }
                            onBlur={() => handleMeasurementBlur(field.key)}
                            className="w-20 px-2.5 py-1.5 text-right font-mono text-sm font-medium text-ink bg-canvas border border-hairline rounded-md tabular-nums focus:outline-none focus:border-royal dark:focus:border-lavender"
                          />
                          <span className="text-xs font-mono text-muted w-5">
                            {unit}
                          </span>
                        </div>

                        <span
                          aria-live="polite"
                          className="inline-flex items-center px-2.5 py-1 rounded-md bg-lavender-soft border border-royal/25 dark:border-lavender/35 text-xs font-mono font-medium text-royal dark:text-lavender tabular-nums whitespace-nowrap"
                        >
                          {oppositeLabel}
                        </span>
                      </div>
                    </div>

                    <input
                      type="range"
                      aria-label={`${field.label} slider`}
                      min={sliderMin}
                      max={sliderMax}
                      step={unit === 'in' ? 0.1 : 0.5}
                      value={Math.max(sliderMin, Math.min(sliderMax, sliderVal))}
                      onChange={(e) =>
                        handleSliderChange(field.key, e.target.value)
                      }
                      className="w-full fit-slider"
                    />
                    <div className="flex justify-between text-[11px] font-mono text-subtle tabular-nums">
                      <span>
                        {sliderMin} {unit}
                      </span>
                      <span>
                        {sliderMax} {unit}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Body Profile Baseline Fit Preference Slider (0 to 100) */}
          <div className="bg-surface border border-hairline rounded-lg p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-ink">
                  Body Profile Fit Preference (Baseline)
                </h2>
                <p className="text-xs text-subtle mt-0.5">
                  Your general default from Hugging to Loose — can be overridden per piece in Garment Input
                </p>
              </div>
              <span className="font-mono text-xs text-royal dark:text-lavender font-medium tabular-nums">
                Baseline {fitBlend.score} / 100
              </span>
            </div>

            <FitPreferenceSlider
              id="continuous-fit-slider"
              ariaLabel="Body profile baseline fit preference slider from 0 Hugging to 100 Loose"
              score={profile.preferredFitScore}
              onChange={handleFitScoreChange}
            />
          </div>
        </div>

        {/* Right column: Proportion summary & actions */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="bg-surface border border-hairline border-t-2 border-t-zari/60 rounded-xl p-6 space-y-6">
            <div className="flex items-baseline justify-between border-b border-hairline pb-4 gap-2">
              <div className="min-w-0">
                <h2 className="font-display text-xl font-medium text-ink truncate">
                  {profile.profileName?.trim()
                    ? `${profile.profileName.trim()}’s Fit Signature`
                    : 'Saved Fit Signature'}
                </h2>
              </div>
              <span className="text-xs font-mono text-muted shrink-0">
                {isFriendMode
                  ? 'Friend Profile'
                  : profile.activePresetName
                    ? `${profile.activePresetName} Block`
                    : 'Custom Frame'}
              </span>
            </div>

            <dl className="divide-y divide-hairline text-sm">
              <div className="py-3 flex items-center justify-between">
                <dt className="text-muted">Bust Circumference</dt>
                <dd className="font-mono font-medium text-ink tabular-nums">
                  {bust.toFixed(1)} cm
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between">
                <dt className="text-muted">Waist Circumference</dt>
                <dd className="font-mono font-medium text-ink tabular-nums">
                  {waist.toFixed(1)} cm
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between">
                <dt className="text-muted">Hip Circumference</dt>
                <dd className="font-mono font-medium text-ink tabular-nums">
                  {hips.toFixed(1)} cm
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between">
                <dt className="text-muted">Bust-to-Waist Drop</dt>
                <dd className="font-mono text-ink tabular-nums">
                  {Number(waistToBust) >= 0 ? `+${waistToBust}` : waistToBust} cm
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between">
                <dt className="text-muted">Hip-to-Waist Drop</dt>
                <dd className="font-mono text-ink tabular-nums">
                  {Number(hipToWaist) >= 0 ? `+${hipToWaist}` : hipToWaist} cm
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-muted shrink-0">Baseline Fit Preference</dt>
                <dd className="font-semibold text-royal dark:text-lavender text-right">
                  {fitBlend.shortLabel}
                </dd>
              </div>
            </dl>

            <div className="pt-2 space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleSave}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium border border-ink/30 text-ink bg-surface rounded-md hover:bg-elevated transition-colors cursor-pointer whitespace-nowrap"
                >
                  {savedNotice ? (
                    <>
                      <Check
                        className="w-4 h-4 text-royal dark:text-lavender"
                        aria-hidden="true"
                      />
                      {isFriendMode ? 'Updated Friend View' : 'Profile Saved'}
                    </>
                  ) : isFriendMode ? (
                    'Save Adjustments'
                  ) : (
                    'Save Profile'
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCopiedTarget(null);
                    setIsShareModalOpen(true);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md bg-gradient-to-r from-lavender-soft to-royal-soft border border-royal/40 dark:border-lavender/50 text-royal dark:text-lavender hover:border-royal dark:hover:border-lavender transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                >
                  <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Share My Fitfolio Profile</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onContinue}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-royal text-white rounded-md hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
              >
                Garment Input
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="border border-hairline bg-elevated/60 rounded-lg p-5 text-xs text-muted leading-relaxed space-y-1.5">
            <p className="font-semibold text-ink">
              Precision boundary scoring
            </p>
            <p>
              Setting your continuous preference between categories (such as 18 between Hugging and Fitted) weights size recommendations in the Fit Report so transitional garments are scored accurately rather than forced into a single bucket.
            </p>
          </div>
        </aside>
      </div>

      {/* Share My Fitfolio Profile Modal */}
      {isShareModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-profile-modal-title"
        >
          <button
            type="button"
            aria-label="Close share modal"
            onClick={() => setIsShareModalOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px] cursor-pointer"
          />

          <div className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-surface border border-hairline rounded-2xl shadow-2xl">
            <div className="px-6 py-4 border-b border-hairline bg-gradient-to-r from-lavender-soft/80 via-surface to-royal-soft/70 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-royal text-white flex items-center justify-center shrink-0">
                  <Gift className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="share-profile-modal-title"
                    className="font-display text-xl font-medium text-ink"
                  >
                    Share My Fitfolio Profile
                  </h2>
                  <p className="text-xs text-muted">
                    Send your measurements &amp; fit vibe to friends or family for effortless gift shopping
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsShareModalOpen(false)}
                aria-label="Close share dialog"
                className="p-2 rounded-lg border border-hairline bg-surface text-muted hover:text-ink transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Option A: Shareable Magic Profile Link */}
              <div className="rounded-xl border border-hairline bg-canvas p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Link2
                      className="w-4 h-4 text-royal dark:text-lavender shrink-0"
                      aria-hidden="true"
                    />
                    <h3 className="text-sm font-semibold text-ink">
                      Option A — Shareable Magic Profile Link
                    </h3>
                  </div>
                  <span className="text-[11px] font-mono text-muted">
                    Instant URL
                  </span>
                </div>

                <p className="text-xs text-muted leading-relaxed">
                  Anyone opening this link automatically loads your saved Bust, Waist, Hips, and fit preference to test garments for you.
                </p>

                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  aria-label="Shareable Magic Profile Link"
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full px-3 py-2 text-xs font-mono text-ink bg-surface border border-hairline rounded-md focus:outline-none focus:border-royal dark:focus:border-lavender"
                />

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleCopyText(shareUrl, 'link')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-royal text-white hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                  >
                    {copiedTarget === 'link' ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copied Profile Link!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy Profile Link</span>
                      </>
                    )}
                  </button>

                  <a
                    href={whatsAppHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-sage-soft border border-sage-ok/40 text-sage-ok hover:opacity-90 transition-opacity whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Share via WhatsApp</span>
                  </a>
                </div>
              </div>

              {/* Option B: Styled Fitfolio Profile Card & Quick-Load Code */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink">
                    Option B — Styled Fitfolio Profile Card &amp; Quick-Load Code
                  </h3>
                  <span className="text-[11px] font-mono text-zari">
                    Read-Only Card
                  </span>
                </div>

                {/* Cute Read-Only Lavender-Blue Summary Card */}
                <div className="rounded-xl border border-royal/30 dark:border-lavender/40 bg-gradient-to-br from-lavender-soft via-surface to-royal-soft p-5 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between gap-3 border-b border-royal/15 dark:border-lavender/20 pb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-lg overflow-hidden border border-zari/50 bg-[#FAF8F5] shrink-0">
                        <img
                          src="/assets/aistudio/Screenshot_2026-11-28_003013_019acc8a.png"
                          alt="Fitfolio badge"
                          className="w-full h-full object-cover"
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="font-display text-lg font-medium text-ink truncate">
                          {displayProfileTitle}
                        </p>
                        <p className="text-[11px] text-muted">
                          Fitfolio Size Card
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-md bg-surface/90 border border-royal/25 dark:border-lavender/35 text-xs font-semibold text-royal dark:text-lavender shrink-0">
                      {fitBlend.shortLabel}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    {(
                      [
                        { label: 'Bust', val: bust },
                        { label: 'Waist', val: waist },
                        { label: 'Hips', val: hips },
                      ] as const
                    ).map((m) => (
                      <div
                        key={m.label}
                        className="rounded-lg bg-surface/90 border border-hairline p-3 text-center space-y-0.5"
                      >
                        <p className="text-[11px] text-muted">{m.label}</p>
                        <p className="font-mono text-sm font-semibold text-ink tabular-nums">
                          {m.val.toFixed(1)} cm
                        </p>
                        <p className="font-mono text-[11px] text-royal dark:text-lavender tabular-nums">
                          {cmToInches(m.val).toFixed(1)} in
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <span className="text-[11px] text-muted block">
                        Quick-Load Share Code
                      </span>
                      <code className="font-mono text-xs sm:text-sm font-semibold text-ink break-all">
                        {shareCode}
                      </code>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleCopyText(shareCode, 'code')}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-surface border border-royal/35 dark:border-lavender/45 text-royal dark:text-lavender hover:bg-royal hover:text-white transition-colors shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      {copiedTarget === 'code' ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copied Code!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy Share Code</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Load a Friend's Profile Modal */}
      {isLoadFriendOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="load-friend-modal-title"
        >
          <button
            type="button"
            aria-label="Close load friend modal"
            onClick={() => setIsLoadFriendOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px] cursor-pointer"
          />

          <div className="relative z-10 w-full max-w-lg bg-surface border border-hairline rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-hairline bg-gradient-to-r from-lavender-soft/80 via-surface to-royal-soft/70 flex items-start justify-between gap-4">
              <div>
                <h2
                  id="load-friend-modal-title"
                  className="font-display text-xl font-medium text-ink"
                >
                  Load a Friend&apos;s Profile
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Paste a shared Fitfolio link or quick-load code to shop for someone else
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsLoadFriendOpen(false)}
                aria-label="Close load friend dialog"
                className="p-2 rounded-lg border border-hairline bg-surface text-muted hover:text-ink transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmitFriendProfile} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="friend-link-or-code"
                  className="text-xs font-semibold text-ink block"
                >
                  Fitfolio Magic Link or Share Code
                </label>
                <input
                  id="friend-link-or-code"
                  type="text"
                  value={friendPasteInput}
                  onChange={(e) => {
                    setFriendPasteInput(e.target.value);
                    setFriendParseError(null);
                  }}
                  placeholder="e.g., FITFOLIO-ANANYA-88-70-96-25 or ?profileName=Ananya..."
                  className="w-full px-3.5 py-2.5 text-sm font-mono text-ink bg-canvas border border-hairline rounded-lg placeholder:text-subtle focus:outline-none focus:border-royal dark:focus:border-lavender"
                />
              </div>

              {parsedFriendPreview && (
                <div className="rounded-lg border border-royal/30 dark:border-lavender/40 bg-lavender-soft/60 p-3.5 space-y-1 text-xs">
                  <p className="font-semibold text-ink">
                    Ready to load: {parsedFriendPreview.name}
                  </p>
                  <p className="font-mono text-muted tabular-nums">
                    Bust {parsedFriendPreview.measurements.bust.toFixed(1)} cm · Waist{' '}
                    {parsedFriendPreview.measurements.waist.toFixed(1)} cm · Hips{' '}
                    {parsedFriendPreview.measurements.hips.toFixed(1)} cm ·{' '}
                    {
                      getFitPreferenceBlend(parsedFriendPreview.preferredFitScore)
                        .shortLabel
                    }
                  </p>
                </div>
              )}

              {friendParseError && (
                <p
                  role="alert"
                  className="text-xs text-rose-tight bg-rose-soft border border-rose-tight/35 rounded-lg p-3 leading-relaxed"
                >
                  {friendParseError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsLoadFriendOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded-md border border-hairline text-muted hover:text-ink transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!friendPasteInput.trim()}
                  className="px-4 py-2 text-xs font-semibold rounded-md bg-royal text-white hover:opacity-90 disabled:opacity-45 transition-opacity cursor-pointer"
                >
                  Load Profile &amp; Shop
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
