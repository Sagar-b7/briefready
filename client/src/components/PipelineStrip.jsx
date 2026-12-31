import React from 'react';
import { ArrowRight } from 'lucide-react';

/**
 * Mirrors Figure 2 on PDF Page 7:
 * Dark steps are deterministic checks done by ordinary code.
 */
export default function PipelineStrip({ audit, engine }) {
  const steps = [
    {
      label: 'Model proposes JSON',
      meta: audit ? `${audit.rawProposedCount} items proposed` : engine?.mode === 'live-llm' ? 'LLM JSON output' : 'Local extractor',
      isCode: false,
    },
    {
      label: 'Code checks schema',
      meta: audit
        ? audit.schemaRetries > 0
          ? `Valid (${audit.schemaRetries} retry)`
          : 'Schema valid'
        : 'Strict validation',
      isCode: true,
    },
    {
      label: 'Code finds each quote',
      meta: audit
        ? audit.downgradedQuoteFailures > 0
          ? `${audit.downgradedQuoteFailures} downgraded`
          : 'All quotes verified'
        : 'Verbatim match',
      isCode: true,
    },
    {
      label: 'Code adds unfilled slots',
      meta: audit
        ? `${audit.missingSlotsAdded} missing added`
        : 'Fixed decision list',
      isCode: true,
    },
    {
      label: 'Person reviews & edits',
      meta: audit
        ? audit.unusedSentencesCount > 0
          ? `${audit.unusedSentencesCount} unused sentence${audit.unusedSentencesCount === 1 ? '' : 's'}`
          : 'Full coverage'
        : 'Last word',
      isCode: false,
    },
  ];

  return (
    <section className="no-print border-b border-paper-rule bg-paper-warm/70">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-3">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-sm font-medium uppercase tracking-[0.12em] text-ink-muted">
            Analysis Pipeline &mdash; dark stamps are deterministic checks enforced in code
          </span>
          {audit?.vagueFlaggedCount > 0 && (
            <span className="text-sm font-medium uppercase tracking-wider text-unclear bg-unclear-bg border border-unclear-border px-2 py-0.5">
              {audit.vagueFlaggedCount} vague-word flag{audit.vagueFlaggedCount === 1 ? '' : 's'}
            </span>
          )}
        </div>
        <div className="flex items-stretch gap-1.5 overflow-x-auto pb-1">
          {steps.map((step, idx) => (
            <React.Fragment key={step.label}>
              <div
                className={`flex-1 min-w-[155px] px-3 py-2 border transition-colors ${
                  step.isCode
                    ? 'stamp-dark'
                    : 'bg-paper-sheet border-paper-deep text-ink'
                }`}
              >
                <div className="text-[12px] font-semibold leading-tight">{step.label}</div>
                <div
                  className={`font-mono text-xs mt-1 ${
                    step.isCode ? 'text-[#d7cebc]' : 'text-ink-muted'
                  }`}
                >
                  {step.meta}
                </div>
              </div>
              {idx < steps.length - 1 && (
                <div className="flex items-center text-ink-faint shrink-0">
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}
