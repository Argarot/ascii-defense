// Try all four singles, six pairs and four triples beside the unmodified
// tower. Change only the fittings. Select challengers before confirmation.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { argv, stdout } from 'node:process';
import { pathToFileURL } from 'node:url';
import { families, builds } from '../catalog.mjs';
import { armyName } from '../enemies.mjs';
import { act, start, encode, decode } from '../replay.mjs';
import { island } from '../islands.mjs';
import { createBattle, finish } from '../simulation.mjs';

const masks = Array.from({ length: 15 }, (_, i) => i);
const featured = [3, 12];
const size = mask => mask.toString(2).split('1').length - 1;
const subsets = mask => masks.filter(m => m !== mask && (m & mask) === m);
const fittings = (f, mask) => f.parts.filter((_, i) => mask & (1 << i)).map(p => p.id);
const pilot = Array.from({ length: 16 }, (_, i) => ({
  seed: 28001 + i % 8, army: 28101 + i % 8 + 4 * Math.floor(i / 8),
}));
const check = Array.from({ length: 32 }, (_, i) => ({ seed: 28201 + i, army: 28301 + i }));

function command(s, action) {
  const result = act(s, action);
  assert.notEqual(result, s, JSON.stringify(action));
  return result;
}

function setup(f, field, mask) {
  let base = start({ ...field, build: f.id + '1', version: 4 });
  if (field.split) {
    // Put one tower on each approach. A coarse, visible rule, with no
    // inspection of the army, terrain bonuses, or eventual shot pattern.
    const { sites } = island(field.seed);
    base = command(base, ['reset']);
    for (const y of [3,9]) {
      const distance = t => (t.x - 8)**2 + (t.y - y)**2;
      const site = sites.map((p,i) => ({ i, d: distance(p) }))
        .filter(p => !base.towers.some(t => t.site === p.i))
        .sort((a,b) => a.d-b.d)[0].i;
      const id = y === 9 && f.id === 'dynamo' ? 'wheel' : f.id;
      base = command(base, ['buy',site,id]);
    }
  }
  const desired = fittings(f, mask);
  assert.equal(base.wave, 5);
  assert.equal(base.hp, 15);
  assert.deepEqual(base.towers.map(t => t.family), [f.id, f.id === 'dynamo' ? 'wheel' : f.id]);
  let s = base;
  for (const t of base.towers) {
    if (t.family !== f.id) continue;
    for (const id of t.parts) if (!desired.includes(id)) s = command(s, ['fit', t.site, id]);
    for (const id of desired) if (!t.parts.includes(id)) s = command(s, ['fit', t.site, id]);
  }
  for (const t of s.towers) assert.deepEqual(t.parts, t.family === f.id ? desired : []);
  return s;
}

function trial(f, field, mask) {
  const s = setup(f, field, mask);
  const b = finish(createBattle({ ...s, map: island(s.seed), visual: false }));
  const final = act(s, ['wave'], b);
  assert.ok(!b.timeout && final.complete && final.hp === b.hp);
  const marks = f.parts.map((p, i) => {
    const count = b.stats[p.id] ?? 0;
    if (!(mask & (1 << i))) assert.equal(count, 0, p.id);
    return count;
  });
  return { hp: final.hp, marks };
}

function measure(f, fields, included) {
  const hp = [], active = [], marks = {};
  for (const mask of included) marks[mask] = [0, 0, 0, 0];
  for (const field of fields) {
    const results = included.map(mask => trial(f, field, mask));
    hp.push(results.map(r => r.hp));
    active.push(results.map(({ marks: n }, i) => {
      const mask = included[i];
      for (let j = 0; j < 4; ++j) if (n[j]) marks[mask][j]++;
      return n.reduce((bits, count, j) => count ? bits | (1 << j) : bits, 0);
    }));
  }
  return { masks: included, hp, active, marks };
}

function compare(board, mask, alternatives) {
  const column = board.masks.indexOf(mask);
  const controls = alternatives.map(x => board.masks.indexOf(x));
  assert.ok([column, ...controls].every(i => i >= 0));
  let higher = 0, lower = 0, gain = 0, loss = 0, delta = 0, joint = 0;
  for (const [i, row] of board.hp.entries()) {
    const here = row[column], best = Math.max(...controls.map(k => row[k]));
    higher += Number(here > best);
    lower += Number(here < best);
    gain += Number(here > 0 && !best);
    loss += Number(!here && best > 0);
    delta += here - best;
    joint += Number(board.active[i][column] === mask);
  }
  return { higher, lower, gain, loss, delta, joint };
}

function candidates(f, board) {
  const attempts = [];
  function record(kind, mask, alternatives) {
    attempts.push({ family: f.id, kind, mask, alternatives, ...compare(board, mask, alternatives) });
  }
  for (const m of masks) {
    if (size(m) === 2 && !featured.includes(m)) {
      record('unexpected', m, featured.concat(subsets(m)));
      record('overPresets', m, featured);
      record('overSingles', m, subsets(m));
    } else if (size(m) === 3) {
      record('thirdNeeded', m, subsets(m));
      for (const pair of subsets(m).filter(p => size(p) === 2)) record('thirdHurts', m, [pair]);
    }
  }
  return attempts;
}

// Choose one fixed kit per question. Prioritise changes in survival, then
// frequency of HP changes in the requested direction, then total HP change.
function select(results, kind) {
  const negative = kind === 'thirdHurts';
  const wins = negative ? 'loss' : 'gain', hp = negative ? 'lower' : 'higher';
  return results.filter(c => c.kind === kind && c.joint > 0).sort((a,b) =>
    b[wins] - a[wins] || b[hp] - a[hp] || (negative ? -1 : 1) * (b.delta - a.delta))[0];
}

function confirm(candidate, fields) {
  const { family, mask, alternatives } = candidate;
  const f = families.find(f => f.id === family);
  const board = measure(f, fields, [mask, ...alternatives]);
  const result = compare(board, mask, alternatives);
  const examples = fields.map((field, i) => {
    const [hp, ...other] = board.hp[i];
    return { ...field, hp, other, margin: hp - Math.max(...other), active: board.active[i][0] };
  }).sort((a, b) => b.margin - a.margin);
  return { candidate, result, board, highest: examples[0], lowest: examples.at(-1) };
}

function example(c, field) {
  const f = families.find(f => f.id === c.candidate.family);
  const { army, hp } = field;
  const s = setup(f, field, c.candidate.mask);
  const hash = encode(s);
  assert.deepEqual(decode(hash), s);
  assert.equal(command(s, ['wave']).hp, hp);
  return { ...field, name: armyName(army), url: 'https://argarot.github.io/ascii-defense/' + hash };
}

export function screen(split = false) {
  const panel = split ? pilot.map(row => ({ ...row, split })) : pilot;
  const holdout = split ? check.map(r => ({ seed: r.seed + 200, army: r.army + 200, split })) : check;
  const expected = ['wheel','toss','kiln','escapement','morel','retort','dynamo','yoke','fold','wager'];
  assert.deepEqual(families.map(f=>f.id), expected);
  const boards = {}, results = [];
  for (const f of families) {
    assert.equal(f.parts.length, 4);
    assert.deepEqual(builds.filter(b => b.family === f.id).map(b => b.parts), featured.map(m => fittings(f,m)));
    const board = measure(f, panel, masks);
    boards[f.id] = { parts: fittings(f,15), ...board };
    results.push(...candidates(f, board));
  }
  const frozen = ['unexpected','thirdNeeded','thirdHurts'].map(kind => select(results, kind));
  const confirmation = frozen.map(row => confirm(row, holdout));
  return { version: 4, wave: 5, pilot: panel, boards, results, check: holdout, confirmation };
}

if (argv[1] && pathToFileURL(argv[1]).href === import.meta.url) {
  const split = argv[2] === '--split';
  const result = screen(split);
  mkdirSync('out/workshop', { recursive: true });
  writeFileSync('out/workshop/combinations-v4' + (split ? '-split' : '') + '.json', JSON.stringify(result) + '\n');
  for (const c of result.confirmation) {
    stdout.write(JSON.stringify({ candidate: c.candidate, result: c.result,
      high: example(c,c.highest), low: example(c,c.lowest) }) + '\n');
  }
}
