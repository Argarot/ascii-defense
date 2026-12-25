import { isRoad, strandEntered, type CellType } from '../grid/cells';
import { generateMap, mapCells } from '../mapgen/mapgen';
import { createRng, type RngStream } from '../rng/rng';
import { computeFlowField, DIR_BITS, DIRS, strandStep, type FlowField } from '../sim/flow';
import type { TileLibrary } from '../tiles/board';
import { TILE_SIZE } from '../tiles/tile';
import type { Island, Terrain } from './types';

const LAYOUT = {
  width: 4, height: 3, entries: 2, coverage: 0.8, targetPathCells: 20,
  walk: { straight: 1, spread: 12, fresh: 1 },
};
const MAX_LAYOUTS = 16;

// Follow the same graph the verifier sees. A bridge has TWO distances, and
// taking the shorter one would let a walker turn from the deck into the tunnel.
function trace(start: number, cells: (CellType | null)[], flow: FlowField): number[] {
  const route = [start];
  // A tile can bring its bridge right to the border. Enter it from
  // outside the board, just as the tile's connector validation does.
  const inward = start % flow.width === 0 ? 2 : start < flow.width ? 4 : 1;
  let node = 2 * start + strandEntered(cells[start]!, inward);
  while (flow.nodeDist[node] > 0) {
    const cell = node >> 1;
    const remaining = flow.nodeDist[node];
    for (const [d, [dx, dy]] of DIRS.entries()) {
      if (!(flow.allowed[cell] & DIR_BITS[d])) continue;
      const to = cell + dx + dy * flow.width;
      const target = strandStep(cells[cell]!, node & 1, cells[to]!, d);
      if (target < 0 || flow.nodeDist[2 * to + target] !== remaining - 1) continue;
      node = 2 * to + target;
      route.push(to);
      break;
    }
    if (flow.nodeDist[node] === remaining) throw new Error('No route to Core from cell ' + cell);
  }
  return route;
}

// Leave room for guns on either approach and a shared stretch to watch a
// merged column. Count from the Core so crossing on a bridge is not a merge.
function approaches(lanes: number[][], rng: RngStream) {
  const candidates = rng.shuffle(lanes.filter(r => r.length - 1 >= LAYOUT.targetPathCells && r.length - 1 <= 43));
  for (const [index, a] of candidates.entries()) {
    for (const b of candidates.slice(index + 1)) {
      let shared = 1;
      while (shared < a.length && a.at(-shared - 1) === b.at(-shared - 1)) shared++;
      if (shared >= 6 && Math.min(a.length, b.length) - shared >= 6) {
        return { routes: [a, b], merge: a.at(-shared)! };
      }
    }
  }
}

function neighbours(cell: number, width: number, height: number): number[] {
  const x = cell % width;
  const y = Math.floor(cell / width);
  return DIRS.filter(([dx, dy]) => x + dx >= 0 && x + dx < width && y + dy >= 0 && y + dy < height)
    .map(([dx, dy]) => cell + dx + dy * width);
}

function terrain(raw: (CellType | null)[], width: number, height: number, rng: RngStream): Terrain[] {
  // Keep the road tiles as headlands, cutting roadless tiles out of the
  // coastline. Attach the Core's extra column to its own tile row.
  const tiles = Array.from({ length: LAYOUT.width * LAYOUT.height }, () => [] as number[]);
  const cells = raw.map((c, i): Terrain => {
    const tx = Math.floor(Math.min(i % width, width - 2) / TILE_SIZE);
    const ty = Math.floor(i / width / TILE_SIZE);
    tiles[ty * LAYOUT.width + tx].push(i);
    if (c === 'C') return 'core';
    if (c === 'B') return 'bridge';
    return c && isRoad(c) ? 'road' : 'void';
  });
  const land = tiles.filter(tile => tile.some(i => cells[i] === 'road' || cells[i] === 'bridge'));
  for (const tile of land) {
    for (const i of tile) if (cells[i] === 'void') cells[i] = 'rough';
  }

  // Grow a connected patch in each tile. Leave the roads clear of tall
  // peaks, with woods around the shoulders of the mountains.
  const free = (i: number) => cells[i] === 'rough';
  const around = (i: number) => neighbours(i, width, height);
  for (const [index, tile] of rng.shuffle(land).entries()) {
    const pond = index % 4 === 0;
    const ridge = index % 4 === 1;
    const sites = tile.filter(free);
    if (!sites.length) continue;
    const inland = sites.filter(i => around(i).every(free));
    const coast = sites.filter(i => i + width >= cells.length || cells[i + width] === 'void');
    const preferred = pond && coast.length ? coast : inland;
    let site = rng.pick(preferred.length ? preferred : sites);
    const patch: number[] = [];
    const size = rng.int(4, 7);
    for (let n = 0; n < size; n++) {
      const peak = ridge && n < 3 && inland.includes(site);
      cells[site] = pond ? 'water' : peak ? 'mountain' : 'forest';
      patch.push(site);
      const edge = patch.flatMap(around).filter(i => free(i) && tile.includes(i));
      if (!edge.length) break;
      site = rng.pick(edge);
    }
  }

  // A third of the island is ready, leaving the rest of the open ground
  // available for foundations. Roads and scenery never enter the draw.
  const sites = land.flat();
  const count = Math.round(sites.length / 3);
  for (const i of rng.shuffle(sites.filter(free)).slice(0, count)) cells[i] = 'ready';
  return cells;
}

export function generateIsland(seed: number, library: TileLibrary): Island {
  try {
    return rollIsland(seed, library);
  } catch (cause) {
    const detail = cause instanceof Error ? cause.message : String(cause);
    throw new Error('Island seed ' + seed + ': ' + detail, { cause });
  }
}

function rollIsland(seed: number, library: TileLibrary): Island {
  const rng = createRng(seed).stream('map');
  for (let attempt = 0; attempt < MAX_LAYOUTS; attempt++) {
    // generateMap already bounds its internal retries and calls verifyMap.
    const map = generateMap(rng, library, LAYOUT);
    const { cellsW: width, cellsH: height } = map;
    const core = map.core.y * width + map.core.x;
    const raw = mapCells(map, library);
    // Only the centre of the old three-cell face is a destination.
    for (const { x, y } of map.coreFace) if (y !== map.core.y) raw[y * width + x] = 'G';
    const flow = computeFlowField(raw, width, height, map.entries);
    const starts = map.entries.map(({ x, y }) => y * width + x);
    const pair = approaches(starts.map(i => trace(i, raw, flow)), rng);
    if (!pair) continue;
    const { routes, merge } = pair;
    const cells = terrain(raw, width, height, rng);
    // Require a ready site within one step of each approach and within
    // two steps of the junction. No foundation or range bonus needed.
    const beside = (i: number) => neighbours(i, width, height).some(n => cells[n] === 'ready');
    if (!routes.every(route => route.slice(0, 6).some(beside))) continue;
    if (!neighbours(merge, width, height).some(beside)) continue;
    const active = routes.map(route => route[0]);
    const entries = [...active, ...starts.filter(i => !active.includes(i))];
    return { seed, width, height, cells, core, routes, entries, ports: Array.from(flow.allowed) };
  }
  throw new Error('No playable island after ' + MAX_LAYOUTS + ' layouts');
}
