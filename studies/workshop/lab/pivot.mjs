// Split only at a real offer. Compare a commitment, a new host, then each
// half of its pair. All arms use the same purchase order through each wave.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { family, builds } from '../catalog.mjs';
import { start, act, encode, decode } from '../replay.mjs';
import { offers, PRICE } from '../forge.mjs';
import { blind } from './rival.mjs';
import { starter } from './player.mjs';

function apply(s, action) {
  const next = act(s, action);
  assert.notEqual(next, s, JSON.stringify(action));
  return next;
}

const partsOf = id => family(id).parts.map(p => p.id);

function pick(s, target) {
  const hand = offers(s);
  for (const p of new Set([...partsOf(target), ...partsOf(s.starter)])) {
    const i = hand.findIndex(c => c.parts.length === 1 && c.parts[0] === p);
    if (i >= 0) return i;
  }
  return -1;
}

function shop(s, target, ignore = []) {
  // Ask the rival where another opening tower would go, even after switching.
  const order = blind(s, { starter: s.starter, placement: 'fork', priority: [] });
  for (const [op, site] of order) {
    if (op === 'buy') s = apply(s, ['buy', site, target]);
  }
  for (const tower of s.towers) {
    for (const p of partsOf(tower.family)) {
      if (s.known.includes(p) && !tower.parts.includes(p) && !ignore.includes(p)) {
        s = apply(s, ['fit', tower.site, p]);
      }
    }
  }
  return s;
}

function line(state, index, build, mask) {
  let s = state;
  const target = mask < 0 ? s.starter : build.family;
  const ignore = build.parts.filter((p, i) => !(mask & (1 << i)));
  const steps = [];
  while (!s.complete) {
    const cargo = s === state && mask >= 0;
    if (s.draft) s = apply(s, ['choose', cargo ? index : pick(s, target)]);
    s = shop(s, target, ignore);
    const before = s;
    assert.equal(before.towers.at(-1).family, target);
    s = apply(s, ['wave']);
    steps.push({ before, hp: s.hp });
  }
  return { hp: s.hp, steps };
}

function attempt(config) {
  let s = start({ ...config, starter: starter(config) });
  const base = { seed: s.seed, draw: s.draw, from: s.starter };
  while (!s.complete) {
    const index = offers(s).findIndex(c => c.name.startsWith('Cargo'));
    if (index >= 0) {
      if (s.scrap < PRICE) return { ...base, miss: 'unaffordable', wave: s.wave };
      const card = offers(s)[index];
      const build = builds.find(b => b.parts.every(p => card.parts.includes(p)));
      assert.ok(build && !s.towers.some(t => t.family === build.family));
      const arms = [-1,0,1,2,3].map(mask => line(s,index,build,mask));
      for (const arm of arms) for (const [i, step] of arm.steps.entries()) {
        const other = arms.find(a => a.steps[i]).steps[i].before;
        assert.equal(step.before.scrap, other.scrap);
        assert.deepEqual(step.before.towers.map(t => t.site), other.towers.map(t => t.site));
      }
      return { ...base, wave: s.wave, build: build.id, hp: arms.map(a=>a.hp), arms, decision: s };
    }
    if (s.draft) s = apply(s, ['choose', pick(s, s.starter)]);
    s = apply(shop(s, s.starter), ['wave']);
  }
  return { ...base, miss: s.hp ? 'noCargo' : 'diedBeforeCargo' };
}

function link(s) {
  const code = encode(s);
  assert.deepEqual(decode(code), s);
  return code;
}

function witness(row) {
  if (!row) return null;
  const { arms, decision, ...base } = row;
  const fork = a => ({
    hp: a.steps.map(step=>step.hp), finalLaunch: link(a.steps.at(-1).before),
  });
  return { ...base, offer: link(decision), stay: fork(arms[0]), pivot: fork(arms[4]) };
}

const pivotOnly = r => !r.hp[0] && r.hp[4];
const stayOnly = r => r.hp[0] && !r.hp[4];
const needsBoth = r => pivotOnly(r) && r.hp.slice(1,4).every(v=>!v);
const count = (rows, test) => rows.filter(test).length;

export function runPivot(version = 3, first = 16001, draw = 16101, n = 64) {
  assert.ok(Number.isInteger(version) && version >= 3);
  const rows = Array.from({ length: n }, (_, i) => {
    const seed = first + Math.floor(i/4);
    return attempt({ seed, army: seed, draw: draw + i, version, mode: 'direct' });
  });
  const matched = rows.filter(r => r.hp);
  return {
    version, mode: 'direct', starts: n, eligible: matched.length,
    missed: rows.filter(r => r.miss),
    order: ['stay', 'switchBarePair', 'first', 'second', 'both'],
    wins: Array.from({ length: 5 }, (_, i) => count(matched, r => r.hp[i])),
    clean: Array.from({ length: 5 }, (_, i) => count(matched, r => r.hp[i] === 15)),
    pivotOnly: count(matched,pivotOnly), stayOnly: count(matched,stayOnly),
    bothWin: count(matched,r=>r.hp[0] && r.hp[4]), bothLose: count(matched,r=>!r.hp[0] && !r.hp[4]),
    requiresPair: count(matched,needsBoth),
    rescue: witness(matched.find(needsBoth) ?? matched.find(pivotOnly)),
    counter: witness(matched.find(stayOnly)),
    rows: matched.map(({seed,draw,from,build,wave,hp})=>({seed,draw,from,build,wave,hp})),
  };
}

if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href) {
  const version = Number(argv[2] ?? 3);
  const base = 16001 + 1000 * (version - 3);
  const result = runPivot(version, base, base + 100);
  mkdirSync('out/workshop', {recursive:true});
  writeFileSync('out/workshop/pivot-v' + version + '.json',JSON.stringify(result)+'\n');
  const { rescue, counter, rows, ...summary } = result;
  globalThis.console.log({ ...summary, rows: rows.length, rescue: rescue?.seed, counter: counter?.seed });
}
