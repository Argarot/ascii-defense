import { address, crossingIsland as projectIsland } from '../../workshop/ui/crossing-view-map.mjs';

export { address };

// Reuse the port and route conversion. The Workshop treats all its numbered
// sockets as ready, while open ground takes its status from the generator.
export function crossingIsland(map, seed = map.seed) {
  const projected = projectIsland(map, seed);
  const cell = address(map.width);
  for (const site of map.sites) projected.cells[cell(site)] = site.terrain;
  return projected;
}
