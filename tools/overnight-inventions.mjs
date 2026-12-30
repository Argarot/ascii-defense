// Run at the repository root. One optional seed prints the complete orders.
import { strict as assert } from 'node:assert';
import { buildSync } from 'esbuild';

const { outputFiles } = buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { Battle, TICK_HZ, WAVE_TICKS } from '@ascii-defense/engine';
      export { board } from './packages/harness/src/lab/forge/board.ts';
      export { encounter } from './packages/harness/src/lab/forge/encounter.ts';
      export { forgeTrial } from './packages/harness/src/lab/forge/trial.ts';
      export * from './packages/harness/src/lab/overnight/inventions.ts';
    `,
  },
  bundle: true, platform: 'node', format: 'esm', write: false,
});
const { Battle, TICK_HZ, WAVE_TICKS, board, encounter, forgeTrial, opening, fight, firstHand, secondHand, plan } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));

// Replay the ordinary control in Battle, including the shared first wave.
// Capture resources at the kill-ten check before any candidate can fire.
function mirror(map, army) {
  const r = forgeTrial(map, encounter(army, map.island.seed, false), { opening, repeat: ['cannon'] });
  const live = new Battle(map.island, army);
  let i = 0, drop;
  for (let t = 0; t < r.tick; t++) {
    if (!drop && t % (2 * TICK_HZ) === 0) {
      const { hp, kills, scrap } = live.snapshot();
      if (kills >= 10) drop = { at: t, hp, kills, scrap };
    }
    while (r.times[i] === t) {
      assert.equal(live.command({ type: 'build', kind: r.kinds[i], cell: r.sites[i] }), null);
      i++;
    }
    if (!t) assert.equal(live.command({ type: 'start' }), null);
    live.step();
  }
  const frame = live.snapshot();
  for (const key of ['tick', 'hp', 'scrap', 'kills']) assert.equal(frame[key], r[key], key);
  assert.equal(frame.phase, r.won ? 'won' : 'lost');
  assert(drop.at < WAVE_TICKS && drop.at <= r.times[2]);
  return { ...drop, sites: r.sites.slice(0, 2) };
}

const armies = ['convoy', 'swarm', 'raid'];
const [island, ...extra] = process.argv.slice(2);
if (extra.length || (island !== undefined && !/^\d{1,6}$/.test(island))) throw Error('Expected one optional seed');
const start = Number(island ?? 82600), size = island === undefined ? 24 : 1;
const late = 3 * WAVE_TICKS;
const rows = [];
const buys = (r, from = 0, until = Infinity) => r.times.flatMap((t, i) =>
  t >= from && t < until ? [t + '/' + r.kinds[i] + '@' + r.sites[i]] : []);
const next = (r, at) => r.kinds[r.times.findIndex(t => t >= at)] ?? '-';
let games = 0, equal = 0;
for (let seed = start; seed < start + size; seed++) {
  const map = board(seed);
  for (const army of armies) {
    const scenario = encounter(army, seed);
    const drop = mirror(map, army);
    for (const denied of [false, true]) {
      // A forecast commits to the spare *before* drawing the second hand.
      const retain = (army === 'convoy') !== denied ? 'payload' : 'trigger';
      function same(spare) {
        const parts = plan(seed, denied, 'parts', spare);
        assert.deepEqual(plan(seed, denied, 'cards', spare).orders, parts.orders);
        equal++;
        return parts;
      }
      const plans = {
        first: same(), swap: plan(seed, denied, 'parts', undefined, 'swap'),
        diagonal: plan(seed, denied, 'diagonal'), crossed: plan(seed, denied, 'crossed'),
        fresh: plan(seed, denied, 'cards', 'fresh'),
        trigger: same('trigger'), payload: same('payload'),
        gunTrigger: plan(seed, denied, 'parts', 'trigger', 'gunner'),
        gunPayload: plan(seed, denied, 'parts', 'payload', 'gunner'),
      };
      // Each equivalent order has already passed a separate offer-access check.
      const reuse = denied ? { diagonal: 'first' } : { diagonal: 'first', gunPayload: 'payload' };
      const results = {};
      for (const [key, order] of Object.entries(plans)) {
        if (reuse[key]) {
          assert.deepEqual(order.orders, plans[reuse[key]].orders);
          results[key] = results[reuse[key]];
          continue;
        }
        const r = fight(map, scenario, order);
        games++;
        assert.deepEqual(r.sites.slice(0, 2), drop.sites);
        assert.equal(r.assembled[0], drop.at);
        assert.equal(r.fitting, 0);
        results[key] = r;
      }
      for (const key of ['fresh', 'trigger', 'payload', 'gunTrigger', 'gunPayload']) {
        const r = results[key];
        assert.deepEqual(buys(r, 0, late), buys(results.first, 0, late));
        assert.deepEqual(r.assembled, results.first.tick > late ? [drop.at, late] : [drop.at]);
      }
      rows.push({ seed, army, denied, ...results, forecast: results[retain] });
      if (island !== undefined) {
        console.log({ seed, army, denied, drop, hand: firstHand(denied), retain });
        for (const [id, r] of Object.entries(results)) {
          const spare = id.startsWith('gun') ? id.slice(3).toLowerCase() : id;
          const hand = r.assembled.length > 1 ? secondHand(seed, denied, spare) : undefined;
          console.log(id, JSON.stringify({ hand, learned: r.learned, at: r.assembled, hp: r.hp, tick: r.tick,
            leak: r.firstLeak, kills: r.kills, scrap: r.scrap, activations: r.activations, fits: r.fits,
            buys: buys(r) }));
        }
      }
    }
  }
}

const count = (list, f) => list.filter(f).length;
const cases = list => list.map(r => r.seed + '/' + r.army).join(' ');
function compare(group, a, b, at) {
  const gained = group.filter(r => r[b].won && !r[a].won);
  const lost = group.filter(r => !r[b].won && r[a].won);
  console.log(a, 'to', b, 'gained', gained.length, cases(gained), 'lost', lost.length, cases(lost),
    'higher HP', count(group, r => r[b].hp > r[a].hp), 'lower HP', count(group, r => r[b].hp < r[a].hp),
    'different next family', count(group, r => next(r[a], at) !== next(r[b], at)));
}
console.log(games, 'candidate runs,', equal, 'parts vs cards orders matched,', rows.length / 2, 'ordinary Battle replays');
const present = rows.filter(r => !r.denied), denied = rows.filter(r => r.denied);
for (const group of [present, denied]) {
  const ids = ['first', 'swap', 'diagonal', 'crossed', 'fresh', 'trigger', 'payload', 'gunTrigger', 'gunPayload', 'forecast'];
  console.log(group[0].denied ? 'Glass withheld' : 'Glass available');
  console.table(ids.map(id => ({
    id, ...Object.fromEntries(armies.map(a => [a, count(group, r => r.army === a && r[id].won)])),
    wins: count(group, r => r[id].won), full: count(group, r => r[id].hp === 20),
    lateOffer: count(group, r => r[id].assembled.length > 1),
    boughtLate: count(group, r => next(r[id], late) !== '-'),
  })));
  compare(group, 'swap', 'first', 1);
  compare(group, 'crossed', 'first', 1);
  for (const [a, b] of [['first', 'forecast'], ['fresh', 'forecast'], ['trigger', 'payload'],
    ['gunTrigger', 'gunPayload'], ['gunTrigger', 'trigger'], ['gunPayload', 'payload']]) compare(group, a, b, late);
}
const pairs = present.map((r, i) => ({ ...r, denied: denied[i].first, swapped: denied[i].swap }));
compare(pairs, 'first', 'denied', 1);
console.log('Both win and both swaps fail', cases(pairs.filter(r =>
  r.first.won && r.denied.won && !r.swap.won && !r.swapped.won)));
