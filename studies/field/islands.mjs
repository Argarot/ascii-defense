import { rng } from '../workshop/rng.mjs';

const pick = (rand, items) => items[Math.floor(rand() * items.length)];

// Each leg walks either rows or columns. At junctions append the same run of
// cells to each incoming road. Progress is distance along that specific road.
function walk(...turns) {
  let [x, y] = turns[0];
  const cells = [{ x, y }];
  for (const [endX, endY] of turns.slice(1)) {
    if (endX !== x && endY !== y) throw new Error('Diagonal road leg');
    while (x !== endX || y !== endY) {
      x += Math.sign(endX - x);
      y += Math.sign(endY - y);
      cells.push({ x, y });
    }
  }
  return cells;
}

function approaches(seed, width, height) {
  const rand = rng(seed, 'field-roads');
  const between = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
  const east = width - 2, south = height - 2;
  const mid = Math.floor(height / 2) + between(-1, 1);
  const core = [east, mid];
  const side = pick(rand, [-1, 1]);
  const edge = sign => sign === -1 ? 1 : south;
  const layout = pick(rand, ['Switchback', 'Pincer', 'Fork', 'Three fronts', 'Narrows']);

  // One hairpin can pass the same short-range gun three times.
  if (layout === 'Switchback') {
    const returning = between(6, east - 14);
    const far = returning + between(3, 5);
    const exit = between(far + 3, east - 3);
    const top = mid + side * between(5, 7);
    const turn = mid + side * between(2, 3);
    const bottom = mid - side * between(2, 3);
    const x = between(5, returning);
    const entry = rand() < 0.5 ? [[1, top]] : [[x, edge(side)], [x, top]];
    const road = walk(...entry, [far, top], [far, turn], [returning, turn],
      [returning, bottom], [exit, bottom], [exit, mid], core);
    return { layout, roads: [road] };
  }

  // Opposite shores keep the approaches entirely separate up to the Core.
  if (layout === 'Pincer') {
    const roads = [-1, 1].map(sign => {
      const x = between(3, 9);
      const a = between(x + 3, east - 10);
      const b = between(a + 4, east - 3);
      const inner = mid + sign * between(2, 4);
      const outer = mid + sign * between(6, 8);
      const [y, z] = rand() < 0.5 ? [inner, outer] : [outer, inner];
      return walk([x, edge(sign)], [x, y], [a, y], [a, z], [b, z], [b, y], [east, y], core);
    });
    return { layout, roads };
  }

  // A short approach from each shore feeds a long, winding shared road.
  if (layout === 'Fork') {
    const join = between(6, 11);
    const a = between(join + 2, east - 9);
    const b = between(a + 3, east - 3);
    const y = mid + side * between(3, 6);
    const roads = [-1, 1].map(sign => {
      const x = between(2, join - 2);
      const row = mid + sign * between(3, 7);
      const entry = rand() < 0.5 ? [[1, row]] : [[x, edge(sign)], [x, row]];
      return walk(...entry, [join, row], [join, mid], [a, mid], [a, y], [b, y], [b, mid], core);
    });
    return { layout, roads };
  }

  // The western route picks up reinforcements twice. The late arrival
  // approaches from the opposite side of the bend in the shared trunk.
  if (layout === 'Three fronts') {
    const first = between(8, 13), last = between(east - 8, east - 3);
    const a = between(first + 2, last - 4), b = between(a + 2, last - 2);
    const y = mid + side * between(3, 6);
    const tail = [[first, mid], [a, mid], [a, y], [b, y], [b, mid], [last, mid], core];
    const firstRow = mid + side * between(3, 7);
    const start = between(2, first - 2);
    const other = between(3, first);
    const row = mid - side * between(4, 7);
    const bend = between(3, first - 2);
    const early = walk([start, edge(side)], [start, firstRow], [first, firstRow], ...tail);
    const west = walk([1, mid - side * 2], [bend, mid - side * 2], [bend, mid], ...tail);
    const late = walk([other, edge(-side)], [other, row], [last, row], [last, mid], core);
    return { layout, roads: side === -1 ? [early, west, late] : [late, west, early] };
  }

  // Two independent roads briefly come close enough for crossfire, then
  // spread apart again and join only on the final approach.
  const join = between(east - 6, east - 2);
  const a = between(4, 10), b = between(a + 4, join - 4);
  const roads = [-1, 1].map(sign => {
    const start = mid + sign * between(4, 8);
    const near = mid + sign * between(1, 2);
    const end = mid + sign * between(4, 8);
    return walk([1, start], [a, start], [a, near], [b, near], [b, end], [join, end], [join, mid], core);
  });
  return { layout, roads };
}

export function point(map, lane, p) {
  const road = map.roads[lane];
  const step = Math.max(0, Math.min(road.length - 1, p));
  const i = Math.floor(step), a = road[i], b = road[i + 1] ?? a;
  return { x: a.x + (b.x - a.x) * (step - i), y: a.y + (b.y - a.y) * (step - i) };
}

// Grow lobes from the roads. Vary their radii and centres so the coast can
// pinch into a causeway or open up on one bank of a bend.
function landscape(seed, width, height, roads) {
  const shore = rng(seed, 'field-coast');
  const rand = rng(seed, 'field-terrain');
  const grid = Array.from({ length: height }, () => Array(width).fill('~'));
  function patch(cx, cy, rx, ry, glyph) {
    for (let y = Math.max(1, Math.floor(cy - ry)); y <= Math.min(height - 2, cy + ry); ++y) {
      for (let x = Math.max(1, Math.floor(cx - rx)); x <= Math.min(width - 2, cx + rx); ++x) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (glyph === '.') {
          if (d < 0.75 + 0.5 * shore()) grid[y][x] = '.';
        } else if (grid[y][x] !== '~' && d < 0.6 + 0.7 * rand()) {
          grid[y][x] = glyph;
        }
      }
    }
  }
  for (const road of roads) {
    for (let i = 0; i < road.length; i += 4) {
      const { x, y } = road[i];
      patch(x + 3 * shore() - 1.5, y + 3 * shore() - 1.5, 3 + 4 * shore(), 3 + 5 * shore(), '.');
    }
    for (const { x, y } of road) grid[y][x] = '.';
  }
  // Keep the ragged shore but discard isolated specks of buildable land.
  const land = [roads[0][0]];
  grid[land[0].y][land[0].x] = '+';
  function visit(x, y) {
    if (grid[y][x] === '.') {
      grid[y][x] = '+';
      land.push({ x, y });
    }
  }
  for (const { x, y } of land) {
    visit(x - 1, y);
    visit(x + 1, y);
    visit(x, y - 1);
    visit(x, y + 1);
  }
  for (const [y, row] of grid.entries()) {
    for (const [x, tile] of row.entries()) {
      grid[y][x] = tile === '+' ? '.' : '~';
    }
  }
  // Larger fields of broken ground and smaller clusters of trees and rock.
  for (const glyph of [':', '*', '^']) {
    const size = glyph === ':' ? 3.5 : 1.8;
    for (let i = 0; i < land.length / 60; ++i) {
      const { x, y } = pick(rand, land);
      patch(x, y, 1 + size * rand(), 1 + size * rand(), glyph);
    }
  }
  for (const road of roads) for (const { x, y } of road) grid[y][x] = '=';
  const sites = [];
  for (const [y, row] of grid.entries()) {
    for (const [x, glyph] of row.entries()) {
      if (glyph === '.' || glyph === ':') sites.push({ x, y, terrain: glyph === '.' ? 'ready' : 'rough' });
    }
  }
  return { sites, tiles: grid.map(row => row.join('')) };
}

const cache = new Map();
const frozen = items => Object.freeze(items.map(item => Object.freeze(item)));

export function island(seed) {
  if (cache.has(seed)) return cache.get(seed);
  const size = rng(seed, 'field-dimensions');
  const width = 29 + Math.floor(size() * 7), height = 23 + Math.floor(size() * 7);
  const { layout, roads } = approaches(seed, width, height);
  const { sites, tiles } = landscape(seed, width, height, roads);
  const rand = rng(seed, 'field-names');
  const name = pick(rand, ['Wren', 'Cinder', 'Teal', 'Rook', 'Drift', 'Copper', 'Tin', 'Hare', 'Gull', 'Ember'])
    + ' ' + pick(rand, ['Haven', 'Shoals', 'Key', 'Bank', 'Cay', 'Reach', 'Bluffs', 'Point', 'Sound', 'Sands']);
  const map = Object.freeze({
    seed, width, height, layout, name,
    roads: Object.freeze(roads.map(frozen)), sites: frozen(sites), tiles: Object.freeze(tiles),
  });
  if (cache.size >= 32) cache.delete(cache.keys().next().value);
  cache.set(seed, map);
  return map;
}
