import { generateCellIsland, inFootprint, type Facing, type Island } from '@ascii-defense/engine';
import { DIRECTIONS } from '../../../../engine/src/crossing/towers';
import { weapons, type Weapon } from './catalogue';

export type Rank = 'balanced' | 'total' | 'upstream' | 'bend';
export interface Site {
  cell: number;
  facing: Facing;
  x: number;
  y: number;
  score: number;
}

export function covers(site: Site, kind: Weapon, x: number, y: number) {
  const w = weapons[kind];
  return inFootprint(w.shape, x - site.x, y - site.y, w.range, w.minRange, site.facing, w.radius);
}

function rank(island: Island, kind: Weapon, order: Rank) {
  const { width, routes } = island;
  const sites: Site[] = [];
  const roads = routes.map(route => route.slice(0, -1).map((cell, i) => ({
    x: cell % width + 0.5,
    y: Math.floor(cell / width) + 0.5,
    early: i * 2 < route.length,
    bend: i > 0 && 2 * cell !== route[i - 1] + route[i + 1],
  })));
  island.cells.forEach((terrain, cell) => {
    if (terrain !== 'ready') return;
    for (let i = 0; i < (weapons[kind].shape === 'gun' ? 1 : DIRECTIONS.length); i++) {
      const site: Site = { cell, x: cell % width + 0.5, y: Math.floor(cell / width) + 0.5, facing: i as Facing, score: 0 };
      const [a, b] = roads.map(road => {
        let count = 0;
        for (const p of road) if (covers(site, kind, p.x, p.y)) {
          count += (order === 'bend' && p.bend) || (order === 'upstream' && p.early) ? 3 : 1;
        }
        return count;
      });
      site.score = a + b + (order === 'balanced' ? 1000 * Math.min(a, b) : 0);
      if (site.score) sites.push(site);
    }
  });
  return sites.sort((a, b) => b.score - a.score || a.cell - b.cell);
}

export function board(seed: number) {
  const island = generateCellIsland(seed);
  const cache = new Map<string, Site[]>();
  function sites(kind: Weapon, order: Rank) {
    const w = weapons[kind];
    const key = [order, w.shape, w.range, w.minRange, w.radius].join(':');
    if (!cache.has(key)) cache.set(key, rank(island, kind, order));
    return cache.get(key)!;
  }
  return { island, sites };
}
export type Board = ReturnType<typeof board>;
