#!/usr/bin/env node
/** Read-only. Never fetch, stage, generate files or evaluate text from project records. */
import { execFile, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { promisify, stripVTControlCharacters } from 'node:util';
import { baseline, commissions, repository, reviewEvery, reviewStatus, updatePlan } from './session-records.mjs';

const cwd = fileURLToPath(new URL('..', import.meta.url));
const read = file => readFileSync(new URL('../docs/' + file + '.md', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const roadmap = read('ROADMAP');
const handoff = read('HANDOFF');
const plan = commissions(roadmap);
const game = baseline(handoff);
const short = sha => sha?.slice(0, 8) || 'unavailable';
const clean = text => stripVTControlCharacters(text).replace(/[\p{Cc}\p{Cf}]/gu, ' ').trim();
const git = (...args) => {
  const result = spawnSync('git', ['--no-optional-locks', ...args], { cwd, encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trimEnd() : undefined;
};
const head = git('rev-parse', 'HEAD');
const status = git('status', '--short', '--branch')?.split('\n');
const next = roadmap.split('\n').find(line => /^\| \*\*[^*]+\*\* \|.*\(NEXT/.test(line));
const authority = /^\*\*(.+)\*\*$/m.exec(handoff)?.[1];
const action = handoff.split('## Next session\n')[1]?.trim().split('\n\n')[0];
const plain = text => clean(text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replaceAll('*', '')).replace(/ +/g, ' ');
console.log('Checkout', short(head), status ? clean(status[0].slice(3)) : 'unavailable',
  status ? (status.length > 1 ? (status.length - 1) + ' pending paths' : 'clean') : '');
console.log('Gameplay baseline', short(game), '(HANDOFF)');
console.log('Next', next ? plain(next.split('|').slice(1, 3).join(' ')) : 'missing ledger entry');
console.log('Authority', authority ? plain(authority) : 'verify HANDOFF');
console.log(action ? plain(action) : 'Missing handoff instructions. Verify scope before proceeding.');
const review = reviewStatus(roadmap);
console.log('Design review', review
  ? review.since + '/' + reviewEvery + ' rows since ' + review.date + (review.since >= reviewEvery ? ' — due' : '')
  : 'unknown — check the roadmap');

async function gh(...args) {
  try {
    const { stdout } = await promisify(execFile)('gh', args, {
      cwd, timeout: 10000, env: { ...process.env, GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1' },
    });
    return JSON.parse(stdout);
  } catch {
    // stderr can include private environment details. Report status per source instead.
    return undefined;
  }
}

function list(items) {
  if (!Array.isArray(items)) return 'unavailable';
  const lines = items.slice(0, 5).map(item => '#' + item.number + ' ' + clean(item.title).slice(0, 100));
  if (items.length > lines.length) lines.push('more on GitHub');
  return lines.join(' · ') || 'none';
}

async function live() {
  const repo = ['--repo', repository];
  const query = ['list', ...repo, '--state', 'open', '--json', 'number,title'];
  const [metadata, tip, prs, calls, runs, issues] = await Promise.all([
    gh('repo', 'view', repository, '--json', 'description,homepageUrl'),
    gh('api', 'repos/' + repository + '/git/ref/heads/main'),
    gh('pr', ...query),
    gh('issue', ...query, '--label', 'call'),
    gh('run', 'list', ...repo, '--workflow', 'pages.yml', '--branch', 'main',
      '--json', 'headSha,conclusion,status,url', '--limit', '10'),
    Promise.all(plan.map(({ number }) => gh('issue', 'view', number, ...repo, '--json', 'state'))),
  ]);
  const sha = tip?.object?.sha;
  console.log('GitHub main', short(sha), sha && head ? (sha === head ? 'matches HEAD' : 'differs from HEAD') : '');
  if (metadata && (!/tower defen[cs]e/i.test(metadata.description) || !/argarot\.github\.io\/ascii-defense/.test(metadata.homepageUrl)))
    console.warn('Check repository description and homepage against README.');
  if (Array.isArray(runs)) {
    const latest = runs[0];
    const passed = runs.find(run => run.conclusion === 'success');
    console.log('Latest Pages run', latest ? [short(latest.headSha), latest.conclusion || latest.status, latest.url].join(' ') : 'none');
    if (passed) console.log('Last successful Pages run', short(passed.headSha),
      sha ? (passed.headSha === sha ? 'matches main' : 'differs from main') : '',
      game ? (passed.headSha === game ? 'matches gameplay baseline' : 'differs from gameplay baseline') : '');
    else console.log('No successful Pages run in the returned results.');
  } else console.log('Pages runs unavailable');
  console.log('Open PRs', list(prs));
  console.log('Open calls', list(calls));
  const states = new Map(plan.map(({ number }, i) => [number, issues[i]?.state]));
  console.log('Commissioned', plan.map(({ id, number }) => id + ' #' + number + ' ' + (states.get(number) ?? 'unavailable')).join(' · '));
  if ([...states.values()].every(state => state === 'OPEN' || state === 'CLOSED')) {
    if (updatePlan(roadmap, states) !== roadmap) console.warn('Tracker differs from ROADMAP. Review node tools/plan-state.mjs --check.');
  } else console.warn('Could not verify the commissioned issue table.');
  if (!metadata || !sha || !prs || !calls || !runs || issues.some(issue => !issue))
    console.warn('GitHub data incomplete. Check gh authentication, network and repository access.');
}

if (process.argv.includes('--offline')) {
  console.log('Offline. Main, PRs, Pages, calls and issue states unverified.');
  console.log('Commissioned in ROADMAP', plan.map(({ id, number }) => id + ' #' + number).join(' · '));
} else await live();
