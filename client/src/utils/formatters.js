export function formatClientQuestions(questions = []) {
  const active = questions.filter((q) => q.included !== false);
  if (active.length === 0) {
    return 'No open client questions remaining.';
  }
  const lines = ['Before I start, could you confirm a few points?'];
  active.forEach((q, idx) => {
    lines.push(`${idx + 1}. ${q.text}`);
  });
  return lines.join('\n');
}

export function formatFullBriefText(brief) {
  if (!brief) return '';
  const confirmed = brief.items.filter((i) => i.status === 'confirmed');
  const unclear = brief.items.filter((i) => i.status === 'unclear');
  const missing = brief.items.filter((i) => i.status === 'missing');
  const excluded = brief.items.filter((i) => i.status === 'excluded');
  const notApplicable = brief.items.filter((i) => i.status === 'not_applicable');

  const lines = [
    'BRIEFREADY — DRAFT PROJECT BRIEF',
    'Understand Before You Build.',
    '===================================',
    '',
    'ORIGINAL REQUEST',
    `"${brief.sourceText.trim()}"`,
    '',
    'SUMMARY',
    brief.summary,
    '',
    `CONFIRMED REQUIREMENTS (${confirmed.length})`,
    ...(confirmed.length
      ? confirmed.map((i) => `- ${i.statement}${i.quote ? ` [Quote: "${i.quote}"]` : ''}${i.source ? ` (${i.source})` : ''}`)
      : ['(None confirmed yet)']),
    '',
    `UNCLEAR WORDING (${unclear.length})`,
    ...(unclear.length
      ? unclear.map(
          (i) =>
            `- ${i.quote ? `"${i.quote}"` : i.statement}${i.reason ? ` — ${i.reason}` : ''}${i.choices ? ` | Choices: ${i.choices}` : ''}`,
        )
      : ['(None)']),
    '',
    `MISSING DECISIONS (${missing.length})`,
    ...(missing.length
      ? missing.map((i) => `- ${i.statement}${i.reason ? ` — ${i.reason}` : ''}`)
      : ['(None)']),
  ];

  if (excluded.length) {
    lines.push('', `EXCLUDED (${excluded.length})`, ...excluded.map((i) => `- ${i.statement}`));
  }
  if (notApplicable.length) {
    lines.push('', `NOT APPLICABLE (${notApplicable.length})`, ...notApplicable.map((i) => `- ${i.statement}`));
  }

  lines.push(
    '',
    'DELIVERABLES CHECKLIST (Proposed definitions of done — needs agreement)',
    ...(brief.deliverables.length
      ? brief.deliverables.map((d) => `[${d.checked ? 'x' : ' '}] ${d.title} — ${d.proposedDoD} (needs agreement)`)
      : ['(No confirmed deliverables yet)']),
    '',
    'QUESTIONS FOR THE CLIENT',
    formatClientQuestions(brief.questions),
    '',
    'Note: Draft brief generated for review — not a legal contract. Review before sending.',
  );

  return lines.join('\n');
}

export async function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
}

export function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function findHighlightRanges(sourceText, items = [], activeItemId = null) {
  const raw = String(sourceText || '');
  const ranges = [];
  for (const item of items) {
    if (!item.quote || !item.quoteVerified) continue;
    const escaped = item.quote
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replace(/\s+/g, '\\s+');
    try {
      const m = new RegExp(escaped, 'i').exec(raw);
      if (m) {
        ranges.push({
          itemId: item.id,
          start: m.index,
          end: m.index + m[0].length,
          status: item.status,
          isActive: item.id === activeItemId,
        });
      }
    } catch {
      // ignore invalid regex edge cases
    }
  }
  return ranges;
}
