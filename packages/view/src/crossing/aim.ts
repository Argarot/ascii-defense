import { inFootprint, PUMP_SPREAD, TOWERS, towerStats, type Frame, type Gun, type Facing, type TowerKind } from '@ascii-defense/engine';
import type { Landscape, Site } from './landscape';
import { letters } from './lettering';
import { ring, type Point, type World } from './projection';

const mint = 0x7effdb,
  chalk = 0xcdfff0,
  gold = 0xffdc7d;

// Display the mount as it will look just after purchase, even when
// reduced motion disables its idle turn. The preview has no resale value.
export function previewGun(kind: TowerKind, cell: number, width: number, relics: Frame['relics'], facing: Facing): Gun {
  return {
    kind, cell, branch: null, kills: 0, refund: 0,
    ...towerStats(kind, cell, width, relics),
    ...(TOWERS[kind].directional ? { facing, angle: facing * Math.PI / 2 } : { angle: Math.PI }),
    ...(kind === 'cannon' ? { charged: true } : {}),
  };
}

export function wash(land: Landscape, cell: number, hue: number, strength: number) {
  const w = land.world;
  for (const k of land.cells[cell]) w.tint(k % w.cols, Math.floor(k / w.cols), hue, strength);
}

/** Highlight route centres with the same inclusion test as the simulation.
 * The continuous boundary shows where a shot starts or stops within a cell. */
export function coverage(
  land: Landscape,
  p: Site,
  kind: TowerKind,
  range: number,
  minimum: number,
  facing: Facing = 0,
  radius?: number,
) {
  const w = land.world;
  const directed = TOWERS[kind].directional;
  for (const site of land.sites) {
    if (site.terrain === 'void') continue;
    const dx = site.x - p.x,
      dy = site.y - p.y;
    if (inFootprint(kind, dx, dy, range, minimum, facing, radius)) {
      wash(land, site.id, mint, site.road ? (directed ? 0.55 : 0.33) : directed ? 0.28 : 0.125);
    } else if (directed) wash(land, site.id, 0x081927, 0.26);
    else if (dx * dx + dy * dy < minimum * minimum) wash(land, site.id, 0xff7145, site.road ? 0.4 : 0.17);
  }

  const z = 0.078;
  if (!directed || (radius === undefined && kind !== 'pump')) {
    w.trace(ring(p.x, p.y, z, range, 80), kind === 'frost' ? 0x8beeff : 0xa8fbe5);
    if (minimum) w.trace(ring(p.x, p.y, z, minimum, 40), 0xff8059);
    return;
  }

  const angle = (facing * Math.PI) / 2;
  const point = (along: number, side = 0): Point => [
    p.x + Math.cos(angle) * along - Math.sin(angle) * side,
    p.y + Math.sin(angle) * along + Math.cos(angle) * side,
    z,
  ];
  const end = point(range);
  w.line(point(0.35), end, gold, '\u2022');
  if (kind === 'pump') {
    const spread = range * PUMP_SPREAD;
    w.trace([point(0), point(range, -spread), point(range, spread)], chalk);
  } else if (kind === 'laser' && radius !== undefined) {
    w.trace([point(0, radius), point(range, radius), point(range, -radius), point(0, -radius)], chalk);
    w.token(end, '+', gold, 0x103331);
  } else if (radius !== undefined) {
    w.trace(ring(...end, radius, 48), chalk);
    w.line(point(range, -0.32), point(range, 0.32), gold);
    w.line(point(range - 0.32), point(range + 0.32), gold);
    w.token(end, '\u25c7', gold, 0x103331);
  }
}

/** Keep the bearing on the plinth, readable in every orientation even
 * when the endpoint is out at sea or off the visible screen. */
export function bearing(w: World, p: Site, facing: Facing) {
  const [u, v] = w.screen([p.x, p.y, p.z]);
  if (w.density >= 3) {
    const face = [
      ['┏━━━╸', '┃    ', '┣━━╸ ', '┃    ', '┗━━━╸'],
      ['╭━━━╸', '┃    ', '┗━━━┓', '    ┃', '╺━━━╯'],
      ['┃   ┃', '┃   ┃', '┃ ╻ ┃', '┃ ┃ ┃', '┗━┻━┛'],
      ['┏╮  ┃', '┃╰╮ ┃', '┃ ┃ ┃', '┃ ╰╮┃', '┃  ╰┛'],
    ][facing];
    for (const [y, row] of face.entries())
      for (let x = 0; x < row.length; x++)
        w.put(Math.floor(u) - 2 + x, Math.floor(v) + 1 + y, row[x], gold, 0x142035);
    return;
  }
  const glyph = letters['ESWN'[facing]];
  for (let i = 0; i < 9; i++) {
    w.put(Math.floor(u) - 1 + (i % 3), Math.floor(v) + Math.floor(i / 3), glyph[i], gold, 0x142035);
  }
}
