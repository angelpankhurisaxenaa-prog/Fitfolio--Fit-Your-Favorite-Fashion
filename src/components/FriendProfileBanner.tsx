import { ArrowLeftRight, Gift } from 'lucide-react';
import { getFitPreferenceBlend } from '../engine/fitModel';
import { SharedFriendProfile } from '../types/fit';

interface FriendProfileBannerProps {
  friendProfile: SharedFriendProfile;
  onSwitchBackToMyProfile: () => void;
}

export function FriendProfileBanner({
  friendProfile,
  onSwitchBackToMyProfile,
}: FriendProfileBannerProps) {
  const fitBlend = getFitPreferenceBlend(friendProfile.preferredFitScore);
  const { bust, waist, hips } = friendProfile.measurements;

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-6 rounded-xl border border-royal/35 dark:border-lavender/45 bg-gradient-to-r from-lavender-soft via-royal-soft/80 to-lavender-soft px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
    >
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <span className="w-8 h-8 rounded-lg bg-royal text-white flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
          <Gift className="w-4 h-4" aria-hidden="true" />
        </span>
        <p className="text-xs sm:text-sm text-ink leading-relaxed">
          Shopping for{' '}
          <strong className="font-semibold text-royal dark:text-lavender">
            {friendProfile.name}’s
          </strong>{' '}
          Fitfolio Profile{' '}
          <span className="font-mono text-xs text-muted tabular-nums">
            (Bust: {bust.toFixed(1)} cm, Waist: {waist.toFixed(1)} cm, Hips:{' '}
            {hips.toFixed(1)} cm • Preference: {fitBlend.shortLabel})
          </span>
        </p>
      </div>

      <button
        type="button"
        onClick={onSwitchBackToMyProfile}
        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-surface border border-royal/40 dark:border-lavender/50 text-royal dark:text-lavender hover:bg-royal hover:text-white dark:hover:bg-lavender dark:hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
      >
        <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Switch Back to My Profile</span>
      </button>
    </div>
  );
}
