import assert from 'node:assert/strict';
import { SAMPLE_REQUESTS, WORKED_EXAMPLE_REPLIES } from './samples.js';
import { runLocalProposer } from './localProposer.js';
import { verifyBrief } from './verifier.js';
import { buildSpecification, proposeUpdatesFromReplies } from './srsBuilder.js';

let passed = 0;

function check(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

// 1. Test every sample request for core honesty invariants
for (const sample of SAMPLE_REQUESTS) {
  const proposed = runLocalProposer(sample.text, sample.projectType);
  const brief = verifyBrief({
    sourceText: sample.text,
    proposed,
    projectTypeHint: sample.projectType,
  });

  check(`[${sample.id}] Zero confirmed items without a verified verbatim quote`, () => {
    const unquoted = brief.items.filter((i) => i.status === 'confirmed' && !i.quoteVerified);
    assert.equal(unquoted.length, 0, `Found unquoted confirmed items: ${JSON.stringify(unquoted)}`);
  });

  if (sample.expected.mustHaveMissingSlots) {
    check(`[${sample.id}] Finds expected missing decision slots`, () => {
      const missingSlots = new Set(
        brief.items.filter((i) => i.status === 'missing').map((i) => i.slot),
      );
      for (const slot of sample.expected.mustHaveMissingSlots) {
        assert.ok(missingSlots.has(slot), `Expected missing slot "${slot}" not found (got: ${[...missingSlots].join(', ')})`);
      }
    });
  }

  if (sample.expected.mustNotHaveMissingSlots) {
    check(`[${sample.id}] Does not force shop-only slots on non-shop project`, () => {
      const missingSlots = new Set(
        brief.items.filter((i) => i.status === 'missing').map((i) => i.slot),
      );
      for (const slot of sample.expected.mustNotHaveMissingSlots) {
        assert.ok(!missingSlots.has(slot), `Unexpected shop slot "${slot}" found on non-shop project`);
      }
    });
  }

  if (sample.expected.mustFlagVagueWords?.length) {
    check(`[${sample.id}] Flags vague words (${sample.expected.mustFlagVagueWords.join(', ')})`, () => {
      const unclearText = brief.items
        .filter((i) => i.status === 'unclear')
        .map((i) => `${i.quote} ${i.statement}`.toLowerCase())
        .join(' ');
      for (const w of sample.expected.mustFlagVagueWords) {
        assert.ok(unclearText.includes(w.toLowerCase()), `Expected vague word "${w}" in unclear items`);
      }
    });
  }

  if (sample.expected.mustExcludeOrNotConfirmPayment) {
    check(`[${sample.id}] Negated online payments is NOT listed as confirmed`, () => {
      const badConfirmed = brief.items.filter(
        (i) => i.status === 'confirmed' && /online payment|pay online/i.test(i.statement),
      );
      assert.equal(badConfirmed.length, 0, 'Negated payment was mistakenly confirmed!');
    });
  }
}

// 2. Test explicit quote-check downgrade (simulated hallucinated model output)
check('[verifier] Downgrades hallucinated confirmed item with fake quote to unclear', () => {
  const source = 'I want a simple landing page for my bakery.';
  const hallucinatedProposal = {
    summary: 'A bakery landing page.',
    items: [
      {
        statement: 'Shopping cart with card payments',
        status: 'confirmed',
        quote: 'shopping cart with credit cards',
        slot: 'payment',
        important: true,
      },
    ],
  };
  const verified = verifyBrief({ sourceText: source, proposed: hallucinatedProposal, projectTypeHint: 'web' });
  const cartItem = verified.items.find((i) => i.statement.includes('Shopping cart'));
  assert.ok(cartItem, 'Item should still exist for human inspection');
  assert.equal(cartItem.status, 'unclear', 'Hallucinated confirmed item must move to unclear');
  assert.ok(cartItem.flags.some((f) => f.code === 'QUOTE_NOT_FOUND'), 'Must carry QUOTE_NOT_FOUND flag');
  assert.equal(verified.audit.downgradedQuoteFailures, 1);
});

// 3. Test coverage check surfaces "Also add a blog."
check('[coverage] Unused sentence "Also add a blog." is highlighted as uncovered', () => {
  const sample = SAMPLE_REQUESTS.find((s) => s.id === 'overlooked-sentence');
  const proposed = runLocalProposer(sample.text, sample.projectType);
  const verified = verifyBrief({ sourceText: sample.text, proposed, projectTypeHint: sample.projectType });
  assert.ok(
    verified.unusedSentences.some((s) => s.text.toLowerCase().includes('blog')),
    'Expected "Also add a blog." to appear in unusedSentences',
  );
});

// 4. Test SRS blocker + full worked example happy path (PDF page 9)
check('[srs] Blocks SRS while important items remain open, then builds SRS once agreed', () => {
  const sample = SAMPLE_REQUESTS.find((s) => s.id === 'clothing-shop');
  const proposed = runLocalProposer(sample.text, 'shop');
  const brief = verifyBrief({ sourceText: sample.text, proposed, projectTypeHint: 'shop' });

  const blocked = buildSpecification(brief, false);
  assert.equal(blocked.ready, false);
  assert.ok(blocked.blockers.length >= 5);

  const updates = proposeUpdatesFromReplies(brief, WORKED_EXAMPLE_REPLIES);
  assert.ok(updates.proposals.length >= 8);

  // Apply all proposed updates (simulating human accepting all)
  const updatedItems = [...brief.items];
  for (const p of updates.proposals) {
    if (p.action === 'update' && p.itemId) {
      const idx = updatedItems.findIndex((i) => i.id === p.itemId);
      if (idx !== -1) {
        updatedItems[idx] = {
          ...updatedItems[idx],
          status: p.proposedStatus,
          statement: p.proposedStatement,
          answer: p.proposedAnswer,
          source: p.proposedSource,
        };
      }
    } else if (p.action === 'add') {
      updatedItems.push({
        id: `added-${updatedItems.length + 1}`,
        statement: p.proposedStatement,
        status: p.proposedStatus,
        quote: '',
        slot: p.slot,
        important: p.important,
        source: p.proposedSource,
        answer: p.proposedAnswer,
      });
    }
  }

  const readyBrief = { ...brief, items: updatedItems };
  const built = buildSpecification(readyBrief, true);
  assert.equal(built.ready, true, `Expected ready SRS, got blockers: ${JSON.stringify(built.blockers)}`);
  assert.ok(built.srs.functionalRequirements.length >= 4);
  assert.ok(built.srs.excluded.some((e) => e.statement.toLowerCase().includes('returns')));
  assert.ok(built.srs.notApplicable.some((n) => n.statement.toLowerCase().includes('budget')));
});

console.log(`\nAll ${passed} BriefReady verification checks passed.`);
