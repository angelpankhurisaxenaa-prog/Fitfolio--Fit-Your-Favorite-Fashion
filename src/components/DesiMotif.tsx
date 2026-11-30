import { useId } from 'react';

/**
 * Delicate scalloped "kangura" zari border inspired by Indian handloom trims
 * and the scalloped border inside the Fitfolio measuring-tape mark.
 */
export function ZariScallopBorder({ className = '' }: { className?: string }) {
  const patternId = useId();
  return (
    <div
      aria-hidden="true"
      className={`w-full overflow-hidden pointer-events-none select-none ${className}`}
    >
      <svg
        className="w-full h-2.5 block text-zari/70"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id={patternId}
            width="28"
            height="10"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 9 Q7 1 14 9 Q21 1 28 9"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            />
            <circle cx="14" cy="4" r="1.1" fill="currentColor" opacity="0.65" />
          </pattern>
        </defs>
        <rect width="100%" height="10" fill={`url(#${patternId})`} />
      </svg>
    </div>
  );
}

/**
 * Small symmetric Indian lotus / diamond ("kamal") emblem for subtle editorial dividers.
 */
export function LotusEmblem({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 3C13.8 6.4 14.5 9.2 12 13C9.5 9.2 10.2 6.4 12 3Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M12 13C15.5 11.4 18.2 9.4 19.5 6.8C19.8 10.4 17.8 13.6 13.8 15.2"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 13C8.5 11.4 5.8 9.4 4.5 6.8C4.2 10.4 6.2 13.6 10.2 15.2"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7.5 17.5C9.5 16.5 14.5 16.5 16.5 17.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="12" cy="20" r="1.2" fill="currentColor" />
    </svg>
  );
}

/**
 * Subtle horizontal hairline divider centered on a delicate lotus motif.
 */
export function LotusDivider({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-center gap-3 w-full ${className}`}
    >
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-hairline to-zari/45" />
      <LotusEmblem className="w-4 h-4 text-zari shrink-0" />
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-hairline to-zari/45" />
    </div>
  );
}
