// A deliberately stubborn player. All purchases, offers and fights use the live replay rules.
import assert from 'node:assert/strict';
import { argv, stdout } from 'node:process';
import { families, family, parts, compatible, coord } from '../catalog.mjs';
import { foes, formation } from '../enemies.mjs';
import { island } from '../islands.mjs';
import { act, decode, encode, start } from '../replay.mjs';

const weapons = ['gun', 'mg', 'sniper', 'grenade', 'artillery', 'flame'];
const opponents = ['infantry', 'bike', 'truck', 'armoured', 'tank', 'medic'];
const priority = ['explosive', 'split', 'ap', 'napalm', 'gas', 'incendiary', 'magnet'];
const mixed = ['mg', 'grenade', 'sniper', 'mg', 'grenade', 'flame'];
const plans = [...weapons, 'mixed'];
const seeds = [7311, 7312, 7313, 7314, 7322];
const scenarios = seeds.flatMap((seed, i) =>
  [8100, 8101, 8102].map((army, j) => ({
    seed,
    army,
    draw: 9100 + 3 * i + j,
  })),
);

for (const [catalog, ids] of [
  [families, weapons],
  [foes, opponents],
  [parts, priority],
]) {
  assert.deepEqual(new Set(catalog.map((item) => item.id)), new Set(ids));
}
assert.equal(new Set(seeds.map((seed) => island(seed).layout)).size, 5);
for (const { seed, army } of scenarios) {
  for (let wave = 1; wave <= 6; wave++) {
    assert.ok(formation(island(seed), army, wave).every((e) => opponents.includes(e.kind)));
  }
}

// Count road cells in the firing ring. A lane's first few cells are worth
// more than its twentieth. Shared road counts for each lane using it.
function purchases(map, plan) {
  const order = plan === 'mixed' ? mixed : Array(Math.floor(300 / family(plan).cost)).fill(plan);
  const used = new Set();
  const covered = map.roads.map(() => 4);
  return order.map((id) => {
    const { range, minRange } = family(id);
    let best;
    map.sites.forEach(({ x, y, terrain }, site) => {
      if (terrain !== 'ready' || used.has(site)) return;
      const counts = map.roads.map(
        (road) =>
          road.filter((p) => {
            const d = (x - p.x) ** 2 + (y - p.y) ** 2;
            return d <= range ** 2 && d >= minRange ** 2;
          }).length,
      );
      const score = counts.reduce((sum, n, lane) => sum + Math.log1p(n / covered[lane]), 0);
      if (!best || score > best.score) best = { score, site, counts };
    });
    assert.ok(best?.score > 0);
    used.add(best.site);
    best.counts.forEach((n, lane) => {
      covered[lane] += n;
    });
    return ['buy', best.site, id];
  });
}

function kit(id, known, preference = priority) {
  const result = [];
  while (result.length < 3) {
    const next = preference.find((k) => known.includes(k) && compatible(id, result, k));
    if (!next) break;
    result.push(next);
  }
  return result;
}

function run(config, plan, equip, order, firstUsable = false) {
  let s = start(config);
  const trace = [];
  const go = (action) => {
    const next = act(s, action);
    assert.notEqual(next, s, JSON.stringify({ config, plan, action }));
    s = next;
  };
  let before;
  while (!s.complete) {
    const offered = s.cards;
    if (s.draft) {
      assert.ok(s.cards.every((k) => priority.includes(k)));
      const preferred = firstUsable
        ? s.cards.find(k => s.towers.some(t => t.parts.length < 3 && compatible(t.family, t.parts, k)))
        : priority.find(
            (k) => s.cards.includes(k) && order.some(([, , id]) => kit(id, [...s.known, k]).includes(k)),
          );
      go(['choose', equip && preferred ? s.cards.indexOf(preferred) : -1]);
    }
    for (const buy of order.slice(s.towers.length)) {
      if (s.scrap < family(buy[2]).cost) break;
      go(buy);
    }
    for (const t of s.towers) {
      const wanted = kit(t.family, s.known, firstUsable ? s.known : priority);
      if (wanted.length === t.parts.length && wanted.every((k) => t.parts.includes(k))) continue;
      // Unfit in reverse order so no shell is left without its prerequisite.
      for (const k of [...t.parts].reverse()) go(['fit', t.site, k]);
      for (const k of wanted) go(['fit', t.site, k]);
    }
    before = s;
    go(['wave']);
    trace.push({ wave: before.wave, hp: s.hp, offered, known: s.known, sites: s.towers.map((t) => t.site) });
  }
  assert.deepEqual(
    s.actions.filter(([op]) => op === 'buy'),
    order.slice(0, s.towers.length),
  );
  assert.ok(s.hp === 0 || before.wave === 6);
  const shared = s.known.filter(
    (k) => new Set(s.towers.filter((t) => t.parts.includes(k)).map((t) => t.family)).size >= 2,
  );
  return { hp: s.hp, shared, trace, before };
}

const print = (row) => stdout.write(JSON.stringify(row) + '\n');
if (argv[2] === '--first-usable') {
  // A third arm for the strongest fixed order. Read eligibility, ignore
  // names, descriptions and all later offers once the three slots fill.
  for (const config of scenarios) {
    const order = purchases(island(config.seed), 'gun');
    const { hp, before } = run(config, 'gun', true, order, true);
    assert.ok(before.known.length <= 3);
    assert.ok(before.towers.every(t => t.parts.join() === before.known.join()));
    print({ config, hp, kit: before.known });
  }
} else if (argv[2] === '--without-explosive') {
  // A separate counterexample search. No draw in the main grid omitted explosive.
  const order = purchases(island(7313), 'gun');
  for (const original of scenarios.filter((c) => c.seed === 7313)) {
    const config = { ...original, draw: 9140 };
    const { hp, trace, before } = run(config, 'gun', true, order);
    assert.ok(trace.every((wave) => !wave.offered.includes('explosive')));
    print({ config, hp, kit: before.towers[0].parts, trace });
  }
} else if (argv[2]) {
  const [, , plan, seed, army, option] = argv;
  const config = scenarios.find((c) => c.seed === Number(seed) && c.army === Number(army));
  assert.ok(config && plans.includes(plan) && (!option || option === 'skip'));
  const { hp, trace, before, shared } = run(config, plan, !option, purchases(island(config.seed), plan));
  const hash = encode(before);
  assert.deepEqual(decode(hash), before);
  const towers = before.towers.map((t) => ({ ...t, cell: coord(before.map.sites[t.site]) }));
  print({ config, plan, hp, trace, towers, shared, hash });
} else {
  for (const plan of plans) {
    const orders = new Map(seeds.map((seed) => [seed, purchases(island(seed), plan)]));
    const rows = scenarios.map((config) => {
      const play = (equip) => run(config, plan, equip, orders.get(config.seed));
      const a = play(false),
        b = play(true);
      for (let i = 0; i < Math.min(a.trace.length, b.trace.length); i++) {
        assert.deepEqual(a.trace[i].sites, b.trace[i].sites);
      }
      const full = b.before.towers.some((t) =>
        ['ap', 'explosive', 'split'].every((k) => t.parts.includes(k)),
      );
      return { skip: a.hp, fit: b.hp, shared: b.shared, full };
    });
    const count = (f) => rows.filter(f).length;
    print({
      plan,
      skip: count((r) => r.skip),
      fit: count((r) => r.fit),
      gained: count((r) => !r.skip && r.fit),
      lost: count((r) => r.skip && !r.fit),
      shared: count((r) => r.shared.length),
      perfect: count((r) => r.fit === 15),
      apExplosiveSplit: count((r) => r.full),
      hp: rows.map((r) => [r.skip, r.fit]),
    });
  }
}
