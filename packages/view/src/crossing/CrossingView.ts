import {
  TOWERS,
  type Facing,
  type Frame,
  type Island,
  type TowerKind,
} from '@ascii-defense/engine';
import { drawForecast, type RoutePreview } from './forecast';
import { bearing, coverage, previewGun, wash } from './aim';
import { isReducedMotion } from '../motion';
import { createArc } from './arc/live.js';
import { GlyphCamera, islandBounds } from './camera';
import { DetailSheets } from './detail';
import { GW, GH, Sheet } from './glyphs';
import { Landscape, type Site } from './landscape';
import { ring } from './projection';
import { foundation } from './machines';

const { min, max, floor } = Math;
const clamp = (x: number, a: number, b: number) => min(b, max(a, x));
const mint = 0x7effdb,
  gold = 0xffdc7d;

export function crossingBounds(land: Landscape) {
  const bounds = islandBounds(land);
  const peaks = land.sites.filter((p) => p.terrain === 'mountain');
  const top = min(bounds.y - 38,
    ...peaks.map((p) => land.world.screen([p.x, p.y, p.z])[1] * GH - 145));
  bounds.h += bounds.y - top + 10;
  bounds.y = top;
  return bounds;
}

/** A scenario can supply its own occupants without replacing the camera,
 * terrain, range preview, landmarks, or still-frame cache. */
interface ScenarioLayers {
  ground(land: Landscape, ms: number): void;
  actors(): void;
}

export class CrossingView extends GlyphCamera {
  private readonly arc: ReturnType<typeof createArc>;
  private crop?: Sheet;
  private readonly sheets: DetailSheets;
  private lastStill?: readonly unknown[];
  constructor(canvas: HTMLCanvasElement, island: Island) {
    const arc = createArc(new Landscape(island, false));
    const { land } = arc;
    super(canvas, land, crossingBounds(land));
    this.arc = arc;
    canvas.dataset.detail = '1';
    this.sheets = new DetailSheets(land, (level) => arc.detail(level));
  }

  override destroy() {
    this.sheets.release();
    super.destroy();
  }
  private outline(p: Site, ink: number, size: number) {
    const edges = ring(p.x, p.y, p.z + 0.012, size);
    for (let k = 0; k < 4; k++) this.land.world.edge(edges[k], edges[(k + 1) % 4], ink);
  }
  private viewport() {
    const { world } = this.land;
    const scale = this.scale / this.density;
    const { left, top } = this;
    // Only upload the visible rectangle, even when the detailed sheet
    // exceeds a tablet's canvas limit. Round up to avoid reallocating
    // on every small step of a pinch.
    const span = (px: number) => 32 * Math.ceil((px + 2) / 32);
    const cols = min(world.cols, span(this.width / (GW * scale)));
    const rows = min(world.rows, span(this.height / (GH * scale)));
    const x = clamp(floor(-left / (GW * scale)), 0, world.cols - cols);
    const y = clamp(floor(-top / (GH * scale)), 0, world.rows - rows);
    return { x, y, cols, rows };
  }
  private presentTerrain({ x, y, cols, rows }: ReturnType<CrossingView['viewport']>) {
    const { world } = this.land;
    const scale = this.scale / this.density;
    const { left, top } = this;
    if (!this.crop || this.crop.cols !== cols || this.crop.rows !== rows)
      this.crop = new Sheet(cols, rows);
    for (let j = 0; j < rows; j++) {
      const start = ((j + y) * world.cols + x) * 3;
      this.crop.words.set(world.words.subarray(start, start + cols * 3), j * cols * 3);
    }
    // Clear the last transparent actor pass even if terrain is static.
    this.dirty = true;
    this.present(this.crop, left + x * GW * scale, top + y * GH * scale);
  }

  render(
    frame: Frame,
    timeMs: number,
    hover: number,
    selected: number,
    preview: number,
    previewKind?: TowerKind,
    minRange = 0,
    facing: Facing = 0,
    radius?: number,
    routePreview?: RoutePreview,
    building = preview !== 0,
    layers?: ScenarioLayers,
  ) {
    const zoom = this.scale / this.fit;
    const choice = this.sheets.at(zoom >= 3.25 ? 3 : zoom >= 2 ? 2 : 1);
    if (this.density !== choice.density) this.ctx.canvas.dataset.detail = String(choice.density);
    this.density = choice.density;
    this.land = choice.land;
    const detail = this.density === 3 ? 2 : this.density === 2;
    const { world: w, sites } = this.land;
    const still = isReducedMotion(),
      ms = still ? 0 : timeMs;
    // Worker snapshots are immutable. A paused game, result or reduced-
    // motion planning screen can keep its pixels until the camera, tool,
    // selection, forecast, or the prepared zoom level actually changes.
    if (frame.phase === 'paused' || frame.phase === 'won' || frame.phase === 'lost' ||
        (still && frame.phase === 'planning')) {
      const inputs = [frame, this.land, still, hover, selected, preview, previewKind,
        minRange, facing, radius, routePreview?.wave, routePreview?.lane, building, layers];
      const previous = this.lastStill;
      if (!this.dirty && previous && inputs.every((x, i) => x === previous[i])) return;
      this.lastStill = inputs;
    } else this.lastStill = undefined;
    const anchor = sites[hover] ?? sites[selected];
    const viewport = this.viewport();
    w.begin(viewport);
    this.arc.prepare(this.land, frame, building, anchor?.id ?? -1);
    this.land.animate(ms);
    if (routePreview) {
      const sx = (GW * this.scale) / this.density,
        sy = (GH * this.scale) / this.density;
      drawForecast(
        this.land,
        frame.population,
        routePreview,
        {
          left: max(0, Math.ceil(-this.left / sx)),
          top: max(0, Math.ceil(-this.top / sy)),
          right: min(w.cols, floor((this.width - this.left) / sx)),
          bottom: min(w.rows, floor((this.height - this.top) / sy)),
        },
        ms,
      );
    }
    for (const cell of frame.foundations) foundation(w, sites[cell]);
    // Optional scenario markings share the world grid and sit under selection and actors.
    layers?.ground(this.land, ms);
    const inspection =
      frame.guns.find((g) => g.cell === hover) ?? frame.guns.find((g) => g.cell === selected);
    let guide: { site: Site; facing: Facing } | undefined;
    const model =
      preview > 0 && anchor && previewKind && (selected === anchor.id || TOWERS[previewKind].directional)
        ? previewGun(previewKind, anchor.id, facing)
        : undefined;
    if (preview > 0 && anchor) {
      coverage(this.land, anchor, previewKind ?? 'gun', preview, minRange, facing, radius ?? model?.radius);
      if (previewKind && TOWERS[previewKind].directional) guide = { site: anchor, facing };
    } else if (preview === 0 && inspection) {
      const p = sites[inspection.cell];
      coverage(
        this.land,
        p,
        inspection.kind ?? 'gun',
        inspection.range,
        inspection.minRange,
        inspection.facing,
        inspection.radius,
      );
      if (inspection.facing !== undefined) guide = { site: p, facing: inspection.facing };
    }
    const vacant =
      anchor &&
      (anchor.terrain === 'ready' || frame.foundations.includes(anchor.id)) &&
      !frame.guns.some((g) => g.cell === anchor.id);
    if (sites[hover]) wash(this.land, hover, mint, 0.32);
    if (sites[selected]) wash(this.land, selected, gold, 0.27);

    this.arc.landmarks(this.land, frame, ms);
    if (sites[selected]) {
      this.outline(sites[selected], gold, 0.49);
      this.outline(sites[selected], 0xfff7ce, 0.4);
    }
    if (sites[hover] && hover !== selected) this.outline(sites[hover], 0xc3fff7, 0.47);
    if (guide) bearing(w, guide.site, guide.facing);
    this.presentTerrain(viewport);
    if (layers) return layers.actors();
    const { ctx, width, height, left, top, scale } = this;
    this.arc.draw(
      { ctx, width, height, left, top, scale },
      frame, ms, still, detail,
      vacant ? model : undefined,
    );
  }
}
