// A crossing is two independent approaches of equal travel time. A weapon can
// switch lanes without a change in progress granting or removing free distance.
import { rng, shuffle } from './rng.mjs';

const width = 23, height = 13;
const key = ({ x, y }) => y * width + x;
const square = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const pick = (rand, items) => items[Math.floor(rand() * items.length)];

export const terrain = [
  { id: 'bog', name: 'Reed bed', glyph: ';', color: '#a2d477',
    description: 'Shots within 3 tiles bog the target at half speed for 0.5 s.' },
  { id: 'cliff', name: 'Scarp', glyph: '^', color: '#e7a668',
    description: 'Every third shot knocks the target one tile back.' },
  { id: 'copper', name: 'Copper seam', glyph: '+', color: '#ed8572',
    description: 'Shots cut 0.15 s from the nearest reloading ally within 5 tiles.' },
  { id: 'spring', name: 'Wellspring', glyph: 'o', color: '#6dd5e7',
    description: 'Switching fire to the other lane halves this reload.' },
  { id: 'grove', name: 'Briarwood', glyph: '*', color: '#55cea2',
    description: 'Thorns sprout at impact after 0.5 s, hitting one follower within 1.5 tiles for 4.' },
  { id: 'prism', name: 'Mirror salt', glyph: '=', color: '#c398f1',
    description: 'Reflect 3 damage at a foe on the other lane within 1 tile of the same progress.' },
];

// Enumerate legal offsets once. Non-zero bends above and below the centre
// prevent accidental road joins even when both approaches skirt the middle.
const profiles = new Map();
for (const a of [2, 3, 4]) for (const b of [1, 2, 3, 4, 5]) {
  for (const c of [1, 2, 3, 4, 5]) for (const d of [2, 3, 4]) {
    if (a === b || b === c || c === d) continue;
    const extra = Math.abs(a - b) + Math.abs(b - c) + Math.abs(c - d) + d;
    if (extra < 6 || extra > 11) continue;
    if (!profiles.has(extra)) profiles.set(extra, []);
    profiles.get(extra).push([a, b, c, d]);
  }
}

function roadsFor(seed) {
  const rand = rng(seed, 'roads');
  const junction = pick(rand, [15, 16, 17, 18]);
  const pair = shuffle(pick(rand, [...profiles.values()]), seed, 'detours');
  return [-1, 1].map((side, lane) => {
    const [a, b, c, d] = pair[lane];
    let x = 1, y = 6 + side * a;
    const road = [{ x, y }];
    function turn(column, offset) {
      const row = 6 + side * offset;
      while (x < column) road.push({ x: ++x, y });
      while (y !== row) {
        y += Math.sign(row - y);
        road.push({ x, y });
      }
    }
    turn(pick(rand, [3, 4, 5]), b);
    turn(pick(rand, [7, 8, 9]), c);
    turn(pick(rand, [11, 12, 13]), d);
    turn(junction, 0);
    turn(21, 0);
    return road;
  });
}

export function point(map, lane, p) {
  const road = map.roads[lane];
  const step = Math.max(0, Math.min(road.length - 1, p));
  const i = Math.floor(step), a = road[i], b = road[i + 1] ?? a;
  return { x: a.x + (b.x - a.x) * (step - i), y: a.y + (b.y - a.y) * (step - i) };
}

// Prefer a site near each district centre. Leave the eight neighbouring cells
// free of other buttons. Reserve two sites with crossfire for Wellsprings, and
// put Copper only next to another site. No short-range weapon gets a dead pad.
function sitesFor(seed, roads) {
  const rand = rng(seed, 'sites');
  const sites = [];
  const route = roads.flat();
  const banks = new Set(route.map(key));
  const candidates = [];
  for (let x = 2; x <= 20; ++x) {
    for (let y = 1; y <= 11; ++y) {
      const pos = { x, y };
      if (banks.has(key(pos))) continue;
      const [a, b] = roads.map(r => r.filter(q => square(q, pos) <= 12.25).length);
      if (a + b < 5 || !route.some(q => square(q, pos) <= 9)) continue;
      candidates.push({ x, y, cross: a > 0 && b > 0, score: Math.min(a + b, 9) + rand() * 4 });
    }
  }
  function place(anchor, effect) {
    let best, bestScore = -Infinity;
    for (const pos of candidates) {
      if (effect === 'spring' && !pos.cross) continue;
      if (sites.some(s => square(pos, s) <= 2)) continue;
      const score = pos.score - square(anchor, pos);
      if (score > bestScore) {
        best = pos;
        bestScore = score;
      }
    }
    sites.push({ x: best.x, y: best.y, terrain: effect });
  }
  const centres = shuffle([3, 8, 13, 18], seed, 'wells');
  for (const x of centres) place({ x, y: 6 }, sites.length < 2 ? 'spring' : null);
  for (const y of [3, 9]) for (const x of centres) place({ x, y });
  const free = shuffle(sites.filter(s => !s.terrain), seed, 'deposits');
  const linked = free.filter(s => sites.some(o => o !== s && square(o, s) <= 25));
  for (const site of linked.slice(0, 2)) site.terrain = 'copper';
  const rest = ['cliff', 'grove', 'prism', 'bog'];
  free.filter(s => !s.terrain).forEach((s, i) => { s.terrain = rest[i % 4]; });
  return sites.sort((a, b) => a.x - b.x || a.y - b.y);
}

// Grow land around every required feature. Sand traces the actual shoreline,
// and clusters of pine and stone break up the interior without touching paths.
function landscape(seed, roads, sites) {
  const rand = rng(seed, 'shore');
  const feature = Array.from({ length: height }, () => Array(width).fill(''));
  for (const { x, y } of roads.flat()) feature[y][x] = '=';
  for (const { x, y } of sites) feature[y][x] = ':';
  const land = Array.from({ length: height }, () => Array(width).fill(false));
  for (let x = 1; x < width - 1; ++x) {
    const inset = Math.floor(((x - 11) / 6) ** 2);
    let top = 1 + inset + Math.floor(rand() * 3);
    let bottom = 11 - inset - Math.floor(rand() * 3);
    for (let y = 1; y < height - 1; ++y) {
      if (!feature[y][x]) continue;
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    for (let y = top; y <= bottom; ++y) land[y][x] = true;
  }
  const groves = Array.from({ length: 8 }, (_, i) => ({
    x: 3 + Math.floor(rand() * 17), y: 2 + Math.floor(rand() * 9), tile: i % 3 ? '*' : '^',
  }));
  return land.map((row, y) => row.map((ground, x) => {
    if (!ground) return '~';
    if (feature[y][x]) return feature[y][x];
    if (!land[y - 1][x] || !land[y + 1][x] || !row[x - 1] || !row[x + 1]) return ',';
    const patch = groves.find(g => square(g, { x, y }) <= 4);
    return patch && rand() < 0.7 ? patch.tile : '.';
  }).join(''));
}

// A turn can query the same island dozens of times. Bound storage and freeze
// all returned records so neither a replay nor a different player can mutate it.
const cache = new Map();
const frozen = items => Object.freeze(items.map(item => Object.freeze(item)));

export function island(seed) {
  if (cache.has(seed)) return cache.get(seed);
  const roads = Object.freeze(roadsFor(seed).map(frozen));
  const sites = frozen(sitesFor(seed, roads));
  const rand = rng(seed, 'place-names');
  const name = pick(rand, ['Wren', 'Cinder', 'Teal', 'Rook', 'Drift', 'Copper', 'Tin', 'Hare', 'Gull', 'Ember'])
    + ' ' + pick(rand, ['Haven', 'Shoals', 'Key', 'Bank', 'Cay', 'Reach', 'Bluffs', 'Point', 'Sound', 'Sands']);
  const tiles = Object.freeze(landscape(seed, roads, sites));
  const map = Object.freeze({ width, height, roads, sites, tiles, name });
  if (cache.size >= 32) cache.delete(cache.keys().next().value);
  cache.set(seed, map);
  return map;
}

export function applyTerrain(c, t, e) {
  const id = c.b.map.sites[t.site].terrain;
  const ground = terrain.find(item => item.id === id);
  const mark = (ctx, type, from, to) => {
    ctx.fx(type, from, to, ground.glyph, ground.color);
    ctx.mark('terrain-' + id);
  };
  switch (id) {
    case 'bog':
      if (c.dist(t, e) <= 3) {
        c.slow(e, 11); // Movement for the current tick has already happened.
        mark(c, 'ring', e, e);
      }
      break;
    case 'cliff':
      t.memory.scarp = ((t.memory.scarp ?? 0) + 1) % 3;
      if (!t.memory.scarp && e.p > 0) {
        const start = { x: e.x, y: e.y };
        c.push(e, 1);
        mark(c, 'trail', start, e);
      }
      break;
    case 'copper': {
      let nearest, best = 5;
      for (const other of c.towers) {
        if (other === t || other.ready <= c.tick + 1) continue;
        const dist = c.dist(t, other);
        if (dist <= best) {
          nearest = other;
          best = dist;
        }
      }
      if (nearest) {
        nearest.ready = Math.max(c.tick + 1, nearest.ready - 3);
        mark(c, 'link', t, nearest);
      }
      break;
    }
    case 'spring':
      if (t.memory.springLane !== undefined && t.memory.springLane !== e.lane) {
        t.ready = c.tick + Math.max(1, Math.ceil((t.ready - c.tick) / 2));
        mark(c, 'ring', t, t);
      }
      t.memory.springLane = e.lane;
      break;
    case 'grove': {
      const impact = { x: e.x, y: e.y };
      const lane = e.lane, progress = e.p;
      const behind = new Set(c.enemies.filter(o => o.hp > 0 && !o.leaked && o.lane === lane && o.p < progress).map(o => o.id));
      if (!behind.size) break;
      c.later(10, ctx => {
        const next = ctx.near(impact, 1.5).find(o => behind.has(o.id));
        if (next) {
          mark(ctx, 'burst', impact, next);
          ctx.hit(next, 4);
        }
      });
      break;
    }
    case 'prism': {
      const other = c.enemies.find(o => o.hp > 0 && !o.leaked && e.lane !== o.lane && Math.abs(e.p - o.p) <= 1);
      if (other) {
        mark(c, 'beam', e, other);
        c.hit(other, 3);
      }
      break;
    }
  }
}
