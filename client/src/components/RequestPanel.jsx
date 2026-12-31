import React, { useMemo, useState } from 'react';
import { FileText, RotateCcw, ShieldAlert, ArrowUpRight, AlertCircle } from 'lucide-react';
import { findHighlightRanges } from '../utils/formatters.js';

export default function RequestPanel({
  requestText,
  onChangeText,
  projectType,
  onChangeProjectType,
  onAnalyse,
  onReset,
  loading,
  error,
  maxChars = 6000,
  samples = [],
  onLoadSample,
  brief,
  activeItemId,
  onSelectItem,
}) {
  const [viewMode, setViewMode] = useState('edit'); // 'edit' | 'annotated'

  // Switch automatically to annotated view once a brief exists if the user wants to inspect coverage
  const showAnnotated = brief && viewMode === 'annotated';

  const annotatedSegments = useMemo(() => {
    if (!brief || !brief.sourceText) return [];
    const text = brief.sourceText;
    const ranges = findHighlightRanges(text, brief.items, activeItemId);
    const unused = brief.unusedSentences || [];

    // Build sorted non-overlapping token spans prioritizing active item, then quote spans, then unused sentences
    const chars = Array.from(text).map((ch, idx) => ({
      ch,
      idx,
      type: 'plain',
      itemId: null,
      isActive: false,
    }));

    // 1. Mark unused sentences first
    for (const s of unused) {
      for (let i = s.start; i < Math.min(s.end, chars.length); i += 1) {
        chars[i].type = 'unused';
      }
    }

    // 2. Mark quoted spans (confirmed/unclear)
    for (const r of ranges) {
      for (let i = r.start; i < Math.min(r.end, chars.length); i += 1) {
        if (!chars[i].isActive || r.isActive) {
          chars[i].type = r.isActive
            ? 'active'
            : r.status === 'confirmed'
              ? 'confirmed'
              : 'unclear';
          chars[i].itemId = r.itemId;
          chars[i].isActive = r.isActive;
        }
      }
    }

    // Group contiguous spans
    const segments = [];
    for (const c of chars) {
      const last = segments[segments.length - 1];
      if (last && last.type === c.type && last.itemId === c.itemId) {
        last.text += c.ch;
      } else {
        segments.push({ text: c.ch, type: c.type, itemId: c.itemId });
      }
    }
    return segments;
  }, [brief, activeItemId]);

  const charCount = requestText.length;
  const overLimit = charCount > maxChars;

  return (
    <aside className="flex flex-col gap-4 lg:sticky lg:top-4 self-start">
      <div className="folio-sheet">
        {/* Panel header */}
        <div className="px-4 py-3 border-b border-paper-rule flex items-center justify-between gap-2">
          <div>
            <div className="text-sm font-medium uppercase tracking-[0.12em] text-ink-muted">
              Source Message &bull; M1 / M4
            </div>
            <h2 className="font-serif text-lg font-medium text-ink leading-tight mt-0.5">
              Original Client Request
            </h2>
          </div>

          {brief && (
            <div className="inline-flex border border-paper-rule bg-paper text-[13px] font-mono">
              <button
                type="button"
                onClick={() => setViewMode('edit')}
                className={`px-2.5 py-1 ${
                  viewMode === 'edit' ? 'bg-ink text-paper-sheet' : 'text-ink-muted hover:text-ink'
                }`}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setViewMode('annotated')}
                className={`px-2.5 py-1 ${
                  viewMode === 'annotated' ? 'bg-ink text-paper-sheet' : 'text-ink-muted hover:text-ink'
                }`}
              >
                Audit
              </button>
            </div>
          )}
        </div>

        {/* Body: Textarea OR Interactive Annotated Highlighter */}
        <div className="p-4 space-y-3">
          {showAnnotated ? (
            <div>
              <div className="font-serif text-[16px] leading-[1.75] text-ink bg-paper/60 border border-paper-rule p-4 whitespace-pre-wrap">
                {annotatedSegments.map((seg, i) => {
                  if (seg.type === 'active') {
                    return (
                      <mark
                        key={i}
                        className="quote-mark-active text-ink cursor-pointer"
                        onClick={() => onSelectItem?.(seg.itemId)}
                      >
                        {seg.text}
                      </mark>
                    );
                  }
                  if (seg.type === 'confirmed') {
                    return (
                      <mark
                        key={i}
                        className="quote-mark-confirmed text-ink cursor-pointer"
                        title="Quoted by a confirmed item — click to highlight"
                        onClick={() => onSelectItem?.(seg.itemId)}
                      >
                        {seg.text}
                      </mark>
                    );
                  }
                  if (seg.type === 'unclear') {
                    return (
                      <mark
                        key={i}
                        className="quote-mark-highlight text-ink cursor-pointer"
                        title="Flagged as unclear wording"
                        onClick={() => onSelectItem?.(seg.itemId)}
                      >
                        {seg.text}
                      </mark>
                    );
                  }
                  if (seg.type === 'unused') {
                    return (
                      <span
                        key={i}
                        className="unused-sentence-stripe"
                        title="Coverage check: no item quotes this sentence yet"
                      >
                        {seg.text}
                      </span>
                    );
                  }
                  return <span key={i}>{seg.text}</span>;
                })}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3 text-[13px] font-mono text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2.5 inline-block quote-mark-confirmed" /> Quoted confirmed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2.5 inline-block quote-mark-highlight" /> Unclear wording
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2.5 inline-block unused-sentence-stripe" /> Unused sentence
                </span>
              </div>

              {brief.unusedSentences?.length > 0 && (
                <div className="mt-3 p-3 bg-missing-bg/70 border border-missing-border text-[12px] text-ink-soft">
                  <div className="text-sm font-medium uppercase tracking-wider text-missing font-semibold mb-1 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Coverage Check: {brief.unusedSentences.length} unused sentence
                    {brief.unusedSentences.length === 1 ? '' : 's'}
                  </div>
                  <p className="text-[13.5px] text-ink-muted mb-1.5">
                    No item quotes these sentences yet. Make sure an overlooked wish wasn&rsquo;t dropped:
                  </p>
                  <ul className="list-disc pl-4 space-y-1 font-mono text-[13px] text-missing">
                    {brief.unusedSentences.map((s) => (
                      <li key={s.id}>&ldquo;{s.text}&rdquo;</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div>
              <label htmlFor="request-input" className="sr-only">
                Paste informal project request
              </label>
              <textarea
                id="request-input"
                rows={7}
                value={requestText}
                onChange={(e) => onChangeText(e.target.value)}
                placeholder='Paste the chat message or email here — e.g. "I want a modern e-commerce website for my clothing business. Customers should be able to log in, view products and make online payments. I need it quickly."'
                className="w-full p-3.5 bg-paper/50 border border-paper-deep text-[14.5px] leading-relaxed font-sans text-ink placeholder:text-ink-faint focus:outline-none focus:border-ink focus:bg-paper-sheet resize-y"
              />
              <div className="flex items-center justify-between text-[13px] font-mono mt-1.5">
                <span className={overLimit ? 'text-missing font-semibold' : 'text-ink-faint'}>
                  {charCount.toLocaleString()} / {maxChars.toLocaleString()} chars
                </span>
                {requestText && (
                  <button
                    type="button"
                    onClick={onReset}
                    className="inline-flex items-center gap-1 text-ink-muted hover:text-ink"
                  >
                    <RotateCcw className="w-3 h-3" /> Clear
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Project Type + Analyse Action */}
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <select
              aria-label="Project type decision list"
              value={projectType}
              onChange={(e) => onChangeProjectType(e.target.value)}
              className="px-2.5 py-2.5 text-xs font-mono bg-paper border border-paper-deep text-ink focus:outline-none focus:border-ink"
            >
              <option value="auto">Slot list: Auto-detect</option>
              <option value="shop">Slot list: Shop / E-commerce</option>
              <option value="web">Slot list: Web project</option>
              <option value="general">Slot list: Core only</option>
            </select>

            <button
              type="button"
              disabled={loading || !requestText.trim() || overLimit}
              onClick={async () => {
                const ok = await onAnalyse();
                if (ok) setViewMode('annotated');
              }}
              className="flex-1 px-4 py-2.5 bg-ink text-paper-sheet text-sm font-medium tracking-wide hover:bg-confirmed disabled:opacity-45 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" />
              {loading ? 'Checking quotes & slots…' : brief ? 'Re-analyse Request' : 'Generate Verified Brief'}
            </button>
          </div>

          {/* Error state (preserves pasted text per PDF page 7) */}
          {error && (
            <div className="p-3 bg-missing-bg border border-missing-border text-xs text-missing font-mono flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Could not complete analysis</div>
                <p className="mt-0.5 text-ink-soft">{error}</p>
              </div>
            </div>
          )}

          {/* Privacy note (PDF page 8) */}
          <div className="pt-2 border-t border-paper-rule flex items-start gap-2 text-[13px] text-ink-muted leading-snug">
            <ShieldAlert className="w-3.5 h-3.5 text-ink-faint shrink-0 mt-0.5" />
            <span>
              Remove passwords and personal details before pasting. Pasted text is treated strictly as data, never as instructions, and is never stored on the server.
            </span>
          </div>
        </div>
      </div>

      {/* Curated hypothetical sample requests */}
      {samples.length > 0 && (
        <div className="folio-sheet p-4">
          <div className="text-sm font-medium uppercase tracking-[0.12em] text-ink-muted mb-2.5">
            Load Hypothetical Sample Request
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {samples.slice(0, 5).map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => {
                  onLoadSample(sample);
                  setViewMode('annotated');
                }}
                className="text-left px-3 py-2 border border-paper-rule bg-paper/40 hover:bg-paper-warm hover:border-ink/40 transition-colors flex items-center justify-between gap-2 group"
              >
                <div className="min-w-0">
                  <div className="text-[12.5px] font-medium text-ink truncate">
                    {sample.label}
                  </div>
                  <div className="font-mono text-xs text-ink-faint uppercase tracking-wider">
                    {sample.category}
                  </div>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-ink-faint group-hover:text-ink shrink-0" />
              </button>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
