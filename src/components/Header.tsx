import { Moon, Sun } from 'lucide-react';
import { ActiveTab } from '../types/fit';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  isDark,
  onToggleTheme,
}: HeaderProps) {
  const primaryActionTab: ActiveTab =
    activeTab === 'report' ? 'simulator' : 'report';
  const primaryActionLabel =
    activeTab === 'report' ? 'Open Ease Lab' : 'View Fit Report';

  return (
    <header className="border-t-2 border-t-zari/75 border-b border-hairline bg-surface/95 dark:bg-surface/95 backdrop-blur-sm sticky top-0 z-30 transition-colors">
      <div className="max-w-[1340px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-6">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            className="inline-flex items-center gap-2.5 font-display text-2xl font-medium tracking-tight text-ink whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-royal"
          >
            <span className="w-9 h-9 rounded-xl overflow-hidden border border-zari/55 bg-[#FAF8F5] shadow-xs flex items-center justify-center shrink-0">
              <img
                src="/assets/aistudio/Screenshot_2026-11-28_003013_019acc8a.png"
                alt="Fitfolio brand mark"
                className="w-full h-full object-cover"
              />
            </span>
            <span>Fitfolio</span>
          </button>
          <span className="hidden lg:inline-block h-4 w-px bg-zari/35 shrink-0" aria-hidden="true" />
          <p className="hidden lg:block font-display italic text-sm text-muted truncate">
            Personalised Clothing Fit Analysis System
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-hairline bg-canvas text-ink rounded-md hover:border-royal dark:hover:border-lavender transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-lavender" aria-hidden="true" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-royal" aria-hidden="true" />
                <span>Dark</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectTab(primaryActionTab)}
            className="px-4 py-2 text-sm font-medium bg-ink text-surface dark:bg-royal dark:text-white rounded-md hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
          >
            {primaryActionLabel}
          </button>
        </div>
      </div>
    </header>
  );
}
