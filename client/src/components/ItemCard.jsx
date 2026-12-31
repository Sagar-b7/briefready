import React, { useState } from 'react';
import { Check, Pencil, Trash2, X, AlertTriangle } from 'lucide-react';

const STATUS_META = {
  confirmed: {
    label: 'Confirmed',
    border: 'border-l-confirmed',
    badge: 'bg-confirmed-bg text-confirmed border-confirmed-border',
  },
  unclear: {
    label: 'Unclear',
    border: 'border-l-unclear',
    badge: 'bg-unclear-bg text-unclear border-unclear-border',
  },
  missing: {
    label: 'Missing',
    border: 'border-l-missing',
    badge: 'bg-missing-bg text-missing border-missing-border',
  },
  excluded: {
    label: 'Excluded',
    border: 'border-l-ink-faint',
    badge: 'bg-paper-warm text-ink-muted border-paper-deep',
  },
  not_applicable: {
    label: 'Not Applicable',
    border: 'border-l-paper-deep',
    badge: 'bg-paper-warm text-ink-muted border-paper-deep',
  },
};

const SLOT_OPTIONS = [
  'pages',
  'features',
  'content',
  'deadline',
  'definition_of_done',
  'design',
  'budget_hosting',
  'payment',
  'cart_checkout',
  'admin',
  'delivery',
];

export default function ItemCard({
  item,
  isActive,
  onHover,
  onUpdate,
  onDelete,
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    statement: item.statement,
    quote: item.quote || '',
    reason: item.reason || '',
    choices: item.choices || '',
    status: item.status,
    slot: item.slot,
    important: Boolean(item.important),
  });

  const meta = STATUS_META[item.status] || STATUS_META.unclear;

  const startEdit = () => {
    setDraft({
      statement: item.statement,
      quote: item.quote || '',
      reason: item.reason || '',
      choices: item.choices || '',
      status: item.status,
      slot: item.slot,
      important: Boolean(item.important),
    });
    setEditing(true);
  };

  const commitEdit = () => {
    if (!draft.statement.trim()) return;
    onUpdate({
      ...item,
      ...draft,
      statement: draft.statement.trim(),
      quote: draft.quote.trim(),
      reason: draft.reason.trim(),
      choices: draft.choices.trim(),
    });
    setEditing(false);
  };

  return (
    <article
      onMouseEnter={() => onHover?.(item.id)}
      onMouseLeave={() => onHover?.(null)}
      onClick={() => !editing && onHover?.(item.id)}
      className={`group border border-paper-rule border-l-[3px] ${meta.border} bg-paper-sheet px-4 py-3 transition-colors ${
        isActive ? 'ring-1 ring-ink bg-[#fffaf0]' : 'hover:bg-[#fffcf4]'
      }`}
    >
      {!editing ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center flex-wrap gap-2 mb-1">
                <span className={`text-sm font-medium uppercase tracking-wider px-1.5 py-0.5 border ${meta.badge}`}>
                  {meta.label}
                </span>
                <span className="text-sm font-medium uppercase tracking-wider text-ink-faint">
                  {item.slot.replace(/_/g, ' ')}
                </span>
                {item.important && (
                  <span className="text-sm font-medium uppercase tracking-wider text-ink px-1 border border-ink/30">
                    Important
                  </span>
                )}
                {item.origin === 'code-check' && (
                  <span className="text-sm text-ink-muted italic">
                    code check
                  </span>
                )}
                {item.source && item.source !== 'Request' && (
                  <span className="font-mono text-xs text-proposal">
                    [{item.source}]
                  </span>
                )}
              </div>

              <h4 className="text-[14.5px] font-medium text-ink leading-snug">
                {item.statement}
              </h4>
            </div>

            {/* Quiet hover controls */}
            <div className="no-print flex items-center gap-1 opacity-75 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
              <select
                aria-label="Move item status"
                value={item.status}
                onChange={(e) => onUpdate({ ...item, status: e.target.value })}
                onClick={(e) => e.stopPropagation()}
                className="text-[13px] font-mono bg-paper border border-paper-rule px-1.5 py-1 text-ink-soft hover:border-ink focus:outline-none"
              >
                <option value="confirmed">→ Confirmed</option>
                <option value="unclear">→ Unclear</option>
                <option value="missing">→ Missing</option>
                <option value="excluded">→ Excluded</option>
                <option value="not_applicable">→ N/A</option>
              </select>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  startEdit();
                }}
                className="p-1.5 text-ink-muted hover:text-ink hover:bg-paper-warm border border-transparent hover:border-paper-rule"
                title="Edit item"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(item.id);
                }}
                className="p-1.5 text-ink-muted hover:text-missing hover:bg-missing-bg border border-transparent hover:border-missing-border"
                title="Remove item"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Verbatim quote callout */}
          {item.quote && (
            <div
              className={`font-mono text-[12px] px-2.5 py-1.5 border-l-2 leading-relaxed ${
                item.quoteVerified
                  ? item.status === 'confirmed'
                    ? 'bg-confirmed-bg/50 border-confirmed text-ink-soft'
                    : 'bg-unclear-bg/60 border-unclear text-ink-soft'
                  : 'bg-missing-bg/60 border-missing text-missing'
              }`}
            >
              &ldquo;{item.quote}&rdquo;
              <span className="ml-2 text-xs uppercase tracking-wider text-ink-faint">
                {item.quoteVerified ? 'verified quote' : 'not found verbatim'}
              </span>
            </div>
          )}

          {/* Reason / Choices metadata */}
          {(item.reason || item.choices || item.answer) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-[12.5px] text-ink-muted pt-0.5">
              {item.reason && (
                <div>
                  <span className="text-sm font-medium uppercase tracking-wider text-ink-faint mr-1.5">
                    {item.status === 'missing' ? 'Why it matters:' : 'Why unclear:'}
                  </span>
                  {item.reason}
                </div>
              )}
              {item.choices && (
                <div>
                  <span className="text-sm font-medium uppercase tracking-wider text-ink-faint mr-1.5">
                    Choices:
                  </span>
                  {item.choices}
                </div>
              )}
              {item.answer && (
                <div className="sm:col-span-2 text-proposal">
                  <span className="text-sm font-medium uppercase tracking-wider mr-1.5">
                    Client reply:
                  </span>
                  {item.answer}
                </div>
              )}
            </div>
          )}

          {/* Code-check flags */}
          {item.flags?.filter((f) => f.code !== 'MISSING_SLOT').length > 0 && (
            <div className="flex flex-col gap-1 pt-1">
              {item.flags
                .filter((f) => f.code !== 'MISSING_SLOT')
                .map((flag, i) => (
                  <div
                    key={`${flag.code}-${i}`}
                    className="flex items-start gap-1.5 text-[13px] font-mono text-missing bg-missing-bg/50 border border-missing-border/70 px-2 py-1"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{flag.message}</span>
                  </div>
                ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between border-b border-paper-rule pb-1.5">
            <span className="text-sm font-medium uppercase tracking-wider text-ink-muted">
              Editing record
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={commitEdit}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-mono bg-ink text-paper-sheet hover:bg-confirmed"
              >
                <Check className="w-3 h-3" /> Save
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="inline-flex items-center gap-1 px-2 py-1 text-sm border border-paper-rule text-ink-muted hover:text-ink"
              >
                <X className="w-3 h-3" /> Cancel
              </button>
            </div>
          </div>

          <input
            type="text"
            value={draft.statement}
            onChange={(e) => setDraft({ ...draft, statement: e.target.value })}
            placeholder="Requirement or gap statement"
            className="w-full px-2.5 py-1.5 text-sm border border-paper-deep bg-paper-sheet focus:outline-none focus:border-ink"
          />
          <input
            type="text"
            value={draft.quote}
            onChange={(e) => setDraft({ ...draft, quote: e.target.value })}
            placeholder="Verbatim quote from original request (optional for missing/reply items)"
            className="w-full px-2.5 py-1.5 text-sm border border-paper-deep bg-paper focus:outline-none focus:border-ink"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={draft.reason}
              onChange={(e) => setDraft({ ...draft, reason: e.target.value })}
              placeholder="Why unclear / why it matters"
              className="px-2.5 py-1.5 text-xs border border-paper-deep bg-paper-sheet focus:outline-none focus:border-ink"
            />
            <input
              type="text"
              value={draft.choices}
              onChange={(e) => setDraft({ ...draft, choices: e.target.value })}
              placeholder="Choices to offer"
              className="px-2.5 py-1.5 text-xs border border-paper-deep bg-paper-sheet focus:outline-none focus:border-ink"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
            <label className="flex items-center gap-1.5">
              Status
              <select
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value })}
                className="border border-paper-deep px-1.5 py-1 bg-paper-sheet"
              >
                <option value="confirmed">Confirmed</option>
                <option value="unclear">Unclear</option>
                <option value="missing">Missing</option>
                <option value="excluded">Excluded</option>
                <option value="not_applicable">Not Applicable</option>
              </select>
            </label>
            <label className="flex items-center gap-1.5">
              Slot
              <select
                value={draft.slot}
                onChange={(e) => setDraft({ ...draft, slot: e.target.value })}
                className="border border-paper-deep px-1.5 py-1 bg-paper-sheet"
              >
                {SLOT_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.important}
                onChange={(e) => setDraft({ ...draft, important: e.target.checked })}
                className="accent-ink"
              />
              Important (blocks SRS)
            </label>
          </div>
        </div>
      )}
    </article>
  );
}
