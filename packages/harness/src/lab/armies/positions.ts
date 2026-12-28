import { inFootprint, TICK_HZ, BRANCH_COST, generateCellIsland, RELIC_BONUS, TOWERS, type Island, type Relic } from '@ascii-defense/engine';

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

function rank(island: Island, kind: Base, prism: boolean, lane: number) {
  const { width } = island;
  const roads = lane < 0 ? island.routes.flatMap(route => route.slice(0, -1))
    : island.routes[lane].slice(0, Math.ceil(island.routes[lane].length / 2));
  const radius = kind === 'mortar' ? 1.25 : spec[kind].range;
  const reach = radius * (prism ? 1 + RELIC_BONUS.range : 1);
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

export type Links = Relic | 'all' | 'none';

export function board(seed: number) {
  const island = generateCellIsland(seed);
  const { width } = island;
  const cache = new Map<string, Site[]>();
  const adjacent = (a: number, b: number) => Math.abs(a % width - b % width) <= 1 &&
    Math.abs(Math.floor(a / width) - Math.floor(b / width)) <= 1;
  const pads = island.cells.flatMap((terrain, cell) => terrain === 'ready' ? [cell] : []);
  const neighbours = new Map(pads.map(cell => [cell, pads.filter(b => b !== cell && adjacent(cell, b))]));
  function sites(kind: Base, prism: boolean, lane: number) {
    const key = kind + prism + lane;
    if (!cache.has(key)) cache.set(key, rank(island, kind, prism, lane));
    return cache.get(key)!;
  }
  return { island, sites, neighbours };
}

export type Board = ReturnType<typeof board>;
export function deploy(map: Board, plan: Order[], links: Links, split = 0, twin = false) {
  const busy = new Set<number>();
  const relics = new Map<Relic, number>();
  const wanted: Relic[] = links === 'all' ? ['power', 'haste', 'range'] : links === 'none' ? [] : [links];
  const guns = [];
  let arm = 0;
  for (const order of plan) {
    const kind = family(order);
    const first: boolean = !guns.length;
    const base = kind === 'press' && twin ? { ...spec.press, damage: 24, rate: 2 } : spec[kind];
    const near = (s: Site) => map.neighbours.get(s.cell)!;
    const linked = (s: Site, key: Relic) => near(s).includes(relics.get(key) ?? -1);
    const lane: number = guns.length < split ? guns.length % 2 : -1;
    const pool = map.sites(kind, false, lane);
    const fits = (s: Site): boolean => !busy.has(s.cell) && (!first || near(s).length >= wanted.length);
    const prism: Site | undefined = map.sites(kind, true, lane).find(s => fits(s) && (first ? wanted.includes('range') : linked(s, 'range')));
    const regular: Site | undefined = pool.find(s => fits(s) && (first ? !wanted.includes('range') : !linked(s, 'range')));
    const site: Site | undefined = !regular || (prism && prism.score > regular.score) ? prism : regular;
    if (!site) break;
    busy.add(site.cell);
    if (first && wanted.length) {
      const value = (cell: number) => pool.find(s => s.cell === cell)?.score ?? 0;
      const pads = [...near(site)].sort((a, b) => value(a) - value(b));
      for (const key of wanted) {
        const pad = pads.shift()!;
        relics.set(key, pad);
        busy.add(pad);
      }
    }
    const bonus = (key: Relic) => 1 + (linked(site, key) ? RELIC_BONUS[key] : 0);
    // Reserve one approach for each patrol, alternating on shared pads.
    const road = map.island.routes[arm].includes(site.anchor) ? arm : 1 - arm;
    if (kind === 'patrol') arm = 1 - road;
    guns.push({ site, road: map.island.routes[road], order, kind, cost: base.cost, extra: order === kind ? 0 : BRANCH_COST,
      damage: base.damage * bonus('power'), interval: TICK_HZ / (base.rate * bonus('haste')),
      ready: 0, last: -1000, active: false, stock: 0, loadAt: 0, shots: 0 });
  }
  return guns;
}
export type Weapon = ReturnType<typeof deploy>[number];
