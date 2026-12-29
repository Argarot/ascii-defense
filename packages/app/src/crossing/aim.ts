import {
  inFootprint, TOWERS, type TowerKind,
  towerStats,
  type Facing,
  type Frame,
  type Island,
  type Gun,
} from '@ascii-defense/engine';

const directions = ['East', 'South', 'West', 'North'];
export const directional = (kind: unknown): kind is TowerKind =>
  typeof kind === 'string' && Object.hasOwn(TOWERS, kind) && TOWERS[kind as TowerKind].directional;

export function roadCount(
  island: Island,
  cell: number,
  kind: Gun['kind'],
  stats: Pick<Gun, 'range' | 'minRange' | 'radius'>,
  facing: Facing,
) {
  const w = island.width;
  // A road after the junction is still one physical site.
  const road = new Set(island.routes.flat());
  road.delete(island.core);
  let hits = 0;
  for (const i of road) {
    if (
      inFootprint(
        kind,
        (i % w) - (cell % w),
        Math.floor(i / w) - Math.floor(cell / w),
        stats.range,
        stats.minRange,
        facing,
        stats.radius,
      )
    )
      hits++;
  }
  return hits;
}

// Suggest a useful first direction, then leave rotation entirely to the player.
export function initialFacing(island: Island, frame: Frame, cell: number, kind: TowerKind) {
  const stats = towerStats(kind, cell, island.width, frame.relics);
  const hits = directions.map((_, d) => roadCount(island, cell, kind, stats, d as Facing));
  return hits.indexOf(Math.max(...hits)) as Facing;
}

export function compass(facing: Facing) {
  return `<div class="compass" role="group" aria-label="Aim along the grid">${([3, 0, 1, 2] as const)
    .map(
      (d) =>
        `<button data-act="aim-${d}" aria-pressed="${d === facing}" title="Aim ${directions[d]} (R to rotate)" aria-label="Aim ${directions[d]}">${d === facing ? directions[d] : directions[d][0]}</button>`,
    )
    .join('')}</div>`;
}
