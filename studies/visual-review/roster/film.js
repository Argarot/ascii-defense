// An isolated art reference reel. Never imported by the playable application.
import { Battle, generateCellIsland, TICK_HZ } from '@ascii-defense/engine';
import { UNITS, routePoint } from '../../../packages/engine/src/crossing/foes';

export const island = generateCellIsland(43);
const battle = new Battle(island);
const cell = (x, y) => x + y * island.width;
function order(input) {
  const error = battle.command(input);
  if (error) throw Error(error);
}
// Stage a mixed wave with all families. Everything after setup (aim, hits,
// speed, exposure, pulses, child spawns, etc.) comes from the real battle.
const trains = [
  ['hinge', 'scout', 'guard', 'drummer', 'heavy', 'scout', 'carrier', 'courser', 'guard', 'scout'],
  ['heavy', 'guard', 'carrier', 'courser', 'hinge', 'guard', 'drummer', 'scout', 'courser', 'scout'],
];
const arrivals = [];
for (const [lane, train] of trains.entries()) {
  let at = lane ? 5 : 0;
  for (let n = 0; n < 48; n++) {
    const kind = train[n % train.length];
    arrivals.push({ at, lane, kind });
    at += kind === 'hinge' ? 37 : kind === 'heavy' ? 12 : kind === 'scout' ? 6 : 10;
  }
}
battle.waves = [{ arrivals: arrivals.sort((a, b) => a.at - b.at) }];
battle.scrap = 1400;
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
}
for (const [relic, x, y] of [
  ['power', 10, 15],
  ['range', 12, 15],
  ['haste', 16, 17],
])
  order({ type: 'relic', relic, cell: cell(x, y) });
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
export const first = 11 * TICK_HZ;
export const last = Math.min(frames.length - 1, first + 14 * TICK_HZ);
export function sample(tick) {
  const i = Math.floor(tick);
  const a = frames[i],
    b = frames[i + 1];
  const next = new Map(b.enemies.map((body) => [body.id, body.distance]));
  const enemies = a.enemies.map((body) => {
    const distance = body.distance + ((next.get(body.id) ?? body.distance) - body.distance) * (tick - i);
    return { ...body, distance, ...routePoint(body.route, distance * UNITS, island.width) };
  });
  return { ...a, tick, enemies };
}
export function atDistance(body, delta) {
  const d = Math.max(0, Math.min(body.route.length - 1, body.distance + delta));
  return { ...body, ...routePoint(body.route, d * UNITS, island.width) };
}
export const duration = (last - first) / TICK_HZ;
