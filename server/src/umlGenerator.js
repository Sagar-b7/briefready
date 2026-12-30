/**
 * BriefReady Dynamic UML & Software Architecture Diagram Generator
 *
 * Generates 9 developer-ready UML / system diagrams dynamically derived from:
 * - detected domain (restaurant, shop, booking_clinic, saas_app, event, etc.)
 * - confirmed & answered requirements from user interactions
 * - answered developer discovery questions
 *
 * Each diagram includes:
 * - id, title, category, summary
 * - mermaid: valid Mermaid diagram code (copy-pasteable into GitHub/Notion/VS Code)
 * - model: structured JSON layout model used by BOTH the browser crisp SVG renderer
 *          AND the server-side PDFKit vector renderer for pixel-sharp exports.
 */

import { detectDetailedDomain } from './discoveryEngine.js';

export const UML_DIAGRAM_META = [
  { id: 'use_case', title: 'Use Case Diagram', short: 'Use Case', summary: 'Actors, system boundaries, and core user capabilities.' },
  { id: 'activity', title: 'Activity Diagram', short: 'Activity', summary: 'End-to-end user workflow with decisions and error paths.' },
  { id: 'sequence', title: 'Sequence Diagram', short: 'Sequence', summary: 'Runtime calls between User, UI, API, Database, and External Services.' },
  { id: 'class', title: 'Class Diagram', short: 'Class', summary: 'Domain objects, key attributes, methods, and relationships.' },
  { id: 'er', title: 'Entity-Relationship (ER) Diagram', short: 'ER Diagram', summary: 'Database tables, primary/foreign keys, and cardinalities.' },
  { id: 'state', title: 'State Machine Diagram', short: 'State', summary: 'Core lifecycle states, triggers, and transitions.' },
  { id: 'component', title: 'Component Diagram', short: 'Component', summary: 'Modular software components and interface dependencies.' },
  { id: 'deployment', title: 'Deployment Diagram', short: 'Deployment', summary: 'Production hosting nodes, CDN, storage, and secure protocols.' },
  { id: 'architecture', title: 'System Architecture Diagram', short: 'Architecture', summary: 'Layered high-level blueprint connecting UX, API, Data, and Integrations.' },
];

function collectContextSignals({ sourceText = '', items = [], developerQuestions = [], projectTypeHint = 'auto' }) {
  const domain = detectDetailedDomain(sourceText, projectTypeHint);
  const answerBlob = (developerQuestions || [])
    .filter((q) => q.answer || (q.selectedOptions && q.selectedOptions.length))
    .map((q) => `${q.settles || ''} ${q.answer || ''} ${(q.selectedOptions || []).join(' ')}`)
    .join(' ')
    .toLowerCase();
  const itemBlob = (items || [])
    .filter((i) => i.status === 'confirmed' || i.classification === 'confirmed')
    .map((i) => `${i.statement || i.requirement_description || ''} ${i.answer || ''}`)
    .join(' ')
    .toLowerCase();
  const allText = `${sourceText} ${itemBlob} ${answerBlob}`.toLowerCase();

  const hasAuth = /(log in|login|account|sign up|auth|otp|customer login|portal)/.test(allText) && !/no login|without login/.test(allText);
  const hasPayment = /(pay|payment|upi|card|stripe|razorpay|paypal|checkout|billing|deposit|ticket)/.test(allText) && !/no online payment|not need online payment/.test(allText);
  const hasAdmin = /(admin|dashboard|owner adds|cms|staff|kitchen|manage menu|manage products|super-admin)/.test(allText) || domain.id === 'saas_app' || domain.id === 'shop' || domain.id === 'restaurant';
  const hasNotifications = /(email|sms|whatsapp|reminder|alert|notification|confirmation)/.test(allText) || domain.id === 'restaurant' || domain.id === 'booking_clinic' || domain.id === 'shop' || domain.id === 'event';
  const hasReservations = /(reserv|table|book|appointment|slot|schedule|visit|check-in)/.test(allText) || domain.id === 'restaurant' || domain.id === 'booking_clinic' || domain.id === 'real_estate';
  const hasOrders = /(order|cart|checkout|delivery|pickup|takeaway|menu|product|buy|shop)/.test(allText) || domain.id === 'restaurant' || domain.id === 'shop';
  const hasSearch = /(search|filter|dietary|category|sort|map)/.test(allText) || domain.id === 'shop' || domain.id === 'real_estate' || domain.id === 'restaurant';
  const hasReviews = /(review|rating|testimonial|comment)/.test(allText);

  return {
    domain,
    hasAuth,
    hasPayment,
    hasAdmin,
    hasNotifications,
    hasReservations,
    hasOrders,
    hasSearch,
    hasReviews,
    confirmedStatements: (items || [])
      .filter((i) => i.status === 'confirmed' || i.classification === 'confirmed')
      .map((i) => String(i.statement || i.requirement_description || '').trim())
      .filter(Boolean)
      .slice(0, 12),
    answeredCount: (developerQuestions || []).filter(
      (q) => (q.answer && q.answer.trim()) || (q.selectedOptions && q.selectedOptions.length > 0),
    ).length,
  };
}

function getDomainSpec(sig) {
  const { domain, hasPayment, hasReservations, hasOrders, hasAuth, hasAdmin, hasNotifications, hasSearch } = sig;

  if (domain.id === 'restaurant') {
    return {
      systemName: 'Restaurant Web Platform',
      primaryActor: 'Diner / Customer',
      secondaryActor: 'Restaurant Owner / Staff',
      externalActors: [
        ...(hasPayment ? ['Payment Gateway'] : []),
        ...(hasNotifications ? ['Email / SMS / WhatsApp'] : []),
        'Google Maps',
      ],
      useCases: [
        'Browse Home & Restaurant Info',
        'Explore Interactive Menu & Dietary Filters',
        ...(hasReservations ? ['Reserve a Table (Date/Time/Party)'] : []),
        ...(hasOrders ? ['Add Dishes to Cart & Customize'] : []),
        ...(hasOrders ? ['Place Pickup / Delivery Order'] : []),
        ...(hasPayment ? ['Pay Online (UPI / Cards)'] : []),
        ...(hasAuth ? ['Sign Up / View Order History'] : []),
        'Submit Catering / Contact Inquiry',
        ...(hasAdmin ? ['Manage Menu, Prices & Specials'] : []),
        ...(hasAdmin && hasReservations ? ['Approve / Seat Reservations'] : []),
        ...(hasAdmin && hasOrders ? ['Accept & Update Kitchen Order Status'] : []),
      ],
      activitySteps: [
        { id: 'A1', label: 'Open Website & Choose Goal', kind: 'start' },
        { id: 'A2', label: 'Browse Menu & Dietary Filters', kind: 'action' },
        { id: 'A3', label: 'Reserve Table or Order Food?', kind: 'decision', yes: 'Place Order', no: 'Reserve Table' },
        { id: 'A4', label: 'Validate Slot / Cart Items', kind: 'action' },
        { id: 'A5', label: hasPayment ? 'Process Online Payment' : 'Confirm Details & Contact', kind: 'action' },
        { id: 'A6', label: 'Booking / Payment Valid?', kind: 'decision', yes: 'Save Record', no: 'Retry / Show Error' },
        { id: 'A7', label: 'Notify Staff & Customer', kind: 'action' },
        { id: 'A8', label: 'Fulfill Dine-In / Order', kind: 'end' },
      ],
      sequence: {
        participants: [
          'Customer',
          'Web UI',
          'API Server',
          'Database',
          ...(hasPayment ? ['Payment Gateway'] : ['Notification Svc']),
        ],
        messages: [
          { from: 0, to: 1, label: 'Opens menu & picks dish/table' },
          { from: 1, to: 2, label: 'GET /api/menu?dietary=veg' },
          { from: 2, to: 3, label: 'Query active menu items & prices' },
          { from: 3, to: 2, label: 'Return menu + availability' },
          { from: 2, to: 1, label: '200 OK JSON menu' },
          { from: 0, to: 1, label: hasOrders ? 'Submits order + address' : 'Submits table reservation' },
          { from: 1, to: 2, label: hasOrders ? 'POST /api/orders' : 'POST /api/reservations' },
          { from: 2, to: 3, label: 'Save record (status: pending)' },
          ...(hasPayment
            ? [
                { from: 2, to: 4, label: 'Create payment intent' },
                { from: 4, to: 2, label: 'Webhook: payment succeeded' },
              ]
            : [
                { from: 2, to: 4, label: 'Send confirmation email/SMS' },
                { from: 4, to: 2, label: 'Delivery queued' },
              ]),
          { from: 2, to: 3, label: 'Update status -> confirmed' },
          { from: 2, to: 1, label: '201 Created + confirmation ID' },
          { from: 1, to: 0, label: 'Show confirmation & receipt' },
        ],
      },
      classes: [
        { name: 'User', attrs: ['id: UUID', 'name: String', 'email: String', 'phone: String', 'role: Role'], methods: ['login()', 'updateProfile()'] },
        { name: 'MenuItem', attrs: ['id: UUID', 'categoryId: UUID', 'name: String', 'price: Decimal', 'dietaryTags: String[]', 'available: Boolean'], methods: ['toggleStock()', 'updatePrice()'] },
        { name: 'Order', attrs: ['id: UUID', 'userId: UUID?', 'type: Pickup|Delivery', 'subtotal: Decimal', 'deliveryFee: Decimal', 'status: OrderStatus'], methods: ['calculateTotal()', 'transitionStatus()'] },
        { name: 'OrderItem', attrs: ['id: UUID', 'orderId: UUID', 'menuItemId: UUID', 'qty: Int', 'modifiers: JSON'], methods: ['lineTotal()'] },
        { name: 'Reservation', attrs: ['id: UUID', 'guestName: String', 'partySize: Int', 'slotTime: DateTime', 'status: ResStatus'], methods: ['confirm()', 'cancel()'] },
        { name: 'Payment', attrs: ['id: UUID', 'orderId: UUID', 'provider: String', 'amount: Decimal', 'status: PayStatus'], methods: ['capture()', 'refund()'] },
      ],
      classRelations: [
        { from: 'User', to: 'Order', label: '1..* places' },
        { from: 'Order', to: 'OrderItem', label: '1..* contains' },
        { from: 'MenuItem', to: 'OrderItem', label: '1..* referenced by' },
        { from: 'Order', to: 'Payment', label: '1..1 paid via' },
        { from: 'User', to: 'Reservation', label: '0..* books' },
      ],
      entities: [
        { name: 'users', cols: ['PK id', 'email UNIQUE', 'password_hash', 'role', 'phone'] },
        { name: 'menu_categories', cols: ['PK id', 'name', 'sort_order', 'active'] },
        { name: 'menu_items', cols: ['PK id', 'FK category_id', 'name', 'price', 'dietary_tags', 'is_available'] },
        { name: 'orders', cols: ['PK id', 'FK user_id', 'order_type', 'total_amount', 'status', 'created_at'] },
        { name: 'order_items', cols: ['PK id', 'FK order_id', 'FK menu_item_id', 'qty', 'modifiers_json'] },
        { name: 'reservations', cols: ['PK id', 'FK user_id', 'guest_name', 'party_size', 'slot_time', 'status'] },
        ...(hasPayment ? [{ name: 'payments', cols: ['PK id', 'FK order_id', 'provider_ref', 'amount', 'status'] }] : []),
      ],
      erRelations: [
        { from: 'menu_categories', to: 'menu_items', card: '1 : N' },
        { from: 'users', to: 'orders', card: '1 : N' },
        { from: 'orders', to: 'order_items', card: '1 : N' },
        { from: 'menu_items', to: 'order_items', card: '1 : N' },
        { from: 'users', to: 'reservations', card: '1 : N' },
        ...(hasPayment ? [{ from: 'orders', to: 'payments', card: '1 : 1' }] : []),
      ],
      states: {
        entity: 'Order / Reservation Lifecycle',
        nodes: [
          { id: 'S0', label: 'Draft / Cart', x: 0 },
          { id: 'S1', label: 'Pending', x: 1 },
          { id: 'S2', label: 'Confirmed', x: 2 },
          { id: 'S3', label: 'Preparing / Seated', x: 3 },
          { id: 'S4', label: 'Completed', x: 4 },
          { id: 'S5', label: 'Cancelled / Refunded', x: 2, branch: true },
        ],
        edges: [
          { from: 'S0', to: 'S1', label: 'Submit' },
          { from: 'S1', to: 'S2', label: hasPayment ? 'Payment OK' : 'Staff Approve' },
          { from: 'S2', to: 'S3', label: 'Accept / Check-in' },
          { from: 'S3', to: 'S4', label: 'Delivered / Closed' },
          { from: 'S1', to: 'S5', label: 'Timeout / Cancel' },
          { from: 'S2', to: 'S5', label: 'Cancel Request' },
        ],
      },
      extraComponent: hasOrders ? 'Menu & Order Service' : 'Reservation Service',
      extraIntegration: hasPayment ? 'Stripe / Razorpay + Maps' : 'Email / SMS + Maps',
    };
  }

  if (domain.id === 'shop') {
    return {
      systemName: 'E-Commerce Storefront',
      primaryActor: 'Shopper',
      secondaryActor: 'Store Owner / Admin',
      externalActors: ['Payment Gateway', 'Shipping / Courier API', 'Email / WhatsApp'],
      useCases: [
        'Browse Catalogue & Categories',
        ...(hasSearch ? ['Search & Filter Products'] : []),
        'View Product Details & Variants',
        'Add Items to Shopping Cart',
        ...(hasAuth ? ['Register / Login / Order History'] : []),
        'Apply Promo Code & Checkout',
        ...(hasPayment ? ['Pay Online (UPI / Cards)'] : []),
        'Track Order Status',
        ...(hasAdmin ? ['Manage Products, Stock & Prices'] : []),
        ...(hasAdmin ? ['Fulfill Orders & Process Refunds'] : []),
      ],
      activitySteps: [
        { id: 'A1', label: 'Visit Storefront', kind: 'start' },
        { id: 'A2', label: 'Search & Filter Catalogue', kind: 'action' },
        { id: 'A3', label: 'Select Variant & Add to Cart', kind: 'action' },
        { id: 'A4', label: 'Cart Ready to Checkout?', kind: 'decision', yes: 'Checkout', no: 'Keep Shopping' },
        { id: 'A5', label: 'Enter Address & Delivery Option', kind: 'action' },
        { id: 'A6', label: 'Payment Succeeded?', kind: 'decision', yes: 'Confirm Order', no: 'Retry Payment' },
        { id: 'A7', label: 'Deduct Stock & Send Invoice', kind: 'action' },
        { id: 'A8', label: 'Ship & Mark Delivered', kind: 'end' },
      ],
      sequence: {
        participants: ['Shopper', 'Web UI', 'Store API', 'Database', 'Payment Gateway'],
        messages: [
          { from: 0, to: 1, label: 'Opens product & clicks Add to Cart' },
          { from: 1, to: 2, label: 'POST /api/cart/items' },
          { from: 2, to: 3, label: 'Verify SKU stock & reserve' },
          { from: 3, to: 2, label: 'Stock available' },
          { from: 0, to: 1, label: 'Proceeds to Checkout' },
          { from: 1, to: 2, label: 'POST /api/checkout' },
          { from: 2, to: 4, label: 'Create payment order' },
          { from: 4, to: 2, label: 'Webhook: paid' },
          { from: 2, to: 3, label: 'Commit order + decrement inventory' },
          { from: 2, to: 1, label: '201 Confirmed + receipt PDF' },
          { from: 1, to: 0, label: 'Display Order Confirmation' },
        ],
      },
      classes: [
        { name: 'Customer', attrs: ['id: UUID', 'email: String', 'name: String', 'addresses: Address[]'], methods: ['register()', 'login()'] },
        { name: 'Product', attrs: ['id: UUID', 'sku: String', 'title: String', 'price: Decimal', 'stockQty: Int'], methods: ['isInStock()', 'adjustStock()'] },
        { name: 'Cart', attrs: ['id: UUID', 'customerId: UUID?', 'couponCode: String?'], methods: ['addItem()', 'subtotal()'] },
        { name: 'Order', attrs: ['id: UUID', 'orderNo: String', 'total: Decimal', 'shippingFee: Decimal', 'status: Status'], methods: ['markPaid()', 'ship()'] },
        { name: 'Payment', attrs: ['id: UUID', 'orderId: UUID', 'method: String', 'txRef: String', 'status: PayStatus'], methods: ['verify()', 'refund()'] },
        { name: 'Shipment', attrs: ['id: UUID', 'orderId: UUID', 'trackingNo: String', 'carrier: String'], methods: ['updateTracking()'] },
      ],
      classRelations: [
        { from: 'Customer', to: 'Cart', label: '1..1 owns' },
        { from: 'Customer', to: 'Order', label: '1..* places' },
        { from: 'Product', to: 'Cart', label: '*..* added in' },
        { from: 'Order', to: 'Payment', label: '1..1 paid via' },
        { from: 'Order', to: 'Shipment', label: '1..1 fulfilled by' },
      ],
      entities: [
        { name: 'users', cols: ['PK id', 'email UNIQUE', 'password_hash', 'role', 'created_at'] },
        { name: 'products', cols: ['PK id', 'sku UNIQUE', 'title', 'price', 'stock_qty', 'category'] },
        { name: 'carts', cols: ['PK id', 'FK user_id', 'coupon_code', 'updated_at'] },
        { name: 'orders', cols: ['PK id', 'FK user_id', 'order_no', 'total', 'shipping_fee', 'status'] },
        { name: 'order_items', cols: ['PK id', 'FK order_id', 'FK product_id', 'qty', 'unit_price'] },
        { name: 'payments', cols: ['PK id', 'FK order_id', 'provider_ref', 'amount', 'status'] },
        { name: 'shipments', cols: ['PK id', 'FK order_id', 'carrier', 'tracking_no', 'status'] },
      ],
      erRelations: [
        { from: 'users', to: 'carts', card: '1 : 1' },
        { from: 'users', to: 'orders', card: '1 : N' },
        { from: 'orders', to: 'order_items', card: '1 : N' },
        { from: 'products', to: 'order_items', card: '1 : N' },
        { from: 'orders', to: 'payments', card: '1 : 1' },
        { from: 'orders', to: 'shipments', card: '1 : 1' },
      ],
      states: {
        entity: 'Order Fulfillment Lifecycle',
        nodes: [
          { id: 'S0', label: 'Cart', x: 0 },
          { id: 'S1', label: 'Pending Pay', x: 1 },
          { id: 'S2', label: 'Paid', x: 2 },
          { id: 'S3', label: 'Shipped', x: 3 },
          { id: 'S4', label: 'Delivered', x: 4 },
          { id: 'S5', label: 'Failed / Cancelled', x: 2, branch: true },
        ],
        edges: [
          { from: 'S0', to: 'S1', label: 'Checkout' },
          { from: 'S1', to: 'S2', label: 'Webhook Paid' },
          { from: 'S2', to: 'S3', label: 'Dispatch' },
          { from: 'S3', to: 'S4', label: 'POD Confirmed' },
          { from: 'S1', to: 'S5', label: 'Payment Failed' },
          { from: 'S2', to: 'S5', label: 'Refund / Cancel' },
        ],
      },
      extraComponent: 'Catalog, Cart & Order Service',
      extraIntegration: 'Stripe / Razorpay + Courier API',
    };
  }

  // Generic / adaptable template for clinic, saas, event, education, real_estate, portfolio, blog, web
  const domainTitles = {
    booking_clinic: { sys: 'Booking & Clinic Platform', actor: 'Patient / Client', staff: 'Staff / Practitioner', core: 'Appointment' },
    saas_app: { sys: 'SaaS Application', actor: 'Workspace User', staff: 'Org Admin', core: 'WorkspaceItem' },
    education: { sys: 'Learning Platform (LMS)', actor: 'Student', staff: 'Instructor / Admin', core: 'Enrollment' },
    real_estate: { sys: 'Property Listing Platform', actor: 'Buyer / Guest', staff: 'Agent / Host', core: 'Listing' },
    event: { sys: 'Event Management Portal', actor: 'Attendee', staff: 'Organizer', core: 'Registration' },
    portfolio: { sys: 'Portfolio & Studio Website', actor: 'Visitor / Lead', staff: 'Studio Owner', core: 'Inquiry' },
    blog_media: { sys: 'Editorial & Media Platform', actor: 'Reader', staff: 'Editor / Author', core: 'Article' },
    web: { sys: 'Custom Web Application', actor: 'Visitor / Customer', staff: 'Site Admin', core: 'RequestRecord' },
  };
  const d = domainTitles[domain.id] || domainTitles.web;

  return {
    systemName: d.sys,
    primaryActor: d.actor,
    secondaryActor: d.staff,
    externalActors: [
      ...(hasPayment ? ['Payment Gateway'] : []),
      'Email / Notification Service',
      'Analytics / SEO',
    ],
    useCases: [
      'Browse Landing & Public Pages',
      ...(hasSearch ? ['Search & Filter Content'] : []),
      ...(hasAuth ? ['Sign Up / Log In / Manage Account'] : []),
      hasReservations ? `Create ${d.core} & Pick Time Slot` : `Submit Primary ${d.core}`,
      ...(hasPayment ? ['Complete Online Payment'] : []),
      ...(hasNotifications ? ['Receive Confirmation Notification'] : []),
      'Send Contact / Support Inquiry',
      ...(hasAdmin ? [`Manage ${d.core}s & Site Content`] : []),
      ...(hasAdmin ? ['View Activity Reports & Settings'] : []),
    ],
    activitySteps: [
      { id: 'A1', label: `Open ${d.sys}`, kind: 'start' },
      { id: 'A2', label: 'Explore Pages & Options', kind: 'action' },
      { id: 'A3', label: hasAuth ? 'Account Required?' : 'Start Primary Action', kind: 'decision', yes: 'Sign In', no: 'Continue' },
      { id: 'A4', label: `Fill ${d.core} Details`, kind: 'action' },
      { id: 'A5', label: 'Input Valid?', kind: 'decision', yes: 'Process', no: 'Fix Errors' },
      { id: 'A6', label: hasPayment ? 'Verify Payment Gateway' : 'Persist to Database', kind: 'action' },
      { id: 'A7', label: 'Send Confirmation Email', kind: 'action' },
      { id: 'A8', label: 'Complete & Show Summary', kind: 'end' },
    ],
    sequence: {
      participants: [d.actor, 'Web UI', 'API Server', 'Database', hasPayment ? 'Payment API' : 'Email Service'],
      messages: [
        { from: 0, to: 1, label: 'Navigates & opens form' },
        { from: 1, to: 2, label: `GET /api/${d.core.toLowerCase()}s` },
        { from: 2, to: 3, label: 'Fetch public options & slots' },
        { from: 3, to: 2, label: 'Return records' },
        { from: 0, to: 1, label: `Submits ${d.core}` },
        { from: 1, to: 2, label: `POST /api/${d.core.toLowerCase()}s` },
        { from: 2, to: 3, label: 'Validate & insert record' },
        { from: 2, to: 4, label: hasPayment ? 'Charge payment' : 'Send confirmation email' },
        { from: 4, to: 2, label: hasPayment ? 'Payment confirmed' : 'Message queued' },
        { from: 2, to: 1, label: '201 Created + reference ID' },
        { from: 1, to: 0, label: 'Show success confirmation' },
      ],
    },
    classes: [
      { name: 'User', attrs: ['id: UUID', 'name: String', 'email: String', 'role: Role'], methods: ['authenticate()', 'updateProfile()'] },
      { name: d.core, attrs: ['id: UUID', 'ownerId: UUID?', 'title: String', 'status: Status', 'metadata: JSON'], methods: ['validate()', 'transition()'] },
      { name: 'ContentBlock', attrs: ['id: UUID', 'slug: String', 'body: Text', 'publishedAt: DateTime'], methods: ['publish()', 'archive()'] },
      { name: 'Notification', attrs: ['id: UUID', 'recipient: String', 'channel: Email|SMS', 'sentAt: DateTime'], methods: ['dispatch()'] },
      ...(hasPayment ? [{ name: 'Payment', attrs: ['id: UUID', 'refId: UUID', 'amount: Decimal', 'status: PayStatus'], methods: ['capture()', 'refund()'] }] : []),
    ],
    classRelations: [
      { from: 'User', to: d.core, label: '1..* manages' },
      { from: d.core, to: 'Notification', label: '1..* triggers' },
      { from: 'User', to: 'ContentBlock', label: '1..* edits' },
      ...(hasPayment ? [{ from: d.core, to: 'Payment', label: '1..1 billed via' }] : []),
    ],
    entities: [
      { name: 'users', cols: ['PK id', 'email UNIQUE', 'password_hash', 'role', 'created_at'] },
      { name: `${d.core.toLowerCase()}s`, cols: ['PK id', 'FK user_id', 'title', 'status', 'details_json', 'created_at'] },
      { name: 'content_blocks', cols: ['PK id', 'slug UNIQUE', 'title', 'body', 'is_published'] },
      { name: 'notifications', cols: ['PK id', 'FK user_id', 'channel', 'status', 'sent_at'] },
      ...(hasPayment ? [{ name: 'payments', cols: ['PK id', `FK ${d.core.toLowerCase()}_id`, 'provider_ref', 'amount', 'status'] }] : []),
    ],
    erRelations: [
      { from: 'users', to: `${d.core.toLowerCase()}s`, card: '1 : N' },
      { from: 'users', to: 'notifications', card: '1 : N' },
      ...(hasPayment ? [{ from: `${d.core.toLowerCase()}s`, to: 'payments', card: '1 : 1' }] : []),
    ],
    states: {
      entity: `${d.core} Lifecycle`,
      nodes: [
        { id: 'S0', label: 'Draft', x: 0 },
        { id: 'S1', label: 'Submitted', x: 1 },
        { id: 'S2', label: 'Active / Confirmed', x: 2 },
        { id: 'S3', label: 'In Review', x: 3 },
        { id: 'S4', label: 'Completed', x: 4 },
        { id: 'S5', label: 'Cancelled', x: 2, branch: true },
      ],
      edges: [
        { from: 'S0', to: 'S1', label: 'Submit' },
        { from: 'S1', to: 'S2', label: 'Approve' },
        { from: 'S2', to: 'S3', label: 'Process' },
        { from: 'S3', to: 'S4', label: 'Finish' },
        { from: 'S1', to: 'S5', label: 'Reject' },
        { from: 'S2', to: 'S5', label: 'Cancel' },
      ],
    },
    extraComponent: `${d.core} Domain Service`,
    extraIntegration: hasPayment ? 'Payment + Email APIs' : 'Email / Analytics APIs',
  };
}

function buildMermaidUseCase(spec) {
  const lines = ['flowchart LR'];
  lines.push(`  User(["${spec.primaryActor}"])`);
  lines.push(`  Admin(["${spec.secondaryActor}"])`);
  lines.push(`  subgraph SYS["${spec.systemName}"]`);
  spec.useCases.forEach((uc, idx) => {
    lines.push(`    UC${idx + 1}(["${uc}"])`);
  });
  lines.push('  end');
  spec.useCases.forEach((uc, idx) => {
    const isAdminUc = /manage|approve|accept|view activity|fulfill/i.test(uc);
    if (isAdminUc) lines.push(`  Admin --> UC${idx + 1}`);
    else lines.push(`  User --> UC${idx + 1}`);
  });
  spec.externalActors.forEach((ext, idx) => {
    lines.push(`  EXT${idx + 1}["${ext}"]`);
    lines.push(`  UC${Math.min(idx + 3, spec.useCases.length)} -.-> EXT${idx + 1}`);
  });
  return lines.join('\n');
}

function buildMermaidActivity(spec) {
  const lines = ['flowchart TD'];
  spec.activitySteps.forEach((s, idx) => {
    if (s.kind === 'start') lines.push(`  ${s.id}(["${s.label}"])`);
    else if (s.kind === 'end') lines.push(`  ${s.id}(["${s.label}"])`);
    else if (s.kind === 'decision') lines.push(`  ${s.id}{"${s.label}"}`);
    else lines.push(`  ${s.id}["${s.label}"]`);
    if (idx > 0) {
      const prev = spec.activitySteps[idx - 1];
      if (prev.kind === 'decision') {
        lines.push(`  ${prev.id} -->|"${prev.yes || 'Yes'}"| ${s.id}`);
      } else {
        lines.push(`  ${prev.id} --> ${s.id}`);
      }
    }
    if (s.kind === 'decision') {
      lines.push(`  ${s.id}_ALT["${s.no || 'Alternative'}"]`);
      lines.push(`  ${s.id} -.->|"No"| ${s.id}_ALT`);
    }
  });
  return lines.join('\n');
}

function buildMermaidSequence(spec) {
  const lines = ['sequenceDiagram', '  autonumber'];
  const pIds = spec.sequence.participants.map((p, idx) => {
    const id = `P${idx}`;
    lines.push(`  participant ${id} as ${p}`);
    return id;
  });
  spec.sequence.messages.forEach((m) => {
    lines.push(`  ${pIds[m.from]}->>${pIds[m.to]}: ${m.label}`);
  });
  return lines.join('\n');
}

function buildMermaidClass(spec) {
  const lines = ['classDiagram'];
  spec.classes.forEach((c) => {
    lines.push(`  class ${c.name} {`);
    c.attrs.forEach((a) => lines.push(`    +${a}`));
    c.methods.forEach((m) => lines.push(`    +${m}`));
    lines.push('  }');
  });
  spec.classRelations.forEach((r) => {
    lines.push(`  ${r.from} --> ${r.to} : "${r.label}"`);
  });
  return lines.join('\n');
}

function buildMermaidEr(spec) {
  const lines = ['erDiagram'];
  spec.entities.forEach((e) => {
    lines.push(`  ${e.name} {`);
    e.cols.forEach((c) => {
      const parts = c.split(' ');
      if (parts[0] === 'PK' || parts[0] === 'FK') {
        lines.push(`    string ${parts[1] || parts[0]} ${parts[0]}`);
      } else {
        lines.push(`    string ${parts[0]}`);
      }
    });
    lines.push('  }');
  });
  spec.erRelations.forEach((r) => {
    const sym = r.card.includes('1 : 1') ? '||--||' : '||--o{';
    lines.push(`  ${r.from} ${sym} ${r.to} : "${r.card}"`);
  });
  return lines.join('\n');
}

function buildMermaidState(spec) {
  const lines = ['stateDiagram-v2', `  [*] --> ${spec.states.nodes[0].id}`];
  spec.states.nodes.forEach((n) => {
    lines.push(`  ${n.id} : ${n.label}`);
  });
  spec.states.edges.forEach((e) => {
    lines.push(`  ${e.from} --> ${e.to} : ${e.label}`);
  });
  const endNode = spec.states.nodes.find((n) => /completed|delivered/i.test(n.label));
  if (endNode) lines.push(`  ${endNode.id} --> [*]`);
  return lines.join('\n');
}

function buildMermaidComponent(spec) {
  return [
    'flowchart TB',
    `  subgraph UI["Frontend Web Client (React / Responsive)"]`,
    `    Public["Public Pages & Forms"]`,
    `    AdminUI["Admin / Staff Dashboard"]`,
    `  end`,
    `  subgraph API["Backend API Layer (REST / JSON)"]`,
    `    Auth["Auth & RBAC Middleware"]`,
    `    Domain["${spec.extraComponent}"]`,
    `    Notify["Notification & Export Engine"]`,
    `  end`,
    `  subgraph Data["Persistence & External"]`,
    `    DB[("Relational Database")]`,
    `    Ext["${spec.extraIntegration}"]`,
    `  end`,
    `  Public --> Auth`,
    `  AdminUI --> Auth`,
    `  Auth --> Domain`,
    `  Domain --> DB`,
    `  Domain --> Notify`,
    `  Notify --> Ext`,
  ].join('\n');
}

function buildMermaidDeployment(spec) {
  return [
    'flowchart LR',
    `  Client["User Devices<br/>(Mobile & Desktop Browsers)"]`,
    `  CDN["CDN & Edge TLS<br/>(HTTPS / Caching)"]`,
    `  Web["Web & API Server<br/>(Node.js / Containers)"]`,
    `  DB[("Managed SQL DB<br/>(Automated Backups)")]`,
    `  Obj[("Object Storage<br/>(Images / PDFs)")]`,
    `  Third["External APIs<br/>(${spec.extraIntegration})"]`,
    `  Client -->|"HTTPS 443"| CDN`,
    `  CDN -->|"Proxied API"| Web`,
    `  Web -->|"TLS SQL"| DB`,
    `  Web -->|"Signed URLs"| Obj`,
    `  Web -->|"REST / Webhooks"| Third`,
  ].join('\n');
}

function buildMermaidArchitecture(spec) {
  return [
    'flowchart TB',
    `  L1["Presentation Layer: Responsive Web UI, Accessibility & SEO"]`,
    `  L2["Security & Edge Layer: HTTPS, Rate Limiting, JWT/Session Auth, Validation"]`,
    `  L3["Application Layer: ${spec.extraComponent}, Workflows & Rules"]`,
    `  L4["Data Layer: Normalized SQL Schema, Audit Logs & Media Storage"]`,
    `  L5["Integrations Layer: ${spec.extraIntegration}"]`,
    `  L1 --> L2 --> L3 --> L4`,
    `  L3 --> L5`,
  ].join('\n');
}

/**
 * Generates all 9 UML & architecture diagrams tailored to the user's request & answers.
 */
export function generateUmlDiagrams({ sourceText = '', items = [], developerQuestions = [], projectTypeHint = 'auto' }) {
  const sig = collectContextSignals({ sourceText, items, developerQuestions, projectTypeHint });
  const spec = getDomainSpec(sig);

  const componentModel = {
    groups: [
      { title: 'Frontend Client', nodes: ['Public Pages & Forms', 'Admin / Staff Dashboard'] },
      { title: 'Backend API', nodes: ['Auth & RBAC', spec.extraComponent, 'Notification Engine'] },
      { title: 'Data & External', nodes: ['SQL Database', spec.extraIntegration] },
    ],
  };

  const deploymentModel = {
    nodes: [
      { title: 'Client Devices', sub: 'Mobile & Desktop' },
      { title: 'CDN & Edge TLS', sub: 'HTTPS 443' },
      { title: 'App / API Host', sub: 'Node.js / Cloud' },
      { title: 'Managed SQL DB', sub: 'Daily Backups' },
      { title: 'External Services', sub: spec.extraIntegration },
    ],
  };

  const archModel = {
    layers: [
      { label: 'Presentation', detail: 'Responsive UI · Mobile-first · SEO · Accessibility' },
      { label: 'Edge & Security', detail: 'HTTPS/TLS · Auth & RBAC · Rate Limiting · Input Validation' },
      { label: 'Domain Logic', detail: `${spec.extraComponent} · State Transitions · Workflows` },
      { label: 'Data & Storage', detail: `SQL (${spec.entities.map((e) => e.name).slice(0, 4).join(', ')}) · Object Storage` },
      { label: 'Integrations', detail: spec.extraIntegration },
    ],
  };

  const diagrams = [
    {
      ...UML_DIAGRAM_META[0],
      mermaid: buildMermaidUseCase(spec),
      model: {
        kind: 'use_case',
        systemName: spec.systemName,
        primaryActor: spec.primaryActor,
        secondaryActor: spec.secondaryActor,
        externalActors: spec.externalActors,
        useCases: spec.useCases,
      },
    },
    {
      ...UML_DIAGRAM_META[1],
      mermaid: buildMermaidActivity(spec),
      model: {
        kind: 'activity',
        steps: spec.activitySteps,
      },
    },
    {
      ...UML_DIAGRAM_META[2],
      mermaid: buildMermaidSequence(spec),
      model: {
        kind: 'sequence',
        ...spec.sequence,
      },
    },
    {
      ...UML_DIAGRAM_META[3],
      mermaid: buildMermaidClass(spec),
      model: {
        kind: 'class',
        classes: spec.classes,
        relations: spec.classRelations,
      },
    },
    {
      ...UML_DIAGRAM_META[4],
      mermaid: buildMermaidEr(spec),
      model: {
        kind: 'er',
        entities: spec.entities,
        relations: spec.erRelations,
      },
    },
    {
      ...UML_DIAGRAM_META[5],
      mermaid: buildMermaidState(spec),
      model: {
        kind: 'state',
        ...spec.states,
      },
    },
    {
      ...UML_DIAGRAM_META[6],
      mermaid: buildMermaidComponent(spec),
      model: {
        kind: 'component',
        ...componentModel,
      },
    },
    {
      ...UML_DIAGRAM_META[7],
      mermaid: buildMermaidDeployment(spec),
      model: {
        kind: 'deployment',
        ...deploymentModel,
      },
    },
    {
      ...UML_DIAGRAM_META[8],
      mermaid: buildMermaidArchitecture(spec),
      model: {
        kind: 'architecture',
        ...archModel,
      },
    },
  ];

  return {
    domain: sig.domain,
    systemName: spec.systemName,
    answeredQuestionsUsed: sig.answeredCount,
    diagrams,
  };
}
