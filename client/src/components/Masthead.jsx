import React from 'react';

const TABS = [
  { id: 'desk', num: '01', label: 'Brief Desk' },
  { id: 'srs', num: '02', label: 'Answers & SRS' },
  { id: 'rules', num: '03', label: 'Rules & Pipeline' },
  { id: 'tests', num: '04', label: 'Test Bench' },
];

export default function Masthead({
  activeTab,
  onSelectTab,
  openImportantCount,
  hasBrief,
  engine,
  savedAt,
}) {
  const modeLabel =
    engine?.mode === 'live-llm'
      ? `LLM: ${engine.provider}`
      : 'Local Extractor';

  return (
    <header className="no-print bg-paper-sheet border-b border-paper-rule">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8">
        {/* Top folio meta line */}
        <div className="flex flex-wrap items-center justify-between gap-2 py-2 border-b border-paper-rule text-[13px] font-mono text-ink-muted tracking-wide uppercase">
          <div className="flex items-center gap-3">
            <span>Folio No. BR-01</span>
            <span className="text-paper-deep">|</span>
            <span>Stateless &bull; Browser Storage Only</span>
            {savedAt && (
              <>
                <span className="text-paper-deep hidden sm:inline">|</span>
                <span className="hidden sm:inline text-ink-faint">
                  Draft saved {new Date(savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span
              className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-paper-rule bg-paper text-ink-soft"
              title="Configured proposal engine (checks always run in ordinary server code)"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  engine?.mode === 'live-llm' ? 'bg-confirmed' : 'bg-proposal'
                }`}
              />
              {modeLabel}
            </span>
          </div>
        </div>

        {/* Main wordmark + readiness ledger */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 py-5">
          <div>
            <div className="flex items-baseline gap-3 flex-wrap">
              <h1 className="font-serif text-[2.15rem] sm:text-[2.5rem] leading-none font-semibold tracking-tight text-ink">
                BriefReady
              </h1>
              <span className="font-serif italic text-lg text-ink-muted">
                Understand Before You Build.
              </span>
            </div>
            <p className="mt-1.5 text-sm text-ink-soft max-w-2xl">
              Turn an informal client request into an honest, editable brief.{' '}
              <span className="font-medium text-ink underline decoration-paper-deep underline-offset-4">
                The model proposes; the code checks.
              </span>
            </p>
          </div>

          {hasBrief && (
            <div className="flex items-center gap-4 border-l-0 md:border-l border-paper-rule md:pl-5">
              <div>
                <div className="text-sm font-medium uppercase tracking-wider text-ink-muted">
                  Open important items
                </div>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span
                    className={`font-serif text-3xl leading-none font-semibold ${
                      openImportantCount === 0 ? 'text-confirmed' : 'text-missing'
                    }`}
                  >
                    {openImportantCount}
                  </span>
                  <span className="font-mono text-[13px] uppercase tracking-wider text-ink-muted">
                    {openImportantCount === 0 ? 'Ready for review' : 'Blocking build'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectTab('srs')}
                className={`px-3 py-2 text-sm font-medium uppercase tracking-wider border transition-colors ${
                  openImportantCount === 0
                    ? 'bg-confirmed text-white border-confirmed hover:bg-[#143d30]'
                    : 'bg-paper text-ink border-ink hover:bg-ink hover:text-paper-sheet'
                }`}
              >
                {openImportantCount === 0 ? 'Build SRS →' : 'Resolve Gaps →'}
              </button>
            </div>
          )}
        </div>

        {/* Underline navigation */}
        <nav
          aria-label="Primary workspace navigation"
          className="flex items-center gap-1 sm:gap-6 border-t border-paper-rule double-rule-bottom overflow-x-auto"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`relative whitespace-nowrap py-3 px-2 sm:px-1 text-sm font-medium transition-colors flex items-center gap-2 ${
                  isActive
                    ? 'text-ink'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <span className="font-mono text-[13px] text-ink-faint">{tab.num}</span>
                <span>{tab.label}</span>
                {tab.id === 'srs' && hasBrief && openImportantCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.5 text-xs font-mono bg-missing-bg text-missing border border-missing-border leading-none">
                    {openImportantCount}
                  </span>
                )}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[1px] h-[3px] bg-ink" />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
