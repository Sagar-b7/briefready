import { proposeBrief } from './llmProposer.js';
import { verifyBrief } from './verifier.js';
import { getPublicEngineInfo } from './config.js';
import { findVagueWordsInText } from './verifier.js';
import { buildDeveloperQuestions } from './discoveryEngine.js';
import { generateUmlDiagrams } from './umlGenerator.js';

/**
 * Classifies whether a confirmed item is functional vs non-functional for the SRS.
 * Never invents performance numbers, security standards, or availability percentages.
 */
export function inferRequirementType(item) {
  const text = `${item.statement || ''} ${item.slot || ''}`.toLowerCase();
  if (
    item.slot === 'design' ||
    /usable on phones|mobile|fast|speed|performance|secure|security|reliable|reliability|compatible|usability|responsive|availability/.test(
      text,
    )
  ) {
    return 'non_functional';
  }
  if (item.slot === 'deadline' || item.slot === 'content' || item.slot === 'budget_hosting' || item.slot === 'definition_of_done') {
    return 'constraint';
  }
  return 'functional';
}

export function inferMoscowPriority(item) {
  if (item.status === 'excluded' || item.status === 'not_applicable') return 'Wont';
  if (item.important) return 'Must';
  if (item.slot === 'design') return 'Should';
  return 'Could';
}

function detectContradictions(sourceText) {
  const lower = String(sourceText || '').toLowerCase();
  const found = [];

  if (/(no checkout|zero checkout|without checkout)/.test(lower) && /(pay online|online payment|card|checkout)/.test(lower)) {
    found.push({
      summary: 'Mentions both "no/zero checkout" and online payments.',
      evidence: 'Check the checkout vs. payment sentences carefully.',
      impact: 'Checkout scope cannot be finalised until resolved.',
    });
  }
  if (/(no login|without login|do not need .*login)/.test(lower) && /(personal dashboard|saved cart|my orders|account page)/.test(lower)) {
    found.push({
      summary: 'Excludes login while asking for user-specific account features.',
      evidence: 'Login exclusion vs. personal account features.',
      impact: 'User identity handling must be clarified.',
    });
  }
  if (/(free|very low budget|minimal budget)/.test(lower) && /(custom app|mobile app|marketplace|multi-vendor|complex)/.test(lower)) {
    found.push({
      summary: 'Low/minimal budget phrasing paired with broad custom feature expectations.',
      evidence: 'Budget wording vs. requested feature scope.',
      impact: 'May require phasing into MVP vs. later rounds.',
    });
  }
  if (/(today|tomorrow|this week|asap|quickly)/.test(lower) && /(e-commerce|online store|online payments|custom portal)/.test(lower)) {
    found.push({
      summary: 'Urgent timeline wording alongside multi-flow project scope (accounts, payments, products).',
      evidence: 'Timeline urgency vs. scope breadth.',
      impact: 'Schedule risk — clarify target date and phase-one priority.',
    });
  }
  return found;
}

function detectUnsupportedAssumptions(verifiedBrief) {
  const lower = String(verifiedBrief.sourceText || '').toLowerCase();
  const assumptions = [];
  if (verifiedBrief.projectType === 'shop') {
    if (!lower.includes('cart')) {
      assumptions.push('Common e-commerce assumption blocked: shopping cart was NOT requested — listed as a missing decision instead.');
    }
    if (!lower.includes('admin')) {
      assumptions.push('Common e-commerce assumption blocked: admin dashboard was NOT requested — listed as a question instead.');
    }
    if (!lower.includes('card') && !lower.includes('upi')) {
      assumptions.push('Common e-commerce assumption blocked: specific payment methods (UPI/cards) were NOT requested — listed as unclear.');
    }
  }
  if (verifiedBrief.audit?.downgradedQuoteFailures > 0) {
    assumptions.push(
      `${verifiedBrief.audit.downgradedQuoteFailures} item(s) lacked a verbatim quote in the request and were downgraded to Unclear.`,
    );
  }
  return assumptions;
}

function identifyRisks(verifiedBrief) {
  const risks = [];
  const missingImportant = verifiedBrief.items.filter((i) => i.status === 'missing' && i.important);
  const unclearItems = verifiedBrief.items.filter((i) => i.status === 'unclear');
  if (missingImportant.some((i) => i.slot === 'deadline') || unclearItems.some((i) => i.slot === 'deadline')) {
    risks.push({ area: 'Schedule', level: 'High', detail: 'No concrete target deadline or launch priority stated.' });
  }
  if (missingImportant.some((i) => i.slot === 'content')) {
    risks.push({ area: 'Delivery', level: 'Medium', detail: 'Unclear who supplies text copy and images — common cause of stalled launch.' });
  }
  if (missingImportant.some((i) => i.slot === 'pages')) {
    risks.push({ area: 'Scope', level: 'High', detail: 'Number and list of pages not fixed — risks scope creep beyond quote.' });
  }
  if (missingImportant.some((i) => i.slot === 'definition_of_done')) {
    risks.push({ area: 'Acceptance', level: 'High', detail: 'No agreed definition of done — risks dispute at handover.' });
  }
  if (verifiedBrief.unusedSentences?.length > 0) {
    risks.push({
      area: 'Completeness',
      level: 'Medium',
      detail: `${verifiedBrief.unusedSentences.length} sentence(s) from the original message are not quoted by any requirement.`,
    });
  }
  return risks;
}

function computeCompletenessScore(items) {
  const important = items.filter((i) => i.important);
  if (important.length === 0) return 0;
  const resolved = important.filter(
    (i) => i.status === 'confirmed' || i.status === 'excluded' || i.status === 'not_applicable',
  );
  return Math.round((resolved.length / important.length) * 100);
}

/**
 * Full BriefReady analysis pipeline returning both the flat verified brief
 * AND the structured JSON shape from Section 12 of the Master Prompt.
 */
export async function runFullAnalysis(sourceText, projectTypeHint = 'auto') {
  const { proposed, schemaRetries } = await proposeBrief(sourceText, projectTypeHint);
  const engineInfo = getPublicEngineInfo();

  const verified = verifyBrief({
    sourceText,
    proposed,
    projectTypeHint,
    engineInfo,
    schemaRetries,
  });

  // Enrich items with MoSCoW priority & FR/NFR/Constraint type
  const enrichedItems = verified.items.map((item, idx) => ({
    ...item,
    requirement_code: `BR-${String(idx + 1).padStart(3, '0')}`,
    requirement_type: inferRequirementType(item),
    moscow_priority: inferMoscowPriority(item),
  }));

  const vagueTerms = findVagueWordsInText(sourceText).map((v) => ({
    term: v.word,
    reason: v.reason,
    choices: v.choices,
    question: v.question,
  }));

  const contradictions = detectContradictions(sourceText);
  const unsupportedAssumptions = detectUnsupportedAssumptions(verified);
  const risks = identifyRisks(verified);
  const completenessScore = computeCompletenessScore(enrichedItems);

  // Deep domain-aware developer discovery questions & live dynamic UML diagrams
  const { domain, developerQuestions, questionCategories } = buildDeveloperQuestions(sourceText, projectTypeHint);
  const umlBundle = generateUmlDiagrams({
    sourceText,
    items: enrichedItems,
    developerQuestions,
    projectTypeHint,
  });

  return {
    ...verified,
    domain,
    items: enrichedItems,
    developerQuestions,
    questionCategories,
    uml: umlBundle,
    completenessScore,
    contradictions,
    unsupportedAssumptions,
    risks,
    // Structured Section 12 response mirror
    structured: {
      confirmed: enrichedItems.filter((i) => i.status === 'confirmed'),
      unclear: enrichedItems.filter((i) => i.status === 'unclear'),
      missing: enrichedItems.filter((i) => i.status === 'missing'),
      vague_terms: vagueTerms,
      potential_contradictions: contradictions,
      unsupported_assumptions: unsupportedAssumptions,
      clarification_questions: verified.questions,
      developer_questions: developerQuestions,
    },
  };
}
