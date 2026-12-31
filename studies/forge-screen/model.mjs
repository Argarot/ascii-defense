import { generateCellIsland } from '../../packages/engine/src/crossing/cellIsland.ts';
import { routePoint, UNITS } from '../../packages/engine/src/crossing/foes.ts';
import { TICK_HZ as hz } from '../../packages/engine/src/sim/sim.ts';

export { hz };
export const seeds = [41, 42, 43, 44],
  threats = ['mender', 'bolter'];
export const purchases = ['press', 'bell'];
export const hands = ['skip', 'rivets', 'extractor', 'both', 'echo', 'imprint'];
export const reach = 3.5,
  price = 60,
  core = 4;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function board(seed) {
  if (!seeds.includes(seed)) throw Error('Unknown island');
  const { width, cells, routes } = generateCellIsland(seed);
  const route = routes[0];
  const xy = (c) => ({ x: (c % width) + 0.5, y: Math.floor(c / width) + 0.5 });
  const road = route.slice(0, -1).map(xy);
  const pads = cells
    .flatMap((v, cell) => {
      if (v !== 'ready') return [];
      const p = xy(cell),
        cover = road.map((a) => distance(p, a) <= reach);
      return [{ ...p, cell, count: cover.filter(Boolean).length, first: cover.indexOf(true) }];
    })
    .sort((a, b) => b.count - a.count || a.first - b.first || a.cell - b.cell);
  return { seed, width, route, cells, pads: pads.slice(0, 2), xy };
}

// One fixed opening, followed by a single staged offer and a purchase.
// All effects, including secondary kills, use the same death resolution.
export function run(map, threat, purchase, hand, capture = false) {
  if (!threats.includes(threat) || !purchases.includes(purchase) || !hands.includes(hand))
    throw Error('Unknown candidate');
  const { pads, route, width } = map;
  const events = [],
    frames = [],
    units = [],
    waves = [],
    echoes = [];
  const shots = [],
    towers = [{ ...pads[0], kind: 'press', next: 0, id: -1, chain: 0 }];
  let tick = 0,
    breaches = 0,
    scrap = price,
    decision,
    wave = 1;
  const log = (action, details = {}) => events.push({ tick, action, ...details });
  function buy(at, kind) {
    if (scrap < price) throw Error('Cannot afford ' + kind);
    scrap -= price;
    log('buy', { kind, cell: pads[at].cell, scrap });
  }
  buy(0, 'press');
  const point = (a) => ({ x: a.x, y: a.y });
  function line(a, b, kind) {
    if (capture) shots.push({ a: point(a), b: point(b), kind, end: tick + 4 });
  }
  const live = () => units.filter((u) => u.hp > 0).sort((a, b) => b.p - a.p || a.id - b.id);
  function release(u, why) {
    const n = u.pins;
    u.pins = 0;
    for (let i = 0; i < n; i++) {
      const v = live().find((a) => a.p < u.p && u.p - a.p <= 2.5 * UNITS);
      log(why, { id: u.id, to: v?.id ?? null });
      if (v) {
        line(u, v, 'pin');
        hit(v, 15, 'pin');
      }
    }
  }
  function hit(u, damage, source) {
    if (u.hp <= 0) return;
    const first = source === 0,
      second = source === 1;
    if (wave === 2 && first && (hand === 'rivets' || hand === 'both') && u.pins < 3) {
      u.pins++;
      log('embed', { id: u.id });
    }
    if (first) u.tag = tick;
    u.hp = Math.max(0, u.hp - damage);
    log('hit', { id: u.id, source, hp: u.hp });
    if (!u.hp) {
      log('kill', { id: u.id });
      if (wave === 1) {
        scrap += 20;
        log('earn', { scrap });
      }
      const marked = hand === 'imprint' && tick - u.tag < hz;
      if (wave === 2 && ((first && hand === 'echo') || marked)) {
        echoes.push({ ...point(u), due: tick + 15 });
        log('mark', { id: u.id, source });
      }
      release(u, 'death');
    } else {
      if (second && (hand === 'both' || hand === 'extractor') && u.pins) release(u, 'pull');
      if (u.kind === 'bolter' && !u.rush) {
        u.rush = tick + 14;
        log('bolt', { id: u.id });
      }
    }
  }
  function fight() {
    for (const [i, t] of towers.entries()) {
      if (tick < t.next) continue;
      const target = live().find((u) => distance(u, t) <= reach);
      if (!target) continue;
      if (t.kind === 'press') {
        t.chain = t.id === target.id ? t.chain + 1 : 1;
        t.id = target.id;
        t.next = tick + (t.chain >= 3 ? 3 : 7);
        line(t, target, 'press');
        hit(target, 12, i);
      } else {
        waves.push({ born: tick, seen: new Set() });
        t.next = tick + 26;
        log('ring');
      }
    }
    for (const w of waves) {
      const r = (tick - w.born + 1) * 0.5;
      for (const u of live())
        if (!w.seen.has(u.id) && distance(u, pads[1]) <= r) {
          w.seen.add(u.id);
          hit(u, 19, 1);
        }
    }
    for (const e of echoes)
      if (e.due === tick) {
        log('echo');
        for (const u of live())
          if (distance(e, u) <= 1.25) {
            line(e, u, 'pin');
            hit(u, 25, 'echo');
          }
      }
  }
  function record() {
    if (!capture) return;
    frames.push({
      tick,
      wave,
      breaches,
      scrap,
      units: live().map((u) => ({ ...u })),
      shots: shots.filter((s) => s.end > tick),
      echoes: echoes.filter((e) => e.due >= tick),
      rings: waves.map((w) => (tick - w.born + 1) * 0.5),
    });
  }
  function column(order) {
    let j = 0;
    const start = tick;
    while (j < order.length || live().length) {
      if (tick - start > hz * 100) throw Error('Stall');
      while (j < order.length && order[j].at === tick - start) {
        const { kind, hp } = order[j++];
        const id = units.length + 1;
        units.push({ id, p: 0, pins: 0, max: hp, hp, kind, rush: 0, tag: -hz, born: tick });
        log('spawn', { id, kind, hp });
      }
      for (const u of live()) {
        u.p += u.rush > tick ? 90 : 45;
        Object.assign(u, routePoint(route, u.p, width));
        if (u.p >= (route.length - 1) * UNITS) {
          breaches++;
          log('breach', { id: u.id, hp: u.hp, lost: u.pins });
          u.hp = 0;
        }
      }
      for (const u of live())
        if (u.kind === 'mender' && (tick - u.born) % 15 === 0) {
          const front = live().find((a) => a.p > u.p && a.p - u.p <= 2.5 * UNITS && a.hp < a.max);
          if (front) {
            front.hp = Math.min(front.max, front.hp + 10);
            line(u, front, 'heal');
            log('repair', { id: u.id, to: front.id, hp: front.hp });
          }
        }
      while (waves.length && tick - waves[0].born >= 7) waves.shift();
      fight();
      record();
      tick++;
    }
  }
  column([0, 35, 70].map((at) => ({ at, hp: 24, kind: 'shell' })));
  if (scrap !== price || breaches) throw Error('Opening failed');
  decision = tick;
  wave = 2;
  log('offer', { hand, scrap });
  buy(1, purchase);
  towers.push({ ...pads[1], kind: purchase, next: tick, id: -1, chain: 0 });
  towers[0].next = tick; // between-round cooldown reset
  const gap = map.seed < 43 ? 68 : 48,
    escort = map.seed < 43 ? 44 : 60;
  column(
    Array.from({ length: 4 }, (_, i) => [
      { at: gap * i, hp: 144, kind: 'shell' },
      { at: gap * i + 11, hp: escort, kind: threat },
      { at: gap * i + 22, hp: escort, kind: threat },
      { at: gap * i + 33, hp: escort, kind: threat },
    ]).flat(),
  );
  const count = (action) => events.filter((e) => e.action === action).length;
  const result = {
    threat,
    purchase,
    hand,
    breaches,
    held: breaches < core,
    embedded: count('embed'),
    pulled: count('pull'),
    released: count('death'),
    hits: events.filter((e) => e.source === 'pin').length,
    marks: count('mark'),
    echoHits: events.filter((e) => e.source === 'echo').length,
    repairs: count('repair'),
    bolts: count('bolt'),
  };
  return { decision, events, frames, result };
}
