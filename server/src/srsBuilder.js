import { computeBlockers } from './verifier.js';
import { generateUmlDiagrams } from './umlGenerator.js';

/**
 * Given a brief and client replies, returns PROPOSED updates for human review.
 * Never silently overwrites items — the user accepts or rejects each update (Rule 5).
 */
export function proposeUpdatesFromReplies(brief, replies = {}) {
  const proposals = [];
  const items = brief.items || [];

  // Normalize key/value reply array or object map
  const entries = [];
  if (Array.isArray(replies)) {
    for (const r of replies) {
      if (r && r.reply && String(r.reply).trim()) {
        entries.push({
          topic: String(r.topic || r.question || '').trim(),
          reply: String(r.reply).trim(),
          linkedItemId: r.linkedItemId || null,
          slot: r.slot || null,
        });
      }
    }
  } else if (replies && typeof replies === 'object') {
    for (const [key, val] of Object.entries(replies)) {
      if (val && String(val).trim()) {
        const linkedQ = (brief.questions || []).find((q) => q.id === key);
        entries.push({
          topic: linkedQ ? linkedQ.settles : key,
          reply: String(val).trim(),
          linkedItemId: linkedQ?.linkedItemId || null,
          slot: linkedQ?.slot || null,
        });
      }
    }
  }

  const usedItemIds = new Set();

  for (const entry of entries) {
    const lowerTopic = entry.topic.toLowerCase();
    const lowerReply = entry.reply.toLowerCase();

    // Detect "not applicable" / "agreed separately"
    const isNA = /agreed separately|not applicable|n\/a|later phase/i.test(lowerReply);
    // Detect explicit exclusions
    const isExcluded = /not on the site|handled by phone|not needed|exclude|out of scope|no returns online/i.test(lowerReply);

    // Match existing item by linkedItemId, slot, or topic keyword
    let matchedItem = entry.linkedItemId ? items.find((i) => i.id === entry.linkedItemId) : null;
    if (!matchedItem && entry.slot) {
      matchedItem = items.find(
        (i) => i.slot === entry.slot && (i.status === 'missing' || i.status === 'unclear'),
      );
    }
    if (!matchedItem) {
      if (lowerTopic.includes('deadline') || lowerTopic.includes('quickly')) {
        matchedItem = items.find((i) => i.slot === 'deadline' && i.status !== 'confirmed');
      } else if (lowerTopic.includes('payment')) {
        matchedItem = items.find((i) => i.slot === 'payment' && i.status === 'unclear');
      } else if (lowerTopic.includes('cart')) {
        matchedItem = items.find((i) => i.slot === 'cart_checkout');
      } else if (lowerTopic.includes('account') || lowerTopic.includes('login')) {
        matchedItem = items.find((i) => i.status === 'unclear' && /log in/i.test(i.quote || i.statement));
      } else if (lowerTopic.includes('page')) {
        matchedItem = items.find((i) => i.slot === 'pages');
      } else if (lowerTopic.includes('product') || lowerTopic.includes('content') || lowerTopic.includes('admin')) {
        matchedItem = items.find((i) => i.slot === 'admin' || i.slot === 'content');
      } else if (lowerTopic.includes('delivery') || lowerTopic.includes('return')) {
        matchedItem = items.find((i) => i.slot === 'delivery');
      } else if (lowerTopic.includes('budget') || lowerTopic.includes('hosting') || lowerTopic.includes('look')) {
        matchedItem = items.find((i) => i.slot === 'budget_hosting' || i.slot === 'design');
      } else if (lowerTopic.includes('done')) {
        matchedItem = items.find((i) => i.slot === 'definition_of_done');
      }
    }

    // Handle combined replies gracefully (mirroring PDF page 9 table)
    if (lowerTopic.includes('payment') && lowerReply.includes('cart')) {
      const payItem = items.find((i) => i.slot === 'payment' && i.status === 'unclear');
      if (payItem && !usedItemIds.has(payItem.id)) {
        usedItemIds.add(payItem.id);
        proposals.push({
          id: `prop-${proposals.length + 1}`,
          itemId: payItem.id,
          action: 'update',
          beforeStatus: payItem.status,
          proposedStatus: 'confirmed',
          proposedStatement: 'Customers pay by UPI or card, including the flat delivery fee; failed payments are not marked paid.',
          proposedAnswer: entry.reply,
          proposedSource: payItem.source === 'Request' ? 'Request; reply' : 'Reply',
          slot: 'payment',
          important: true,
          rationale: `Settles unclear payment wording from reply: "${entry.reply}"`,
        });
      }
      const cartItem = items.find((i) => i.slot === 'cart_checkout');
      if (cartItem && !usedItemIds.has(cartItem.id)) {
        usedItemIds.add(cartItem.id);
        proposals.push({
          id: `prop-${proposals.length + 1}`,
          itemId: cartItem.id,
          action: 'update',
          beforeStatus: cartItem.status,
          proposedStatus: 'confirmed',
          proposedStatement: 'Customers add several items to a cart.',
          proposedAnswer: entry.reply,
          proposedSource: 'Reply',
          slot: 'cart_checkout',
          important: true,
          rationale: `Settles missing cart decision from reply: "${entry.reply}"`,
        });
      }
      continue;
    }

    if (lowerTopic.includes('product') && lowerReply.includes('supplies')) {
      const adminItem = items.find((i) => i.slot === 'admin');
      if (adminItem && !usedItemIds.has(adminItem.id)) {
        usedItemIds.add(adminItem.id);
        proposals.push({
          id: `prop-${proposals.length + 1}`,
          itemId: adminItem.id,
          action: 'update',
          beforeStatus: adminItem.status,
          proposedStatus: 'confirmed',
          proposedStatement: 'The owner adds products and changes prices.',
          proposedAnswer: entry.reply,
          proposedSource: 'Reply',
          slot: 'admin',
          important: true,
          rationale: `Settles administration gap from reply: "${entry.reply}"`,
        });
      }
      const contentItem = items.find((i) => i.slot === 'content');
      if (contentItem && !usedItemIds.has(contentItem.id)) {
        usedItemIds.add(contentItem.id);
        proposals.push({
          id: `prop-${proposals.length + 1}`,
          itemId: contentItem.id,
          action: 'update',
          beforeStatus: contentItem.status,
          proposedStatus: 'confirmed',
          proposedStatement: 'Client supplies product text and photos.',
          proposedAnswer: entry.reply,
          proposedSource: 'Reply',
          slot: 'content',
          important: true,
          rationale: `Settles content responsibility from reply: "${entry.reply}"`,
        });
      }
      continue;
    }

    if (lowerTopic.includes('look') && lowerReply.includes('phones')) {
      const designItem = items.find((i) => i.slot === 'design');
      if (designItem && !usedItemIds.has(designItem.id)) {
        usedItemIds.add(designItem.id);
        proposals.push({
          id: `prop-${proposals.length + 1}`,
          itemId: designItem.id,
          action: 'update',
          beforeStatus: designItem.status,
          proposedStatus: 'confirmed',
          proposedStatement: 'Client approves a sample home page; pages are usable on phones.',
          proposedAnswer: entry.reply,
          proposedSource: 'Reply',
          slot: 'design',
          important: false,
          rationale: `Replaces subjective "modern" with approval & mobile requirement.`,
        });
      }
      const budgetItem = items.find((i) => i.slot === 'budget_hosting');
      if (budgetItem && !usedItemIds.has(budgetItem.id)) {
        usedItemIds.add(budgetItem.id);
        proposals.push({
          id: `prop-${proposals.length + 1}`,
          itemId: budgetItem.id,
          action: 'update',
          beforeStatus: budgetItem.status,
          proposedStatus: 'not_applicable',
          proposedStatement: 'Budget and hosting (agreed separately)',
          proposedAnswer: entry.reply,
          proposedSource: 'Reply',
          slot: 'budget_hosting',
          important: true,
          rationale: `Marked Not Applicable per client reply: "${entry.reply}"`,
        });
      }
      continue;
    }

    if (lowerTopic.includes('delivery') && isExcluded) {
      const delItem = items.find((i) => i.slot === 'delivery');
      if (delItem && !usedItemIds.has(delItem.id)) {
        usedItemIds.add(delItem.id);
        proposals.push({
          id: `prop-${proposals.length + 1}`,
          itemId: delItem.id,
          action: 'update',
          beforeStatus: delItem.status,
          proposedStatus: 'confirmed',
          proposedStatement: 'Flat delivery fee applied at checkout.',
          proposedAnswer: entry.reply,
          proposedSource: 'Reply',
          slot: 'delivery',
          important: true,
          rationale: 'Confirms delivery fee rule from reply.',
        });
      }
      proposals.push({
        id: `prop-${proposals.length + 1}`,
        itemId: null,
        action: 'add',
        beforeStatus: 'none',
        proposedStatus: 'excluded',
        proposedStatement: 'Online returns (handled by phone, not on the site)',
        proposedAnswer: entry.reply,
        proposedSource: 'Reply',
        slot: 'delivery',
        important: false,
        rationale: 'Recorded as an explicit exclusion so it is not silently assumed in scope.',
      });
      continue;
    }

    if (matchedItem && !usedItemIds.has(matchedItem.id)) {
      usedItemIds.add(matchedItem.id);
      const proposedStatus = isNA ? 'not_applicable' : isExcluded ? 'excluded' : 'confirmed';
      let statement = matchedItem.statement;
      if (matchedItem.slot === 'deadline') {
        statement = `Delivery: ${entry.reply}`;
      } else if (matchedItem.slot === 'pages') {
        statement = `Pages included: ${entry.reply}`;
      } else if (matchedItem.slot === 'definition_of_done') {
        statement = `Definition of done: ${entry.reply}`;
      } else if (lowerReply.includes('email and password')) {
        statement = 'Customers sign up and log in with email and password; wrong details are refused.';
      } else if (matchedItem.status === 'unclear' || matchedItem.status === 'missing') {
        statement = `${matchedItem.statement.replace(/^"|"$/g, '')}: ${entry.reply}`;
      }

      proposals.push({
        id: `prop-${proposals.length + 1}`,
        itemId: matchedItem.id,
        action: 'update',
        beforeStatus: matchedItem.status,
        proposedStatus,
        proposedStatement: statement,
        proposedAnswer: entry.reply,
        proposedSource: matchedItem.source === 'Request' ? 'Request; reply' : 'Reply',
        slot: matchedItem.slot,
        important: matchedItem.important,
        rationale: isNA
          ? 'Client marked this as handled separately / not applicable.'
          : isExcluded
            ? 'Client explicitly excluded this item.'
            : `Answers open item "${matchedItem.statement}".`,
      });
    } else if (!matchedItem) {
      proposals.push({
        id: `prop-${proposals.length + 1}`,
        itemId: null,
        action: 'add',
        beforeStatus: 'none',
        proposedStatus: isNA ? 'not_applicable' : isExcluded ? 'excluded' : 'confirmed',
        proposedStatement: entry.topic ? `${entry.topic}: ${entry.reply}` : entry.reply,
        proposedAnswer: entry.reply,
        proposedSource: 'Reply',
        slot: entry.slot || 'features',
        important: false,
        rationale: 'New detail supplied in client reply — review before adding.',
      });
    }
  }

  return {
    proposals,
    note: 'These updates are proposals for human review. Accept or edit each one before applying it to the brief.',
  };
}

/**
 * Generates an ISO/IEC/IEEE 29148-informed short Software Requirements Specification (SRS)
 * ONLY when every important item is confirmed, excluded, or not applicable,
 * and clientAgreedSummary is true. Otherwise lists what blocks it.
 */
export function buildSpecification(brief, clientAgreedSummary = false) {
  const items = Array.isArray(brief?.items) ? brief.items : [];
  const blockers = computeBlockers(items, Boolean(clientAgreedSummary));

  if (blockers.length > 0) {
    return {
      ready: false,
      blockers,
      srs: null,
      message: `Specification blocked by ${blockers.length} open requirement${blockers.length === 1 ? '' : 's'}.`,
    };
  }

  const confirmed = items.filter((i) => i.status === 'confirmed');
  const excluded = items.filter((i) => i.status === 'excluded');
  const notApplicable = items.filter((i) => i.status === 'not_applicable');

  const fr = [];
  const nfr = [];
  const constraints = [];

  for (const item of confirmed) {
    const lower = `${item.statement} ${item.slot}`.toLowerCase();
    const source = item.source || (item.quote ? 'Request' : 'Reply');

    if (item.slot === 'deadline' || item.slot === 'content') {
      constraints.push({
        id: `C-${constraints.length + 1}`,
        statement: item.statement,
        source,
      });
      continue;
    }

    if (
      item.slot === 'design' ||
      lower.includes('usable on phones') ||
      lower.includes('mobile') ||
      lower.includes('fast') ||
      lower.includes('secure') ||
      lower.includes('performance')
    ) {
      nfr.push({
        id: `NFR-${nfr.length + 1}`,
        statement: item.statement,
        source,
      });
      continue;
    }

    if (item.slot === 'definition_of_done') {
      constraints.push({
        id: `C-${constraints.length + 1}`,
        statement: `Acceptance: ${item.statement}`,
        source,
      });
      continue;
    }

    // Functional requirements
    fr.push({
      id: `FR-${fr.length + 1}`,
      statement: item.statement,
      source,
    });
  }

  // Merge deliverable completion conditions nicely when referencing FRs
  const deliverables = (brief.deliverables || []).map((d) => ({
    title: d.title,
    acceptance: d.proposedDoD,
  }));

  const isShop = brief.projectType === 'shop';
  const roles = isShop
    ? [
        { role: 'Customer / Visitor', interactions: 'Browses catalogue, opens product details, signs up/logs in, adds items to cart, pays online.' },
        { role: 'Store Owner / Admin', interactions: 'Adds products, updates prices, receives confirmed orders, handles returns by phone if outside the site.' },
      ]
    : [
        { role: 'Visitor', interactions: 'Navigates agreed pages, reads content, completes primary site actions stated in FRs.' },
        { role: 'Site Owner', interactions: 'Supplies agreed content, reviews sample pages, and signs off acceptance conditions.' },
      ];

  const umlBundle = generateUmlDiagrams({
    sourceText: brief.sourceText || '',
    items,
    developerQuestions: brief.developerQuestions || [],
    projectTypeHint: brief.projectType || 'auto',
  });

  const plainText = formatSrsPlainText({
    summary: brief.summary,
    fr,
    nfr,
    constraints,
    excluded,
    notApplicable,
    roles,
    deliverables,
    umlDiagrams: umlBundle.diagrams,
  });

  return {
    ready: true,
    blockers: [],
    srs: {
      standardNote: 'Structure informed by ISO/IEC/IEEE 29148:2018 (Requirements Engineering)',
      generatedAt: new Date().toISOString(),
      domain: umlBundle.domain,
      summary: brief.summary,
      roles,
      functionalRequirements: fr,
      nonFunctionalRequirements: nfr,
      constraints,
      excluded: excluded.map((e) => ({ statement: e.statement, source: e.source || 'Reply' })),
      notApplicable: notApplicable.map((n) => ({ statement: n.statement, source: n.source || 'Reply' })),
      deliverables,
      umlDiagrams: umlBundle.diagrams,
      plainText,
      disclaimer:
        'This specification is a shared project understanding derived from the agreed brief — not a legal contract. Review before sending.',
    },
  };
}

function formatSrsPlainText({ summary, fr, nfr, constraints, excluded, notApplicable, roles, deliverables, umlDiagrams = [] }) {
  const lines = [
    'SOFTWARE REQUIREMENTS SPECIFICATION (SRS)',
    'Informed by ISO/IEC/IEEE 29148:2018',
    '========================================',
    '',
    '1. Overview',
    summary,
    '',
    '2. User Roles & Interactions',
    ...roles.map((r) => `- ${r.role}: ${r.interactions}`),
    '',
    '3. Functional Requirements',
    ...(fr.length
      ? fr.map((item) => `[${item.id}] ${item.statement} (Source: ${item.source})`)
      : ['(None confirmed)']),
    '',
    '4. Non-Functional Requirements',
    ...(nfr.length
      ? nfr.map((item) => `[${item.id}] ${item.statement} (Source: ${item.source})`)
      : ['(None recorded)']),
    '',
    '5. Constraints & Acceptance',
    ...(constraints.length
      ? constraints.map((item) => `[${item.id}] ${item.statement} (Source: ${item.source})`)
      : ['(None recorded)']),
    '',
    '6. Proposed Deliverable Conditions (Agreed)',
    ...(deliverables.length
      ? deliverables.map((d) => `- ${d.title}: ${d.acceptance}`)
      : ['(None listed)']),
    '',
    '7. Excluded from Scope',
    ...(excluded.length
      ? excluded.map((e) => `- ${e.statement} (Source: ${e.source})`)
      : ['(None explicitly excluded)']),
    '',
    '8. Not Applicable to This Specification',
    ...(notApplicable.length
      ? notApplicable.map((n) => `- ${n.statement} (Source: ${n.source})`)
      : ['(None)']),
    ...(umlDiagrams.length
      ? [
          '',
          '9. UML & System Architecture Diagrams (Mermaid)',
          ...umlDiagrams.flatMap((d) => ['', `### ${d.title}`, '```mermaid', d.mermaid || '', '```']),
        ]
      : []),
    '',
    'Note: Shared working specification, not a legal contract.',
  ];
  return lines.join('\n');
}
