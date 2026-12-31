import { inFootprint, TICK_HZ, BRANCH_COST, generateCellIsland, TOWERS, type Island } from '@ascii-defense/engine';

export const spec = {
  gun: { ...TOWERS.gun },
  cannon: { cost: 105, range: 4, damage: 30, rate: 1 },
  mortar: { ...TOWERS.mortar, damage: 28 },
  pump: { cost: 80, range: 3, damage: 10, rate: 1 },
  patrol: { cost: 110, range: 1, damage: 21, rate: 0.4 },
  press: { cost: 55, range: 1, damage: 44, rate: 1 },
  tesla: { ...TOWERS.tesla },
  laser: { ...TOWERS.laser, damage: 22, cost: 110 },
};
export type Base = keyof typeof spec;
export const bases = Object.keys(spec) as Base[];
export const branch = {
  rotary: 'gun', siege: 'cannon', mine: 'mortar', chill: 'pump',
  board: 'patrol', crimp: 'press', loop: 'tesla', focus: 'laser',
  rivet: 'gun',
} as const;
export type Order = Base | keyof typeof branch;
export const family = (order: Order): Base => order in branch ? branch[order as keyof typeof branch] : order as Base;

export interface Site {
  cell: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  reach: number;
  anchor: number;
  facing: 0 | 1 | 2 | 3;
  score: number;
}

export function covers(s: Site, kind: Base, x: number, y: number): boolean {
  const a = x - s.x, b = y - s.y;
  if (kind === 'press' || kind === 'patrol') return (a - s.dx) ** 2 + (b - s.dy) ** 2 <= 0.5 ** 2;
  if (kind === 'pump') {
    const along = a * s.dx + b * s.dy;
    return along >= 0 && along <= s.reach && Math.abs(a * s.dy - b * s.dx) <= along * 0.6 + 1e-9;
  }
  if (kind === 'mortar') return inFootprint(kind, a, b, 3, 0, s.facing, s.reach);
  return inFootprint(kind === 'cannon' ? 'gun' : kind, a, b, s.reach, 0, s.facing);
}

const turns = [[1, 0], [0, 1], [-1, 0], [0, -1]];

function rank(island: Island, kind: Base, lane: number) {
  const { width } = island;
  const roads = lane < 0 ? island.routes.flatMap(route => route.slice(0, -1))
    : island.routes[lane].slice(0, Math.ceil(island.routes[lane].length / 2));
  const reach = kind === 'mortar' ? 1.25 : spec[kind].range;
  const faces = ['gun', 'cannon', 'tesla'].includes(kind) ? [[0, 0]] : turns;
  const list: Site[] = [];
  island.cells.forEach((terrain, cell) => {
    if (terrain !== 'ready') return;
    for (const [direction, [dx, dy]] of faces.entries()) {
      const s = { cell, x: cell % width + 0.5, y: Math.floor(cell / width) + 0.5,
        dx, dy, reach, facing: direction as Site['facing'], score: 0, anchor: cell + dx + dy * width };
      for (const i of roads) {
        if (covers(s, kind, i % width + 0.5, Math.floor(i / width) + 0.5)) s.score++;
      }
      if (s.score) list.push(s);
    }
  });
  return list.sort((a, b) => b.score - a.score);
}

export function board(seed: number) {
  const island = generateCellIsland(seed);
  const cache = new Map<string, Site[]>();
  function sites(kind: Base, lane: number) {
    const key = kind + lane;
    if (!cache.has(key)) cache.set(key, rank(island, kind, lane));
    return cache.get(key)!;
  }
  return { island, sites };
}

export type Board = ReturnType<typeof board>;
export function deploy(map: Board, plan: Order[], split = 0, twin = false) {
  const busy = new Set<number>();
  const guns = [];
  let arm = 0;
  for (const order of plan) {
    const kind = family(order);
    const base = kind === 'press' && twin ? { ...spec.press, damage: 24, rate: 2 } : spec[kind];
    const lane: number = guns.length < split ? guns.length % 2 : -1;
    const site = map.sites(kind, lane).find(s => !busy.has(s.cell));
    if (!site) break;
    busy.add(site.cell);
    // Reserve one approach for each patrol, alternating on shared pads.
    const road = map.island.routes[arm].includes(site.anchor) ? arm : 1 - arm;
    if (kind === 'patrol') arm = 1 - road;
    guns.push({ site, road: map.island.routes[road], order, kind, cost: base.cost, extra: order === kind ? 0 : BRANCH_COST,
      damage: base.damage, interval: TICK_HZ / base.rate,
      ready: 0, last: -1000, active: false, stock: 0, loadAt: 0, shots: 0 });
  }
  return guns;
}
export type Weapon = ReturnType<typeof deploy>[number];
