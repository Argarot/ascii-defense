import assert from 'node:assert/strict';
import console from 'node:console';
import { mkdirSync, writeFileSync } from 'node:fs';
import games from './games.mjs';
import { train, attack } from './attack.mjs';
import { audit } from './tree.mjs';
import { health, waves, resolve, encode, decode } from './run.mjs';

const out = 'out/rosters/';
mkdirSync(out, { recursive: true });
const write = (file, obj) => writeFileSync(out + file, JSON.stringify(obj, null, 2) + '\n');
const maps = Array.from({ length: 16 }, (_, i) => 1001 + i);
const deals = Array.from({ length: 8 }, (_, i) => 2001 + i);
const rows = [],
  traces = [],
  trees = [],
  summary = {},
  plans = {},
  samples = {};
const count = (xs, fn) => xs.filter(fn).length;
const excluded =
  /\b(hinge|frost|missile|prism|overclock|ember|tesla|pressure pump|mortar|gunner|cannon|laser|relic)\b/i;
const same = (x, y) => assert.deepEqual(x, y);

function preflight(game) {
  const { roster } = game;
  assert.ok(roster.parts.length >= 8 && roster.enemies.length >= 3 && roster.towers.length >= 2);
  assert.doesNotMatch(JSON.stringify(roster), excluded);
  console.log(game.id, JSON.stringify(roster));
  for (const seed of [1, 2, 3]) {
    const g = game.create(seed),
      a = [],
      b = [];
    for (let i = 0; i < waves; i++) {
      const { choices } = g.offer(a);
      const ids = choices.map((c) => c.id);
      same(
        ids,
        g.offer(b).choices.map((c) => c.id),
      );
      assert.doesNotMatch(JSON.stringify(choices.map((c) => [c.id, c.name])), excluded);
      assert.equal(new Set(ids).size, ids.length);
      if (i) {
        assert.equal(ids.length, 4);
        assert.ok(ids.includes('plain'));
      } else assert.ok([2, 3].includes(ids.length) && !ids.includes('plain'));
      a.push(game.pick(a, g.offer(a)));
      b.push(i ? 'plain' : ids.at(-1));
      const p = a.slice(0, -1);
      const r = resolve(g, p, a.at(-1), true);
      assert.ok(r.frames.length > 0);
      const { frames, ...rest } = r;
      same({ ...rest, frames: undefined }, resolve(game.create(seed), p, a.at(-1)));
      assert.equal(r.ticks, frames.length);
      assert.throws(() => resolve(g, p, '!retired'), /Unavailable/);
    }
  }
}

function session(game, map, deal, plan) {
  const g = game.create(map, deal);
  const cache = new Map(),
    offers = [];
  function play(policy, choose) {
    const path = [],
      steps = [];
    let hp = health;
    for (let i = 0; hp > 0 && i < waves; i++) {
      const offer = g.offer(path);
      const ids = offer.choices.map((c) => c.id);
      offers[i] ??= ids;
      same(offers[i], ids);
      const id = choose(path, offer);
      const key = JSON.stringify([...path, id]);
      if (!cache.has(key)) cache.set(key, resolve(g, path, id));
      const r = cache.get(key);
      assert.ok(Number.isInteger(r.damage) && r.damage >= 0 && Number.isInteger(r.ticks) && r.ticks > 0);
      assert.ok(Number.isInteger(r.kills) && Number.isInteger(r.spawned));
      assert.ok(Object.values(r.stats).every((v) => Number.isFinite(v)));
      path.push(id);
      hp -= r.damage;
      steps.push({ ...r, options: ids, hp: Math.max(0, hp) });
    }
    const code = encode(game, map, deal, steps);
    return {
      game: game.id,
      map,
      deal,
      policy,
      code,
      path,
      win: hp > 0,
      clean: hp === health,
      hp: Math.max(0, hp),
      wave: steps.length,
      damage: health - hp,
      steps,
    };
  }
  const informed = play('informed', game.pick);
  const first = play('first', (p, o) =>
    p.length ? o.choices.find((c) => c.id !== 'plain').id : informed.path[0],
  );
  const fixed = play('fixed', (p, o) => attack(plan, p, o));
  assert.equal(fixed.path[0], plan.starter);
  assert.ok(fixed.steps.slice(1).every((s) => s.options.includes('plain')));
  const plain = g.offer([]).choices.map(({ id }) => play('plain/' + id, (p) => (p.length ? 'plain' : id)));
  const line = [informed, first, fixed, ...plain];
  for (const test of line) {
    const replay = decode(games, test.code);
    same(replay.path, test.path);
    rows.push({
      game: game.id,
      map,
      deal,
      policy: test.policy,
      code: test.code,
      win: +test.win,
      hp: test.hp,
      wave: test.wave,
      rawDamage: test.damage,
      choices: test.path.join(' / '),
      damageByWave: test.steps.map((s) => s.damage).join(' / '),
    });
  }
  const subs = [];
  if (informed.win)
    for (let i = 1; i < waves; i++)
      if (informed.path[i] !== 'plain') {
        const sub = play('replace ' + i, (p) => (p.length === i ? 'plain' : informed.path[p.length]));
        subs.push({
          wave: i + 1,
          id: informed.path[i],
          code: sub.code,
          win: sub.win,
          hp: sub.hp,
          lastWave: sub.wave,
        });
      }
  const needed = subs.filter((s) => !s.win);
  traces.push({ game: game.id, map, deal, line, subs });
  return { map, deal, informed, first, fixed, plain, needed };
}

function summarize(game, runs) {
  const tally = (fn) => count(runs, fn);
  const stats = {};
  for (const key of ['informed', 'first', 'fixed']) {
    const wins = tally((r) => r[key].win);
    stats[key] = {
      wins,
      clean: tally((r) => r[key].clean),
      meanCore: runs.reduce((n, r) => n + r[key].hp, 0) / runs.length,
      wonOnlyByInformed: tally((r) => r.informed.win && !r[key].win),
      lostOnlyByInformed: tally((r) => !r.informed.win && r[key].win),
    };
  }
  stats.n = runs.length;
  stats.openings = runs.flatMap((r) => r.plain).length;
  stats.deadAtStart = runs.flatMap((r) => r.plain).filter((p) => p.steps[0].hp === 0).length;
  stats.plainAny = tally((r) => r.plain.some((p) => p.win));
  stats.survivePlainByWave = Array.from({ length: waves }, (_, i) =>
    tally((r) => r.plain.some((p) => p.steps[i]?.hp > 0)),
  );
  stats.dependsOnTwo = tally((r) => new Set(r.needed.map((s) => s.id)).size >= 2);
  const mixed = (xs) => xs.some((x) => x.informed.win) && xs.some((x) => !x.informed.win);
  stats.mixedMaps = count(maps, (m) => mixed(runs.filter((r) => r.map === m)));
  stats.mixedDeals = count(deals, (d) => mixed(runs.filter((r) => r.deal === d)));
  stats.flag =
    stats.fixed.wins >= runs.length * 0.5 && stats.informed.wins - stats.fixed.wins <= runs.length * 0.05;
  const best = runs.filter((r) => r.informed.win).sort((a, b) => score(b) - score(a))[0];
  function score(r) {
    return (
      (Number(!r.fixed.win) + Number(!r.first.win)) * 100 +
      new Set(r.needed.map((s) => s.id)).size * 12 +
      r.informed.hp
    );
  }
  const fail = runs.find((r) => !r.informed.win && r.fixed.win) || runs.find((r) => !r.informed.win);
  const example = best || runs[0];
  const opposite = runs.find((r) => r.map === example.map && !r.informed.win);
  const a = {};
  for (const [name, tr] of Object.entries({
    informed: example.informed,
    first: example.first,
    fixed: example.fixed,
    loss: fail?.informed,
    counter: fail?.fixed,
    redraw: opposite?.informed,
  })) {
    if (tr) a[name] = { code: tr.code, win: tr.win, hp: tr.hp, wave: tr.wave };
  }
  samples[game.id] = a;
  stats.example = { ...a, dependent: example.needed };
  return stats;
}

assert.equal(new Set(games.map((g) => g.id)).size, 4);
for (const game of games) preflight(game);
for (const game of games) {
  console.log('Training fixed order', game.id);
  plans[game.id] = train(game);
  assert.equal(typeof plans[game.id].starter, 'string');
  assert.ok(plans[game.id].priority.includes('plain'));
}
write('plans.json', plans);
for (const game of games) {
  console.log('Measuring', game.id);
  const runs = maps.flatMap((m) => deals.map((d) => session(game, m, d, plans[game.id])));
  summary[game.id] = summarize(game, runs);
  for (const m of maps.slice(0, 2))
    for (const d of deals.slice(0, 2))
      trees.push({ game: game.id, map: m, deal: d, result: audit(game, m, d) });
  console.log(JSON.stringify(summary[game.id]));
}
write('summary.json', summary);
write('examples.json', samples);
write('trees.json', trees);
writeFileSync(out + 'runs.json', JSON.stringify(traces) + '\n');
const quote = (x) => '"' + String(x).replaceAll('"', '""') + '"';
writeFileSync(
  out + 'results.csv',
  [Object.keys(rows[0]), ...rows.map(Object.values)].map((row) => row.map(quote).join(',')).join('\n') + '\n',
);
