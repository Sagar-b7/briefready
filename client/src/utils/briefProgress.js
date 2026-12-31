// Only describe cues we can identify in the browser. A topic match is not
// a confirmed requirement, and the full analysis may not have started yet.
const projects = [
  [/\b(restaurants?|caf[eé]s?|bakery|bakeries|food delivery)\b/i, 'restaurant project'],
  [/\b(e-?commerce|online (store|shop)|shopping cart|clothing (store|shop))\b/i, 'online store'],
  [/\b(clinics?|hospitals?|dental|medical)\b/i, 'healthcare project'],
  [/\b(schools?|colleges?|courses?|e-learning|learning platform)\b/i, 'education project'],
  [/\b(portfolio|résumé|resume site)\b/i, 'portfolio'],
  [/\b(logistics|shipment|fleet tracking)\b/i, 'logistics project'],
  [/\b(hotels?|resorts?)\b/i, 'hotel project'],
  [/\b(dashboard|admin panel)\b/i, 'dashboard'],
  [/\b(mobile app|android app|ios app)\b/i, 'mobile app'],
  [/\b(web ?site|landing page)\b/i, 'website'],
];

const cues = [
  [/\b(modern|clean|minimalist|professional|beautiful|sleek)\b/i,
    word => `Design question: What would “${word}” look like to you?`],
  [/\b(quickly|soon|asap|urgent|urgently)\b/i,
    word => `Timing question: What launch date do you mean by “${word}”?`],
  [/\b(log ?in|sign ?in|accounts?|roles?)\b/i,
    () => 'Access question: What can someone do without signing in?'],
  [/\b(payments?|checkout|upi|credit cards?)\b/i,
    () => 'Payment question: How should customers pay?'],
  [/\b(bookings?|reservations?|appointments?)\b/i,
    () => 'Booking question: Who confirms each request?'],
  [/\b(delivery|shipping|dispatch)\b/i,
    () => 'Delivery question: Which locations are in scope?'],
];

export function briefProgress(text, type) {
  const matchProject = projects.find(([pattern]) => pattern.test(text));
  const subject = matchProject ? matchProject[1] : type === 'shop' ? 'online store' : 'project';
  const hints = [];
  for (const [pattern, describe] of cues) {
    const match = text.match(pattern);
    if (match) hints.push(describe(match[0]));
  }
  return { subject, hints };
}
