// Study the decision process on legal uninterrupted attempts. No workshop
// shortcuts, perfect-information shopping, or picking a policy on the test set.
import { mkdirSync, writeFileSync } from 'node:fs';
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { act, decode, encode, start, LATEST } from '../replay.mjs';
import { family, families, builds, part } from '../catalog.mjs';
import { island } from '../islands.mjs';
import { offers, modes } from '../forge.mjs';
import { createBattle, finish } from '../simulation.mjs';
import { starter, informed } from './player.mjs';
import { blind, train } from './rival.mjs';
import { manifest } from './manifest.mjs';
import { shuffle } from '../rng.mjs';

const originals = ['read', 'plain', 'list', 'bareList', 'random', 'first', 'early', 'late'];
const schedule = (i, base) => ({
  seed: base + 1 + Math.floor(i/4), army: base + 401 + Math.floor(i/4),
  // Cross the same four draws on development. On the separate confirmation
  // set, give every attempt a different manifest to test transfer.
  draw: base + 801 + (base === 12000 ? i%4 : i),
});
function apply(s, command) {
  const next = act(s, command);
  assert.notEqual(next, s, JSON.stringify(command));
  return next;
}

export function attempt(config, strategy, policy) {
  const consult = strategy === 'manifest';
  const fixed = strategy === 'list' || strategy === 'bareList';
  const map = island(config.seed);
  const plan = strategy === 'bareList' ? { ...policy, priority: [] } : policy;
  let s = start({ ...config, starter: consult ? 'escapement' : fixed ? plan.starter : starter(config) });
  const health = [], used = new Set(), outcomes = [];
  const seen = new Set();
  let spent = 0, pairs = 0;
  while (!s.complete) {
    assert.ok(s.wave <= 6);
    const draft = s.wave - 1;
    if (s.draft && !fixed && !consult) {
      const hand = offers(s);
      for (const card of hand) for (const id of card.parts) {
        assert.ok(part(id)); seen.add(id);
      }
      if (strategy === 'plain') s = apply(s, ['choose', -1]);
      else if (strategy === 'random' || strategy === 'first' ||
        (strategy === 'early' && draft > 3) || (strategy === 'late' && draft <= 3)) {
        const index = strategy === 'random' ?
          shuffle(hand.map((_, i) => i), s.draw, 'lottery-' + draft)[0] : 0;
        s = apply(s, ['choose', index]);
      }
    }
    const before = s.scrap;
    s = (consult ? manifest(s) : fixed ? blind(s, plan) : informed(s)).reduce(apply,s);
    spent += before - s.scrap;
    for (const t of s.towers) {
      assert.ok(family(t.family) && t.parts.every(id => s.known.includes(id)));
      used.add(t.family);
    }
    const b = finish(createBattle({ ...s, map, visual: false }));
    assert.ok(!b.timeout && Number.isFinite(b.hp));
    health.push(b.hp);
    const active = builds.filter(build => s.towers.some(t => t.family === build.family &&
      build.parts.every(id => t.parts.includes(id) && b.stats[id] > 0)));
    pairs += Number(active.length > 0);
    outcomes.push(active.map(x=>x.id).join('+'));
    s = act(s, ['wave'], b);
  }
  return { hp: s.hp, health, spent, families: [...used], pairs, outcomes, seen: seen.size, s };
}

function compare(rows, a, b) {
  const only = (x,y) => rows.filter(r => r[x].hp > 0 && !r[y].hp);
  const better = only(a,b), worse = only(b,a);
  return {
    gained: better.length, lost: worse.length,
    hpUp: rows.filter(r => r[a].hp > r[b].hp).length,
    hpDown: rows.filter(r => r[a].hp < r[b].hp).length,
    witness: better[0]?.id, counter: worse[0]?.id,
  };
}

function summarise(rows, key) {
  const plays = rows.map(row => row[key]);
  const sum = fn => plays.reduce((n,item)=>n+Number(fn(item)),0);
  return {
    wins: sum(x=>x.hp>0), clean: sum(x=>x.hp===15), hp: sum(x=>x.hp), scrap: sum(x=>x.spent),
    w2: sum(x=>x.health[1]>0), w4: sum(x=>x.health[3]>0),
    activePair: sum(x=>x.pairs>0), mixed: sum(x=>x.families.length>1),
    mapsSplit: new Set(rows.filter(r => r[key].hp && rows.some(other =>
      other.config.seed===r.config.seed && !other[key].hp)).map(r=>r.config.seed)).size,
  };
}

export function panel(version, mode, base, count, policy) {
  const strategies = version === 4 && base !== 12000 ? [...originals, 'manifest'] : originals;
  const rows = [], examples = {};
  // Cache the finished no-draft control when only the draw varies.
  const control = new Map();
  for (let i=0;i<count;++i) {
    const config = { ...schedule(i,base), mode, version };
    const row = { id: i+1, config };
    for (const key of strategies) {
      const deterministic = key === 'plain' || key === 'bareList';
      const id = config.seed + key;
      row[key] = control.get(id) ?? attempt(config,key,policy);
      if (deterministic) control.set(id,row[key]);
    }
    rows.push(row);
  }
  const stats = Object.fromEntries(strategies.map(k=>[k,summarise(rows,k)]));
  const paired = Object.fromEntries(strategies.slice(1).map(k=>[k,compare(rows,'read',k)]));
  for (const id of new Set([1, ...Object.values(paired).flatMap(x=>[x.witness,x.counter])])) {
    if (!id) continue;
    const row = rows[id-1];
    examples[id] = {};
    for (const k of ['read','list','first']) {
      const code = encode(row[k].s);
      assert.deepEqual(decode(code), row[k].s);
      examples[id][k] = code;
    }
  }
  const csv = [['case','map','army','draw','strategy','hp','endHPbyWave','spent','families','activePairsByWave']];
  for (const {id, config, ...plays} of rows) {
    for (const [key,p] of Object.entries(plays)) {
      csv.push([id,config.seed,config.army,config.draw,key,p.hp,p.health.join('/'),p.spent,p.families.join('+'),p.outcomes.join('/')]);
    }
  }
  return { summary: { version, mode, count, base, policy, stats, paired }, examples, csv: csv.map(r=>r.join(',')).join('\n')+'\n' };
}

if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href) {
  const version = Number(argv[2] || LATEST), mode = argv[3] || 'direct';
  const base = Number(argv[4] || 12000), count = Number(argv[5] || 64);
  assert.ok(1 <= version && version <= LATEST && modes.some(m=>m.id===mode));
  assert.equal(families.length,10);
  assert.ok(count%4===0 && count>0 && base>1000);
  const path = 'out/workshop/v' + version + '-' + mode + '-' + base;
  mkdirSync('out/workshop',{recursive:true});
  const policy = train(version, mode);
  const { summary, examples, csv } = panel(version, mode, base, count, policy);
  writeFileSync(path+'.json',JSON.stringify(summary,null,2)+'\n');
  writeFileSync(path+'-examples.json',JSON.stringify(examples,null,2)+'\n');
  writeFileSync(path+'.csv',csv);
  globalThis.console.log(path, policy.starter, policy.placement,
    ...Object.entries(summary.stats).map(([key,v])=>key+' '+v.wins+'/'+v.clean));
}
