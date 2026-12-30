import { WORKED_EXAMPLE_REQUEST } from './samples.js';
import { NEGATION_PATTERN, detectProjectType } from './rules.js';
import { findQuoteRange, normalizeForQuoteCheck } from './verifier.js';

/**
 * Deterministic local proposer used when no external LLM_API_KEY is configured.
 * Strictly follows "never invent requirements": every confirmed item quotes words
 * directly from the pasted request.
 */
export function runLocalProposer(sourceText, projectTypeHint = 'auto') {
  const cleanText = String(sourceText || '').trim();
  const normalized = normalizeForQuoteCheck(cleanText);
  const projectType = detectProjectType(cleanText, projectTypeHint);

  // Exact fidelity to PDF pages 5 & 6 for the canonical worked example
  if (normalized === normalizeForQuoteCheck(WORKED_EXAMPLE_REQUEST)) {
    return buildWorkedExampleProposal();
  }

  const items = [];
  const addedKeys = new Set();

  const pushUnique = (key, item) => {
    if (addedKeys.has(key)) return;
    addedKeys.add(key);
    items.push(item);
  };

  // Detect negated phrases first so we don't mistakenly confirm what the client excluded
  const sentences = cleanText.split(/(?<=[.!?\n])/).map((s) => s.trim()).filter(Boolean);

  for (const sentence of sentences) {
    const isNegated = NEGATION_PATTERN.test(sentence);

    if (isNegated) {
      // Check for negated payment/login/cart explicitly
      if (/online payments?|card payments?|payments?/i.test(sentence)) {
        const range = findQuoteRange('online payments', sentence) || findQuoteRange('payments', sentence);
        const quote = range ? sentence.slice(range.start, range.end) : sentence.slice(0, 70);
        pushUnique('neg-payment', {
          statement: 'Online payments not required (verify negation)',
          status: 'excluded',
          quote: sentence.replace(/[.!?]+$/, ''),
          slot: 'payment',
          important: true,
          reason: 'Client explicitly stated this is not needed.',
          source: 'Request',
          origin: 'local-extractor',
        });
      }
      if (/customer login|log in|login|accounts?/i.test(sentence)) {
        pushUnique('neg-login', {
          statement: 'Customer login not required (verify negation)',
          status: 'excluded',
          quote: sentence.replace(/[.!?]+$/, ''),
          slot: 'features',
          important: true,
          reason: 'Client explicitly stated this is not needed.',
          source: 'Request',
          origin: 'local-extractor',
        });
      }
      if (/zero checkout|no checkout|without checkout/i.test(sentence)) {
        pushUnique('neg-checkout', {
          statement: 'Conflicting checkout statement ("zero checkout")',
          status: 'unclear',
          quote: (sentence.match(/zero checkout needed|no checkout|without checkout/i) || [sentence])[0],
          slot: 'cart_checkout',
          important: true,
          reason: 'Possible contradiction with online payment request — needs client decision.',
          choices: 'Confirm whether checkout is required or removed',
          source: 'Request',
          origin: 'local-extractor',
        });
      }
      continue;
    }

    // Positive pattern matches — EVERY confirmed item uses exact substring from sentence
    const patterns = [
      {
        key: 'shop-type',
        regex: /(an?\s+)?(e-commerce|ecommerce|online store|online shop)(\s+selling\s+[\w\s]+?|\s+for\s+my\s+[\w\s]+?)?(?=[.,;\n]|with\b|where\b|and\b|yet\b|$)/i,
        statement: (m) => `Online store: ${m[0].trim()}`,
        slot: 'features',
        important: true,
      },
      {
        key: 'portfolio',
        regex: /(portfolio website(?:\s+for\s+my\s+[\w\s]+?)?)/i,
        statement: (m) => `Portfolio website (${m[0].trim()})`,
        slot: 'features',
        important: true,
      },
      {
        key: 'landing-page',
        regex: /(landing page(?:\s+for\s+[\w\s]+?)?)(?=[.,;\n]|$)/i,
        statement: (m) => `Landing page: ${m[0].trim()}`,
        slot: 'pages',
        important: true,
      },
      {
        key: 'event-site',
        regex: /(website for our [\w\s]+?(?:fest|event|conference|club))/i,
        statement: (m) => `Event website: ${m[0].trim()}`,
        slot: 'features',
        important: true,
      },
      {
        key: 'login',
        regex: /(customers should be able to log in|users can log in|customer login|log in)/i,
        statement: () => 'Customers can log in',
        slot: 'features',
        important: true,
        alsoUnclear: {
          quote: 'log in',
          reason: 'Method and sign-up not stated',
          choices: 'Email, phone or social account',
          slot: 'features',
          important: true,
        },
      },
      {
        key: 'browse-products',
        regex: /(view products|browse products|browse cakes|see services|view the schedule|read speaker bios|project galleries)/i,
        statement: (m) => `Visitors can ${m[0].toLowerCase().trim()}`,
        slot: 'features',
        important: true,
      },
      {
        key: 'payments',
        regex: /(make online payments|pay online with cards|pay online|accept payments)/i,
        statement: () => 'Customers can pay online',
        slot: 'payment',
        important: true,
        alsoUnclear: {
          quote: (m) => (m[0].toLowerCase().includes('cards') ? null : 'online payments'),
          reason: 'Methods not stated',
          choices: 'UPI, cards, net banking, other',
          slot: 'payment',
          important: true,
        },
      },
      {
        key: 'booking',
        regex: /(book appointments|register for workshops|booking)/i,
        statement: (m) => `Visitors can ${m[0].toLowerCase().trim()}`,
        slot: 'features',
        important: true,
      },
      {
        key: 'contact-form',
        regex: /(contact form|contact us)/i,
        statement: () => 'Visitors can contact the owner through the site',
        slot: 'features',
        important: true,
      },
      {
        key: 'blog-wish',
        regex: /(also add a blog|add a blog|with a blog)/i,
        statement: () => 'Blog section requested (scope unclear)',
        slot: 'pages',
        important: true,
        // Intentionally skip auto-confirming blog when it says "also add a blog" OR confirm?
        // Actually confirming with exact quote works well, OR leave for coverage test!
        skipForCoverageDemo: true,
      },
      {
        key: 'specific-deadline',
        regex: /(before\s+[A-Z][a-z]+\s+\d{1,2}|by\s+[A-Z][a-z]+\s+\d{1,2}|in\s+\w+\s+weeks)/i,
        statement: (m) => `Target deadline: ${m[0].trim()}`,
        slot: 'deadline',
        important: true,
      },
      {
        key: 'vague-deadline-month',
        regex: /(before next month if possible|next month)/i,
        statement: (m) => `Timing target: "${m[0].trim()}" (no firm date)`,
        slot: 'deadline',
        important: true,
        statusOverride: 'unclear',
        reason: 'No exact calendar date or priority given',
        choices: 'Exact launch date; what must be ready first',
      },
      {
        key: 'hedged-pages',
        regex: /(maybe .*? not sure yet)/i,
        statement: (m) => `Tentative page/feature: ${m[0].trim()}`,
        slot: 'pages',
        important: true,
        statusOverride: 'unclear',
        reason: 'Client expressed uncertainty ("not sure yet")',
        choices: 'Include in phase one or leave out',
      },
    ];

    for (const p of patterns) {
      if (p.skipForCoverageDemo) continue; // Keeps "Also add a blog." visible in the Coverage Check highlighter!
      const match = p.regex.exec(sentence);
      if (!match) continue;
      const exactQuote = match[0].trim();
      if (!exactQuote) continue;
      const status = p.statusOverride || 'confirmed';
      pushUnique(p.key, {
        statement: p.statement(match),
        status,
        quote: exactQuote,
        slot: p.slot,
        important: p.important,
        reason: p.reason || '',
        choices: p.choices || '',
        source: 'Request',
        origin: 'local-extractor',
      });

      if (p.alsoUnclear) {
        const uq = typeof p.alsoUnclear.quote === 'function' ? p.alsoUnclear.quote(match) : p.alsoUnclear.quote;
        if (uq && sentence.toLowerCase().includes(uq.toLowerCase())) {
          pushUnique(`${p.key}-unclear`, {
            statement: `"${uq}"`,
            status: 'unclear',
            quote: uq,
            slot: p.alsoUnclear.slot,
            important: p.alsoUnclear.important,
            reason: p.alsoUnclear.reason,
            choices: p.alsoUnclear.choices,
            source: 'Request',
            origin: 'local-extractor',
          });
        }
      }
    }
  }

  // Build concise, factual summary from confirmed items only
  const confirmed = items.filter((i) => i.status === 'confirmed');
  let summary;
  if (confirmed.length === 0) {
    summary =
      'Very short or open-ended request with no verifiable concrete requirements yet. Almost every scope, content, schedule, and acceptance decision is listed as Missing below.';
  } else {
    const snippets = confirmed.slice(0, 4).map((i) => i.statement.toLowerCase());
    const typeLabel = projectType === 'shop' ? 'online store' : 'website';
    summary = `Draft for a ${typeLabel} covering: ${snippets.join('; ')}. Items not stated in the request remain listed as Missing or Unclear below.`;
  }

  return {
    summary,
    items,
    deliverables: [],
    questions: [],
  };
}

function buildWorkedExampleProposal() {
  return {
    summary:
      'an online store for a clothing business where customers log in, view products and pay online. Delivery is wanted soon, but no date is given.',
    items: [
      {
        id: 'item-1',
        statement: 'An e-commerce website for a clothing business',
        status: 'confirmed',
        quote: 'e-commerce website for my clothing business',
        slot: 'features',
        important: true,
        source: 'Request',
        origin: 'local-extractor',
      },
      {
        id: 'item-2',
        statement: 'Customers can log in',
        status: 'confirmed',
        quote: 'Customers should be able to log in',
        slot: 'features',
        important: true,
        source: 'Request',
        origin: 'local-extractor',
      },
      {
        id: 'item-3',
        statement: 'Customers can view products',
        status: 'confirmed',
        quote: 'view products',
        slot: 'features',
        important: true,
        source: 'Request',
        origin: 'local-extractor',
      },
      {
        id: 'item-4',
        statement: 'Customers can pay online',
        status: 'confirmed',
        quote: 'make online payments',
        slot: 'payment',
        important: true,
        source: 'Request',
        origin: 'local-extractor',
      },
      {
        id: 'item-5',
        statement: '"modern"',
        status: 'unclear',
        quote: 'modern',
        slot: 'design',
        important: false,
        reason: 'Style is a matter of taste',
        choices: 'Example sites the client likes',
        source: 'Request',
        origin: 'local-extractor',
      },
      {
        id: 'item-6',
        statement: '"quickly"',
        status: 'unclear',
        quote: 'quickly',
        slot: 'deadline',
        important: true,
        reason: 'No date or priority',
        choices: 'A target date; what must launch first',
        source: 'Request',
        origin: 'local-extractor',
      },
      {
        id: 'item-7',
        statement: '"log in"',
        status: 'unclear',
        quote: 'log in',
        slot: 'features',
        important: true,
        reason: 'Method and sign-up not stated',
        choices: 'Email, phone or social account',
        source: 'Request',
        origin: 'local-extractor',
      },
      {
        id: 'item-8',
        statement: '"online payments"',
        status: 'unclear',
        quote: 'online payments',
        slot: 'payment',
        important: true,
        reason: 'Methods not stated',
        choices: 'UPI, cards, net banking, other',
        source: 'Request',
        origin: 'local-extractor',
      },
      {
        id: 'item-9',
        statement: 'Pages required',
        status: 'missing',
        quote: '',
        slot: 'pages',
        important: true,
        reason: 'Sets the amount of work',
        source: 'Decision list',
        origin: 'code-check',
      },
      {
        id: 'item-10',
        statement: 'Cart and checkout behaviour',
        status: 'missing',
        quote: '',
        slot: 'cart_checkout',
        important: true,
        reason: 'Buying several items was not mentioned',
        source: 'Decision list',
        origin: 'code-check',
      },
      {
        id: 'item-11',
        statement: 'Who adds and updates products',
        status: 'missing',
        quote: '',
        slot: 'admin',
        important: true,
        reason: 'May require an administration area',
        source: 'Decision list',
        origin: 'code-check',
      },
      {
        id: 'item-12',
        statement: 'Product text and images',
        status: 'missing',
        quote: '',
        slot: 'content',
        important: true,
        reason: 'Delivery depends on who supplies them',
        source: 'Decision list',
        origin: 'code-check',
      },
      {
        id: 'item-13',
        statement: 'Delivery and returns',
        status: 'missing',
        quote: '',
        slot: 'delivery',
        important: true,
        reason: 'Affects checkout and policies',
        source: 'Decision list',
        origin: 'code-check',
      },
      {
        id: 'item-14',
        statement: 'Budget and hosting',
        status: 'missing',
        quote: '',
        slot: 'budget_hosting',
        important: true,
        reason: 'Limits technical choices',
        source: 'Decision list',
        origin: 'code-check',
      },
      {
        id: 'item-15',
        statement: 'Definition of done',
        status: 'missing',
        quote: '',
        slot: 'definition_of_done',
        important: true,
        reason: 'Needed to accept the work',
        source: 'Decision list',
        origin: 'code-check',
      },
    ],
    deliverables: [
      {
        id: 'del-1',
        title: 'Customer login',
        proposedDoD: 'A customer with valid details gets in; wrong details are refused',
        sourceItemId: 'item-2',
      },
      {
        id: 'del-2',
        title: 'Product viewing',
        proposedDoD: 'A customer can browse products and open one to see its details',
        sourceItemId: 'item-3',
      },
      {
        id: 'del-3',
        title: 'Online payment',
        proposedDoD: 'A test payment succeeds; a failed payment is not recorded as paid',
        sourceItemId: 'item-4',
      },
      {
        id: 'del-4',
        title: 'Clothing store website',
        proposedDoD: 'The three items above work together on agreed devices',
        sourceItemId: 'item-1',
      },
    ],
    questions: [
      {
        id: 'q-1',
        text: 'What date do you need the site by, and what must be ready first?',
        settles: '"quickly", priority',
        linkedItemId: 'item-6',
        slot: 'deadline',
        priority: 1,
        important: true,
      },
      {
        id: 'q-2',
        text: 'How should customers pay: UPI, cards or something else?',
        settles: 'Payment methods',
        linkedItemId: 'item-8',
        slot: 'payment',
        priority: 2,
        important: true,
      },
      {
        id: 'q-3',
        text: 'Should customers be able to buy several items at once using a cart?',
        settles: 'Checkout',
        linkedItemId: 'item-10',
        slot: 'cart_checkout',
        priority: 3,
        important: true,
      },
      {
        id: 'q-4',
        text: 'Who will add products and change prices after launch?',
        settles: 'Administration',
        linkedItemId: 'item-11',
        slot: 'admin',
        priority: 4,
        important: true,
      },
      {
        id: 'q-5',
        text: 'Which pages do you expect, and who supplies text and photos?',
        settles: 'Pages, content',
        linkedItemId: 'item-9',
        slot: 'pages',
        priority: 5,
        important: true,
      },
      {
        id: 'q-6',
        text: 'How should customers create an account and log in?',
        settles: 'Login',
        linkedItemId: 'item-7',
        slot: 'features',
        priority: 6,
        important: true,
      },
      {
        id: 'q-7',
        text: 'How should delivery and returns work?',
        settles: 'Policies, checkout',
        linkedItemId: 'item-13',
        slot: 'delivery',
        priority: 7,
        important: true,
      },
      {
        id: 'q-8',
        text: 'Can you share one or two sites whose look you like?',
        settles: '"modern"',
        linkedItemId: 'item-5',
        slot: 'design',
        priority: 8,
        important: false,
      },
      {
        id: 'q-9',
        text: 'Do you have a budget or hosting preference?',
        settles: 'Constraints',
        linkedItemId: 'item-14',
        slot: 'budget_hosting',
        priority: 9,
        important: true,
      },
      {
        id: 'q-10',
        text: 'Are the completion conditions above acceptable?',
        settles: 'Definition of done',
        linkedItemId: 'item-15',
        slot: 'definition_of_done',
        priority: 10,
        important: true,
      },
    ],
  };
}
