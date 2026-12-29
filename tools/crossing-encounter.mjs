// Keep the first five waves fixed. No new combat loop or stat changes.
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';

buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { ENEMY, TOWERS, WAVE_TICKS } from '@ascii-defense/engine';
      export * from './packages/harness/src/lab/forge/board.ts';
      export * from './packages/harness/src/lab/forge/encounter.ts';
      export * from './packages/harness/src/lab/forge/trial.ts';
    `,
  },
  bundle: true, platform: 'node', format: 'esm',
  outfile: 'node_modules/.cache/lab/crossing-encounter.mjs',
});

const { board, ENEMY, TOWERS, encounter, forgeTrial, WAVE_TICKS: wave, covers, salvage } =
  await import('../node_modules/.cache/lab/crossing-encounter.mjs');
const armies = ['convoy', 'swarm', 'raid'];
const order = ['tesla', 'cannon', 'frost'];
const wins = rows => rows.filter(r => r.hp).length;
const mean = rows => +(rows.reduce((a, b) => a + b, 0) / rows.length).toFixed(2);
const [mode = 'sweep', count = '8'] = process.argv.slice(2);
const n = Number(count);
assert(Number.isSafeInteger(n) && n > 0);

function arena(seed) {
  const map = board(seed);
  const { routes, width } = map.island;
  const cache = new Map();
  function sites(kind, rank) {
    if (rank !== 'a' && rank !== 'b') return map.sites(kind, rank);
    const key = kind + rank;
    if (!cache.has(key)) {
      const lane = routes[Number(rank === 'b')].slice(0, -1);
      const score = site => lane.filter(cell =>
        covers(site, kind, cell % width + 0.5, Math.floor(cell / width) + 0.5)).length;
      const ranked = map.sites(kind, 'total').map(s => ({ ...s, score: score(s) }));
      cache.set(key, ranked.filter(s => s.score).sort((a, b) => b.score - a.score));
    }
    return cache.get(key);
  }
  return { island: map.island, sites };
}


// Delay alternate arrivals in wave seven to meet the eighth wave.
// Use the original roles to decide timing even when swapping escorts.
function arrange(s, { drums, fast, tail, lane } = {}) {
  const guards = new Map(), serial = new Map();
  const arrivals = s.arrivals.map(a => {
    if (a.wave < 5) return a;
    const { wave: w } = a;
    let { kind, at } = a;
    if (drums && kind === 'guard') {
      const n = guards.get(w) ?? 0;
      if (n % 3 === 0) kind = 'drummer';
      guards.set(w, n + 1);
    }
    const road = lane ?? a.lane;
    if (w >= 6 && fast) {
      at -= Math.floor((at - w * wave) / 2);
      const key = [w, road, a.kind].join('-');
      const i = serial.get(key) ?? 0;
      if (tail && w === 6 && i % 2 === 0) at += wave - 30;
      serial.set(key, i + 1);
    }
    return { ...a, at, kind, trait: kind, lane: road };
  });
  if (fast || lane !== undefined) {
    // Avoid overlapping spawns when combining two roads or two waves.
    const next = [0, 0];
    arrivals.sort((a, b) => a.at - b.at);
    for (const a of arrivals) if (a.wave >= 5) {
      a.at = Math.max(a.at, next[a.lane]);
      next[a.lane] = a.at + 3;
    }
    arrivals.sort((a, b) => a.at - b.at);
  }
  return { ...s, arrivals };
}

function verify(s, alt) {
  const cost = a => {
    const e = ENEMY[a.kind];
    return [e.hp + e.shield, e.breach, e.bounty, a.kind === 'carrier'];
  };
  assert.deepEqual(alt.arrivals.filter(a => a.at < 5 * wave), s.arrivals.filter(a => a.wave < 5));
  assert.deepEqual(alt.arrivals.map(cost).sort(), s.arrivals.map(cost).sort());
  assert(alt.arrivals.every((a, i, t) => !i || t[i - 1].at <= a.at));
  assert(alt.arrivals.at(-1).at < 9 * wave);
}

const threshold = (s, cleared) => s.arrivals.filter(a => a.wave < cleared)
  .reduce((n, a) => n + (a.kind === 'carrier' ? 4 : 1), 4);
const deep = kills => ({ family: 'frost', branch: 'deep', kills });
const compact = r => ({
  hp: r.hp, bounty: r.bounty, made: r.assembled[0], copies: r.fits.length, triggers: r.activations,
  first: r.sites.find((_, i) => r.times[i] >= r.assembled[0]), towers: r.sites.length,
  order: r.kinds.join(), times: r.times.join(), upgrades: r.upgrades.join(),
});

function summary(rows) {
  return [rows.length, wins(rows), mean(rows.map(r => r.hp)), mean(rows.map(r => r.bounty))];
}

function sweep() {
  const rows = {};
  for (let i = 0; i < n; i++) {
    const map = arena(i + 376000);
    for (const army of armies) {
      const base = encounter(army, map.island.seed, false);
      for (const [name, variant] of Object.entries({
        stock: {}, fast: { fast: true }, tail: { fast: true, tail: true },
        lane: { fast: true, tail: true, lane: i % 2 },
        ...army === 'convoy' ? {
          drums: { drums: true }, escort: { fast: true, tail: true, drums: true },
          flank: { fast: true, tail: true, drums: true, lane: i % 2 },
        } : {},
      })) {
        const s = arrange(base, variant);
        if (i < 2) verify(base, s);
        for (const [id, rules] of [['blind', {}], ['deep', { specialise: deep(10) }]]) {
          const r = forgeTrial(map, s, { repeat: order }, rules);
          (rows[[army, name, id].join(' ')] ??= []).push(r);
        }
      }
    }
  }
  console.log('army formation plan n wins hp earned');
  for (const [label, sample] of Object.entries(rows)) console.log(label, ...summary(sample));
}

const broad = ['gas', 'pitch', 'fleck', 'fuse', 'embers', 'skip', 'slag', 'dust', 'drain', 'wedge', 'echo', 'scissor', 'ring', 'wake', 'beacon'];
const gate = ['contact', 'inbound', 'near', 'far', 'triad', 'spark', 'chase', 'traffic', 'ice', 'handoff', 'double', 'ram'];
function value(r) {
  const at = broad.indexOf(r.filling);
  return (at < 0 ? 0 : 30 - at) + 8 * Number(gate.includes(r.casing));
}

function offer(seed) {
  const [{ choices }] = salvage(seed);
  const recipe = choices.slice().sort((a, b) => value(b) - value(a))[0];
  // Prefer impact for a crowd payload. Reserve support for marks,
  // single-target payloads or less reliable conditions.
  const useImpact = broad.includes(recipe.filling) && !['pitch', 'beacon'].includes(recipe.filling) &&
    !['spark', 'grip', 'duel', 'static', 'fresh'].includes(recipe.casing);
  return { choices, recipe, family: useImpact ? 'cannon' : 'frost' };
}

function play(map, s, parts, { family = parts.family, rank, keep, last, inert, upgrade = true, cleared = 5, fit } = {}) {
  const kills = threshold(s, cleared);
  const plan = {
    repeat: order, salvage: [{ kills, choices: parts.choices }],
    choose: () => ({
      make: { family, recipe: parts.recipe },
      next: keep ? undefined : last ? { opening: [family], repeat: [], rank } : { repeat: [family], rank },
    }),
  };
  const r = forgeTrial(map, s, plan, { specialise: upgrade ? deep(kills) : undefined, inert, fit });
  if (last) assert(r.times.filter(at => at >= r.assembled[0]).length <= 1);
  return compact(r);
}

function sample(map, lane) {
  const seed = map.island.seed;
  const s = arrange(encounter('convoy', seed, false), { fast: true, tail: true, drums: true, lane });
  const rank = lane ? 'b' : 'a';
  const a = offer(seed), b = offer(seed + 100000);
  const run = opts => play(map, s, a, { rank, ...opts });
  const fixed = (repeat = order, specialise) => compact(forgeTrial(map, s, { repeat }, { specialise }));
  const results = {
    blind: fixed(), cannon: fixed(['cannon']), tesla: fixed(['tesla']),
    earlyDeep: fixed(order, deep(10)), lateDeep: fixed(order, deep(threshold(s, 5))),
    lens: run({ family: 'lens', rank: 'balanced', inert: true }),
    pendulum: run({ family: 'pendulum', rank: 'balanced', inert: true }),
    endless: fixed(['tesla', 'pendulum', 'frost'], deep(10)),
    firstKit: play(map, s, { ...a, recipe: a.choices[0] }, { rank, family: 'cannon' }),
    fixedCannon: run({ rank: 'balanced', family: 'cannon' }),
    fixedFrost: run({ rank: 'balanced', family: 'frost' }),
    plain: run({ inert: true, upgrade: false }), inert: run({ inert: true }),
    noDeep: run({ upgrade: false }), fee: run({ fit: 20 }),
    sooner: run({ cleared: 4 }), later: run({ cleared: 6 }),
    balanced: run({ rank: 'balanced' }), total: run({ rank: 'total' }),
    wrong: run({ rank: lane ? 'a' : 'b' }),
  };
  for (const [letter, parts] of Object.entries({ a, b })) {
    for (const keep of [false, true]) {
      const key = letter + (keep ? 'Keep' : '');
      for (const family of ['cannon', 'frost']) {
        results[key + family] = play(map, s, parts, { rank, keep, family });
      }
      results[key] = results[key + parts.family];
    }
  }
  return { seed, lane, a, b, results };
}

// Search ordinary arsenal loops against the flank. No offer or road info.
// Frost orders buy Deep Chill at the tenth kill. Also challenge no branch.
function repeat() {
  const roster = Object.keys(TOWERS);
  const orders = [];
  for (const a of roster) for (const b of roster) for (const c of roster) {
    const repeat = [a, b, c];
    orders.push({ repeat });
    if (repeat.includes('frost')) orders.push({ repeat, specialise: deep(10) });
  }
  function stage(plans, start, size, both = false, army = 'convoy') {
    const sample = [];
    for (let i = 0; i < size; i++) {
      const map = arena(start + i);
      const base = encounter(army, map.island.seed, false);
      for (const lane of both ? [0, 1] : [i % 2]) {
        sample.push({ map, s: arrange(base, { fast: true, tail: true, drums: army === 'convoy', lane }) });
      }
    }
    return plans.map(({ repeat, specialise }) => {
      const rows = sample.map(({ map, s }) => forgeTrial(map, s, { repeat }, { specialise }));
      return { repeat, specialise, wins: wins(rows), hp: mean(rows.map(r => r.hp)) };
    }).sort((a, b) => b.wins - a.wins || b.hp - a.hp);
  }
  const training = stage(orders, 375500, 8);
  console.log('screened', training.length);
  const check = stage(training.slice(0, 16), 375600, 48);
  console.log('validated', check.slice(0, 2));
  for (const army of armies) console.log('held on both roads', army, stage(check.slice(0, 2), 377000, n, true, army));
}

// Deliberately stop buying after one new copy. Exclude a comparison if
// even the last branch was bought at different times. This isolates the cell.
function one() {
  const pairs = [];
  for (let i = 0; i < n; i++) {
    const seed = 377000 + i, map = arena(seed);
    const parts = offer(seed);
    const outcomes = [];
    for (const lane of [0, 1]) {
      const s = arrange(encounter('convoy', seed, false), { fast: true, tail: true, drums: true, lane });
      for (const j of [lane, 1 - lane]) {
        outcomes.push(play(map, s, parts, { rank: j ? 'b' : 'a', last: true }));
      }
    }
    pairs.push([...outcomes, seed]);
  }
  const exact = ([x, y]) => x.first !== undefined && y.first !== undefined && x.order === y.order &&
    x.times === y.times && x.upgrades === y.upgrades && x.first !== y.first;
  const roads = pairs.flatMap(([x, y, a, b]) => [[x, y], [a, b]]).filter(exact);
  console.log('matched vs wrong site, identical purchases and times', roads.length, ...flips(
    roads.map(r => r[0]), roads.map(r => r[1])));
  reversals(pairs.filter(p => exact(p) && exact(p.slice(2))), 'One more copy');
}

function flips(x, y) {
  const swing = x.map((r, i) => Number(!!r.hp) - Number(!!y[i].hp));
  return [swing.filter(t => t > 0).length, swing.filter(t => t < 0).length];
}

function reversals(pairs, label) {
  const count = fn => pairs.filter(p => fn(...p)).length;
  const better = (a, x, b, y) => a.hp > x.hp && b.hp > y.hp;
  const decisive = (a, x, b, y) => a.hp && !x.hp && b.hp && !y.hp;
  console.log(label, 'n / both HP better / both worse / both win only / both lose only',
    pairs.length, count(better), count((a, x, b, y) => better(x, a, y, b)),
    count(decisive), count((a, x, b, y) => decisive(x, a, y, b)));
  const p = pairs.find(p => decisive(...p)) ?? pairs.find(p => better(...p));
  if (p) console.log('example', p[4], p.slice(0, 4).map(r => [r.hp, r.first, r.bounty, r.towers]));
}

function report(rows) {
  const list = key => rows.map(r => r.results[key]);
  console.log('plan n wins hp earned / wins saved or lost by adaptive A');
  for (const key of Object.keys(rows[0].results)) {
    console.log(key, ...summary(list(key)), ...flips(list('a'), list(key)));
  }
  console.log('learned / copies / triggers / changed next site vs balanced',
    list('a').filter(r => r.made).length, mean(list('a').map(r => r.copies)), mean(list('a').map(r => r.triggers)),
    rows.filter(({ results: r }) => r.a.first !== r.balanced.first).length);
  function matchedPlans(primary, control) {
    const margins = [];
    for (let i = 0; i < rows.length; i += 2) {
      const sample = rows.slice(i, i + 2);
      const score = keys => wins(sample.flatMap(r => keys.map(k => r.results[k])));
      margins.push(score(primary) - score(control));
    }
    console.log(control, 'maps adaptive better / worse / net battles', margins.filter(x => x > 0).length,
      margins.filter(x => x < 0).length, margins.reduce((s, v) => s + v, 0));
  }
  matchedPlans(['a', 'b'], ['acannon', 'bcannon']);
  matchedPlans(['a', 'b'], ['afrost', 'bfrost']);
  matchedPlans(['a', 'b'], ['aKeepcannon', 'bKeepcannon']);
  matchedPlans(['a'], ['balanced']);
  matchedPlans(['a'], ['pendulum']);
  for (const family of ['cannon', 'frost']) {
    const group = rows.filter(p => p.a.family === family);
    const fallback = family === 'cannon' ? 'afrost' : 'acannon';
    console.log(family, 'chosen', ...summary(group.map(p => p.results.a)), 'saved/lost',
      ...flips(group.map(r => r.results.a), group.map(r => r.results[fallback])));
  }
  const shifted = rows.filter(p => p.results.a.made && p.a.family !== p.b.family);
  for (const suffix of ['', 'Keep']) {
    const pairs = shifted.map(({ seed, lane, a, b, results: r }) => [
      r['a' + suffix], r['a' + suffix + b.family], r['b' + suffix], r['b' + suffix + a.family],
      { seed, lane, a: a.recipe, b: b.recipe, familyA: a.family },
    ]);
    reversals(pairs, suffix || 'Repeat');
  }
  const roads = [];
  for (let i = 0; i < rows.length; i += 2) {
    const { results: x, seed } = rows[i], { results: y } = rows[i + 1];
    roads.push([x.a, x.wrong, y.a, y.wrong, seed]);
  }
  reversals(roads, 'Swap road');
}

function holdout() {
  const rows = [];
  for (let i = 0; i < n; i++) {
    const map = arena(377000 + i);
    for (const lane of [0, 1]) rows.push(sample(map, lane));
    if ((i + 1) % 32 === 0) console.log(i + 1, 'maps');
  }
  writeFileSync('node_modules/.cache/lab/encounter.json', JSON.stringify(rows));
  report(rows);
}

// Challenge the exact stopping point as well as unlimited reinvestment.
// Same board and attackers as the road experiment. No relics or offers.
function alternate() {
  const pair = ['tesla', 'frost'];
  const specialise = [
    { family: 'tesla', branch: 'surge', kills: 0 },
    { family: 'frost', branch: 'shards', kills: 0 },
  ];
  const stop = { opening: [...pair, ...pair, ...pair], repeat: [] };
  const scores = { ordinary: [], six: [], keepBuying: [] };
  for (let i = 0; i < n; i++) {
    const map = arena(377000 + i);
    const original = encounter('convoy', map.island.seed, false);
    const play = (s, plan) => forgeTrial(map, s, plan, { specialise }).hp;
    scores.ordinary.push(play(original, stop));
    for (const lane of [0, 1]) {
      const s = arrange(original, { fast: true, tail: true, drums: true, lane });
      scores.six.push(play(s, stop));
      scores.keepBuying.push(play(s, { repeat: pair }));
    }
  }
  for (const [name, hp] of Object.entries(scores))
    console.log(name, hp.length, 'wins', hp.filter(v => v > 0).length, 'full', hp.filter(v => v === 20).length);
}

if (mode === 'alternate') alternate();
else if (mode === 'sweep') sweep();
else if (mode === 'one') one();
else if (mode === 'repeat') repeat();
else if (mode === 'holdout') holdout();
else if (mode === 'report') report(JSON.parse(readFileSync('node_modules/.cache/lab/encounter.json', 'utf8')));
else throw new Error('Expected sweep, repeat, holdout, one, alternate or report');
