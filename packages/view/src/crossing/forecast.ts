import { WAVES, type EnemyKind, type Population } from '@ascii-defense/engine';
import { wash } from './aim';
import { mix, type Sheet } from './glyphs';
import type { Landscape, Site } from './landscape';
import type { Point } from './projection';
import { portraitSheet } from './traffic';

export interface RoutePreview {
  wave: number;
  lane?: 0 | 1;
}

interface Clip {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const { floor, max, min } = Math;
// Each road keeps its own light until the two routes converge.
const light = [0xffcc78, 0x85eaff, 0xfff6d4];
const tint = [0xde7d32, 0x1282a9, 0xdfbb8a];

export function incomingTypes(population: Population, preview: RoutePreview) {
  const lanes = [new Set<EnemyKind>(), new Set<EnemyKind>()];
  const wave = WAVES[population]?.[preview.wave];
  for (const { kind, lane } of wave?.arrivals ?? []) {
    if (preview.lane === undefined || preview.lane === lane) lanes[lane].add(kind);
  }
  return lanes;
}

const portraits = new Map<EnemyKind, Sheet>();

/** Prefer the water beside the pennant. On a crowded or zoomed coast,
 * keep the formation inside the visible sheet without obscuring the flag. */
function formation(land: Landscape, p: Site, roster: Set<EnemyKind>, accent: number, clip: Clip) {
  const w = land.world;
  const [u, v] = w.screen([p.x, p.y, p.z]);
  const x = floor(u),
    y = floor(v);
  if (x < clip.left - 1 || x > clip.right + 1 || y < clip.top - 1 || y > clip.bottom + 11) return;
  const span = roster.size * 8;
  const left = x - span - 4,
    right = x + 8;
  let best = Infinity,
    a = 0,
    b = 0,
    column = false;
  for (const [cx, cy, vertical] of [
    [left, y - 11],
    [right, y - 11],
    [left, y - 5],
    [right, y - 5],
    [x - span / 2, y + 4],
    [x - span / 2, y - 19],
    [x - 10, y - 4 - roster.size * 3, 1],
    [x + 7, y - 4 - roster.size * 3, 1],
  ]) {
    const width = vertical ? 8 : span;
    const height = vertical ? roster.size * 6 + 1 : 7;
    const i = max(clip.left, min(clip.right - width, cx));
    const j = max(clip.top, min(clip.bottom - height, cy));
    if (i < x + 7 && i + width > x - 2 && j < y + 3 && j + height > y - 12) continue;
    let score = Math.abs(cx - i) + Math.abs(cy - j);
    for (let row = j; row < j + height; row++)
      for (let col = i; col < i + width; col++) {
        const tile = land.sites[w.ground[row * w.cols + col]];
        if (tile) score += tile.road ? 5 : 1;
      }
    if (score < best) {
      a = i;
      b = j;
      column = !!vertical;
      best = score;
      if (score === 0) break;
    }
  }
  if (best === Infinity) return;
  for (const kind of roster) {
    let portrait = portraits.get(kind);
    if (!portrait) {
      portrait = portraitSheet(kind);
      portraits.set(kind, portrait);
    }
    for (let row = 0; row < portrait.rows; row++)
      for (let col = 1; col < portrait.cols - 1; col++) {
        const k = (row * portrait.cols + col) * 3;
        const code = portrait.words[k];
        if (!code && row > 0) w.put(a + col, b + row, ' ', 0x102033, 0x102033);
        if (code)
          w.put(
            a + col,
            b + row,
            String.fromCharCode(code),
            portrait.words[k + 1],
            portrait.words[k + 2] || 0x102033,
          );
      }
    for (let dx = 1; dx < 8; dx++) w.put(a + dx, b + 6, '\u2500', accent, 0x102033);
    if (column) b += 6;
    else a += 8;
  }
}

function chevron(land: Landscape, p: Site, next: Site, colour: number) {
  const dx = next.x - p.x,
    dy = next.y - p.y;
  const w = land.world;
  const point = (forward: number, side: number): Point => [
    p.x + dx * forward - dy * side,
    p.y + dy * forward + dx * side,
    0.025,
  ];
  const head = point(dx ? 0.16 : 0.24, 0);
  const tails = [point(-0.05, -0.22), point(-0.05, 0.22)];
  for (const end of tails) w.line([end[0], end[1], -0.07], [head[0], head[1], -0.07], 0x322332);
  for (const end of tails) w.line(end, head, colour);
  // At the shallow east/west angle both strokes can quantise to one row.
  if (dx) w.token(head, dx > 0 ? '>' : '<', colour);
}

/** Phase pulses by distance remaining. Both fronts agree at the merge,
 * and the common road is painted once even if both lanes are requested. */
export function drawForecast(
  land: Landscape,
  population: Population,
  preview: RoutePreview,
  clip: Clip,
  ms: number,
) {
  const rosters = incomingTypes(population, preview);
  for (const [lane, roster] of rosters.entries()) {
    if (!roster.size) continue;
    const route = land.map.routes[lane];
    for (let k = 1; k < route.length - 1; k++) {
      const cell = route[k];
      const remaining = route.length - 1 - k;
      const other = 1 - lane;
      const both = rosters[other].size && land.map.routes[other].at(-remaining - 1) === cell;
      if (both && lane === 1) continue;
      const tone = both ? 2 : lane;
      const wave = Math.max(0, Math.cos(remaining * 1.46 + ms * 0.003)) ** 3;
      wash(land, cell, tint[tone], 0.41 + 0.13 * wave);
      const p = land.sites[cell],
        next = land.sites[route[k + 1]];
      if (remaining % 2 === 1 || k === 1) chevron(land, p, next, mix(light[tone], 0xffffff, wave));
    }
    formation(land, land.sites[land.map.entries[lane]], roster, light[lane], clip);
  }
}
