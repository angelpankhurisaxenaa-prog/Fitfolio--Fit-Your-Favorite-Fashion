import { useEffect, useState } from 'react';
import { MessageCircleQuestion } from 'lucide-react';
import { LotusDivider, LotusEmblem, ZariScallopBorder } from './components/DesiMotif';
import { FaqHelpDrawer } from './components/FaqHelpDrawer';
import { FriendProfileBanner } from './components/FriendProfileBanner';
import { Header } from './components/Header';
import { TabCreators } from './components/TabCreators';
import { TabGarment } from './components/TabGarment';
import { TabProfile } from './components/TabProfile';
import { TabReport } from './components/TabReport';
import { TabSimulator } from './components/TabSimulator';
import {
  computeRegionalEase,
  DEMO_PRODUCTS,
  evaluateTailoringAdvisor,
  evaluateWearability,
  getDesirableTargetEaseRange,
  getFitPreferenceBlend,
  runOrdinalFitModel,
} from './engine/fitModel';
import { parseSharedProfileFromSearch } from './engine/profileShare';
import {
  ActiveTab,
  FaqChatContext,
  GarmentSpec,
  SharedFriendProfile,
  SizeCode,
  UserProfile,
} from './types/fit';

const PROFILE_STORAGE_KEY = 'fitfolio_user_profile_v2';
const GARMENT_STORAGE_KEY = 'fitfolio_active_garment_v4';
const THEME_STORAGE_KEY = 'fitfolio_theme_mode_v1';

const DEFAULT_PROFILE: UserProfile = {
  measurements: { bust: 90, waist: 74, hips: 98 },
  preferredFitScore: 33,
  activePresetName: 'Average',
};

const DEFAULT_GARMENT: GarmentSpec = {
  ...DEMO_PRODUCTS[1],
  measurements: { ...DEMO_PRODUCTS[1].measurements },
  sizeChart: DEMO_PRODUCTS[1].sizeChart.map((r) => ({ ...r })),
};

function loadInitialProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as UserProfile;
    if (
      parsed?.measurements &&
      typeof parsed.measurements.bust === 'number' &&
      typeof parsed.measurements.waist === 'number' &&
      typeof parsed.measurements.hips === 'number' &&
      typeof parsed.preferredFitScore === 'number'
    ) {
      return parsed;
    }
  } catch {
    // Ignore storage read issues
  }
  return DEFAULT_PROFILE;
}

function loadInitialGarment(): GarmentSpec {
  try {
    const raw = localStorage.getItem(GARMENT_STORAGE_KEY);
    if (!raw) return DEFAULT_GARMENT;
    const parsed = JSON.parse(raw) as GarmentSpec;
    if (
      parsed?.measurements &&
      parsed.category &&
      parsed.fabricStretch &&
      Array.isArray(parsed.sizeChart) &&
      parsed.sizeChart.length === 9
    ) {
      return {
        ...parsed,
        displayUnit: parsed.displayUnit || 'in',
        autoDetectInches:
          typeof parsed.autoDetectInches === 'boolean'
            ? parsed.autoDetectInches
            : true,
        provenance: parsed.provenance || 'manual',
        sizeChart: parsed.sizeChart.map((r) => ({
          ...r,
          available: typeof r.available === 'boolean' ? r.available : true,
        })),
      };
    }
  } catch {
    // Ignore storage read issues
  }
  return DEFAULT_GARMENT;
}

function loadInitialDark(): boolean {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // Ignore storage read issues
  }
  return false;
}

function loadInitialFriendProfile(): SharedFriendProfile | null {
  try {
    if (typeof window !== 'undefined' && window.location.search) {
      return parseSharedProfileFromSearch(window.location.search);
    }
  } catch {
    // Ignore URL parse issues
  }
  return null;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('profile');
  const [profile, setProfile] = useState<UserProfile>(loadInitialProfile);
  const [friendProfile, setFriendProfile] = useState<SharedFriendProfile | null>(
    loadInitialFriendProfile
  );
  const [garment, setGarment] = useState<GarmentSpec>(loadInitialGarment);
  const [isDark, setIsDark] = useState<boolean>(loadInitialDark);
  const [isHelpOpen, setIsHelpOpen] = useState<boolean>(false);

  const activeProfile: UserProfile = friendProfile
    ? {
        profileName: friendProfile.name,
        measurements: friendProfile.measurements,
        preferredFitScore: friendProfile.preferredFitScore,
      }
    : profile;

  const profileContextKey = friendProfile
    ? `friend:${friendProfile.sourceCode}`
    : 'personal';

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage write issues
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(GARMENT_STORAGE_KEY, JSON.stringify(garment));
    } catch {
      // Ignore storage write issues
    }
  }, [garment]);

  const handleSaveProfile = () => {
    if (friendProfile) return;
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage write issues
    }
  };

  const handleUpdateProfile = (next: UserProfile) => {
    if (friendProfile) {
      setFriendProfile((prev) =>
        prev
          ? {
              ...prev,
              name: next.profileName?.trim() || prev.name,
              measurements: next.measurements,
              preferredFitScore: next.preferredFitScore,
            }
          : null
      );
      return;
    }

    setProfile(next);
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write issues
    }
  };

  const handleLoadFriendProfile = (friend: SharedFriendProfile) => {
    setFriendProfile(friend);
  };

  const handleSwitchBackToMyProfile = () => {
    setFriendProfile(null);
    try {
      if (typeof window !== 'undefined' && window.location.search) {
        const cleanUrl = `${window.location.pathname}${window.location.hash}`;
        window.history.replaceState({}, '', cleanUrl);
      }
    } catch {
      // Ignore history API issues
    }
  };

  const handleSelectSizeFromReport = (size: SizeCode) => {
    const row = garment.sizeChart.find((r) => r.size === size);
    if (!row || !row.available) return;
    setGarment((prev) => ({
      ...prev,
      selectedSize: size,
      measurements: {
        bust: row.bust,
        waist: row.waist,
        hips: row.hips,
      },
    }));
  };

  const isGarmentPriority = garment.preferredFitScore !== undefined;
  const effectiveFitScore =
    garment.preferredFitScore ?? activeProfile.preferredFitScore;
  const prefBlend = getFitPreferenceBlend(effectiveFitScore);
  const activeEase = computeRegionalEase(
    garment.measurements,
    activeProfile.measurements
  );
  const activeRegression = runOrdinalFitModel(garment.category, activeEase);
  const activeWearability = evaluateWearability(garment.category, activeEase);
  const activeTailoring = evaluateTailoringAdvisor(
    activeProfile.measurements,
    garment,
    activeEase,
    effectiveFitScore
  );
  const targetEaseRangeCm = getDesirableTargetEaseRange(effectiveFitScore);

  const faqContext: FaqChatContext = {
    activeTab,
    bodyCm: activeProfile.measurements,
    preferredFitScore: effectiveFitScore,
    preferredFitLabel: prefBlend.shortLabel,
    preferenceSource: isGarmentPriority ? 'garment' : 'profile',
    bodyBaselineFitScore: activeProfile.preferredFitScore,
    targetEaseRangeCm,
    garment: {
      productName: garment.productName,
      category: garment.category,
      fabricStretch: garment.fabricStretch,
      selectedSize: garment.selectedSize,
      measurementsCm: garment.measurements,
      availableSizes: garment.sizeChart
        .filter((r) => r.available)
        .map((r) => r.size),
    },
    easeCm: activeEase,
    predictedFit: activeRegression.predictedFit,
    wearable: activeWearability.isWearable,
    tailoringBadge: activeTailoring.overallBadge,
    tailoringMessage: activeTailoring.overallMessage,
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink transition-colors">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      />

      {/* Editorial Context Bar */}
      <div className="border-b border-hairline bg-gradient-to-r from-lavender-soft/60 via-elevated/45 to-zari-soft/55">
        <div className="max-w-[1340px] mx-auto px-4 sm:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <LotusEmblem className="w-4 h-4 text-zari shrink-0" />
            <p className="font-display italic text-muted text-sm truncate">
              “Clothing should adapt to human variation, not the other way around.”
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-muted tabular-nums shrink-0">
            <span>
              {friendProfile ? `${friendProfile.name}` : 'Body'}{' '}
              {activeProfile.measurements.bust}/
              {activeProfile.measurements.waist}/
              {activeProfile.measurements.hips} cm
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Target: {prefBlend.shortLabel}
              {isGarmentPriority ? ' (Garment)' : ''}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {garment.category} (Size {garment.selectedSize})
            </span>
          </div>
        </div>
        <ZariScallopBorder className="opacity-70" />
      </div>

      {/* Main Workspace with Vertical Left Tabs */}
      <div className="flex-1 max-w-[1340px] w-full mx-auto px-4 sm:px-8 py-8 sm:py-10 flex flex-col md:flex-row gap-8 items-start">
        <aside className="w-full md:w-64 shrink-0 md:sticky md:top-24">
          <nav
            aria-label="Workflow steps"
            role="tablist"
            aria-orientation="vertical"
            className="bg-surface border border-hairline rounded-2xl p-2.5 flex flex-col gap-1.5 shadow-xs"
          >
            {(
              [
                {
                  id: 'profile',
                  step: '01',
                  title: 'Body Profile',
                  meta: `${activeProfile.measurements.bust} / ${activeProfile.measurements.waist} / ${activeProfile.measurements.hips} cm`,
                },
                {
                  id: 'garment',
                  step: '02',
                  title: 'Garment Input',
                  meta: `${garment.category} · ${garment.selectedSize}`,
                },
                {
                  id: 'report',
                  step: '03',
                  title: 'Fit Report',
                  meta: `Target: ${prefBlend.shortLabel}`,
                },
                {
                  id: 'simulator',
                  step: '04',
                  title: 'Ease Simulator',
                  meta: 'Logit sensitivity lab',
                },
                {
                  id: 'creators',
                  step: '05',
                  title: 'Meet the Creators',
                  meta: 'The Minds Behind The Fit',
                },
              ] as Array<{
                id: ActiveTab;
                step: string;
                title: string;
                meta: string;
              }>
            ).map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full text-left px-3.5 py-3 rounded-lg border-l-[3px] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal ${
                    isActive
                      ? 'bg-lavender-soft border-royal dark:border-lavender text-ink shadow-xs'
                      : 'border-transparent text-muted hover:text-ink hover:bg-elevated/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-sm font-medium ${
                        isActive ? 'text-ink font-semibold' : ''
                      }`}
                    >
                      {item.title}
                    </span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        isActive
                          ? 'text-royal dark:text-lavender font-semibold'
                          : 'text-subtle'
                      }`}
                    >
                      {item.step}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-muted truncate tabular-nums">
                    {item.meta}
                  </p>
                </button>
              );
            })}
          </nav>

          {/* Side FAQ & Help Trigger */}
          <button
            type="button"
            onClick={() => setIsHelpOpen(true)}
            className="mt-3.5 w-full text-left px-4 py-3.5 rounded-2xl bg-gradient-to-br from-lavender-soft/80 via-surface to-zari-soft/75 border border-zari/45 hover:border-zari hover:shadow-xs transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal flex items-center justify-between gap-3 group"
          >
            <div className="min-w-0">
              <span className="text-sm font-semibold text-ink block truncate">
                Help &amp; FAQ Chat
              </span>
              <span className="text-[11px] text-zari font-medium block truncate">
                Talk for sizing &amp; fit help
              </span>
            </div>
            <span className="w-9 h-9 rounded-xl bg-surface border border-zari/45 text-royal dark:text-lavender flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <MessageCircleQuestion className="w-4 h-4" aria-hidden="true" />
            </span>
          </button>
        </aside>

        <main className="flex-1 min-w-0 w-full">
          {friendProfile &&
            (activeTab === 'profile' ||
              activeTab === 'garment' ||
              activeTab === 'report') && (
              <FriendProfileBanner
                friendProfile={friendProfile}
                onSwitchBackToMyProfile={handleSwitchBackToMyProfile}
              />
            )}

          {activeTab === 'profile' && (
            <TabProfile
              profile={activeProfile}
              profileContextKey={profileContextKey}
              isFriendMode={Boolean(friendProfile)}
              onUpdateProfile={handleUpdateProfile}
              onSaveProfile={handleSaveProfile}
              onLoadFriendProfile={handleLoadFriendProfile}
              onContinue={() => setActiveTab('garment')}
            />
          )}

          {activeTab === 'garment' && (
            <TabGarment
              body={activeProfile.measurements}
              bodyFitScore={activeProfile.preferredFitScore}
              garment={garment}
              onUpdateGarment={setGarment}
              onAnalyzeFit={() => setActiveTab('report')}
            />
          )}

          {activeTab === 'report' && (
            <TabReport
              profile={activeProfile}
              garment={garment}
              onSelectSize={handleSelectSizeFromReport}
              onEditGarment={() => setActiveTab('garment')}
              onOpenSimulator={() => setActiveTab('simulator')}
            />
          )}

          {activeTab === 'simulator' && <TabSimulator />}

          {activeTab === 'creators' && <TabCreators />}
        </main>
      </div>

      {/* Quiet Editorial Footer with Desi Lotus Hairline */}
      <div className="max-w-[1340px] w-full mx-auto px-4 sm:px-8 pt-2 pb-4">
        <LotusDivider />
      </div>
      <footer className="border-t border-hairline bg-surface">
        <div className="max-w-[1340px] mx-auto px-4 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-muted">
          <span className="flex items-center gap-2">
            <LotusEmblem className="w-3.5 h-3.5 text-zari shrink-0" />
            <span>Fitfolio · Personalised Clothing Fit Analysis System</span>
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="hover:text-ink transition-colors cursor-pointer"
            >
              Body Profile
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('garment')}
              className="hover:text-ink transition-colors cursor-pointer"
            >
              Garment Input
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('report')}
              className="hover:text-ink transition-colors cursor-pointer"
            >
              Fit Report
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('simulator')}
              className="hover:text-ink transition-colors cursor-pointer"
            >
              Ease Lab
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('creators')}
              className="hover:text-ink transition-colors cursor-pointer"
            >
              Creators
            </button>
          </div>
        </div>
      </footer>

      {/* Right-Edge Side Trigger (Desktop) */}
      {!isHelpOpen && (
        <button
          type="button"
          onClick={() => setIsHelpOpen(true)}
          aria-label="Open Help and FAQ Chat"
          className="hidden md:flex fixed right-0 top-1/2 -translate-y-1/2 z-30 items-center gap-2 px-3.5 py-3 rounded-l-2xl bg-royal text-white border border-r-0 border-zari/60 shadow-lg hover:pr-4.5 transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
        >
          <MessageCircleQuestion className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="text-xs font-semibold whitespace-nowrap">
            Help &amp; FAQ
          </span>
        </button>
      )}

      {/* Slide-Over Side FAQ Chat Drawer */}
      <FaqHelpDrawer
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
        context={faqContext}
      />
    </div>
  );
}
