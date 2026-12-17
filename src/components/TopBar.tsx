export type WorkspaceTab = 'simulator' | 'compare' | 'cohort' | 'model';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onSaveScenario: () => void;
  justSaved: boolean;
}

const NAV_ITEMS: { id: WorkspaceTab; label: string }[] = [
  { id: 'simulator', label: 'Simulator' },
  { id: 'compare', label: 'Scenario Compare' },
  { id: 'cohort', label: 'Cohort Batch' },
  { id: 'model', label: 'Model Spec' },
];

export function TopBar({
  activeTab,
  onSelectTab,
  onSaveScenario,
  justSaved,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#simulator"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('simulator');
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          ScholarCast
        </a>

        {/* Zone 2: 4 Clean Single-Line Nav Links */}
        <nav
          className="hidden md:flex items-center gap-7"
          aria-label="Primary workspace navigation"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-slate-900'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-sky-600"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onSaveScenario}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            {justSaved ? 'Scenario Saved' : 'Save Scenario'}
          </button>
        </div>
      </div>

      {/* Compact mobile nav row below 768px */}
      <nav
        className="flex md:hidden items-center gap-4 px-4 py-2 border-t border-slate-100 overflow-x-auto"
        aria-label="Mobile workspace navigation"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`text-xs font-medium py-1 whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'text-sky-700 underline underline-offset-4 decoration-2'
                  : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
