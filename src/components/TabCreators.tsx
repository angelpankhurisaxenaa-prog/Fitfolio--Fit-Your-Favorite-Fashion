import { useEffect, useState } from 'react';
import { Maximize2, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { LotusEmblem, ZariScallopBorder } from './DesiMotif';

export interface CreatorProfile {
  readonly id: string;
  readonly name: string;
  readonly initial: string;
  readonly role: string;
  readonly bio: string;
  readonly quote: string;
  readonly fitVibe: string;
  readonly imageUrl: string;
}

export const CREATORS: readonly CreatorProfile[] = [
  {
    id: 'pankhuri',
    name: 'Pankhuri',
    initial: 'P',
    role: 'ML, Ordinal Regression & Backend',
    bio: 'Trained our ordinal logistic regression models in Python and wired the core ML inference & AI extraction logic into Fitfolio.',
    quote: 'Hug me, kurtis!',
    fitVibe: 'Hugging',
    imageUrl: '/assets/aistudio/Screenshot_2026-11-28_202123_d3c6e2a6.png',
  },
  {
    id: 'aarya',
    name: 'Aarya',
    initial: 'A',
    role: 'Dataset, Ease & Tailoring Logic',
    bio: 'Curated the Hugging Face apparel dataset and engineered our regional ease, negative-ease stretch, and tailor-cut rules.',
    quote: "Life's too short for badly fitted tees!",
    fitVibe: 'Fitted',
    imageUrl: '/assets/aistudio/Screenshot_2026-11-28_212200_6935f1cc.png',
  },
  {
    id: 'eshani',
    name: 'Eshani',
    initial: 'E',
    role: 'UI/UX & Technical SVG Design',
    bio: 'Crafted Fitfolio’s lavender-blue UI/UX, continuous fit slider, and dynamic 2D technical garment SVG silhouettes.',
    quote: 'Too cute to be stuck between random letter labels!',
    fitVibe: 'Relaxed',
    imageUrl: '/assets/aistudio/Screenshot_2026-11-28_202114_92142c5a.png',
  },
  {
    id: 'rajpreet',
    name: 'Rajpreet',
    initial: 'R',
    role: 'Design Thinking, Empathy Maps & Storyboards',
    bio: 'Led Design Thinking—crafting our User Empathy Maps, visual storyboards, and shopper journey storytelling.',
    quote: 'Breezy kurtas and zero sizing drama!',
    fitVibe: 'Loose',
    imageUrl: '/assets/aistudio/Screenshot_2026-11-28_202720_317101dc.png',
  },
] as const;

export const DESIGN_THINKING_IMAGE_URLS = {
  empathyMap: '/assets/aistudio/Fitfolio__Navigating_Clothing_Sizes_423f760b.png',
  storyboards: '/assets/aistudio/Screenshot_2026-11-28_233212_535562bf.png',
} as const;

export interface DesignThinkingArtifact {
  readonly id: 'empathy-map' | 'storyboards';
  readonly num: string;
  readonly title: string;
  readonly subtitle: string;
  readonly summary: string;
  readonly imageUrl: string;
}

const DESIGN_THINKING_ARTIFACTS: readonly DesignThinkingArtifact[] = [
  {
    id: 'empathy-map',
    num: '01',
    title: 'User Empathy Map',
    subtitle: 'Says · Thinks · Feels · Does',
    summary:
      'Captures shopper frustration with inconsistent XXXS-XXXL size charts across Tops, Kurtis, and Kurtas before regional ease modeling.',
    imageUrl: DESIGN_THINKING_IMAGE_URLS.empathyMap,
  },
  {
    id: 'storyboards',
    num: '02',
    title: 'Project Storyboards',
    subtitle: 'Problem Journey → Fitfolio Solution',
    summary:
      'Illustrates the end-to-end journey from online size chart uncertainty to Bust/Waist/Hips ease analysis and confident ordering.',
    imageUrl: DESIGN_THINKING_IMAGE_URLS.storyboards,
  },
] as const;

const PROJECT_STACK_ITEMS = [
  'AI Technology Stack:',
  'Python & Statsmodels (Ordinal Logistic Regression)',
  'Hugging Face Dataset (8,551 Validated Samples)',
  'Regional Ease & 2D SVG Flats',
] as const;

const SDG_ALIGNMENTS = [
  {
    code: 'SDG 12',
    title: 'Responsible Consumption & Production',
    target: 'Target 12.5',
    quote:
      'Substantially reduce waste generation through prevention, reduction, recycling and reuse.',
    impact:
      'Accurate regional ease prediction and 6–8 cm tailoring guidance reduce avoidable online fashion returns and textile waste.',
  },
  {
    code: 'SDG 9',
    title: 'Industry, Innovation & Infrastructure',
    target: 'Target 9.5',
    quote:
      'Enhance scientific research and upgrade the technological capabilities of industrial sectors.',
    impact:
      'Fitfolio replaces rigid, one-size-fits-all letter labels (XXXS-XXXL) with data-driven anthropometric modeling and dynamic 2D technical SVG visualization.',
  },
] as const;

const PROBLEM_SCOPING_5W1H = [
  {
    num: '01',
    label: 'Who',
    detail:
      "Women shopping online for everyday torso wear (T-shirts, Kurtis, Kurtas) whose bust, waist, and hip proportions don't match uniform XXXS-XXXL size blocks.",
  },
  {
    num: '02',
    label: 'What',
    detail:
      'Inconsistent brand size charts and single-letter labels fail to predict regional fit, causing tightness, tailoring guesswork, and returns.',
  },
  {
    num: '03',
    label: 'Where',
    detail:
      'Online fashion marketplaces (Amazon.in, Myntra, Ajio) and home measurement or gift-shopping scenarios.',
  },
  {
    num: '04',
    label: 'When',
    detail:
      'Before purchasing a garment online—or when buying clothing as a gift for someone else using their shared Fitfolio profile.',
  },
  {
    num: '05',
    label: 'Why',
    detail:
      'Bodies vary naturally across bust, waist, and hips, and stretch knit tops behave differently from woven non-stretch kurtis and kurtas.',
  },
  {
    num: '06',
    label: 'How',
    detail:
      'By computing regional ease (Garment − Body), applying Ordinal Logistic Regression across 4 ordered fit tiers (Hugging, Fitted, Relaxed, Loose), rendering a dynamic 2D SVG silhouette, and suggesting fair 6–8 cm tailoring alterations.',
  },
] as const;

function EmpathyMapPlaceholder({ expanded = false }: { expanded?: boolean }) {
  const quadrants = [
    {
      label: 'Says',
      copy: '“Size M fits in one brand’s kurti, but pulls at the bust or hips in another.”',
    },
    {
      label: 'Thinks',
      copy: '“Will this cotton kurta shrink or feel too tight if I size down for my waist?”',
    },
    {
      label: 'Feels',
      copy: 'Hesitant before checkout; fatigued by frequent return-and-exchange cycles.',
    },
    {
      label: 'Does',
      copy: 'Cross-checks bust, waist, and hip numbers in inches vs. cm before deciding.',
    },
  ];

  return (
    <div
      className={`w-full rounded-lg border border-hairline bg-canvas p-4 sm:p-5 flex flex-col justify-between gap-4 ${
        expanded ? 'min-h-[360px]' : 'min-h-[248px]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-hairline pb-2.5">
        <span className="font-mono text-[11px] font-semibold text-royal dark:text-lavender">
          Empathy Map · Online Apparel Shopper
        </span>
        <span className="font-mono text-[11px] text-subtle">
          Placeholder Plate
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1">
        {quadrants.map((q) => (
          <div
            key={q.label}
            className="rounded-md border border-hairline bg-surface p-3 space-y-1"
          >
            <p className="font-mono text-[11px] font-semibold text-royal dark:text-lavender">
              {q.label}
            </p>
            <p
              className={`text-muted leading-relaxed ${
                expanded ? 'text-sm' : 'text-xs'
              }`}
            >
              {q.copy}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function StoryboardPlaceholder({ expanded = false }: { expanded?: boolean }) {
  const frames = [
    {
      step: '01',
      heading: 'Chart Guesswork',
      note: 'Single-letter labels (S–XL) mask mismatches across bust, waist, and hips.',
    },
    {
      step: '02',
      heading: 'Profile & Garment',
      note: 'Enter body measures in cm/in and extract brand chart specs in seconds.',
    },
    {
      step: '03',
      heading: 'Ease & Logit Model',
      note: 'Ordinal logistic model scores Hugging, Fitted, Relaxed, and Loose fit.',
    },
    {
      step: '04',
      heading: 'Tailoring Clarity',
      note: 'Inspect 2D silhouette drape and Fair vs. Major alteration guidance.',
    },
  ];

  return (
    <div
      className={`w-full rounded-lg border border-hairline bg-canvas p-4 sm:p-5 flex flex-col justify-between gap-4 ${
        expanded ? 'min-h-[360px]' : 'min-h-[248px]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-hairline pb-2.5">
        <span className="font-mono text-[11px] font-semibold text-royal dark:text-lavender">
          4-Panel User Journey Storyboard
        </span>
        <span className="font-mono text-[11px] text-subtle">
          Placeholder Plate
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1">
        {frames.map((frame) => (
          <div
            key={frame.step}
            className="rounded-md border border-hairline bg-surface p-3 space-y-1"
          >
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-[11px] font-semibold text-zari tabular-nums">
                {frame.step}.
              </span>
              <p className="text-xs font-semibold text-ink">{frame.heading}</p>
            </div>
            <p
              className={`text-muted leading-relaxed ${
                expanded ? 'text-sm' : 'text-xs'
              }`}
            >
              {frame.note}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TabCreators() {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [zoomedArtifact, setZoomedArtifact] =
    useState<DesignThinkingArtifact | null>(null);
  const [zoomedCreator, setZoomedCreator] = useState<CreatorProfile | null>(
    null,
  );
  const [creatorZoomScale, setCreatorZoomScale] = useState<number>(1);

  useEffect(() => {
    if (!zoomedArtifact && !zoomedCreator) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setZoomedArtifact(null);
        setZoomedCreator(null);
        setCreatorZoomScale(1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [zoomedArtifact, zoomedCreator]);

  const markImageFailed = (key: string) => {
    setFailedImages((prev) => ({ ...prev, [key]: true }));
  };

  const openCreatorZoom = (creator: CreatorProfile) => {
    setCreatorZoomScale(1);
    setZoomedCreator(creator);
  };

  const closeCreatorZoom = () => {
    setZoomedCreator(null);
    setCreatorZoomScale(1);
  };

  return (
    <section aria-labelledby="creators-heading" className="space-y-10">
      {/* 1. Header & School Capstone Story Section */}
      <div className="space-y-6">
        <div className="border-b border-hairline pb-6 space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-lavender-soft via-royal-soft/80 to-lavender-soft border border-lavender/45 text-[11px] font-mono font-semibold uppercase tracking-[0.2em] text-royal dark:text-lavender shadow-2xs">
            <LotusEmblem className="w-3.5 h-3.5 shrink-0 text-zari" />
            <span>THE MINDS BEHIND THE FIT</span>
          </div>

          <h1
            id="creators-heading"
            className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink text-balance"
          >
            Meet the Creators
          </h1>

          <p className="font-display italic text-lg sm:text-xl text-royal dark:text-lavender max-w-2xl">
            “Built by four girls who believe great fit starts with data, not guesswork.”
          </p>
        </div>

        {/* Main Story Card (Read-Only) */}
        <article className="bg-surface border border-hairline rounded-xl overflow-hidden shadow-xs">
          <div className="bg-gradient-to-br from-lavender-soft/65 via-surface to-royal-soft/45 p-6 sm:p-8 space-y-3">
            <h2 className="text-sm font-semibold text-royal dark:text-lavender">
              Our Capstone Story
            </h2>
            <p className="text-base text-ink leading-relaxed max-w-4xl">
              Fitfolio was created by four Class XI students from SRDAV Public
              School, Dayanand Vihar, East Delhi-110092, as our Artificial
              Intelligence Capstone Project. Tired of playing guessing games with
              unpredictable online size charts, we noticed that reducing women's
              natural proportions across the bust, waist, and hips to rigid
              single-letter labels (XXXS-XXXL) rarely works—especially across
              everyday essentials like T-shirts, Kurtis, and Kurtas. We combined
              regional ease engineering, ordinal logistic regression, and
              interactive 2D technical silhouettes to make online sizing personal
              and transparent.
            </p>
          </div>
          <ZariScallopBorder className="opacity-75" />
        </article>
      </div>

      {/* 2. Locked Creator Cards (4-Card Responsive Grid) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-2xl font-medium text-ink">
            The Team
          </h2>
          <span className="text-xs font-mono text-muted">
            Class XI · AI Capstone Cohort (Read-Only)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch">
          {CREATORS.map((creator) => {
            const hasPhoto =
              Boolean(creator.imageUrl) && !failedImages[creator.id];

            return (
              <article
                key={creator.id}
                className="bg-surface border border-hairline rounded-xl p-5 flex flex-col justify-between gap-4 shadow-xs"
              >
                <div className="space-y-4">
                  {/* Creator Header + Optional Zoom Button */}
                  <div className="flex items-start justify-between gap-2 sm:min-h-[4.25rem]">
                    <div className="min-w-0">
                      <h3 className="font-display text-xl font-medium text-ink leading-tight">
                        {creator.name}
                      </h3>
                      <p className="mt-1 text-xs font-medium text-royal dark:text-lavender leading-snug">
                        {creator.role}
                      </p>
                    </div>

                    {hasPhoto && (
                      <button
                        type="button"
                        onClick={() => openCreatorZoom(creator)}
                        aria-label={`Zoom view ${creator.name}'s photo`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md border border-hairline bg-canvas text-ink hover:border-royal dark:hover:border-lavender transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
                      >
                        <Maximize2 className="w-3 h-3" aria-hidden="true" />
                        <span>Zoom</span>
                      </button>
                    )}
                  </div>

                  {/* Full Uncropped Team Photo / Monogram Frame */}
                  <div className="rounded-xl p-[2px] bg-gradient-to-br from-lavender via-royal to-lavender-soft shadow-xs">
                    {hasPhoto ? (
                      <button
                        type="button"
                        onClick={() => openCreatorZoom(creator)}
                        aria-label={`Open full zoomed view of ${creator.name}`}
                        className="group w-full h-60 rounded-[10px] bg-canvas flex items-center justify-center p-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
                      >
                        <img
                          src={creator.imageUrl}
                          alt={`${creator.name}, ${creator.role}`}
                          referrerPolicy="no-referrer"
                          onError={() => markImageFailed(creator.id)}
                          className="max-w-full max-h-full w-auto h-auto object-contain rounded-sm transition-transform duration-200 group-hover:scale-[1.015]"
                        />
                      </button>
                    ) : (
                      <div className="w-full h-60 rounded-[10px] bg-gradient-to-br from-lavender-soft/65 via-surface to-royal-soft/45 flex flex-col items-center justify-center gap-2.5 p-4">
                        <div className="w-20 h-20 rounded-full p-[2px] bg-gradient-to-br from-lavender via-royal to-lavender-soft shadow-xs">
                          <div className="w-full h-full rounded-full bg-surface flex items-center justify-center">
                            <span
                              aria-hidden="true"
                              className="font-display text-2xl font-semibold text-royal dark:text-lavender select-none"
                            >
                              {creator.initial}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono text-[11px] text-muted">
                          Team Portrait
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Bio */}
                  <p className="text-xs text-muted leading-relaxed">
                    {creator.bio}
                  </p>

                  {/* Quote */}
                  <blockquote className="pt-3 border-t border-hairline font-display italic text-sm text-ink leading-relaxed">
                    “{creator.quote}”
                  </blockquote>
                </div>

                {/* Fit Vibe */}
                <div className="pt-3 border-t border-hairline/80 flex items-center justify-between gap-2 text-xs">
                  <span className="text-muted">Fit Vibe</span>
                  <span className="px-2.5 py-1 rounded-md bg-lavender-soft border border-lavender/35 font-medium text-royal dark:text-lavender text-right">
                    {creator.fitVibe}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* 3. Design Thinking Gallery (Empathy Map & Storyboards) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-hairline pb-3">
          <div>
            <h2 className="font-display text-2xl font-medium text-ink">
              Design Thinking &amp; Problem Scoping
            </h2>
            <p className="text-sm text-muted mt-1">
              Click either preview to open a zoomed view for detailed evaluation.
            </p>
          </div>
          <span className="text-xs font-mono text-zari">
            Empathy Map &amp; Storyboards
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {DESIGN_THINKING_ARTIFACTS.map((artifact) => {
            const hasArtifactImage =
              Boolean(artifact.imageUrl) && !failedImages[artifact.id];

            return (
              <div
                key={artifact.id}
                className="bg-surface border border-hairline rounded-xl p-5 flex flex-col justify-between gap-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-xs font-semibold text-zari tabular-nums">
                        {artifact.num}.
                      </span>
                      <h3 className="font-display text-xl font-medium text-ink">
                        {artifact.title}
                      </h3>
                    </div>
                    <p className="text-xs font-mono text-muted">
                      {artifact.subtitle}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setZoomedArtifact(artifact)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-hairline bg-canvas text-ink hover:border-royal dark:hover:border-lavender transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
                  >
                    <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Zoom View</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setZoomedArtifact(artifact)}
                  aria-label={`Zoom into ${artifact.title}`}
                  className="w-full text-left rounded-lg overflow-hidden group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
                >
                  {hasArtifactImage ? (
                    <div className="relative aspect-[16/10] w-full bg-canvas border border-hairline rounded-lg overflow-hidden">
                      <img
                        src={artifact.imageUrl}
                        alt={artifact.title}
                        referrerPolicy="no-referrer"
                        onError={() => markImageFailed(artifact.id)}
                        className="w-full h-full object-contain group-hover:scale-[1.01] transition-transform duration-200"
                      />
                    </div>
                  ) : artifact.id === 'empathy-map' ? (
                    <div className="group-hover:border-royal/50 transition-colors">
                      <EmpathyMapPlaceholder />
                    </div>
                  ) : (
                    <div className="group-hover:border-royal/50 transition-colors">
                      <StoryboardPlaceholder />
                    </div>
                  )}
                </button>

                <p className="text-xs text-muted leading-relaxed">
                  {artifact.summary}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. UN Sustainable Development Goals (SDGs) Alignment Card */}
      <article className="bg-surface border border-hairline rounded-xl overflow-hidden shadow-xs">
        <div className="p-6 sm:p-7 space-y-5 bg-gradient-to-br from-lavender-soft/40 via-surface to-royal-soft/35">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-hairline pb-3">
            <h2 className="font-display text-2xl font-medium text-ink">
              UN Sustainable Development Goals (SDGs)
            </h2>
            <span className="text-xs font-mono text-zari">
              Social &amp; Environmental Impact
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
            {SDG_ALIGNMENTS.map((sdg) => (
              <div
                key={sdg.code}
                className="rounded-xl border border-lavender/40 dark:border-lavender/25 bg-surface/85 dark:bg-canvas/70 backdrop-blur-xs p-5 flex flex-col justify-between gap-3.5 shadow-xs"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-lavender-soft border border-lavender/40 font-mono text-xs font-semibold text-royal dark:text-lavender">
                      {sdg.code}
                    </span>
                    <span className="font-mono text-xs font-medium text-zari">
                      {sdg.target}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-medium text-ink leading-snug">
                    {sdg.title}
                  </h3>

                  <blockquote className="pl-3 border-l-2 border-lavender/60 font-display italic text-sm text-ink/90 leading-relaxed">
                    “{sdg.quote}”
                  </blockquote>
                </div>

                <p className="pt-3 border-t border-hairline text-xs text-muted leading-relaxed">
                  {sdg.impact}
                </p>
              </div>
            ))}
          </div>
        </div>
      </article>

      {/* 5. 5W1H Problem Scoping Grid */}
      <article className="bg-surface border border-hairline rounded-xl p-6 sm:p-7 space-y-5 shadow-xs">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-hairline pb-3">
          <h2 className="font-display text-2xl font-medium text-ink">
            Problem Scoping (5W1H Framework)
          </h2>
          <span className="text-xs font-mono text-zari">
            AI Project Cycle · Stage 01
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
          {PROBLEM_SCOPING_5W1H.map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-hairline bg-canvas/75 p-4 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2 border-b border-hairline/80 pb-2">
                <span className="font-display text-lg font-medium text-royal dark:text-lavender">
                  {item.label}
                </span>
                <span className="font-mono text-[11px] font-semibold text-zari tabular-nums">
                  {item.num}
                </span>
              </div>
              <p className="text-xs text-muted leading-relaxed">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </article>

      {/* 6. Project Stack Footer Strip */}
      <div className="bg-surface border border-zari/35 rounded-xl px-5 py-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs font-mono text-muted text-center">
        {PROJECT_STACK_ITEMS.map((item, idx) => (
          <span key={item} className="inline-flex items-center gap-3">
            {idx > 0 && (
              <span aria-hidden="true" className="text-zari">
                •
              </span>
            )}
            <span className={idx === 0 ? 'font-semibold text-ink' : ''}>
              {item}
            </span>
          </span>
        ))}
      </div>

      {/* Click-to-Zoom Lightbox Modal */}
      {zoomedArtifact && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-labelledby="zoomed-artifact-title"
        >
          <button
            type="button"
            aria-label="Close zoomed preview"
            onClick={() => setZoomedArtifact(null)}
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px] cursor-pointer"
          />

          <div className="relative z-10 w-full max-w-4xl max-h-[90vh] bg-surface border border-hairline rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-hairline flex items-start justify-between gap-4 bg-gradient-to-r from-lavender-soft/65 via-surface to-royal-soft/45">
              <div>
                <p className="font-mono text-xs text-zari">
                  Design Thinking Artifact · {zoomedArtifact.num}
                </p>
                <h3
                  id="zoomed-artifact-title"
                  className="font-display text-2xl font-medium text-ink"
                >
                  {zoomedArtifact.title}
                </h3>
                <p className="text-xs text-muted mt-0.5">
                  {zoomedArtifact.summary}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setZoomedArtifact(null)}
                aria-label="Close modal"
                className="p-2 rounded-lg border border-hairline bg-surface text-ink hover:border-royal dark:hover:border-lavender transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto bg-canvas/60">
              {Boolean(zoomedArtifact.imageUrl) &&
              !failedImages[zoomedArtifact.id] ? (
                <img
                  src={zoomedArtifact.imageUrl}
                  alt={zoomedArtifact.title}
                  referrerPolicy="no-referrer"
                  onError={() => markImageFailed(zoomedArtifact.id)}
                  className="w-full max-h-[68vh] object-contain rounded-lg border border-hairline bg-surface"
                />
              ) : zoomedArtifact.id === 'empathy-map' ? (
                <EmpathyMapPlaceholder expanded />
              ) : (
                <StoryboardPlaceholder expanded />
              )}
            </div>
          </div>
        </div>
      )}
      {/* Team Member Full-Picture Zoom Lightbox Modal */}
      {zoomedCreator && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-labelledby="zoomed-creator-title"
        >
          <button
            type="button"
            aria-label="Close team photo preview"
            onClick={closeCreatorZoom}
            className="fixed inset-0 bg-black/65 backdrop-blur-[2px] cursor-pointer"
          />

          <div className="relative z-10 w-full max-w-3xl max-h-[92vh] bg-surface border border-hairline rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-hairline flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-lavender-soft/65 via-surface to-royal-soft/45">
              <div className="min-w-0">
                <p className="font-mono text-xs text-zari">
                  Fitfolio Team · {zoomedCreator.role}
                </p>
                <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
                  <h3
                    id="zoomed-creator-title"
                    className="font-display text-2xl font-medium text-ink"
                  >
                    {zoomedCreator.name}
                  </h3>
                  <span className="px-2 py-0.5 rounded-md bg-lavender-soft border border-lavender/35 text-xs font-medium text-royal dark:text-lavender">
                    Fit Vibe: {zoomedCreator.fitVibe}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setCreatorZoomScale((prev) =>
                      Math.max(1, Number((prev - 0.25).toFixed(2))),
                    )
                  }
                  disabled={creatorZoomScale <= 1}
                  aria-label="Zoom out"
                  className="p-2 rounded-lg border border-hairline bg-surface text-ink hover:border-royal dark:hover:border-lavender disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
                >
                  <ZoomOut className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="min-w-[3.25rem] text-center font-mono text-xs font-medium text-ink tabular-nums">
                  {Math.round(creatorZoomScale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setCreatorZoomScale((prev) =>
                      Math.min(2.5, Number((prev + 0.25).toFixed(2))),
                    )
                  }
                  disabled={creatorZoomScale >= 2.5}
                  aria-label="Zoom in"
                  className="p-2 rounded-lg border border-hairline bg-surface text-ink hover:border-royal dark:hover:border-lavender disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
                >
                  <ZoomIn className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setCreatorZoomScale(1)}
                  disabled={creatorZoomScale === 1}
                  aria-label="Reset zoom to fit full image"
                  title="Fit full image"
                  className="p-2 rounded-lg border border-hairline bg-surface text-ink hover:border-royal dark:hover:border-lavender disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={closeCreatorZoom}
                  aria-label="Close modal"
                  className="ml-1 p-2 rounded-lg border border-hairline bg-surface text-ink hover:border-royal dark:hover:border-lavender transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-6 overflow-auto bg-canvas/70 flex min-h-[320px] max-h-[70vh]">
              <img
                src={zoomedCreator.imageUrl}
                alt={`${zoomedCreator.name}, ${zoomedCreator.role}`}
                referrerPolicy="no-referrer"
                style={
                  creatorZoomScale === 1
                    ? undefined
                    : {
                        height: `${Math.round(62 * creatorZoomScale)}vh`,
                        width: 'auto',
                      }
                }
                className={`m-auto object-contain rounded-lg border border-hairline bg-surface transition-all duration-150 ${
                  creatorZoomScale === 1
                    ? 'max-w-full max-h-[62vh] w-auto h-auto'
                    : 'max-w-none'
                }`}
              />
            </div>

            <div className="px-6 py-3 border-t border-hairline bg-surface flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-display italic text-ink">
                “{zoomedCreator.quote}”
              </span>
              <span className="font-mono text-muted">
                Full uncropped image · Click outside or press Esc to close
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
