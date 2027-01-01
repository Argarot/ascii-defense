// Combat runs at 20 Hz. Live waves, replays and instant resolution all use step.
// Only the event buffer depends on whether a view is present.
import { family } from './catalog.mjs';
import { point } from './islands.mjs';
import { aid, foe, formation, health } from './enemies.mjs';
import { event, distance2, fire, land, hazards } from './combat-weapons.mjs';

export function createBattle({ map, army, wave, towers, hp = 15, visual = true }) {
  const queue = formation(map, army, wave);
  const longest = Math.max(...map.roads.map(road => road.length - 1));
  const slowest = Math.min(...queue.map(order => foe(order.kind).speed));
  const positions = [...towers].sort((a,b) => a.site-b.site).map((tower,id) => ({
    ...tower, ...map.sites[tower.site], id, ready:0,
    shots:0,
  }));
  return {
    map, army, wave, hp, visual, towers:positions, queue, cursor:0, tick:0, done:false,
    deadline:(queue.at(-1)?.at ?? 0) + Math.ceil(longest / slowest) + 100,
    enemies:[], events:[], clouds:[], fires:[], impacts:new Map(),
    kills:0, leaks:0, stats:{}, defeated:{}, escaped:{},
  };
}

function advance(b) {
  while (b.cursor < b.queue.length && b.queue[b.cursor].at <= b.tick) {
    const { kind, lane } = b.queue[b.cursor++];
    const spec = foe(kind), maxHp = health(kind,b.wave);
    b.enemies.push({
      kind, lane, id:b.cursor, maxHp, hp:maxHp, speed:spec.speed,
      armour:spec.armour, metal:spec.metal, p:0, burnUntil:0, burnReady:0, aidReady:0,
    });
  }

  for (const e of b.enemies) {
    e.p += e.speed;
    e.remaining = b.map.roads[e.lane].length - 1 - e.p;
    const p = point(b.map,e.lane,e.p);
    e.x = p.x;
    e.y = p.y;
    if (e.remaining <= 0) {
      b.leaks++;
      b.hp = Math.max(0,b.hp-foe(e.kind).leak);
      b.escaped[e.kind] = (b.escaped[e.kind] ?? 0) + 1;
      event(b,'leak',e,e,'!','#ff685e',{kind:e.kind});
    }
  }
  b.enemies = b.enemies.filter(e => e.remaining > 0);
}

function heal(b, medic) {
  let injured;
  for (const e of b.enemies) {
    if (e.kind === 'infantry' && e.hp < e.maxHp && (!injured || e.hp < injured.hp)
      && distance2(medic,e) <= aid.range**2) injured = e;
  }
  if (!injured) return;
  medic.aidReady = b.tick + aid.period;
  injured.hp = Math.min(injured.hp+aid.heal,injured.maxHp);
  event(b,'heal',medic,injured,'+','#93ffa8');
}

function target(b,t) {
  const {range,minRange} = family(t.family);
  let best;
  for (const e of b.enemies) {
    if (e.hp <= 0) continue;
    const d = distance2(t,e);
    if (d > range**2 || d < minRange**2) continue;
    // The largest absolute progress can be a long way from the Core on
    // an unequal road. Compare remaining distance, then keep spawn order.
    if (!best || (t.family === 'sniper' && e.hp !== best.hp
      ? e.hp > best.hp : e.remaining < best.remaining)) best = e;
  }
  return best;
}

export function step(b) {
  if (b.done) return b;
  b.events.length = 0;
  b.clouds = b.clouds.filter(c => c.until > b.tick);
  b.fires = b.fires.filter(c => c.until > b.tick);
  advance(b);
  for (const e of b.enemies) if (e.kind === 'medic' && e.aidReady <= b.tick) heal(b,e);
  const arrivals = b.impacts.get(b.tick);
  if (arrivals) {
    b.impacts.delete(b.tick);
    for (const shell of arrivals) land(b,shell);
  }
  for (const tower of b.towers) {
    if (tower.ready > b.tick) continue;
    const aim = target(b,tower);
    if (!aim) continue;
    tower.ready = b.tick + family(tower.family).period;
    fire(b,tower,aim);
  }
  hazards(b);
  b.enemies = b.enemies.filter(e => e.hp > 0);
  ++b.tick;
  b.done = !b.hp || (b.cursor === b.queue.length && !b.enemies.length);
  if (!b.done && b.tick > b.deadline) throw new Error('Wave exceeded its longest possible travel time');
  return b;
}

export function finish(b) {
  while (!b.done) step(b);
  return b;
}
