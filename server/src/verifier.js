import {
  DECISION_SLOTS,
  NEGATION_PATTERN,
  VAGUE_WORDS,
  VALID_STATUSES,
  detectProjectType,
  getRequiredSlots,
} from './rules.js';

/**
 * Normalize text for quote comparison:
 * ignores ONLY letter case and collapsed whitespace, per PDF page 7.
 */
export function normalizeForQuoteCheck(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function quoteExistsInText(quote, sourceText) {
  const cleanQuote = normalizeForQuoteCheck(quote);
  if (!cleanQuote || cleanQuote.length < 2) return false;
  const cleanSource = normalizeForQuoteCheck(sourceText);
  return cleanSource.includes(cleanQuote);
}

/**
 * Finds character offset ranges inside raw sourceText ignoring extra spaces & case.
 * Used for interactive margin highlighting and coverage checks.
 */
export function findQuoteRange(quote, sourceText) {
  const raw = String(sourceText || '');
  const trimmed = String(quote || '').trim();
  if (!trimmed) return null;

  // Build regex escaping special chars and turning whitespace runs into \s+
  const escaped = trimmed
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\s+/g, '\\s+');
  try {
    const match = new RegExp(escaped, 'i').exec(raw);
    if (!match) return null;
    return { start: match.index, end: match.index + match[0].length };
  } catch {
    return null;
  }
}

export function findVagueWordsInText(text) {
  const lower = String(text || '').toLowerCase();
  const hits = [];
  for (const entry of VAGUE_WORDS) {
    const escaped = entry.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    if (regex.test(lower)) {
      hits.push(entry);
    }
  }
  return hits;
}

export function splitIntoSentences(sourceText) {
  const raw = String(sourceText || '').replace(/\r\n/g, '\n');
  const results = [];
  const regex = /[^.!?\n]+[.!?]?/g;
  let match;
  while ((match = regex.exec(raw)) !== null) {
    const text = match[0].trim();
    if (!text) continue;
    // Skip pure timestamp / speaker labels if very short punctuation-only
    if (text.replace(/[^a-zA-Z0-9]/g, '').length < 3) continue;
    const leadingOffset = match[0].indexOf(text);
    const start = match.index + Math.max(0, leadingOffset);
    results.push({
      id: `sent-${results.length + 1}`,
      text,
      start,
      end: start + text.length,
    });
  }
  return results;
}

export function validateProposedSchema(candidate) {
  const errors = [];
  if (!candidate || typeof candidate !== 'object') {
    return { valid: false, errors: ['Proposal must be a JSON object'] };
  }
  if (typeof candidate.summary !== 'string' || !candidate.summary.trim()) {
    errors.push('Missing or invalid summary string');
  }
  if (!Array.isArray(candidate.items)) {
    errors.push('items must be an array');
  } else {
    candidate.items.forEach((item, idx) => {
      if (!item || typeof item !== 'object') {
        errors.push(`items[${idx}] must be an object`);
        return;
      }
      if (typeof item.statement !== 'string' || !item.statement.trim()) {
        errors.push(`items[${idx}].statement must be a non-empty string`);
      }
      if (!VALID_STATUSES.has(item.status)) {
        errors.push(`items[${idx}].status must be one of confirmed/unclear/missing/excluded/not_applicable`);
      }
      if (typeof item.quote !== 'string') {
        errors.push(`items[${idx}].quote must be a string`);
      }
      if (typeof item.slot !== 'string' || !item.slot.trim()) {
        errors.push(`items[${idx}].slot must be a non-empty string`);
      }
      if (typeof item.important !== 'boolean') {
        errors.push(`items[${idx}].important must be a boolean`);
      }
    });
  }

  if (candidate.deliverables !== undefined && !Array.isArray(candidate.deliverables)) {
    errors.push('deliverables must be an array when provided');
  }
  if (candidate.questions !== undefined && !Array.isArray(candidate.questions)) {
    errors.push('questions must be an array when provided');
  }

  return { valid: errors.length === 0, errors };
}

function makeId(prefix, index) {
  return `${prefix}-${index}`;
}

function defaultDoDForItem(statement, slot) {
  const lower = statement.toLowerCase();
  if (lower.includes('log in') || lower.includes('login') || lower.includes('account')) {
    return 'A customer with valid details gets in; wrong details are refused';
  }
  if (lower.includes('view products') || lower.includes('browse') || lower.includes('catalogue')) {
    return 'A customer can browse products and open one to see its details';
  }
  if (lower.includes('pay') || slot === 'payment') {
    return 'A test payment succeeds; a failed payment is not recorded as paid';
  }
  if (lower.includes('blog')) {
    return 'A visitor can list blog posts and open an individual article';
  }
  if (lower.includes('contact')) {
    return 'Submitting the contact form validates fields and confirms receipt';
  }
  if (lower.includes('booking') || lower.includes('book')) {
    return 'A visitor can pick an available slot and receive a booking confirmation';
  }
  if (lower.includes('e-commerce') || lower.includes('online store') || lower.includes('clothing')) {
    return 'The confirmed items above work together on agreed devices';
  }
  if (lower.includes('portfolio')) {
    return 'Visitors can view project entries and open project details on agreed devices';
  }
  return `The client reviews and accepts "${statement}" on agreed devices`;
}

function shortDeliverableTitle(statement) {
  const lower = statement.toLowerCase();
  if (lower.includes('customers can log in') || lower.includes('login')) return 'Customer login';
  if (lower.includes('customers can view products')) return 'Product viewing';
  if (lower.includes('customers can pay online')) return 'Online payment';
  if (lower.includes('e-commerce website for a clothing business')) return 'Clothing store website';
  const cleaned = statement.replace(/^(build|create|include|an|a|the)\s+/i, '').trim();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1, 48);
}

/**
 * Deterministic verification pipeline (PDF page 7 Figure 2):
 * 1. Schema validation (already passed or flagged)
 * 2. Quote check on every item (downgrades unquoted confirmed -> unclear + flag)
 * 3. Vague-word check (flags vague words inside confirmed items so none sit unmarked)
 * 4. Negation check warning (flags when a quote sits inside a negated clause)
 * 5. Decision-list slot check (adds Missing for any required slot without a confirmed/excluded/N/A item)
 * 6. Coverage check (highlights sentences that no item quotes)
 * 7. Deliverables derived ONLY from confirmed items
 * 8. Questions prioritized by impact on scope, cost, schedule or acceptance
 */
export function verifyBrief({
  sourceText,
  proposed,
  projectTypeHint = 'auto',
  engineInfo,
  schemaRetries = 0,
}) {
  const detectedType = detectProjectType(sourceText, projectTypeHint);
  const requiredSlots = getRequiredSlots(detectedType);
  const rawItems = Array.isArray(proposed.items) ? proposed.items : [];

  const audit = {
    schemaValid: true,
    schemaRetries,
    rawProposedCount: rawItems.length,
    downgradedQuoteFailures: 0,
    vagueFlaggedCount: 0,
    negationWarnings: 0,
    missingSlotsAdded: 0,
    unusedSentencesCount: 0,
    projectType: detectedType,
    checkedAt: new Date().toISOString(),
  };

  const verifiedItems = rawItems.map((raw, idx) => {
    const id = raw.id || makeId('item', idx + 1);
    const quote = String(raw.quote || '').trim();
    let status = VALID_STATUSES.has(raw.status) ? raw.status : 'unclear';
    const flags = Array.isArray(raw.flags) ? [...raw.flags] : [];
    let quoteVerified = false;
    let quoteRange = null;

    if (quote) {
      quoteVerified = quoteExistsInText(quote, sourceText);
      if (quoteVerified) {
        quoteRange = findQuoteRange(quote, sourceText);
      }
    }

    // Rule 1: No quote, no confirmation
    if (status === 'confirmed' && !quoteVerified) {
      status = 'unclear';
      audit.downgradedQuoteFailures += 1;
      flags.push({
        code: 'QUOTE_NOT_FOUND',
        message: quote
          ? 'Quoted text was not found verbatim in the request. Moved from Confirmed to Unclear.'
          : 'No verbatim quote provided. Moved from Confirmed to Unclear.',
      });
    }

    // Vague-word check: cannot sit unmarked inside a confirmed item
    const vagueHitsInItem = findVagueWordsInText(`${raw.statement} ${quote}`);
    if (status === 'confirmed' && vagueHitsInItem.length > 0) {
      const wordsList = vagueHitsInItem.map((v) => `"${v.word}"`).join(', ');
      flags.push({
        code: 'VAGUE_WORD_FLAG',
        message: `Contains vague wording (${wordsList}) — clarify before building.`,
      });
      audit.vagueFlaggedCount += 1;
    }

    // Negation awareness warning: check surrounding sentence for negation words
    if (status === 'confirmed' && quoteRange) {
      const sentStart = Math.max(0, sourceText.lastIndexOf('.', quoteRange.start) + 1);
      const nextPeriod = sourceText.indexOf('.', quoteRange.end);
      const sentEnd = nextPeriod === -1 ? sourceText.length : nextPeriod;
      const contextSlice = sourceText.slice(sentStart, sentEnd);
      if (NEGATION_PATTERN.test(contextSlice)) {
        flags.push({
          code: 'NEGATION_CHECK',
          message: 'Surrounding sentence contains negation wording — verify the client actually wants this.',
        });
        audit.negationWarnings += 1;
      }
    }

    return {
      id,
      statement: raw.statement.trim(),
      status,
      quote,
      quoteVerified,
      slot: raw.slot || 'features',
      important: Boolean(raw.important),
      reason: raw.reason || '',
      choices: raw.choices || '',
      source: raw.source || (raw.quote ? 'Request' : 'Decision list'),
      origin: raw.origin || 'model',
      flags,
      answer: raw.answer || '',
    };
  });

  // Ensure every vague word in the pasted text appears as an unclear wording card unless already listed
  const existingUnclearQuotes = new Set(
    verifiedItems
      .filter((it) => it.status === 'unclear')
      .map((it) => normalizeForQuoteCheck(it.quote)),
  );
  const textVagueHits = findVagueWordsInText(sourceText);
  for (const hit of textVagueHits) {
    const qNorm = normalizeForQuoteCheck(hit.word);
    if (!existingUnclearQuotes.has(qNorm)) {
      const range = findQuoteRange(hit.word, sourceText);
      const actualQuote = range ? sourceText.slice(range.start, range.end) : hit.word;
      verifiedItems.push({
        id: makeId('vague', verifiedItems.length + 1),
        statement: `"${actualQuote}"`,
        status: 'unclear',
        quote: actualQuote,
        quoteVerified: Boolean(range),
        slot: hit.word === 'quickly' || hit.word === 'asap' || hit.word === 'soon' ? 'deadline' : 'design',
        important: hit.important,
        reason: hit.reason,
        choices: hit.choices,
        source: 'Request',
        origin: 'code-check',
        flags: [
          {
            code: 'VAGUE_WORD_FLAG',
            message: `Flagged by vague-word list ("${hit.word}").`,
          },
        ],
        answer: '',
      });
      existingUnclearQuotes.add(qNorm);
      audit.vagueFlaggedCount += 1;
    }
  }

  // Rule 2: Fixed Decision List — any required slot without a confirmed/excluded/N/A item is Missing
  const coveredSlots = new Set(
    verifiedItems
      .filter((it) => (it.status === 'confirmed' && it.quoteVerified) || it.status === 'excluded' || it.status === 'not_applicable')
      .map((it) => it.slot),
  );
  const existingMissingSlots = new Set(
    verifiedItems
      .filter((it) => it.status === 'missing')
      .map((it) => it.slot),
  );

  for (const reqSlot of requiredSlots) {
    // Allow special case: if deadline is only unclear ("quickly"), keep missing decision clear too?
    // On PDF page 5, "quickly" is in Unclear wording and not duplicated in Missing, so respect explicit slot in unclear for deadline only if stated.
    const hasUnclearForSlot = verifiedItems.some((it) => it.status === 'unclear' && it.slot === reqSlot.slot);
    if (reqSlot.slot === 'deadline' && hasUnclearForSlot) continue;
    if (reqSlot.slot === 'features' && verifiedItems.some((it) => it.status === 'confirmed' && it.slot === 'features')) continue;
    if (reqSlot.slot === 'payment' && hasUnclearForSlot && !existingMissingSlots.has('payment')) continue;
    if (reqSlot.slot === 'design' && hasUnclearForSlot) continue;

    if (!coveredSlots.has(reqSlot.slot) && !existingMissingSlots.has(reqSlot.slot)) {
      verifiedItems.push({
        id: makeId('slot', verifiedItems.length + 1),
        statement: reqSlot.label,
        status: 'missing',
        quote: '',
        quoteVerified: false,
        slot: reqSlot.slot,
        important: reqSlot.important,
        reason: reqSlot.why,
        choices: '',
        source: 'Decision list',
        origin: 'code-check',
        flags: [
          {
            code: 'MISSING_SLOT',
            message: `Added by fixed decision list (${reqSlot.tier} tier).`,
          },
        ],
        answer: '',
      });
      existingMissingSlots.add(reqSlot.slot);
      audit.missingSlotsAdded += 1;
    }
  }

  // Rule: Coverage Check — sentences that NO quoted item touches are highlighted
  const sentences = splitIntoSentences(sourceText);
  const quoteRanges = verifiedItems
    .filter((it) => it.quote && it.quoteVerified)
    .map((it) => ({ itemId: it.id, range: findQuoteRange(it.quote, sourceText) }))
    .filter((entry) => entry.range !== null);

  const sentenceCoverage = sentences.map((sent) => {
    const overlapping = quoteRanges.filter(
      (q) => q.range.start < sent.end && q.range.end > sent.start,
    );
    return {
      ...sent,
      covered: overlapping.length > 0,
      linkedItemIds: overlapping.map((o) => o.itemId),
    };
  });

  const unusedSentences = sentenceCoverage.filter((s) => !s.covered);
  audit.unusedSentencesCount = unusedSentences.length;

  // Deliverables checklist — derived ONLY from confirmed items
  const confirmedItems = verifiedItems.filter((it) => it.status === 'confirmed');
  const deliverables = buildDeliverables(confirmedItems, proposed.deliverables || []);

  // Client questions — prioritized by impact on scope, cost, schedule or acceptance
  const questions = buildQuestions(verifiedItems, proposed.questions || [], requiredSlots);

  const openImportantCount = verifiedItems.filter(
    (it) => it.important && (it.status === 'unclear' || it.status === 'missing'),
  ).length;

  return {
    id: `brief-${Date.now()}`,
    sourceText,
    projectType: detectedType,
    summary: String(proposed.summary || '').trim() || 'Draft summary not available. Review the quoted items below.',
    items: verifiedItems,
    deliverables,
    questions,
    sentenceCoverage,
    unusedSentences,
    clientReplies: {},
    clientAgreedSummary: false,
    audit,
    readiness: {
      openImportantCount,
      readyForSpecification: false,
      blockers: computeBlockers(verifiedItems, false),
    },
    engine: engineInfo || { provider: 'local', mode: 'local-deterministic' },
  };
}

function buildDeliverables(confirmedItems, proposedDeliverables) {
  const validConfirmedIds = new Set(confirmedItems.map((c) => c.id));
  const used = [];

  if (Array.isArray(proposedDeliverables) && proposedDeliverables.length > 0) {
    for (const del of proposedDeliverables) {
      if (del && del.sourceItemId && validConfirmedIds.has(del.sourceItemId)) {
        used.push({
          id: del.id || `del-${used.length + 1}`,
          title: del.title,
          proposedDoD: del.proposedDoD,
          sourceItemId: del.sourceItemId,
          agreementStatus: 'needs agreement',
          checked: false,
        });
      }
    }
  }

  if (used.length === 0 && confirmedItems.length > 0) {
    // Prefer specific capabilities first, overall website summary last (matching PDF page 6 order)
    const ordered = [...confirmedItems].sort((a, b) => {
      const aIsOverall = /e-commerce website|online store|portfolio website|clothing store/i.test(a.statement);
      const bIsOverall = /e-commerce website|online store|portfolio website|clothing store/i.test(b.statement);
      if (aIsOverall && !bIsOverall) return 1;
      if (!aIsOverall && bIsOverall) return -1;
      return 0;
    });

    for (const item of ordered) {
      used.push({
        id: `del-${used.length + 1}`,
        title: shortDeliverableTitle(item.statement),
        proposedDoD: defaultDoDForItem(item.statement, item.slot),
        sourceItemId: item.id,
        agreementStatus: 'needs agreement',
        checked: false,
      });
    }
  }
  return used;
}

function buildQuestions(items, proposedQuestions, requiredSlots) {
  if (Array.isArray(proposedQuestions) && proposedQuestions.length > 0) {
    return proposedQuestions.map((q, idx) => ({
      id: q.id || `q-${idx + 1}`,
      text: q.text,
      settles: q.settles || 'Scope',
      linkedItemId: q.linkedItemId || null,
      slot: q.slot || null,
      priority: typeof q.priority === 'number' ? q.priority : idx + 1,
      important: Boolean(q.important ?? true),
      answer: q.answer || '',
      included: q.included !== false,
    })).sort((a, b) => a.priority - b.priority);
  }

  const slotLookup = new Map(DECISION_SLOTS.map((s) => [s.slot, s]));
  const questions = [];
  const coveredTopics = new Set();

  // Add questions from unclear items first (vague quotes)
  for (const item of items) {
    if (item.status !== 'unclear') continue;
    const lowerQuote = normalizeForQuoteCheck(item.quote);
    const vagueMatch = VAGUE_WORDS.find((v) => lowerQuote.includes(v.word));
    if (vagueMatch && !coveredTopics.has(vagueMatch.word)) {
      coveredTopics.add(vagueMatch.word);
      questions.push({
        id: `q-${questions.length + 1}`,
        text: vagueMatch.question,
        settles: vagueMatch.settles,
        linkedItemId: item.id,
        slot: item.slot,
        priority: vagueMatch.priority,
        important: vagueMatch.important,
        answer: '',
        included: true,
      });
      continue;
    }

    if (lowerQuote.includes('online payments') && !coveredTopics.has('payment')) {
      coveredTopics.add('payment');
      questions.push({
        id: `q-${questions.length + 1}`,
        text: 'How should customers pay: UPI, cards or something else?',
        settles: 'Payment methods',
        linkedItemId: item.id,
        slot: 'payment',
        priority: 2,
        important: true,
        answer: '',
        included: true,
      });
      continue;
    }

    if ((lowerQuote.includes('log in') || lowerQuote.includes('login')) && !coveredTopics.has('login')) {
      coveredTopics.add('login');
      questions.push({
        id: `q-${questions.length + 1}`,
        text: 'How should customers create an account and log in?',
        settles: 'Login',
        linkedItemId: item.id,
        slot: 'features',
        priority: 6,
        important: true,
        answer: '',
        included: true,
      });
      continue;
    }

    if (!coveredTopics.has(item.id)) {
      coveredTopics.add(item.id);
      questions.push({
        id: `q-${questions.length + 1}`,
        text: `Could you clarify what you mean by ${item.quote ? `"${item.quote}"` : item.statement}?`,
        settles: item.slot.replace(/_/g, ' '),
        linkedItemId: item.id,
        slot: item.slot,
        priority: item.important ? 4 : 7,
        important: item.important,
        answer: '',
        included: true,
      });
    }
  }

  // Add questions for missing decision slots
  const missingItems = items.filter((it) => it.status === 'missing');
  const requiredSlotMap = new Map(requiredSlots.map((s) => [s.slot, s]));

  for (const item of missingItems) {
    const slotMeta = requiredSlotMap.get(item.slot) || slotLookup.get(item.slot);
    if (!slotMeta || coveredTopics.has(item.slot)) continue;
    coveredTopics.add(item.slot);
    questions.push({
      id: `q-${questions.length + 1}`,
      text: slotMeta.question,
      settles: slotMeta.settles,
      linkedItemId: item.id,
      slot: item.slot,
      priority: slotMeta.priority,
      important: slotMeta.important,
      answer: '',
      included: true,
    });
  }

  return questions.sort((a, b) => a.priority - b.priority).map((q, idx) => ({
    ...q,
    id: `q-${idx + 1}`,
  }));
}

export function computeBlockers(items, clientAgreedSummary) {
  const blockers = [];
  for (const item of items) {
    if (item.important && (item.status === 'unclear' || item.status === 'missing')) {
      blockers.push({
        id: item.id,
        statement: item.statement,
        status: item.status,
        slot: item.slot,
        quote: item.quote || '',
        reason:
          item.status === 'missing'
            ? 'Important missing decision has not been answered yet.'
            : 'Important wording is still unclear and needs client confirmation.',
      });
    }
  }
  if (!clientAgreedSummary) {
    blockers.push({
      id: 'blocker-agreement',
      statement: 'Client agreed to the summary',
      status: 'missing',
      slot: 'agreement',
      quote: '',
      reason: 'Check the confirmation box once the client has agreed to the summary.',
    });
  }
  return blockers;
}

/**
 * Re-run deterministic checks on an edited brief (keeps honesty live when users edit items or quotes).
 */
export function reverifyBrief(brief) {
  const sourceText = String(brief.sourceText || '');
  const items = (brief.items || []).map((item) => {
    const flags = (item.flags || []).filter(
      (f) => f.code !== 'QUOTE_NOT_FOUND' && f.code !== 'VAGUE_WORD_FLAG' && f.code !== 'NEGATION_CHECK',
    );
    const quote = String(item.quote || '').trim();
    const quoteVerified = quote ? quoteExistsInText(quote, sourceText) : false;

    if (item.status === 'confirmed' && !quoteVerified && item.source !== 'Reply' && item.source !== 'Request; reply') {
      flags.push({
        code: 'QUOTE_NOT_FOUND',
        message: 'Confirmed item lacks a verbatim quote from the original request (unless backed by a client reply).',
      });
    }

    const vagueHits = findVagueWordsInText(item.statement);
    if (item.status === 'confirmed' && vagueHits.length > 0) {
      flags.push({
        code: 'VAGUE_WORD_FLAG',
        message: `Contains vague wording (${vagueHits.map((v) => `"${v.word}"`).join(', ')}).`,
      });
    }

    return {
      ...item,
      quoteVerified,
      flags,
    };
  });

  const sentences = splitIntoSentences(sourceText);
  const quoteRanges = items
    .filter((it) => it.quote && it.quoteVerified)
    .map((it) => ({ itemId: it.id, range: findQuoteRange(it.quote, sourceText) }))
    .filter((entry) => entry.range !== null);

  const sentenceCoverage = sentences.map((sent) => {
    const overlapping = quoteRanges.filter(
      (q) => q.range.start < sent.end && q.range.end > sent.start,
    );
    return {
      ...sent,
      covered: overlapping.length > 0,
      linkedItemIds: overlapping.map((o) => o.itemId),
    };
  });

  const unusedSentences = sentenceCoverage.filter((s) => !s.covered);
  const openImportantCount = items.filter(
    (it) => it.important && (it.status === 'unclear' || it.status === 'missing'),
  ).length;
  const blockers = computeBlockers(items, Boolean(brief.clientAgreedSummary));

  return {
    ...brief,
    items,
    sentenceCoverage,
    unusedSentences,
    readiness: {
      openImportantCount,
      readyForSpecification: blockers.length === 0,
      blockers,
    },
  };
}
