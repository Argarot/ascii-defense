// All playback speeds, replays and instant waves advance through the same
// 20 Hz loop. Equipment comes from the forecast before towers are inspected.
import { effective } from './catalog.mjs';
import { foe, foes, formation, health } from './enemies.mjs';
import { canTarget, compareArrival, count, event, maxPush, minSpeed, position, recordOptic } from './battle.mjs';
import { equip, support } from './defences.mjs';
import { fire, land, mines } from './weapons.mjs';
import { hazards } from './payloads.mjs';

const slowest = Math.min(...foes.map(f => f.speed));

// Lab controls leave the actual wave and every named random stream intact.
export function createBattle({
  map, army, wave, towers, hp = 15, visual = true, noGear = false, sameHealth = false,
}) {
  const orders = formation(map,army,wave);
  const queue = noGear ? orders.map(order => ({...order,gear:null})) : orders;
  const longest = Math.max(...map.roads.map(road => road.length - 1));
  const positions = [...towers].sort((a,b) => a.site-b.site).map((t,id) => ({
    ...t, ...map.sites[t.site], id, ready:0, shots:0, parts:[...t.parts],
    spec:effective(t.family,t.parts),
    unscopedRange:t.parts.includes('optic')
      ? effective(t.family,t.parts.filter(key => key !== 'optic')).range : null,
  }));
  return {
    map, army, wave, healthWave:sameHealth ? 1 : wave, hp, visual,
    towers:positions, queue, cursor:0, tick:0, done:false,
    deadline:(queue.at(-1)?.at ?? 0) + Math.ceil((longest+maxPush)/(slowest*minSpeed)) + 2,
    enemies:[], events:[], clouds:[], fires:[], smokes:[], mines:[], impacts:new Map(),
    kills:0, leaks:0, stats:{}, gearStats:{}, damageByFamily:{}, defeated:{}, escaped:{},
  };
}

function advance(b) {
  while (b.cursor < b.queue.length && b.queue[b.cursor].at <= b.tick) {
    const {kind,lane,gear = null} = b.queue[b.cursor++];
    const spec = foe(kind), maxHp = health(kind,b.healthWave);
    // Keep a common shape as different equipment and ammunition take effect.
    const e = {
      kind, lane, gear, id:b.cursor, maxHp, hp:maxHp,
      armour:spec.armour, metal:spec.metal, air:spec.airborne,
      speed:spec.speed, velocity:spec.speed, p:0, x:0, y:0, remaining:0,
      guard:undefined, gearReady:undefined, smoked:false, aidReady:0, disabledUntil:0,
      traceUntil:0, otherTraceUntil:0, traceFrom:null,
      acidUntil:0, acidReady:0, acidFrom:null,
      burnUntil:0, burnReady:0, burnFrom:null, plasmaUntil:0, plasmaFrom:null,
      slowUntil:0, slowFactor:1, pushBudget:maxPush,
    };
    equip(b,e);
    b.enemies.push(e);
  }

  let alive = 0;
  for (const e of b.enemies) {
    if (e.slowUntil < b.tick) e.slowFactor = 1;
    e.velocity = e.speed * e.slowFactor;
    e.p += e.velocity;
    position(b,e);
    if (e.remaining > 1e-9) {
      b.enemies[alive++] = e;
    } else {
      e.hp = 0; // Delayed shots may still hold a reference.
      b.leaks++;
      b.hp = Math.max(0,b.hp-foe(e.kind).leak);
      b.escaped[e.kind] = (b.escaped[e.kind] ?? 0) + 1;
      event(b,'leak',e,e,'!','#ff685e',{kind:e.kind});
    }
  }
  b.enemies.length = alive;
}

function preferred(id, e, best) {
  if (id === 'sniper' && e.hp !== best.hp) return e.hp > best.hp;
  if (id === 'harpoon') {
    const vehicle = e.metal && !e.air;
    if (vehicle !== (best.metal && !best.air)) return vehicle;
  }
  // Compare remaining distance on unequal roads. Preserve spawn order on ties.
  return e.remaining < best.remaining;
}

function target(b, t) {
  const smart = t.parts.includes('smart') && t.spec.tags.includes('bullet');
  let best, first;
  for (const e of b.enemies) {
    if (!canTarget(b,t,e)) continue;
    if (!best || preferred(t.family,e,best)) best = e;
    if (smart && (!first || compareArrival(e,first) < 0)) first = e;
  }
  if (first && first !== best) {
    best = first;
    count(b,'smart');
  }
  if (best) recordOptic(b,t,best);
  return best;
}

export function step(b) {
  if (b.done) return b;
  b.events.length = 0;
  advance(b);
  support(b);
  const arrivals = b.impacts.get(b.tick);
  if (arrivals) {
    b.impacts.delete(b.tick);
    for (const shell of arrivals) land(b,shell);
  }
  mines(b);
  for (const t of b.towers) {
    if (t.ready > b.tick || t.family === 'mine') continue;
    const aim = target(b,t);
    if (!aim) continue;
    t.ready = b.tick + t.spec.period;
    fire(b,t,aim);
    t.shots++;
  }
  hazards(b);
  let alive = 0;
  for (const e of b.enemies) if (e.hp > 0) b.enemies[alive++] = e;
  b.enemies.length = alive;
  b.tick++;
  b.done = b.hp <= 0 || (b.cursor === b.queue.length && !b.enemies.length);
  if (!b.done && b.tick > b.deadline) throw new Error('Wave exceeded its longest possible travel time');
  return b;
}

export function finish(b) {
  while (!b.done) step(b);
  return b;
}
