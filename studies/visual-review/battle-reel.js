// An isolated art reference reel. Never imported by the playable application.
import { Battle, generateCellIsland, TICK_HZ } from '@ascii-defense/engine';
import { UNITS, routePoint } from '../../packages/engine/src/crossing/foes';

export const island = generateCellIsland(43);
export function record(arrivals, kit = {}, linked = false) {
  const battle = new Battle(island);
  const cell = (x, y) => x + y * island.width;
  function order(input) {
    const error = battle.command(input);
    if (error) throw Error(error);
  }
  // Stage a mixed wave with all families. Everything after setup (aim, hits,
  // speed, exposure, pulses, child spawns, etc.) comes from the real battle.
  battle.waves = [{ arrivals: arrivals.sort((a, b) => a.at - b.at) }];
  battle.scrap = (linked ? 2200 : 1400) + Object.keys(kit).length * 200;
  for (const [kind, x, y, facing] of [
    ['gun', 6, 11],
    ['frost', 9, 13],
    ['mortar', 11, 11, 1],
    ['tesla', 13, 17],
    ['laser', 18, 16, 2],
    ['missile', 15, 18],
  ]) {
    if (island.cells[cell(x, y)] === 'rough') order({ type: 'foundation', cell: cell(x, y) });
    order({ type: 'build', kind, cell: cell(x, y), facing });
    if (kit[kind]) order({ type: 'specialise', cell: cell(x, y), branch: kit[kind] });
  }
  if (linked) {
    // Keep the old positions for every earlier study. In Gunworks show
    // a real overlap, using only legal sites and the engine's own orders.
    const guns = battle.snapshot().guns;
    const occupied = new Set(guns.map((gun) => gun.cell));
    const neighbours = (id) =>
      [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => id + dy * island.width + dx));
    const available = (id) => !occupied.has(id) && ['ready', 'rough'].includes(island.cells[id]);
    const count = (id) => neighbours(id).filter((n) => guns.some((g) => g.cell === n)).length;
    // Place the pair to either side if possible. Avoid two tall
    // relics directly in front of a short starter weapon.
    function sockets(id) {
      const score = (n) => {
        const dx = n % island.width - id % island.width;
        const dy = Math.floor(n / island.width) - Math.floor(id / island.width);
        return Math.abs(dx - 0.4 * dy) + count(n) * 0.22;
      };
      return neighbours(id).filter(available).sort((a, b) => score(b) - score(a));
    }
    function seat(relic, id) {
      if (island.cells[id] === 'rough') order({ type: 'foundation', cell: id });
      order({ type: 'relic', relic, cell: id });
      occupied.add(id);
    }
    seat('haste', cell(16, 17));
    const pair = guns.find((g) => g.kind === 'mortar' && sockets(g.cell).length >= 2)
      ?? guns.find((g) => sockets(g.cell).length >= 2);
    const [prism, ember] = sockets(pair.cell);
    seat('range', prism);
    seat('power', ember);
  } else {
    for (const [relic, x, y] of [
      ['power', 10, 15],
      ['range', 12, 15],
      ['haste', 16, 17],
    ])
      order({ type: 'relic', relic, cell: cell(x, y) });
  }
  order({ type: 'start' });
  const frames = [];
  for (let t = 0; t <= 26 * TICK_HZ && battle.snapshot().phase === 'running'; t++) {
    const frame = battle.snapshot();
    const track = new Map(battle.enemies.map((e) => [e.body.id, e]));
    for (const body of frame.enemies) {
      const { route, progress } = track.get(body.id);
      body.route = route;
      body.distance = progress / UNITS;
    }
    frames.push(frame);
    battle.step();
  }
  const first = 11 * TICK_HZ;
  const last = Math.min(frames.length - 1, first + 14 * TICK_HZ);
  function sample(tick) {
    const i = Math.floor(tick);
    const a = frames[i],
      b = frames[i + 1] ?? a;
    const next = new Map(b.enemies.map((body) => [body.id, body.distance]));
    const enemies = a.enemies.map((body) => {
      const distance = body.distance + ((next.get(body.id) ?? body.distance) - body.distance) * (tick - i);
      return { ...body, distance, ...routePoint(body.route, distance * UNITS, island.width) };
    });
    return { ...a, tick, enemies };
  }
  const duration = (last - first) / TICK_HZ;

  return { first, last, sample, duration };
}
