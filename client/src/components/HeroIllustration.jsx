import React, { useState } from 'react';
import { Check, FileDown, GitBranch, MessageSquare, Sparkles } from 'lucide-react';

const MINI_TABS = [
  { id: 'questions', label: 'Questions', icon: MessageSquare },
  { id: 'status', label: 'Brief status', icon: Sparkles },
  { id: 'uml', label: 'UML preview', icon: GitBranch },
];

/**
 * Interactive product preview replacing the decorative SVG cloud artwork.
 * Matches the crisp white + #0B5CFF editorial palette while showing real BriefReady output.
 */
export default function HeroIllustration() {
  const [tab, setTab] = useState('questions');

  return (
    <div className="relative w-full max-w-[540px] mx-auto">
      {/* Subtle cool backdrop glow (very restrained) */}
      <div
        aria-hidden="true"
        className="absolute -inset-4 bg-gradient-to-br from-[#EFF5FF] via-white to-[#F7F8FA] rounded-[32px] -z-10 border border-[#ECEFF5]"
      />

      {/* Main crisp product frame */}
      <div className="bg-white rounded-2xl border border-paper-rule shadow-float overflow-hidden">
        {/* Window header */}
        <div className="px-4 py-3 border-b border-paper-rule bg-paper-warm/70 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-paper-deep" />
            <span className="w-2.5 h-2.5 rounded-full bg-paper-deep" />
            <span className="w-2.5 h-2.5 rounded-full bg-paper-deep" />
            <span className="ml-2 text-xs font-medium text-ink-soft">Restaurant Website Brief</span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-cobalt-bg text-cobalt text-xs font-semibold">
            10 categories
          </span>
        </div>

        {/* Quoted client prompt */}
        <div className="px-5 py-3.5 border-b border-paper-rule/70 bg-white">
          <div className="text-xs font-semibold uppercase tracking-wider text-ink-faint mb-1">
            Original request
          </div>
          <p className="text-[13.5px] text-ink leading-relaxed">
            &ldquo;Build a <span className="bg-unclear-bg text-unclear font-medium px-1.5 py-0.5 rounded">modern</span> website{' '}
            <span className="bg-unclear-bg text-unclear font-medium px-1.5 py-0.5 rounded">quickly</span> for my restaurant.&rdquo;
          </p>
        </div>

        {/* Mini view switcher */}
        <div className="px-5 pt-3 flex items-center gap-1.5 border-b border-paper-rule/70">
          {MINI_TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
                  active
                    ? 'border-cobalt text-cobalt'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        <div className="p-5 min-h-[205px]">
          {tab === 'questions' && (
            <div className="space-y-3">
              {[
                {
                  label: 'Menu',
                  q: 'Interactive searchable menu or downloadable PDF?',
                  chips: ['Dietary filters', 'Photos + prices', 'Happy hour'],
                },
                {
                  label: 'Reservations',
                  q: 'Custom table booking slots or embed OpenTable?',
                  chips: ['Party size', 'SMS confirm'],
                },
                {
                  label: 'Ordering',
                  q: 'Pickup / delivery checkout or third-party app link?',
                  chips: ['Direct pickup', 'UPI / Cards'],
                },
              ].map((item) => (
                <div key={item.label} className="p-3 rounded-xl border border-paper-rule bg-paper-warm/50 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium uppercase font-semibold text-cobalt bg-cobalt-bg px-1.5 py-0.5 rounded">
                      {item.label}
                    </span>
                    <span className="text-xs font-medium text-ink truncate">{item.q}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {item.chips.map((c) => (
                      <span
                        key={c}
                        className="px-2 py-0.5 rounded-full bg-white border border-paper-rule text-xs text-ink-soft"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'status' && (
            <div className="space-y-2.5">
              <div className="p-3 rounded-xl bg-confirmed-bg/70 border border-confirmed-border flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-ink">Restaurant website</div>
                  <div className="text-[13px] text-ink-muted">Verified verbatim quote from request</div>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white text-confirmed text-xs font-semibold border border-confirmed-border">
                  <Check className="w-3 h-3" /> Confirmed
                </span>
              </div>
              <div className="p-3 rounded-xl bg-unclear-bg/70 border border-unclear-border flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-ink">&ldquo;modern&rdquo; &amp; &ldquo;quickly&rdquo;</div>
                  <div className="text-[13px] text-ink-muted">Needs visual references &amp; exact launch date</div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-white text-unclear text-xs font-semibold border border-unclear-border">
                  Unclear
                </span>
              </div>
              <div className="p-3 rounded-xl bg-missing-bg/70 border border-missing-border flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-ink">POS, payments, menu CMS &amp; delivery</div>
                  <div className="text-[13px] text-ink-muted">Surfaced as 23 explicit developer questions</div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-white text-missing text-xs font-semibold border border-missing-border">
                  Missing
                </span>
              </div>
            </div>
          )}

          {tab === 'uml' && (
            <div className="space-y-3">
              <div className="p-4 rounded-xl border border-paper-rule bg-paper-warm/40 space-y-3">
                <div className="flex items-center justify-between text-[13px] font-mono text-ink-muted">
                  <span>SEQUENCE PREVIEW</span>
                  <span className="text-cobalt font-semibold">Live sync</span>
                </div>
                <div className="flex items-center justify-between gap-2 text-center">
                  {[
                    { name: 'Diner', sub: 'Browser', tone: 'bg-white border-paper-deep text-ink' },
                    { name: 'API', sub: 'Orders', tone: 'bg-cobalt-bg border-cobalt-border text-cobalt' },
                    { name: 'SQL DB', sub: 'Menu', tone: 'bg-confirmed-bg border-confirmed-border text-confirmed' },
                    { name: 'Pay', sub: 'UPI/Card', tone: 'bg-terra-bg border-terra-border text-terra' },
                  ].map((node, idx, arr) => (
                    <React.Fragment key={node.name}>
                      <div className={`flex-1 py-2.5 px-1 rounded-lg border ${node.tone}`}>
                        <div className="text-[13px] font-bold">{node.name}</div>
                        <div className="text-xs opacity-75">{node.sub}</div>
                      </div>
                      {idx < arr.length - 1 && (
                        <span className="text-ink-faint text-xs font-mono">→</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['Use Case', 'Activity', 'Sequence', 'Class', 'ER', 'State', 'Component', 'Deployment', 'Architecture'].map((d) => (
                  <span key={d} className="px-2.5 py-1 rounded-full bg-paper-warm border border-paper-rule text-xs font-medium text-ink-soft">
                    {d}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer export strip */}
        <div className="px-5 py-3 border-t border-paper-rule bg-paper-warm/50 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[13px] font-medium text-confirmed">
            <span className="w-1.5 h-1.5 rounded-full bg-confirmed" />
            9 UML diagrams ready
          </div>
          <div className="flex items-center gap-1.5 text-xs font-mono text-ink-muted">
            <FileDown className="w-3.5 h-3.5 text-cobalt" />
            <span>PDF</span>
            <span>&middot;</span>
            <span>DOCX</span>
            <span>&middot;</span>
            <span>MD</span>
            <span>&middot;</span>
            <span>SVG</span>
          </div>
        </div>
      </div>
    </div>
  );
}
