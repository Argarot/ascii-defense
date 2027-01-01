// Deterministic combat shared by the real-time board, instant replays and the lab.
// Only the drawing event list is optional. All times are ticks at 20 Hz.
import { transmit } from './relay.mjs';
import { family } from './catalog.mjs';
import { point, applyTerrain } from './islands.mjs';
import { foes, formation, health, onTick, onDeath, onHit } from './enemies.mjs';

const pressure = [1, 1.2, 1.6, 2.05, 2.55, 3.1];
const kinds = new Map(foes.map(f => [f.id, f]));
const squared = (a, b) => (a.x-b.x)**2 + (a.y-b.y)**2;
const dist = (a, b) => Math.sqrt(squared(a, b));
const first = (a, b) => b.p - a.p || a.id - b.id;
const alive = e => e.hp > 0 && !e.leaked;

export function spawnHealth(kind, wave, threatVersion) {
  return Math.round(health(kind, wave) * (threatVersion >= 2 ? pressure[wave - 1] : 1));
}

export function createBattle({ map, army, wave, towers, links = [], hp = 15, visual = true, config, version = config?.version ?? 1 }) {
  const threatVersion = config?.build ? 1 : version;
  const positions = [...towers].sort((a, b) => a.site - b.site).map((tower, id) => ({
    ...tower, ...map.sites[tower.site], id, ready: 0, memory: {},
  }));
  return {
    map, army, wave, threatVersion, towers: positions, links, hp, visual, version, tick: 0, done: false,
    enemies: [], events: [], kills: 0, leaks: 0, stats: {}, defeated: {}, escaped: {},
    queue: formation(army, wave, threatVersion), cursor: 0, later: new Map(),
  };
}

function move(b, e, lane, progress) {
  if (!alive(e)) return;
  e.lane = lane;
  e.p = Math.max(0, Math.min(progress, b.map.roads[lane].length - 1));
  const xy = point(b.map, lane, e.p);
  e.x = xy.x;
  e.y = xy.y;
}

function context(b, owner) {
  const c = {
    b, tick: b.tick, enemies: b.enemies, towers: b.towers, dist,
    has: id => !!owner?.parts.includes(id),
    mark(id) {
      b.stats[id] = (b.stats[id] ?? 0) + 1;
      if (owner && b.links.length) transmit(c, owner, id);
    },
    fx(type, from, to, glyph = '*', color = '#ffd495') {
      if (b.visual) b.events.push({ type, x: from.x, y: from.y, tx: to.x, ty: to.y, glyph, color, tick: b.tick });
    },
    hit(e, amount) {
      if (!alive(e) || amount <= 0) return false;
      const damage = onHit(c, e, amount);
      if (!alive(e)) return false;
      e.hp = Math.max(0, e.hp - Math.max(0, damage));
      if (e.hp > 0) return false;
      b.kills++;
      b.defeated[e.kind] = (b.defeated[e.kind] || 0) + 1;
      c.fx('burst', e, e, '*', kinds.get(e.kind).color);
      onDeath(c, e);
      return true;
    },
    push(e, tiles) { move(b, e, e.lane, e.p - tiles); },
    move(e, lane, p) { move(b, e, lane, p); },
    slow(e, ticks) { e.slowUntil = Math.max(e.slowUntil, b.tick + ticks); },
    near(p, r) { return b.enemies.filter(e => alive(e) && squared(p, e) <= r*r).sort(first); },
    later(delay, fn) {
      const at = b.tick + Math.max(1, Math.ceil(delay));
      if (!b.later.has(at)) b.later.set(at, []);
      b.later.get(at).push({ owner, fn });
    },
  };
  return c;
}

export function step(b) {
  if (b.done) return b;
  b.events.length = 0;
  while (b.cursor < b.queue.length && b.queue[b.cursor].at <= b.tick) {
    const { lane, kind } = b.queue[b.cursor++];
    const maxHp = spawnHealth(kind, b.wave, b.threatVersion);
    const e = { id: b.cursor, kind, hp: maxHp, maxHp, speed: kinds.get(kind).speed,
      slowUntil: 0, tags: {}, leaked: false };
    move(b, e, lane, 0);
    b.enemies.push(e);
  }
  const effects = b.later.get(b.tick);
  if (effects) {
    b.later.delete(b.tick);
    for (const { owner, fn } of effects) fn(context(b, owner));
  }
  const c = context(b);
  for (const e of b.enemies) {
    if (!alive(e)) continue;
    onTick(c, e);
    if (!alive(e)) continue;
    move(b, e, e.lane, e.p + e.speed * (e.slowUntil > b.tick ? 0.5 : 1));
    if (e.p >= b.map.roads[e.lane].length - 1) {
      e.leaked = true;
      b.hp = Math.max(0, b.hp - 1);
      b.leaks++;
      b.escaped[e.kind] = (b.escaped[e.kind] ?? 0) + 1;
      c.fx('ring', e, e, '!', '#ff685e');
    }
  }
  if (b.leaks) b.enemies = b.enemies.filter(e => !e.leaked);
  for (const t of b.towers) {
    if (t.ready > b.tick) continue;
    const f = family(t.family);
    let lead;
    for (const e of b.enemies) {
      if (alive(e) && (!lead || first(e, lead) < 0) && squared(t, e) <= f.range**2) lead = e;
    }
    if (!lead) continue;
    const shot = context(b, t);
    t.ready = b.tick + f.period;
    applyTerrain(shot, t, lead);
    if (alive(lead)) f.fire(shot, t, lead);
  }
  b.enemies = b.enemies.filter(alive);
  ++b.tick;
  b.done = !b.hp || (b.cursor === b.queue.length && !b.enemies.length);
  if (b.tick >= 1200 && !b.done) {
    b.timeout = b.done = true;
    b.hp = 0;
  }
  return b;
}

export function finish(b) {
  while (!b.done) step(b);
  return b;
}
