#!/usr/bin/env node
/** Render the commissioned issues in docs/ROADMAP.md. GitHub owns state.
 * Historical issue numbers, later proposals and PRs are outside this list.
 *   node tools/plan-state.mjs [--check]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const file = fileURLToPath(new URL('../docs/ROADMAP.md', import.meta.url));
const doc = readFileSync(file, 'utf8');
const start = '<!-- generated:state -->';
const end = '<!-- /generated:state -->';
const section = doc.indexOf('## Active work\n');
const first = doc.indexOf(start);
const last = doc.indexOf(end);
if (section < 0 || section > first || last < first) throw new Error('Missing active work table or state markers');

const table = doc.slice(section, first);
const assignments = [...table.matchAll(/^\| ([A-Z]+\.\d+) \| \[#(\d+)\]\(https:\/\/github\.com\/Argarot\/ascii-defense\/issues\/\2\) \|/gm)];
if (!assignments.length || assignments.length !== table.split('\n').filter(line => /^\| [A-Z]+\./.test(line)).length)
  throw new Error('Expected one issue link per active plan ID');
const grouped = { OPEN: [], CLOSED: [] };
const seen = new Set();
for (const [, id, number] of assignments) {
  if (seen.has(id) || seen.has(number)) throw new Error('Duplicate plan ID or issue for ' + id);
  seen.add(id);
  seen.add(number);
  // Read the named issue explicitly. Missing results must never count as closed.
  const { state } = JSON.parse(execFileSync('gh', ['issue', 'view', number, '--repo',
    'Argarot/ascii-defense', '--json', 'state'], { encoding: 'utf8' }));
  if (state !== 'OPEN' && state !== 'CLOSED') throw new Error('Unknown issue state for ' + id);
  grouped[state].push(id);
}
const block = [
  start,
  '*From GitHub via `node tools/plan-state.mjs`.*',
  '',
  '**Open** ' + (grouped.OPEN.join(' · ') || 'none'),
  '',
  '**Closed** ' + (grouped.CLOSED.join(' · ') || 'none'),
  end,
].join('\n');
const next = doc.slice(0, first) + block + doc.slice(last + end.length);
if (process.argv.includes('--check')) {
  if (next !== doc) throw new Error('Issue state changed. Run node tools/plan-state.mjs');
} else if (next !== doc) {
  writeFileSync(file, next);
}
console.log('Active plan: ' + grouped.OPEN.length + ' open, ' + grouped.CLOSED.length + ' closed.');
