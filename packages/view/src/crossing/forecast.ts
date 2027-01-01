import { WAVES, type EnemyKind, type Population } from '@ascii-defense/engine';
import { wash } from './aim';
import { mix, type Sheet } from './glyphs';
import type { Landscape, Site } from './landscape';
import type { Point } from './projection';
import { portraitBody, portraitSheet } from './traffic';
import { modelPortrait } from './arc/portrait.js';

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
// A, B, C and shared road. Keep the light of the corresponding flag
// while tracing a single route, including along its shared section.
const light = [0xffcc78, 0x85eaff, 0xe1b2ff, 0xfff6d4];
const tint = [0xde7d32, 0x1282a9, 0x9a56ce, 0xdfbb8a];

export function incomingTypes(population: Population, preview: RoutePreview) {
  const lanes = [new Set<EnemyKind>(), new Set<EnemyKind>()];
  const wave = WAVES[population]?.[preview.wave];
  for (const { kind, lane } of wave?.arrivals ?? []) {
    if (preview.lane === undefined || preview.lane === lane) lanes[lane].add(kind);
  }
  return lanes;
}

const icons = new Map<EnemyKind, Sheet>();
const models = new Map<EnemyKind, Sheet>();

/** Prefer the water beside the pennant. On a crowded or zoomed coast,
 * keep the formation inside the visible sheet without obscuring the flag. */
function formation(land: Landscape, p: Site, roster: Set<EnemyKind>, accent: number, clip: Clip) {
  const w = land.world;
  const [u, v] = w.screen([p.x, p.y, p.z]);
  const x = floor(u),
    y = floor(v);
  const d = w.density;
  if (x < clip.left - d || x > clip.right + d || y < clip.top - d || y > clip.bottom + 11 * d) return;
  const portraits = d === 3 ? models : icons;
  const figures = [...roster].map((kind) => {
    let picture = portraits.get(kind);
    if (!picture) {
      picture = d === 3 ? modelPortrait(portraitBody(kind)) : portraitSheet(kind);
      portraits.set(kind, picture);
    }
    return picture;
  });
  const stride = max(8, ...figures.map((f) => f.cols - 1));
  const rows = max(6, ...figures.map((f) => f.rows));
  const span = roster.size * stride;
  const left = x - span - 4 * d,
    right = x + 8 * d;
  let best = Infinity,
    a = 0,
    b = 0,
    column = false;
  for (const [cx, cy, vertical] of [
    [left, y - 11 * d],
    [right, y - 11 * d],
    [left, y - 5 * d],
    [right, y - 5 * d],
    [x - floor(span / 2), y + 4 * d],
    [x - floor(span / 2), y - 12 * d - rows - 1],
    [x - stride - 2 * d, y - 4 * d - floor(roster.size * rows / 2), 1],
    [x + 7 * d, y - 4 * d - floor(roster.size * rows / 2), 1],
  ]) {
    const width = vertical ? stride : span;
    const height = (vertical ? roster.size * rows : rows) + 1;
    const i = max(clip.left, min(clip.right - width, cx));
    const j = max(clip.top, min(clip.bottom - height, cy));
    if (i < x + 7 * d && i + width > x - 2 * d && j < y + 3 * d && j + height > y - 12 * d) continue;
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
  for (const portrait of figures) {
    const x0 = a + floor((stride + 1 - portrait.cols) / 2);
    const y0 = b + rows - portrait.rows;
    for (let row = 0; row < portrait.rows; row++)
      for (let col = 1; col < portrait.cols - 1; col++) {
        const k = (row * portrait.cols + col) * 3;
        const code = portrait.words[k];
        if (!code && row > 0) w.put(x0 + col, y0 + row, ' ', 0x102033, 0x102033);
        if (code)
          w.put(
            x0 + col,
            y0 + row,
            String.fromCharCode(code),
            portrait.words[k + 1],
            portrait.words[k + 2] || 0x102033,
          );
      }
    for (let dx = 1; dx < stride; dx++) w.put(a + dx, b + rows, '\u2500', accent, 0x102033);
    if (column) b += rows;
    else a += stride;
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

/** Phase pulses by distance remaining. At each junction the first
 * participating route paints the shared road once, even on staggered merges. */
export function drawLane(land: Landscape, lane: number, otherLit: boolean, ms: number) {
  const routes = land.map.routes;
  const route = routes[lane];
  for (let k = 1; k < route.length - 1; k++) {
    const cell = route[k];
    const remaining = route.length - 1 - k;
    const other = otherLit ? routes.findIndex((path, i) => i !== lane && path.at(-remaining - 1) === cell) : -1;
    if (other >= 0 && other < lane) continue;
    const tone = other >= 0 ? 3 : lane;
    const wave = Math.max(0, Math.cos(remaining * 1.46 + ms * 0.003)) ** 3;
    wash(land, cell, tint[tone], 0.41 + 0.13 * wave);
    const p = land.sites[cell],
      next = land.sites[route[k + 1]];
    if (remaining % 2 === 1 || k === 1) chevron(land, p, next, mix(light[tone], 0xffffff, wave));
  }
}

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
    drawLane(land, lane, rosters[1 - lane].size > 0, ms);
    formation(land, land.sites[land.map.entries[lane]], roster, light[lane], clip);
  }
}
