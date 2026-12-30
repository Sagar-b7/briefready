export const VAGUE_WORDS = [
  {
    word: 'modern',
    reason: 'Style is a matter of taste',
    choices: 'Example sites or layouts the client likes',
    question: 'Can you share one or two sites whose look you like?',
    settles: '"modern"',
    priority: 8,
    important: false,
  },
  {
    word: 'quickly',
    reason: 'No date or priority',
    choices: 'A target date; what must launch first',
    question: 'What date do you need the site by, and what must be ready first?',
    settles: '"quickly", priority',
    priority: 1,
    important: true,
  },
  {
    word: 'asap',
    reason: 'No concrete target date',
    choices: 'An exact launch date and phase-one scope',
    question: 'What specific date do you need the first version ready by?',
    settles: '"ASAP", deadline',
    priority: 1,
    important: true,
  },
  {
    word: 'soon',
    reason: 'No concrete target date',
    choices: 'A target calendar date or number of weeks',
    question: 'What target date or number of weeks does "soon" mean for you?',
    settles: '"soon", deadline',
    priority: 1,
    important: true,
  },
  {
    word: 'fast',
    reason: 'No measurable speed target',
    choices: 'Expected page load feel or target on mobile networks',
    question: 'Do you have a specific speed or performance goal in mind (for example, mobile load time)?',
    settles: '"fast"',
    priority: 7,
    important: false,
  },
  {
    word: 'simple',
    reason: 'Means different things to different people',
    choices: 'Minimal screens, fewer steps, or basic content only',
    question: 'What should feel simple—fewer pages, simpler checkout, or a minimal visual look?',
    settles: '"simple"',
    priority: 6,
    important: false,
  },
  {
    word: 'clean',
    reason: 'Visual preference without a reference',
    choices: 'Example websites or a brand style guide',
    question: 'Could you share a couple of examples of the clean style you have in mind?',
    settles: '"clean"',
    priority: 8,
    important: false,
  },
  {
    word: 'secure',
    reason: 'Does not specify which protections apply',
    choices: 'HTTPS, password rules, payment compliance, or role permissions',
    question: 'Are there specific security rules you need beyond standard HTTPS and login protection?',
    settles: '"secure"',
    priority: 5,
    important: true,
  },
  {
    word: 'professional',
    reason: 'Subjective tone and visual expectation',
    choices: 'Brand guidelines or reference websites',
    question: 'Do you have brand colors, a logo, or reference sites that capture the professional look you want?',
    settles: '"professional"',
    priority: 8,
    important: false,
  },
  {
    word: 'user-friendly',
    reason: 'No concrete usability criteria',
    choices: 'Mobile usability, accessibility rules, or key visitor task',
    question: 'Which visitor task is most important to make effortless, and should it focus on phones first?',
    settles: '"user-friendly"',
    priority: 7,
    important: false,
  },
  {
    word: 'user friendly',
    reason: 'No concrete usability criteria',
    choices: 'Mobile usability, accessibility rules, or key visitor task',
    question: 'Which visitor task is most important to make effortless, and should it focus on phones first?',
    settles: '"user friendly"',
    priority: 7,
    important: false,
  },
  {
    word: 'nice',
    reason: 'Taste word with no shared reference',
    choices: 'One or two example sites the client likes',
    question: 'Can you share one or two sites that feel right visually?',
    settles: '"nice"',
    priority: 9,
    important: false,
  },
  {
    word: 'easy to use',
    reason: 'No concrete workflow target',
    choices: 'Target user skill level and key steps to simplify',
    question: 'Who will use it most often, and which step needs to stay simplest?',
    settles: '"easy to use"',
    priority: 7,
    important: false,
  },
  {
    word: 'affordable',
    reason: 'No actual budget range stated',
    choices: 'A budget range or cap for build and hosting',
    question: 'What budget range are you working with for building and hosting the site?',
    settles: '"affordable", budget',
    priority: 4,
    important: true,
  },
  {
    word: 'scalable',
    reason: 'No expected visitor or data volume',
    choices: 'Expected monthly visitors, products, or growth timeframe',
    question: 'Roughly how many visitors or items do you expect in the first year?',
    settles: '"scalable"',
    priority: 6,
    important: false,
  },
];

// Fixed decision list slots per proposal pages 5 & 7.
export const DECISION_SLOTS = [
  {
    slot: 'pages',
    tier: 'core',
    label: 'Pages required',
    why: 'Sets the amount of work',
    question: 'Which pages do you expect on the site?',
    settles: 'Pages',
    important: true,
    priority: 5,
  },
  {
    slot: 'features',
    tier: 'core',
    label: 'Core features',
    why: 'Defines what a visitor must be able to do',
    question: 'What are the exact actions a visitor must be able to complete on the site?',
    settles: 'Features',
    important: true,
    priority: 3,
  },
  {
    slot: 'content',
    tier: 'core',
    label: 'Text and images',
    why: 'Delivery depends on who supplies them',
    question: 'Who will write the text and supply the photos or media?',
    settles: 'Content',
    important: true,
    priority: 5,
  },
  {
    slot: 'deadline',
    tier: 'core',
    label: 'Target deadline',
    why: 'Prevents missed expectations',
    question: 'What date do you need the site by, and what must be ready first?',
    settles: 'Deadline',
    important: true,
    priority: 1,
  },
  {
    slot: 'definition_of_done',
    tier: 'core',
    label: 'Definition of done',
    why: 'Needed to accept the work',
    question: 'Are the completion conditions above acceptable, or how will we agree it is finished?',
    settles: 'Definition of done',
    important: true,
    priority: 10,
  },
  {
    slot: 'design',
    tier: 'web',
    label: 'Visual look and references',
    why: 'Avoids rework on taste and branding',
    question: 'Can you share one or two sites whose look you like, or existing brand guidelines?',
    settles: 'Look & feel',
    important: false,
    priority: 8,
  },
  {
    slot: 'budget_hosting',
    tier: 'web',
    label: 'Budget and hosting',
    why: 'Limits technical choices',
    question: 'Do you have a budget or hosting preference?',
    settles: 'Constraints',
    important: true,
    priority: 9,
  },
  {
    slot: 'payment',
    tier: 'shop',
    label: 'Payment methods',
    why: 'Affects checkout integration and fees',
    question: 'How should customers pay: UPI, cards or something else?',
    settles: 'Payment methods',
    important: true,
    priority: 2,
  },
  {
    slot: 'cart_checkout',
    tier: 'shop',
    label: 'Cart and checkout behaviour',
    why: 'Buying several items was not mentioned',
    question: 'Should customers be able to buy several items at once using a cart?',
    settles: 'Checkout',
    important: true,
    priority: 3,
  },
  {
    slot: 'admin',
    tier: 'shop',
    label: 'Who adds and updates products',
    why: 'May require an administration area',
    question: 'Who will add products and change prices after launch?',
    settles: 'Administration',
    important: true,
    priority: 4,
  },
  {
    slot: 'delivery',
    tier: 'shop',
    label: 'Delivery and returns',
    why: 'Affects checkout and policies',
    question: 'How should delivery and returns work?',
    settles: 'Policies, checkout',
    important: true,
    priority: 7,
  },
];

export const VALID_STATUSES = new Set([
  'confirmed',
  'unclear',
  'missing',
  'excluded',
  'not_applicable',
]);

export function getRequiredSlots(projectType) {
  if (projectType === 'shop') return DECISION_SLOTS;
  if (projectType === 'web') {
    return DECISION_SLOTS.filter((s) => s.tier === 'core' || s.tier === 'web');
  }
  return DECISION_SLOTS.filter((s) => s.tier === 'core');
}

export function detectProjectType(text, requestedHint = 'auto') {
  if (requestedHint === 'shop' || requestedHint === 'web' || requestedHint === 'general') {
    return requestedHint;
  }
  const lower = text.toLowerCase();
  const shopSignals = [
    'e-commerce',
    'ecommerce',
    'online store',
    'online shop',
    'clothing business',
    'buy products',
    'sell online',
    'make online payments',
    'shopping cart',
    'checkout',
    'product catalog',
    'product catalogue',
    'storefront',
    'sell products',
  ];
  if (shopSignals.some((sig) => lower.includes(sig))) {
    return 'shop';
  }
  const webSignals = [
    'website',
    'web app',
    'web site',
    'landing page',
    'portfolio',
    'blog',
    'homepage',
    'site',
    'web page',
    'portal',
  ];
  if (webSignals.some((sig) => lower.includes(sig))) {
    return 'web';
  }
  return 'web';
}

export const NEGATION_PATTERN =
  /\b(do not need|don't need|no need for|not needed|without|exclude|excluding|never mind|skip|drop|no online|not want|don't want|do not want|rather than)\b/i;

export const FIVE_RULES = [
  {
    id: 'R1',
    rule: 'No quote, no confirmation',
    effect: "A confirmed item always shows the client's own words.",
  },
  {
    id: 'R2',
    rule: 'Silence is a gap, not a default',
    effect: 'An unanswered decision is listed as Missing.',
  },
  {
    id: 'R3',
    rule: 'Vague words become choices',
    effect: '"Quickly" becomes a question asking for a date.',
  },
  {
    id: 'R4',
    rule: 'Suggestions look like suggestions',
    effect: 'Proposed completion conditions are marked "needs agreement".',
  },
  {
    id: 'R5',
    rule: 'The person has the last word',
    effect: 'Every item can be edited, moved, added or removed.',
  },
];
