import { FIT_ANCHORS, getFitPreferenceBlend } from '../engine/fitModel';

interface FitPreferenceSliderProps {
  id: string;
  ariaLabel: string;
  score: number;
  onChange: (nextScore: number) => void;
}

export function FitPreferenceSlider({
  id,
  ariaLabel,
  score,
  onChange,
}: FitPreferenceSliderProps) {
  const fitBlend = getFitPreferenceBlend(score);

  const handleRangeChange = (raw: string) => {
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed)) return;
    onChange(Math.max(0, Math.min(100, parsed)));
  };

  return (
    <div className="space-y-5">
      {/* Live Blended Label */}
      <div className="p-3.5 rounded-md bg-lavender-soft border border-lavender/35 flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-ink">
          {fitBlend.headline}
        </span>
      </div>

      <div className="pt-1 pb-2">
        <input
          id={id}
          type="range"
          aria-label={ariaLabel}
          min={0}
          max={100}
          step={1}
          value={fitBlend.score}
          onChange={(e) => handleRangeChange(e.target.value)}
          className="w-full fit-slider"
        />

        {/* Labeled Tick Marks at 0, 33, 66, 100 */}
        <div className="relative h-10 mt-2">
          {FIT_ANCHORS.map((anchor) => {
            const isExact = fitBlend.score === anchor.score;
            const alignClass =
              anchor.score === 0
                ? 'left-0 translate-x-0 text-left'
                : anchor.score === 100
                  ? 'right-0 translate-x-0 text-right'
                  : '-translate-x-1/2 text-center';
            const posStyle =
              anchor.score === 100 ? undefined : { left: `${anchor.score}%` };

            return (
              <button
                key={anchor.level}
                type="button"
                onClick={() => onChange(anchor.score)}
                style={posStyle}
                className={`absolute top-0 ${alignClass} cursor-pointer group focus-visible:outline-2 focus-visible:outline-royal`}
              >
                <span
                  className={`block w-px h-2 mb-1 ${
                    anchor.score === 0
                      ? 'mr-auto'
                      : anchor.score === 100
                        ? 'ml-auto'
                        : 'mx-auto'
                  } ${
                    isExact
                      ? 'bg-royal dark:bg-lavender'
                      : 'bg-hairline group-hover:bg-muted'
                  }`}
                />
                <span
                  className={`block text-xs font-medium transition-colors ${
                    isExact
                      ? 'text-royal dark:text-lavender font-semibold'
                      : 'text-muted group-hover:text-ink'
                  }`}
                >
                  {anchor.level}
                </span>
                <span className="block font-mono text-[10px] text-subtle tabular-nums">
                  {anchor.score}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
