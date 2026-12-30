#!/usr/bin/env node
/** Render the commissioned issues in docs/ROADMAP.md. GitHub owns state.
 * Historical issue numbers, later proposals and PRs are outside this list.
 *   node tools/plan-state.mjs [--check]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { commissions, updatePlan, repository } from './session-records.mjs';

const file = fileURLToPath(new URL('../docs/ROADMAP.md', import.meta.url));
const raw = readFileSync(file, 'utf8');
const doc = raw.replaceAll('\r\n', '\n');
const states = new Map();
for (const { number } of commissions(doc)) {
  const { state } = JSON.parse(execFileSync('gh', ['issue', 'view', number, '--repo',
    repository, '--json', 'state'], { encoding: 'utf8' }));
  states.set(number, state);
}
const next = updatePlan(doc, states);
if (process.argv.includes('--check')) {
  if (next !== doc) throw new Error('Issue state changed. Run node tools/plan-state.mjs');
} else if (next !== doc) {
  writeFileSync(file, raw.includes('\r\n') ? next.replaceAll('\n', '\r\n') : next);
}
const open = [...states.values()].filter(state => state === 'OPEN').length;
console.log('Active plan: ' + open + ' open, ' + (states.size - open) + ' closed.');
