const tiles = { '~': 'void', '*': 'forest', '^': 'mountain', '=': 'road', ':': 'ready', '.': 'ready', ',': 'ready' };
export const address = width => ({ x, y }) => y * width + x;

export function crossingIsland(map, seed) {
  const { width, height } = map;
  const cells = Array.from(map.tiles.join(''), ch => tiles[ch]);
  const routes = map.roads.map(path => path.map(address(width)));
  const entries = routes.map(path => path[0]);
  const core = routes[0].at(-1);
  cells[core] = 'core';
  const ports = Array(cells.length).fill(0);
  // Two roads can run alongside one another without a junction. Connect only
  // consecutive steps, combining both incoming ports at the actual merge.
  const bits = new Map([[-width, 1], [1, 2], [width, 4], [-1, 8]]);
  for (const path of routes) for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    ports[a] |= bits.get(b - a);
    ports[b] |= bits.get(a - b);
  }
  return { seed, width, height, cells, routes, entries, core, ports };
}
