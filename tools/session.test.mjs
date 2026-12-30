import assert from 'node:assert/strict';
import test from 'node:test';
import { baseline, commissions, reviewStatus, updatePlan } from './session-records.mjs';

const row = '| REL.0 | [#493](https://github.com/Argarot/ascii-defense/issues/493) | Compare |';
const fixture = ['## Active work', row, '<!-- generated:state -->', 'stale', '<!-- /generated:state -->', '## Decisions'].join('\n');

test('a missing issue never becomes a completed commission', () => {
  assert.throws(() => updatePlan(fixture, new Map()), /Unknown issue state/);
  const states = new Map([['493', 'OPEN']]);
  const next = updatePlan(fixture, states);
  assert.match(next, /\*\*Open\*\* REL\.0/);
  assert.ok(next.endsWith('## Decisions'));
  assert.equal(updatePlan(next, states), next);
});

test('reject mismatched URLs, duplicate assignments and nonnumeric issue input', () => {
  assert.throws(() => commissions(fixture.replace('/493)', '/494)')), /one issue link/);
  assert.throws(() => commissions(fixture.replace(row, row + '\n' + row)), /Duplicate/);
  assert.throws(() => commissions(fixture.replaceAll('493', '493;echo')), /one issue link/);
});

test('count completed rows after an existing review, ignoring gaps and planned work', () => {
  const doc = '**Last design review: 2026-12-29, after done row 48.**\n| ~~48~~ |\n| ~~50~~ |\n| **Future** |';
  assert.equal(reviewStatus(doc).since, 1);
  assert.equal(reviewStatus(doc.replace('row 48', 'row 49')), undefined);
});

test('require the handoff label to identify its linked commit', () => {
  const link = '[1234567](https://github.com/Argarot/ascii-defense/commit/' + '12345678'.repeat(5) + ')';
  assert.equal(baseline(link), '12345678'.repeat(5));
  assert.equal(baseline(link.replace('[123', '[abc')), undefined);
});
