/**
 * BriefReady Deep Developer Discovery Engine
 *
 * Detects the real-world domain of any pasted project request and produces
 * comprehensive, developer-grade clarification questions across every area
 * engineers need before quoting, architecting, and building.
 *
 * Honesty invariant: Never assumes answers. Every unspecified decision is
 * surfaced as an explicit question with practical options so nothing is
 * silently guessed.
 */

export const QUESTION_CATEGORIES = [
  'Business & Goals',
  'Pages & Navigation',
  'Features & Flows',
  'Users & Roles',
  'Payments & Integrations',
  'Design & Content',
  'Tech & Hosting',
  'Security & SEO',
  'Timeline & Budget',
  'Acceptance',
];

const DOMAIN_RULES = [
  {
    id: 'restaurant',
    label: 'Restaurant / Food & Hospitality',
    keywords: [
      'restaurant', 'restuarant', 'cafe', 'coffee', 'bistro', 'diner', 'bakery', 'pizzeria', 'pizza',
      'bar', 'pub', 'catering', 'food delivery', 'takeaway', 'takeout', 'kitchen', 'menu',
      'chef', 'fine dining', 'fast food', 'sweet shop', 'cloud kitchen', 'biryani', 'eatery',
    ],
  },
  {
    id: 'shop',
    label: 'E-Commerce / Online Store',
    keywords: [
      'e-commerce', 'ecommerce', 'online store', 'online shop', 'clothing', 'boutique', 'storefront',
      'candles', 'retail', 'marketplace', 'sell products', 'sell online', 'shopping cart',
      'checkout', 'catalogue', 'catalog', 'product', 'merchandise', 'jewelry', 'fashion',
    ],
  },
  {
    id: 'booking_clinic',
    label: 'Clinic / Salon / Appointment Booking',
    keywords: [
      'clinic', 'hospital', 'doctor', 'dental', 'dentist', 'medical', 'health', 'patient',
      'salon', 'spa', 'gym', 'fitness', 'yoga', 'appointment', 'booking', 'therapy',
      'coaching', 'consult', 'veterinary', 'wellness',
    ],
  },
  {
    id: 'saas_app',
    label: 'SaaS / Web Application / Dashboard',
    keywords: [
      'saas', 'dashboard', 'crm', 'erp', 'analytics', 'platform', 'web app', 'software',
      'subscription', 'multi-tenant', 'workspace', 'inventory', 'billing', 'automation',
      'management system', 'tracking', 'admin panel', 'workflow', 'task', 'project management',
    ],
  },
  {
    id: 'education',
    label: 'Education / Courses / LMS',
    keywords: [
      'school', 'college', 'university', 'course', 'lms', 'tutor', 'tutoring', 'academy',
      'learning', 'student', 'teacher', 'exam', 'quiz', 'training', 'classroom', 'bootcamp',
    ],
  },
  {
    id: 'real_estate',
    label: 'Real Estate / Hotel / Property',
    keywords: [
      'real estate', 'property', 'apartment', 'rental', 'listing', 'broker', 'hotel',
      'resort', 'villa', 'homestay', 'airbnb', 'pg', 'hostel', 'builder', 'housing',
    ],
  },
  {
    id: 'event',
    label: 'Event / Conference / Community',
    keywords: [
      'event', 'fest', 'festival', 'conference', 'wedding', 'concert', 'meetup',
      'hackathon', 'summit', 'workshop', 'seminar', 'exhibition', 'club', 'ticketing',
    ],
  },
  {
    id: 'portfolio',
    label: 'Portfolio / Agency / Studio',
    keywords: [
      'portfolio', 'architecture', 'architect', 'studio', 'agency', 'photographer',
      'photography', 'designer', 'freelancer', 'showcase', 'creative', 'interior design',
    ],
  },
  {
    id: 'blog_media',
    label: 'Blog / Media / Publication',
    keywords: [
      'blog', 'magazine', 'news', 'podcast', 'newsletter', 'publication', 'editorial',
      'journal', 'article', 'media', 'forum', 'community',
    ],
  },
];

export function detectDetailedDomain(sourceText = '', projectTypeHint = 'auto') {
  const lower = String(sourceText || '').toLowerCase();

  if (projectTypeHint === 'shop') {
    const hasRestaurant = DOMAIN_RULES[0].keywords.some((kw) => lower.includes(kw));
    if (hasRestaurant) return { id: 'restaurant', label: DOMAIN_RULES[0].label };
    return { id: 'shop', label: DOMAIN_RULES[1].label };
  }

  let best = null;
  let bestScore = 0;

  for (const rule of DOMAIN_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (lower.includes(kw)) {
        // Multi-word or exact matches score higher
        score += kw.includes(' ') ? 3 : 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = rule;
    }
  }

  if (best && bestScore >= 2) {
    return { id: best.id, label: best.label };
  }
  return { id: 'web', label: 'Custom Website / Web Portal' };
}

function q(id, category, text, whyDevAsks, options, cfg = {}) {
  return {
    id,
    category,
    text,
    whyDevAsks,
    settles: cfg.settles || category,
    priority: cfg.priority ?? 5,
    important: cfg.important ?? true,
    inputType: cfg.inputType || 'multi_choice',
    options: options || [],
    linkedSlot: cfg.linkedSlot || 'features',
    answer: '',
    selectedOptions: [],
    status: 'open',
    included: true,
    source: 'developer-discovery',
  };
}

function getCoreQuestions(domainLabel, lower) {
  const hasQuickly = /\b(quickly|qucikly|quikly|asap|soon|urgent|fast|this week|tomorrow)\b/i.test(lower);
  const hasModern = /\b(modern|modren|clean|nice|professional|sleek|minimal|attractive|cool|fancy)\b/i.test(lower);

  return [
    q(
      'dq-biz-goal',
      'Business & Goals',
      'What is the business/project name, and what is the #1 goal visitors should complete?',
      'Determines hero messaging, primary call-to-action, and conversion tracking.',
      ['Get direct bookings/orders', 'Generate phone/form leads', 'Showcase brand & info', 'Sell products online', 'Manage internal operations'],
      { settles: 'Primary goal', priority: 1, inputType: 'multi_choice', linkedSlot: 'features' },
    ),
    q(
      'dq-biz-audience',
      'Business & Goals',
      'Who is your target audience, and where are they located (single city, nationwide, global)?',
      'Affects currency, date/time formats, localization, SEO keywords, and mobile priorities.',
      ['Local customers (1 location)', 'Multi-branch / Regional', 'Nationwide', 'International / Multi-currency', 'Mobile-first consumers'],
      { settles: 'Audience & region', priority: 3, inputType: 'multi_choice', linkedSlot: 'features', important: false },
    ),
    q(
      'dq-biz-lang',
      'Business & Goals',
      'Which language(s) must the website support at launch?',
      'Multi-language requires i18n architecture, translated copy, and language switcher UI.',
      ['English only', 'English + regional language', 'Multi-language (2+)', 'RTL language support needed'],
      { settles: 'Languages', priority: 6, inputType: 'single_choice', linkedSlot: 'content', important: false },
    ),
    q(
      'dq-design-style',
      'Design & Content',
      hasModern
        ? 'You mentioned a "modern" / visual look — which aesthetic direction or reference sites fit best?'
        : 'What visual style and brand assets do you already have?',
      'Subjective taste words cause the biggest rework if not pinned down before UI design.',
      ['Minimal editorial (white/clean)', 'Warm & inviting photography', 'Bold & high-contrast', 'Dark luxury theme', 'Have existing logo & brand kit', 'Need logo/color palette help'],
      { settles: 'Design & brand', priority: 5, inputType: 'multi_choice', linkedSlot: 'design', important: false },
    ),
    q(
      'dq-content-owner',
      'Design & Content',
      'Who will supply the final text copy, photos, videos, and legal policies?',
      'Content delays are the #1 reason websites miss launch dates.',
      ['Client supplies all text & photos', 'Developer sources stock photos', 'Need copywriting assistance', 'Professional photoshoot planned', 'Draft placeholders ok for v1'],
      { settles: 'Content ownership', priority: 4, inputType: 'multi_choice', linkedSlot: 'content' },
    ),
    q(
      'dq-tech-domain',
      'Tech & Hosting',
      'Do you already own a domain name and hosting, or should we set them up for you?',
      'Determines DNS access, SSL certificates, email routing, and ongoing monthly costs.',
      ['Already own domain & hosting', 'Own domain only', 'Need to buy domain + hosting', 'Prefer managed cloud (Vercel/Netlify)', 'Prefer AWS/VPS/cPanel'],
      { settles: 'Domain & hosting', priority: 6, inputType: 'single_choice', linkedSlot: 'budget_hosting' },
    ),
    q(
      'dq-tech-cms',
      'Tech & Hosting',
      'After launch, will non-technical staff need to edit text, prices, images, or listings themselves?',
      'Decides between static code, headless CMS, or a custom authenticated admin dashboard.',
      ['Yes — simple admin dashboard', 'Yes — headless CMS (Sanity/Strapi)', 'WordPress/no-code editor', 'No — developer handles updates'],
      { settles: 'CMS / editing', priority: 4, inputType: 'single_choice', linkedSlot: 'admin' },
    ),
    q(
      'dq-sec-privacy',
      'Security & SEO',
      'What security, privacy, and compliance measures are required?',
      'Guides SSL, cookie consent, rate limiting, spam protection, backups, and data handling.',
      ['Standard HTTPS + SSL', 'CAPTCHA / spam protection on forms', 'Privacy Policy & Cookie banner (GDPR)', 'Role-based access & audit logs', 'Automated daily DB backups'],
      { settles: 'Security & privacy', priority: 5, inputType: 'multi_choice', linkedSlot: 'features', important: true },
    ),
    q(
      'dq-sec-seo',
      'Security & SEO',
      'What SEO, analytics, and performance expectations matter most?',
      'Sets up semantic meta tags, sitemap, Google Business schema, Core Web Vitals, and tracking.',
      ['Local SEO + Google Business setup', 'Google Analytics (GA4) / Plausible', 'Meta Pixel / Ads conversion tracking', 'Fast mobile load (< 2.5s LCP)', 'WCAG AA accessibility compliance'],
      { settles: 'SEO & performance', priority: 6, inputType: 'multi_choice', linkedSlot: 'design', important: false },
    ),
    q(
      'dq-time-launch',
      'Timeline & Budget',
      hasQuickly
        ? 'You asked to build it "quickly" — what exact launch date do you need, and can we launch in phases?'
        : 'What is your target launch date or deadline, and is it tied to a real event?',
      'Replaces vague timing with a concrete milestone plan and MVP vs Phase-2 split.',
      ['Within 1–2 weeks (landing MVP only)', 'Within 3–4 weeks (core launch)', 'Within 6–8 weeks (full custom build)', 'Flexible — quality over speed', 'Hard event/opening date (specify)'],
      { settles: 'Deadline & phasing', priority: 1, inputType: 'single_choice', linkedSlot: 'deadline' },
    ),
    q(
      'dq-budget-range',
      'Timeline & Budget',
      'What is your approximate budget range for building AND ongoing monthly tools/hosting?',
      'Prevents architecting expensive custom backends or paid SaaS APIs that exceed budget.',
      ['Starter / low budget (lean MVP)', 'Standard custom small business', 'Mid-size full-stack platform', 'Enterprise / multi-phase', 'Ongoing monthly tools budget: minimal'],
      { settles: 'Budget range', priority: 3, inputType: 'single_choice', linkedSlot: 'budget_hosting' },
    ),
    q(
      'dq-accept-done',
      'Acceptance',
      'How will you review and accept the finished website as "done"?',
      'Prevents scope disputes at handover by agreeing on sign-off devices, revisions, and training.',
      ['Works on mobile, tablet & desktop', '2 rounds of design/content revisions', 'Test orders/forms/emails verified', 'Staff admin training included', 'Full source code & credentials handover'],
      { settles: 'Definition of done', priority: 8, inputType: 'multi_choice', linkedSlot: 'definition_of_done' },
    ),
  ];
}

function getRestaurantQuestions() {
  return [
    q(
      'rq-pages',
      'Pages & Navigation',
      'Which pages do you need on your restaurant website?',
      'Fixes exact sitemap, design screen count, navigation menu, and build estimate.',
      ['Home', 'Menu (categories & filters)', 'Table Reservations', 'Online Ordering', 'About / Chef Story', 'Gallery & Ambience', 'Catering / Private Events', 'Locations & Hours', 'Gift Cards', 'Reviews / Testimonials', 'Contact & Map'],
      { settles: 'Restaurant pages', priority: 2, linkedSlot: 'pages' },
    ),
    q(
      'rq-menu-type',
      'Features & Flows',
      'How should your food menu work and be organized?',
      'A PDF upload takes 1 hour; a filterable interactive database menu with modifiers takes days.',
      ['Interactive web menu (searchable)', 'Dietary tags (Veg/Vegan/GF/Halal/Nut-free)', 'Breakfast / Lunch / Dinner / Drinks tabs', 'Dish photos + prices + descriptions', 'Daily specials / Happy Hour toggle', 'Downloadable PDF menu too', 'Multi-branch different menus'],
      { settles: 'Menu architecture', priority: 2, linkedSlot: 'features' },
    ),
    q(
      'rq-reservations',
      'Features & Flows',
      'Do customers need online table reservations, and how should bookings be handled?',
      'Determines whether we embed a widget (OpenTable/Resy) or build custom table slot availability logic.',
      ['Yes — custom reservation system', 'Yes — embed OpenTable / Resy / SevenRooms', 'Simple booking request form (staff confirms)', 'No reservations (walk-in only)', 'Party size, date, time & seating preference', 'SMS / Email / WhatsApp confirmations', 'Deposit/no-show fee required'],
      { settles: 'Table reservations', priority: 2, linkedSlot: 'features' },
    ),
    q(
      'rq-ordering',
      'Features & Flows',
      'Do you want direct online ordering for pickup or delivery?',
      'Adds cart, modifiers, taxes, delivery radius, kitchen status workflow, and order notifications.',
      ['Yes — direct pickup ordering', 'Yes — direct in-house delivery', 'Link out to UberEats / DoorDash / Zomato / Swiggy', 'No online ordering (dine-in website only)', 'Dish customization (spice, add-ons, sides)', 'Tipping & promo/coupon codes', 'Scheduled future orders / pre-orders'],
      { settles: 'Online ordering', priority: 2, linkedSlot: 'cart_checkout' },
    ),
    q(
      'rq-qr-loyalty',
      'Features & Flows',
      'Do you need dine-in QR menu/ordering, gift cards, loyalty points, or catering inquiries?',
      'Each extra revenue flow adds distinct database tables, APIs, and admin screens.',
      ['QR code table menu (view only)', 'QR scan-to-order & pay at table', 'Digital gift cards', 'Loyalty / rewards program', 'Catering / banquet inquiry form', 'Waitlist queue management', 'None of these for v1'],
      { settles: 'Extra hospitality flows', priority: 5, linkedSlot: 'features', important: false },
    ),
    q(
      'rq-roles',
      'Users & Roles',
      'Which user roles need accounts or logins?',
      'Controls authentication, password reset, dashboards, and role-based permissions.',
      ['Guest browsing (no login needed)', 'Customer accounts (order history & saved addresses)', 'Owner / Admin (menu, prices, hours, reports)', 'Kitchen / Staff display (accept & mark orders ready)', 'Delivery driver view', 'No logins at all (info site only)'],
      { settles: 'User roles & login', priority: 3, linkedSlot: 'features' },
    ),
    q(
      'rq-payments',
      'Payments & Integrations',
      'If taking orders, deposits, or gift cards online — which payment methods do you accept?',
      'Sets gateway SDK, webhooks, refund handling, taxes/GST/VAT calculation, and PCI scope.',
      ['UPI / QR payments', 'Credit / Debit cards', 'Stripe / Razorpay / PayPal', 'Apple Pay / Google Pay', 'Cash / Pay on pickup or delivery', 'No online payments needed'],
      { settles: 'Payment methods', priority: 3, linkedSlot: 'payment' },
    ),
    q(
      'rq-delivery-rules',
      'Payments & Integrations',
      'For delivery orders, what are the delivery zones, fees, minimum order, and cancellation/refund rules?',
      'Directly governs checkout validation math and customer support policies.',
      ['Flat delivery fee', 'Distance/pin-code based fee', 'Free delivery over threshold', 'Minimum order amount', 'Real-time order tracking', 'Cancellation/refund cutoff policy', 'Not offering delivery'],
      { settles: 'Delivery & policies', priority: 4, linkedSlot: 'delivery' },
    ),
    q(
      'rq-pos-integrations',
      'Payments & Integrations',
      'Do you use an existing POS or third-party tools we must integrate with?',
      'POS sync (Toast, Square, Petpooja, Clover) changes data ownership and API complexity drastically.',
      ['Toast / Square / Clover POS', 'Petpooja / Posist / UrbanPiper', 'Google Maps & embedded directions', 'Instagram live photo feed', 'WhatsApp / SMS alerts for new orders', 'Email marketing (Mailchimp / Klaviyo)', 'No integrations needed'],
      { settles: 'POS & integrations', priority: 4, linkedSlot: 'features', important: false },
    ),
    q(
      'rq-allergen-legal',
      'Security & SEO',
      'Do you need allergen/nutrition disclaimers, FSSAI/health info, or local restaurant schema markup?',
      'Protects the business legally and helps appear in Google "restaurants near me" rich cards.',
      ['Allergen warnings on dishes', 'Calorie / nutrition info', 'Alcohol age verification notice', 'Food license / tax ID in footer', 'Google Rich Schema (Menu, Hours, Rating)'],
      { settles: 'Restaurant compliance', priority: 6, linkedSlot: 'features', important: false },
    ),
    q(
      'rq-branches',
      'Business & Goals',
      'How many restaurant locations do you have, and what are your exact opening hours / peak traffic times?',
      'Multi-location sites need location pickers; Friday/weekend spikes dictate server scaling.',
      ['Single location', '2–5 branches', '6+ branches / franchise', 'Holiday & special hours calendar', 'Heavy Friday/weekend dinner traffic'],
      { settles: 'Locations & hours', priority: 4, linkedSlot: 'features' },
    ),
  ];
}

function getShopQuestions() {
  return [
    q(
      'sq-pages',
      'Pages & Navigation',
      'Which storefront pages are needed at launch?',
      'Fixes design screen count, template hierarchy, and URL routing.',
      ['Home', 'Shop / Catalogue with filters', 'Product Detail page', 'Shopping Cart', 'Checkout', 'Account / Order History', 'Wishlist', 'FAQ / Shipping & Returns', 'About / Contact', 'Blog / Lookbook'],
      { settles: 'Storefront pages', priority: 2, linkedSlot: 'pages' },
    ),
    q(
      'sq-catalog',
      'Features & Flows',
      'How complex is your product catalogue (count, variants, inventory)?',
      'Sizes/colors/SKUs, stock deduction, and bulk CSV import shape the database schema.',
      ['Under 50 products', '50–500 products', '500+ products / bulk import', 'Size / Color / Variant SKUs', 'Real-time stock/out-of-stock tracking', 'Product search, sort & attribute filters', 'Customer reviews & ratings'],
      { settles: 'Product catalogue', priority: 2, linkedSlot: 'features' },
    ),
    q(
      'sq-cart',
      'Features & Flows',
      'How should the shopping cart, checkout, and discounts work?',
      'Defines guest vs logged-in checkout, coupon engine, abandoned cart recovery, and tax logic.',
      ['Multi-item cart', 'Guest checkout (no login forced)', 'Account-required checkout', 'Promo / discount codes', 'Tax / GST / VAT calculation', 'Invoice / PDF receipt generation'],
      { settles: 'Cart & checkout', priority: 2, linkedSlot: 'cart_checkout' },
    ),
    q(
      'sq-roles',
      'Users & Roles',
      'How should customer login and store admin roles work?',
      'Sets auth flows, password reset, social login, and staff access boundaries.',
      ['Email & password sign up', 'Phone OTP login', 'Google / Social login', 'Store Owner / Admin panel', 'Inventory / Fulfillment staff role', 'Multi-vendor seller dashboards'],
      { settles: 'Auth & roles', priority: 3, linkedSlot: 'features' },
    ),
    q(
      'sq-payments',
      'Payments & Integrations',
      'Which payment gateways and methods should customers use?',
      'Determines API integration, webhooks, failed-payment recovery, and settlement fees.',
      ['UPI', 'Credit / Debit cards', 'Razorpay / Stripe / PayPal', 'Cash on Delivery (COD)', 'Net banking / Wallets', 'Buy-Now-Pay-Later'],
      { settles: 'Payment methods', priority: 2, linkedSlot: 'payment' },
    ),
    q(
      'sq-shipping',
      'Payments & Integrations',
      'How should shipping, delivery fees, order tracking, and returns work?',
      'Shipping APIs (Shiprocket/EasyPost) and return workflows change backend scope substantially.',
      ['Flat shipping rate', 'Weight/location-based rates', 'Free shipping above order total', 'Courier API (Shiprocket/FedEx/UPS)', 'Self-service online returns/refunds', 'Returns handled manually by email/phone'],
      { settles: 'Delivery & returns', priority: 3, linkedSlot: 'delivery' },
    ),
    q(
      'sq-admin',
      'Features & Flows',
      'Who manages products, prices, stock, orders, and refunds day to day?',
      'Determines required admin CRUD tables, order export, and sales dashboard charts.',
      ['Owner adds/updates products via dashboard', 'CSV bulk upload needed', 'Sales & revenue dashboard', 'Automated order status emails/WhatsApp', 'Low-stock email alerts'],
      { settles: 'Store admin', priority: 3, linkedSlot: 'admin' },
    ),
  ];
}

function getBookingClinicQuestions() {
  return [
    q(
      'bq-pages',
      'Pages & Navigation',
      'Which pages should the booking/clinic website include?',
      'Sets sitemap and content structure.',
      ['Home', 'Services / Treatments', 'Doctors / Specialists / Team', 'Book Appointment', 'Patient / Client Portal', 'Pricing / Insurance', 'FAQ & Testimonials', 'Contact & Map'],
      { settles: 'Booking pages', priority: 2, linkedSlot: 'pages' },
    ),
    q(
      'bq-scheduling',
      'Features & Flows',
      'How should appointment scheduling and availability rules work?',
      'Handles time slots, buffer gaps, double-booking locks, rescheduling, and cancellations.',
      ['Pick specialist + date + live time slot', 'Service duration & buffer times', 'Embed Calendly / Practo / Fresha', 'Request-only form (staff confirms)', 'Online reschedule & cancel cutoff', 'Recurring appointments'],
      { settles: 'Scheduling logic', priority: 2, linkedSlot: 'features' },
    ),
    q(
      'bq-reminders',
      'Payments & Integrations',
      'Do you need automated appointment reminders, video calls, or online consultation fees?',
      'Adds calendar sync, SMS/WhatsApp reminders, Zoom/Meet links, or payment gateway.',
      ['Email confirmations & reminders', 'SMS / WhatsApp reminders', 'Google Calendar sync', 'Online tele-consultation (Zoom/Meet)', 'Advance deposit / consultation fee', 'No payment online (pay at visit)'],
      { settles: 'Reminders & payments', priority: 3, linkedSlot: 'payment' },
    ),
    q(
      'bq-roles',
      'Users & Roles',
      'Which roles need login access, and is sensitive health/client data stored?',
      'Determines authentication, privacy/HIPAA considerations, and audit logging.',
      ['No patient login (guest booking)', 'Patient/Client account + history', 'Doctor/Staff schedule view', 'Admin managing rooms/hours/staff', 'HIPAA / strict data encryption needed'],
      { settles: 'Roles & privacy', priority: 3, linkedSlot: 'admin' },
    ),
  ];
}

function getSaasQuestions() {
  return [
    q(
      'sa-pages',
      'Pages & Navigation',
      'Which marketing and in-app screens are needed for v1?',
      'Separates public marketing site from authenticated application views.',
      ['Landing / Marketing page', 'Pricing & Plans page', 'Sign up / Login / Onboarding', 'Main App Dashboard', 'Core CRUD / Workflow Workspace', 'Reports / Analytics', 'Billing & Subscription Settings', 'Admin / Super-Admin Console'],
      { settles: 'App & marketing screens', priority: 2, linkedSlot: 'pages' },
    ),
    q(
      'sa-tenancy',
      'Users & Roles',
      'Is this single-user, team-based, or multi-tenant (multiple companies/organizations)?',
      'Multi-tenancy fundamentally changes database keys, row-level isolation, and invite flows.',
      ['Individual user accounts', 'Teams with Admin/Editor/Viewer roles', 'Multi-tenant orgs (workspace per company)', 'SSO / SAML / Google Workspace login', 'Super-admin platform panel'],
      { settles: 'Multi-tenancy & RBAC', priority: 2, linkedSlot: 'admin' },
    ),
    q(
      'sa-billing',
      'Payments & Integrations',
      'What monetization model and subscription billing should be supported?',
      'Recurring webhooks, trial periods, upgrades/downgrades, and invoicing must be designed upfront.',
      ['Free / no billing in v1', 'Free trial → Monthly/Annual SaaS plans', 'Usage-based / credits billing', 'One-time payment / lifetime license', 'Stripe / Razorpay Subscriptions', 'GST/VAT tax invoices'],
      { settles: 'Billing model', priority: 2, linkedSlot: 'payment' },
    ),
    q(
      'sa-data',
      'Features & Flows',
      'What core entities, imports/exports, APIs, and notifications does the app manage?',
      'Defines the database schema, background jobs, and REST/GraphQL endpoints.',
      ['CSV / Excel import & export', 'PDF report generation', 'Email / Slack / Webhook notifications', 'Public API + API keys', 'Audit trail / activity logs', 'Real-time updates (WebSockets)'],
      { settles: 'Data & API features', priority: 3, linkedSlot: 'features' },
    ),
    q(
      'sa-scale',
      'Tech & Hosting',
      'Expected user volume in year 1 and preferred tech stack?',
      'Avoids over-engineering or under-sizing databases and queues.',
      ['< 500 users (lean monolith)', '500–10,000 users', '10,000+ concurrent users', 'React/Next.js + Node/Python + Postgres/MySQL', 'No stack preference — dev recommends'],
      { settles: 'Scale & stack', priority: 4, linkedSlot: 'budget_hosting' },
    ),
  ];
}

function getPortfolioQuestions() {
  return [
    q(
      'pf-pages',
      'Pages & Navigation',
      'Which pages should your portfolio or studio website include?',
      'Keeps layout design tightly scoped.',
      ['Home / Hero Showcase', 'Work / Case Studies grid', 'Individual Project Detail page', 'Services / Process', 'About / Team', 'Testimonials / Clients', 'Blog / Journal', 'Contact / Inquiry form'],
      { settles: 'Portfolio pages', priority: 2, linkedSlot: 'pages' },
    ),
    q(
      'pf-projects',
      'Features & Flows',
      'How many projects/case studies will you display, and what media formats are used?',
      'Heavy raw photos/videos need CDN optimization and lazy loading.',
      ['5–10 projects', '10–30+ projects with category filters', 'High-res photo galleries / lightbox', 'Embedded video / showreel', 'Downloadable PDF portfolio/resume', 'Self-service CMS to add new work'],
      { settles: 'Case study structure', priority: 3, linkedSlot: 'features' },
    ),
    q(
      'pf-leads',
      'Features & Flows',
      'How should prospective clients reach out or book a discovery call?',
      'Defines form fields, spam checks, and CRM/calendar embeds.',
      ['Simple contact form → email', 'Project inquiry wizard (budget/scope)', 'Embed Calendly / Cal.com call booking', 'Direct WhatsApp / social links'],
      { settles: 'Lead capture', priority: 4, linkedSlot: 'features' },
    ),
  ];
}

function getEventQuestions() {
  return [
    q(
      'ev-pages',
      'Pages & Navigation',
      'Which event pages are required?',
      'Defines structure for pre-event info, schedule, and registration.',
      ['Home / Event Countdown', 'Schedule / Agenda', 'Speakers / Performers', 'Workshops / Tracks', 'Tickets / Registration', 'Sponsors & Partners', 'Venue / Travel / FAQ', 'Contact'],
      { settles: 'Event pages', priority: 2, linkedSlot: 'pages' },
    ),
    q(
      'ev-reg',
      'Features & Flows',
      'How should attendee registration, tickets, and check-in work?',
      'Paid ticketing + QR check-in needs payment webhooks, capacity caps, and ticket emails.',
      ['Free RSVP registration form', 'Paid ticket tiers (Early bird/VIP/Student)', 'Per-workshop capacity limits', 'QR code ticket sent by email', 'Team / group registration', 'Embed Eventbrite / Luma / Google Form'],
      { settles: 'Registration & tickets', priority: 2, linkedSlot: 'features' },
    ),
    q(
      'ev-comms',
      'Payments & Integrations',
      'Do attendees need automated confirmations, certificates, or live event updates?',
      'Clarifies email/SMS automation and post-event admin tasks.',
      ['Confirmation email + calendar invite', 'SMS / WhatsApp event reminders', 'Downloadable certificates after event', 'Live announcements banner', 'UPI / Card gateway for paid tickets'],
      { settles: 'Event notifications', priority: 4, linkedSlot: 'payment' },
    ),
  ];
}

function getEducationQuestions() {
  return [
    q(
      'ed-pages',
      'Pages & Navigation',
      'Which pages and learning areas do you need?',
      'Scopes marketing pages vs authenticated student/instructor portals.',
      ['Home / Overview', 'Course Catalogue & Filters', 'Course Detail & Syllabus', 'Student Dashboard', 'Video / Lesson Player', 'Quizzes & Assignments', 'Instructor / Admin Panel', 'Certificates & Verification'],
      { settles: 'LMS pages', priority: 2, linkedSlot: 'pages' },
    ),
    q(
      'ed-delivery',
      'Features & Flows',
      'How are lessons delivered and progress tracked?',
      'Video DRM/hosting, live Zoom integration, and grading drive backend architecture.',
      ['Recorded video lessons (Vimeo/Mux/YouTube)', 'Live classes (Zoom/Google Meet)', 'PDF notes & downloads', 'Multiple-choice quizzes with auto-grading', 'Progress % tracking & completion certificates', 'Student discussion / Q&A'],
      { settles: 'Learning delivery', priority: 2, linkedSlot: 'features' },
    ),
    q(
      'ed-payments',
      'Payments & Integrations',
      'How do students enroll and pay for courses?',
      'Determines checkout, cohorts, coupons, and recurring memberships.',
      ['Free enrollment', 'One-time course purchase', 'Monthly/annual membership', 'Coupon codes / scholarships', 'UPI / Cards / Stripe / Razorpay'],
      { settles: 'Enrollment & billing', priority: 3, linkedSlot: 'payment' },
    ),
  ];
}

function getRealEstateQuestions() {
  return [
    q(
      're-pages',
      'Pages & Navigation',
      'Which property or hospitality pages are needed?',
      'Scopes search, map views, listing details, and booking/inquiry pages.',
      ['Home / Featured Properties', 'Search & Filter Listings', 'Map View', 'Property Detail Page', 'Book Viewing / Stay', 'Agents / Hosts Directory', 'Saved Favorites', 'Submit Property / List With Us'],
      { settles: 'Property pages', priority: 2, linkedSlot: 'pages' },
    ),
    q(
      're-filters',
      'Features & Flows',
      'What search filters, availability calendars, or inquiry flows matter most?',
      'Defines indexed database columns, date-range locking, and lead routing.',
      ['Location / neighborhood search', 'Price range & property type', 'Bedrooms / sqft / amenities', 'Live check-in/check-out availability', 'Virtual tour / 360° embed', 'EMI / mortgage calculator', 'Schedule visit / WhatsApp agent'],
      { settles: 'Search & booking', priority: 2, linkedSlot: 'features' },
    ),
  ];
}

function getBlogMediaQuestions() {
  return [
    q(
      'bm-pages',
      'Pages & Navigation',
      'Which editorial pages and sections are needed?',
      'Defines content templates and taxonomy.',
      ['Home / Featured Stories', 'Categories / Topics', 'Article Detail Page', 'Author Profiles', 'Search', 'Newsletter Signup', 'About / Editorial Policy', 'Contact'],
      { settles: 'Editorial pages', priority: 2, linkedSlot: 'pages' },
    ),
    q(
      'bm-features',
      'Features & Flows',
      'Do you need reader comments, paywalls, newsletters, or ad placements?',
      'Adds moderation, subscription auth, email ESP sync, or ad slots.',
      ['Newsletter (Substack/ConvertKit/Mailchimp)', 'Comments / moderation', 'Reading time & table of contents', 'Paid member-only articles', 'Audio / podcast player', 'RSS feed + SEO Article schema'],
      { settles: 'Reader features', priority: 3, linkedSlot: 'features' },
    ),
  ];
}

function getGenericWebQuestions() {
  return [
    q(
      'gw-pages',
      'Pages & Navigation',
      'Which exact pages do you expect on the website?',
      'Fixes the sitemap and design/development estimate.',
      ['Home', 'About Us', 'Services / Features', 'Pricing', 'Gallery / Case Studies', 'FAQ', 'Blog / Updates', 'Contact Us'],
      { settles: 'Required pages', priority: 2, linkedSlot: 'pages' },
    ),
    q(
      'gw-features',
      'Features & Flows',
      'What interactive actions must visitors be able to complete?',
      'Separates a static brochure site from a full-stack web application.',
      ['Contact / lead inquiry form', 'User accounts & login', 'Search & filtering', 'Online payments', 'Bookings / appointments', 'File uploads / downloads', 'Notifications (Email/SMS/WhatsApp)'],
      { settles: 'Interactive features', priority: 2, linkedSlot: 'features' },
    ),
    q(
      'gw-roles',
      'Users & Roles',
      'Who will use the website, and do you need separate admin or staff logins?',
      'Defines auth flow and admin screens.',
      ['Public visitors only', 'Registered customers/members', 'Site Owner / Admin panel', 'Multiple staff roles'],
      { settles: 'Roles & login', priority: 3, linkedSlot: 'admin' },
    ),
  ];
}

export function buildDeveloperQuestions(sourceText, projectTypeHint = 'auto') {
  const domain = detectDetailedDomain(sourceText, projectTypeHint);
  const lower = String(sourceText || '').toLowerCase();

  let domainQuestions = [];
  switch (domain.id) {
    case 'restaurant':
      domainQuestions = getRestaurantQuestions();
      break;
    case 'shop':
      domainQuestions = getShopQuestions();
      break;
    case 'booking_clinic':
      domainQuestions = getBookingClinicQuestions();
      break;
    case 'saas_app':
      domainQuestions = getSaasQuestions();
      break;
    case 'portfolio':
      domainQuestions = getPortfolioQuestions();
      break;
    case 'event':
      domainQuestions = getEventQuestions();
      break;
    case 'education':
      domainQuestions = getEducationQuestions();
      break;
    case 'real_estate':
      domainQuestions = getRealEstateQuestions();
      break;
    case 'blog_media':
      domainQuestions = getBlogMediaQuestions();
      break;
    default:
      domainQuestions = getGenericWebQuestions();
  }

  const coreQuestions = getCoreQuestions(domain.label, lower);

  // Deduplicate by id and order by priority then category order
  const seen = new Set();
  const combined = [...domainQuestions, ...coreQuestions]
    .filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    })
    .sort((a, b) => a.priority - b.priority);

  // Group category counts for clean progressive disclosure tabs
  const categoryOrder = QUESTION_CATEGORIES.filter((cat) =>
    combined.some((item) => item.category === cat),
  );

  return {
    domain,
    developerQuestions: combined,
    questionCategories: categoryOrder,
  };
}
