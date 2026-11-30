import { SharedFriendProfile, UserProfile } from '../types/fit';
import { cmToInches, getFitPreferenceBlend } from './fitModel';

function formatCompactNumber(val: number): string {
  const rounded = Number(val.toFixed(1));
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function sanitizeDisplayProfileName(raw?: string): string {
  const cleaned = (raw ?? '').trim().replace(/\s+/g, ' ').slice(0, 36);
  return cleaned || 'My Profile';
}

function encodeNameTokenForCode(raw?: string): string {
  const lettersOnly = (raw ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '');
  return (lettersOnly || 'FRIEND').slice(0, 18);
}

function formatNameFromCodeToken(token: string): string {
  const cleaned = token.replace(/[_-]+/g, ' ').trim();
  if (!cleaned) return 'Friend';
  return cleaned
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function buildProfileShareCode(profile: UserProfile): string {
  const nameToken = encodeNameTokenForCode(profile.profileName);
  const bust = formatCompactNumber(profile.measurements.bust);
  const waist = formatCompactNumber(profile.measurements.waist);
  const hips = formatCompactNumber(profile.measurements.hips);
  const fit = Math.max(0, Math.min(100, Math.round(profile.preferredFitScore)));
  return `FITFOLIO-${nameToken}-${bust}-${waist}-${hips}-${fit}`;
}

export function buildProfileShareUrl(profile: UserProfile): string {
  const origin =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://fitfolio.app/';
  const params = new URLSearchParams();
  const displayName = (profile.profileName ?? '').trim() || 'Friend';
  params.set('profileName', displayName);
  params.set('bust', formatCompactNumber(profile.measurements.bust));
  params.set('waist', formatCompactNumber(profile.measurements.waist));
  params.set('hips', formatCompactNumber(profile.measurements.hips));
  params.set(
    'fit',
    String(Math.max(0, Math.min(100, Math.round(profile.preferredFitScore))))
  );
  return `${origin}?${params.toString()}`;
}

export function buildWhatsAppShareHref(
  profile: UserProfile,
  shareUrl: string,
  shareCode: string
): string {
  const name = (profile.profileName ?? '').trim() || 'Me';
  const fitLabel = getFitPreferenceBlend(profile.preferredFitScore).shortLabel;
  const { bust, waist, hips } = profile.measurements;
  const message = [
    `Hey! Here is ${name}'s Fitfolio Size Profile for gift shopping:`,
    `• Bust: ${bust.toFixed(1)} cm (${cmToInches(bust).toFixed(1)} in)`,
    `• Waist: ${waist.toFixed(1)} cm (${cmToInches(waist).toFixed(1)} in)`,
    `• Hips: ${hips.toFixed(1)} cm (${cmToInches(hips).toFixed(1)} in)`,
    `• Fit Preference: ${fitLabel}`,
    ``,
    `Open directly: ${shareUrl}`,
    `Or paste Share Code in Fitfolio: ${shareCode}`,
  ].join('\n');

  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

function validateAndBuildSharedProfile(
  name: string,
  bust: number,
  waist: number,
  hips: number,
  fit: number
): SharedFriendProfile | null {
  if (
    !Number.isFinite(bust) ||
    !Number.isFinite(waist) ||
    !Number.isFinite(hips) ||
    !Number.isFinite(fit)
  ) {
    return null;
  }
  if (
    bust < 45 ||
    bust > 170 ||
    waist < 45 ||
    waist > 170 ||
    hips < 45 ||
    hips > 170
  ) {
    return null;
  }

  const clampedFit = Math.max(0, Math.min(100, Math.round(fit)));
  const cleanName = sanitizeDisplayProfileName(name);
  const measurements = {
    bust: Number(bust.toFixed(1)),
    waist: Number(waist.toFixed(1)),
    hips: Number(hips.toFixed(1)),
  };

  return {
    name: cleanName === 'My Profile' ? 'Friend' : cleanName,
    measurements,
    preferredFitScore: clampedFit,
    sourceCode: buildProfileShareCode({
      profileName: cleanName,
      measurements,
      preferredFitScore: clampedFit,
    }),
  };
}

export function parseSharedProfileFromSearch(
  search: string
): SharedFriendProfile | null {
  const cleanSearch = search.startsWith('?') ? search.slice(1) : search;
  if (!cleanSearch.trim()) return null;

  const params = new URLSearchParams(cleanSearch);
  const hasAnySignal =
    params.has('profileName') ||
    (params.has('bust') && params.has('waist') && params.has('hips'));
  if (!hasAnySignal) return null;

  const rawName = params.get('profileName') || 'Friend';
  const bust = Number(params.get('bust'));
  const waist = Number(params.get('waist'));
  const hips = Number(params.get('hips'));
  const fit = params.has('fit') ? Number(params.get('fit')) : 33;

  return validateAndBuildSharedProfile(rawName, bust, waist, hips, fit);
}

export function parseSharedProfileFromUrlOrCode(
  rawInput: string
): SharedFriendProfile | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  // 1. Check if input is a full URL or query string
  if (
    trimmed.includes('profileName=') ||
    trimmed.includes('bust=') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('?')
  ) {
    try {
      const searchPart = trimmed.includes('?')
        ? trimmed.slice(trimmed.indexOf('?'))
        : trimmed;
      const fromUrl = parseSharedProfileFromSearch(searchPart);
      if (fromUrl) return fromUrl;
    } catch {
      // Fall through to share-code parsing
    }
  }

  // 2. Check Fitfolio Share Code: FITFOLIO-NAME-BUST-WAIST-HIPS-FIT
  const codeMatch = trimmed.match(
    /^FITFOLIO-(.+)-(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/i
  );
  if (codeMatch) {
    const [, rawNameToken, bustStr, waistStr, hipsStr, fitStr] = codeMatch;
    return validateAndBuildSharedProfile(
      formatNameFromCodeToken(rawNameToken),
      Number(bustStr),
      Number(waistStr),
      Number(hipsStr),
      Number(fitStr)
    );
  }

  return null;
}
