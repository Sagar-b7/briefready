import test from 'node:test';
import assert from 'node:assert/strict';
import { formatClientQuestions, formatFullBriefText } from '../src/utils/formatters.js';

test('copy keeps the edited summary, evidence, source and checklist state', () => {
  const result = formatFullBriefText({
    sourceText: 'Please add a cart soon.', summary: 'Edited scope',
    items: [{ status: 'confirmed', statement: 'Cart', quote: 'add a cart' },
      { status: 'unclear', quote: 'soon' }, { status: 'missing', statement: 'Delivery area' }],
    deliverables: [{ title: 'Cart', checked: true, proposedDoD: 'Add an item' }],
    questions: [{ text: 'What is the launch date?' }],
  });
  for (const s of ['Edited scope', 'Please add a cart soon.', '[Quote: "add a cart"]', 'soon',
    'Delivery area', '[x] Cart', 'What is the launch date?']) assert.ok(result.includes(s), s);
});
test('excluded questions stay out of clipboard output', () => {
  assert.equal(formatClientQuestions([{ included: false, text: 'Remove me' }]), 'No open client questions remaining.');
});
