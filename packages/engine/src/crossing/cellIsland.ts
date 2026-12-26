import { createRng, type RngStream } from '../rng/rng';
import type { Island, Terrain } from './types';

const width = 23, height = 27;
const centreX = (width - 1) / 2, centreY = (height - 1) / 2;
const slots = Array.from({ length: width * height }, (_, i) => i);
const x = (i: number) => i % width;
const y = (i: number) => Math.floor(i / width);
const distance = (a: number, b: number) => Math.abs(x(a) - x(b)) + Math.abs(y(a) - y(b));
const steps = [-width, 1, width, -1];
const around = slots.map(i => steps.map(d => i + d)
  .filter(j => j >= 0 && j < slots.length && distance(i, j) === 1));

// The archipelago follows two fixed oblique axes. Bound each coast separately
// to retain broad shelves all the way out to the four corners. Each coast
// can have one shallow inlet, with a short ledge on either side.
function coast(rng: RngStream) {
  const across = rng.int(77, 81) / 10;
  const along = rng.int(114, 121) / 10;
  function shore(limit: number, span: number) {
    const inlet = (rng.float() - 0.5) * 1.5 * span;
    const depth = rng.int(6, 18) / 10;
    return (u: number, v: number) => {
      const cut = Math.max(0, depth - Math.abs(v - inlet) * 0.7);
      return u <= limit - cut;
    };
  }
  const west = shore(across, along), east = shore(across, along);
  const north = shore(along, across), south = shore(along, across);
  const candidates = new Set(slots.filter(i => {
    const dx = x(i) - centreX, dy = y(i) - centreY;
    const u = (927 * dx - 375 * dy) / 1000;
    const v = (375 * dx + 927 * dy) / 1000;
    return west(-u, v) && east(u, v) && north(-v, u) && south(v, u);
  }));
  // A loose rock across a channel cannot contribute to the battlefield.
  const land = new Set([centreY * width + centreX]);
  for (const i of land) for (const j of around[i]) if (candidates.has(j)) land.add(j);
  const shift = width - 1 - Math.max(...Array.from(land, x));
  return Array.from(land, i => i + shift);
}

// Grow the trunk backwards from the Core, then fork it into two approaches.
// A new cell may only touch its predecessor. Even without seeing the kerbs,
// following the road always gives the same route the enemies walk.
function roads(land: number[], rng: RngStream) {
  const inside = new Set(land);
  const roots = land.filter(i => x(i) === width - 1 && inside.has(i - 1));
  const inland = (i: number) => around[i].length === 4 && around[i].every(j => inside.has(j));
  // Entries need a north, west or south coast and a clear setback from the east.
  const entry = (i: number) => x(i) <= width - 6 &&
    (y(i) === 0 || y(i) === height - 1 || x(i) === 0 ||
      !inside.has(i - width) || !inside.has(i + width) || !inside.has(i - 1));

  for (let attempt = 0; attempt < 96 && roots.length; attempt++) {
    const core = rng.pick(roots);
    const used = new Set([core]);
    // Five steps plus the Core leave at least six shared cells.
    const length = rng.int(5, 18);
    const straight = rng.int(1, 4);
    function walk(path: number[], heading: number, trunk: boolean) {
      const limit = trunk ? length : 43 - length;
      while (path.length <= limit) {
        const from = path.at(-1)!;
        const options: number[] = [];
        for (const next of around[from]) {
          if (!inside.has(next) || used.has(next)) continue;
          if (around[next].some(n => n !== from && used.has(n))) continue;
          const d = next - from;
          if (from === core && d !== -1) continue;
          const forward = path.length > 1 && d === from - path[path.length - 2];
          const weight = 1 + (d === heading ? 2 : 0) + (forward ? straight : 0);
          for (let k = 0; k < weight; k++) options.push(next);
        }
        if (!options.length) return;
        const next = rng.pick(options);
        used.add(next);
        path.push(next);
        if (!trunk && path.length - 1 >= Math.max(6, 20 - length)
          && entry(next) && distance(core, next) >= 12) return path;
      }
      return trunk ? path : undefined;
    }
    const trunk = walk([core], -1, true);
    if (!trunk) continue;
    const junction = trunk.at(-1)!;
    if (!inland(junction)) continue;
    const [da, db] = rng.shuffle([-width, -1, width]);
    const a = walk([junction], da, false);
    if (!a) continue;
    const b = walk([junction], db, false);
    if (!b || distance(a.at(-1)!, b.at(-1)!) < 8) continue;
    // Spread the fight over the island. Keep the shorter lane within
    // reach of the longer one so a fork cannot buy a trivial shortcut.
    const short = length + Math.min(a.length, b.length) - 1;
    const long = length + Math.max(a.length, b.length) - 1;
    if (short * 10 < long * 7) continue;
    const road = Array.from(used);
    if (!road.some(i => x(i) <= 4) || !road.some(i => y(i) <= 6)) continue;
    const routes = [a, b].map(arm => trunk.concat(arm.slice(1)).reverse());
    return { core, routes, junction };
  }
}

// Grow scenery across the whole island after reserving a free opening
// site on each arm and a site close enough to cover the junction.
function populate(cells: Terrain[], land: number[], rng: RngStream) {
  const free = (i: number) => cells[i] === 'rough';
  for (let n = 0; n < 12; n++) {
    const sites = land.filter(free);
    const pond = n % 4 === 1, ridge = n % 4 === 0;
    const preferred = sites.filter(i => pond ? y(i) === height - 1 || cells[i + width] === 'void'
      : around[i].every(free));
    const patch = [rng.pick(preferred.length ? preferred : sites)];
    const size = rng.int(4, 8);
    while (patch.length <= size) {
      const i = patch.at(-1)!;
      const peak = ridge && patch.length <= 3 && preferred.includes(i);
      cells[i] = pond ? 'water' : peak ? 'mountain' : 'forest';
      const edge = patch.flatMap(j => around[j]).filter(free);
      if (!edge.length) break;
      patch.push(rng.pick(edge));
    }
  }
  const count = Math.round(land.length / 3) - cells.filter(c => c === 'ready').length;
  for (const i of rng.shuffle(land.filter(free)).slice(0, count)) cells[i] = 'ready';
}

export function generateCellIsland(seed: number): Island {
  const rng = createRng(seed).stream('map');
  for (let attempt = 0; attempt < 16; attempt++) {
    const land = coast(rng);
    const network = roads(land, rng);
    if (!network) continue;
    const { core, routes, junction } = network;
    const cells: Terrain[] = slots.map(() => 'void');
    for (const i of land) cells[i] = 'rough';
    const ports = slots.map(() => 0);
    for (const route of routes) {
      for (let k = 1; k < route.length; k++) {
        const a = route[k - 1], b = route[k];
        cells[a] = 'road';
        ports[a] |= 1 << steps.indexOf(b - a);
        ports[b] |= 1 << steps.indexOf(a - b);
      }
    }
    cells[core] = 'core';
    const anchors = [...routes.map(r => r.slice(0, 6)), around[junction]];
    const choices = anchors.map(group => group.flatMap(i => around[i]).filter(i => cells[i] === 'rough'));
    if (choices.some(sites => !sites.length)) continue;
    for (const sites of choices) cells[rng.pick(sites)] = 'ready';
    populate(cells, land, rng);
    return { seed, width, height, cells, routes, core, ports, entries: routes.map(r => r[0]) };
  }
  throw new Error('No playable cell island for seed ' + seed);
}
