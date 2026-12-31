import test from 'node:test';
import assert from 'node:assert/strict';
import { briefProgress } from '../src/utils/briefProgress.js';

test('restaurant example highlights only the actual design and timing cues', () => {
  const text = 'Build a modern website quickly for my restaurant.';
  const result = briefProgress(text);
  assert.equal(result.subject, 'restaurant project');
  assert.equal(result.hints.length, 2);
  assert.match(result.hints[0], /“modern”/);
  assert.match(result.hints[1], /“quickly”/);
  assert.deepEqual(briefProgress(text), result);
});

test('unknown requests use a neutral fallback without echoing personal details', () => {
  assert.deepEqual(briefProgress('Call me at 555-0100'), { subject: 'project', hints: [] });
  assert.equal(briefProgress('Build this', 'shop').subject, 'online store');
});

test('a clinic request yields a booking question without assumptions about payment', () => {
  const { subject, hints } = briefProgress('Dental clinic with appointment scheduling');
  assert.equal(subject, 'healthcare project');
  assert.equal(hints.length, 1);
  assert.match(hints[0], /Booking/);
});
