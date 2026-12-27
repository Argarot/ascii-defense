import {
  towerStats,
  type Facing,
  type Frame,
  type Island,
  type Relic,
  type TowerKind,
} from '@ascii-defense/engine';
import { drawForecast, type RoutePreview } from './forecast';
import { bearing, coverage, wash } from './aim';
import { isReducedMotion } from '../motion';
import { createArc } from './arc/live.js';
import { GW, GH, mix, Sheet } from './glyphs';
import { Landscape, ocean, type Site } from './landscape';
import { depth, ring, type Point } from './projection';
import { core, entry, foundation, relic, relicInk, wire } from './machines';
import { turret } from './turrets';
import { Traffic } from './traffic';

const { min, max, floor, round } = Math;
const clamp = (x: number, a: number, b: number) => min(b, max(a, x));
const mint = 0x7effdb,
  gold = 0xffdc7d;
const keys: Relic[] = ['haste', 'power', 'range'];

/** Shared by the camera and the offline footprint comparison. */
export function islandBounds(land: Landscape) {
  const points = land.sites
    .filter((p) => p.terrain !== 'void')
    .map((p) => land.world.screen([p.x, p.y, p.z]));
  const xs = points.map(([x]) => x * GW),
    ys = points.map(([, y]) => y * GH);
  return {
    x: min(...xs) - 44,
    y: min(...ys) - 58,
    w: max(...xs) - min(...xs) + 88,
    h: max(...ys) - min(...ys) + 125,
  };
}

export function fitIsland(bounds: ReturnType<typeof islandBounds>, width: number, height: number) {
  return min(width / bounds.w, height / bounds.h);
}

/** A cached native-size glyph sheet, with one pan/zoom transform applied
 * to the entire sheet. Camera changes never touch simulation coordinates. */
export class CrossingView {
  private land: Landscape;
  private readonly arc?: ReturnType<typeof createArc>;
  private density = 1;
  private crop?: Sheet;
  private readonly traffic = new Traffic();
  private readonly ctx: CanvasRenderingContext2D;
  private readonly surface: CanvasRenderingContext2D;
  private bitmap!: ImageData;
  private pixels!: Uint32Array;
  private readonly bounds: ReturnType<typeof islandBounds>;
  private width = 1;
  private height = 1;
  private left = 0;
  private top = 0;
  private scale = 1;
  private fit = 1;
  private dirty = true;
  // Historical review pages supply their own actor pass. The playable
  // client opts into the complete Arc scene, including live projectiles.
  constructor(canvas: HTMLCanvasElement, island: Island, arc = false) {
    const base = new Landscape(island);
    this.arc = arc ? createArc(base) : undefined;
    this.land = this.arc?.land ?? base;
    const ctx = canvas.getContext('2d', { alpha: false });
    const surface = document.createElement('canvas').getContext('2d', { alpha: false });
    if (!surface || !ctx) throw new Error('The battlefield needs a 2D canvas');
    this.ctx = ctx;
    this.surface = surface;
    if (!this.arc) this.allocate(this.land.world.cols, this.land.world.rows);
    this.bounds = islandBounds(this.land);
    if (this.arc) {
      const peaks = this.land.sites.filter((p) => p.terrain === 'mountain');
      const top = min(this.bounds.y - 38,
        ...peaks.map((p) => this.land.world.screen([p.x, p.y, p.z])[1] * GH - 145));
      this.bounds.h += this.bounds.y - top + 10;
      this.bounds.y = top;
    }
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
  }
  private allocate(cols: number, rows: number) {
    this.surface.canvas.width = cols * GW;
    this.surface.canvas.height = rows * GH;
    this.bitmap = this.surface.createImageData(cols * GW, rows * GH);
    this.pixels = new Uint32Array(this.bitmap.data.buffer);
  }
  resize(width: number, height: number) {
    this.width = max(1, width);
    this.height = max(1, height);
    const ratio = min(2, window.devicePixelRatio || 1);
    const c = this.ctx.canvas;
    c.width = round(this.width * ratio);
    c.height = round(this.height * ratio);
    this.ctx.setTransform(c.width / this.width, 0, 0, c.height / this.height, 0, 0);
    this.reset();
  }
  reset() {
    const { x, y, w, h } = this.bounds;
    this.scale = this.fit = fitIsland(this.bounds, this.width, this.height);
    this.left = round((this.width - w * this.scale) / 2 - x * this.scale);
    this.top = round((this.height - h * this.scale) / 2 - y * this.scale);
    this.dirty = true;
  }
  pan(dx: number, dy: number) {
    const clip = (size: number, total: number, d: number) => {
      const margin = 0.24 * min(size, total);
      return clamp(d, margin - total, size - margin);
    };
    const { x, y, w, h } = this.bounds;
    this.left = clip(this.width, w * this.scale, this.left + dx + x * this.scale) - x * this.scale;
    this.top = clip(this.height, h * this.scale, this.top + dy + y * this.scale) - y * this.scale;
    this.dirty = true;
  }
  zoom(factor: number, x: number, y: number) {
    const next = clamp(this.scale * factor, this.fit, max(4, this.fit * 4));
    if (next <= this.fit) {
      this.reset();
      return;
    }
    const ratio = next / this.scale;
    this.scale = next;
    this.pan((x - this.left) * (1 - ratio), (y - this.top) * (1 - ratio));
  }
  pick(x: number, y: number): number {
    const w = this.land.world;
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return -1;
    const i = floor(((x - this.left) * this.density) / (GW * this.scale)),
      j = floor(((y - this.top) * this.density) / (GH * this.scale));
    return i >= 0 && i < w.cols && j >= 0 && j < w.rows ? w.ground[j * w.cols + i] : -1;
  }
  project(cell: number): { x: number; y: number } {
    const p = this.land.sites[cell];
    if (!p) return { x: -1, y: -1 };
    const [u, v] = this.land.world.screen([p.x, p.y, p.z]);
    const step = this.scale / this.density;
    return { x: this.left + u * GW * step, y: this.top + v * GH * step };
  }

  private outline(p: Site, ink: number, size: number) {
    const edges = ring(p.x, p.y, p.z + 0.012, size);
    for (let k = 0; k < 4; k++) this.land.world.edge(edges[k], edges[(k + 1) % 4], ink);
  }
  private present() {
    const { world } = this.land;
    const scale = this.scale / this.density;
    let sheet: Sheet = world;
    let left = this.left, top = this.top;
    if (this.arc) {
      // Only upload the visible rectangle, even when the detailed sheet
      // exceeds a tablet's canvas limit. Round up to avoid reallocating
      // on every small step of a pinch.
      const span = (px: number) => 32 * Math.ceil((px + 2) / 32);
      const cols = min(world.cols, span(this.width / (GW * scale)));
      const rows = min(world.rows, span(this.height / (GH * scale)));
      const x = clamp(floor(-left / (GW * scale)), 0, world.cols - cols);
      const y = clamp(floor(-top / (GH * scale)), 0, world.rows - rows);
      if (!this.crop || this.crop.cols !== cols || this.crop.rows !== rows) {
        this.crop = new Sheet(cols, rows);
        this.allocate(cols, rows);
      }
      sheet = this.crop;
      for (let j = 0; j < rows; j++) {
        const start = ((j + y) * world.cols + x) * 3;
        sheet.words.set(world.words.subarray(start, start + cols * 3), j * cols * 3);
      }
      left += x * GW * scale;
      top += y * GH * scale;
      // Clear the last transparent actor pass even if terrain is static.
      this.dirty = true;
    }
    if (sheet.raster(this.pixels)) {
      this.surface.putImageData(this.bitmap, 0, 0);
      this.dirty = true;
    }
    if (!this.dirty) return;
    this.dirty = false;
    const ctx = this.ctx;
    ctx.fillStyle = '#' + ocean.toString(16).padStart(6, '0');
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.imageSmoothingEnabled = (scale * this.ctx.canvas.width) / this.width < 1;
    ctx.drawImage(
      this.surface.canvas,
      left,
      top,
      this.bitmap.width * scale,
      this.bitmap.height * scale,
    );
  }

  render(
    frame: Frame,
    timeMs: number,
    hover: number,
    selected: number,
    preview: number,
    carried?: Relic,
    previewKind?: TowerKind,
    minRange = 0,
    facing: Facing = 0,
    radius?: number,
    routePreview?: RoutePreview,
    building = preview !== 0,
  ) {
    const detail = this.scale >= 2 * this.fit;
    if (this.arc) {
      this.density = detail ? 2 : 1;
      this.land = detail ? this.arc.detail() : this.arc.land;
    }
    const { map, world: w, sites } = this.land;
    const still = isReducedMotion(),
      ms = still ? 0 : timeMs;
    const anchor = sites[hover] ?? sites[selected];
    const placed = keys.filter((k) => frame.relics[k] >= 0);
    const nearby = new Set<number>();
    w.begin();
    this.arc?.prepare(this.land, frame, building, anchor?.id ?? -1);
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
    const inspection =
      frame.guns.find((g) => g.cell === hover) ?? frame.guns.find((g) => g.cell === selected);
    let guide: { site: Site; facing: Facing } | undefined;
    const model =
      preview > 0 && anchor && (previewKind === 'mortar' || previewKind === 'laser')
        ? {
            ...towerStats(previewKind, anchor.id, map.width, frame.relics),
            kind: previewKind,
            facing,
            cell: anchor.id,
            branch: null,
            angle: (facing * Math.PI) / 2,
            kills: 0,
            refund: 0,
          }
        : undefined;
    if (preview > 0 && anchor) {
      coverage(this.land, anchor, previewKind ?? 'gun', preview, minRange, facing, radius ?? model?.radius);
      if (previewKind === 'mortar' || previewKind === 'laser') guide = { site: anchor, facing };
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
    const activeRelic =
      placed.find((k) => frame.relics[k] === hover) ?? placed.find((k) => frame.relics[k] === selected);
    const origin = preview === -1 ? anchor : activeRelic ? sites[frame.relics[activeRelic]] : undefined;
    const tint = carried ? relicInk[carried] : activeRelic && preview !== -1 ? relicInk[activeRelic] : mint;
    const vacant =
      anchor &&
      (anchor.terrain === 'ready' || frame.foundations.includes(anchor.id)) &&
      !frame.guns.some((g) => g.cell === anchor.id) &&
      !placed.some((k) => frame.relics[k] === anchor.id);
    const canPlace = preview === -1 && vacant;
    if (origin) {
      for (const p of sites) {
        if (
          p === origin ||
          p.terrain === 'void' ||
          Math.abs(origin.x - p.x) > 1 ||
          Math.abs(origin.y - p.y) > 1
        )
          continue;
        nearby.add(p.id);
        wash(this.land, p.id, tint, 0.24);
        this.outline(p, tint, 0.46);
      }
    }
    if (sites[hover]) wash(this.land, hover, mint, 0.32);
    if (sites[selected]) wash(this.land, selected, gold, 0.27);

    if (this.arc) {
      core(w, sites[map.core], frame.hp / frame.maxHp, ms);
      map.entries.forEach((cell, i) => entry(w, sites[cell], i, ms));
      if (sites[selected]) {
        this.outline(sites[selected], gold, 0.49);
        this.outline(sites[selected], 0xfff7ce, 0.4);
      }
      if (sites[hover] && hover !== selected) this.outline(sites[hover], 0xc3fff7, 0.47);
      if (guide) bearing(w, guide.site, guide.facing);
      this.present();
      const { ctx, width, height, left, top, scale } = this;
      this.arc.draw(
        { ctx, width, height, left, top, scale },
        frame, ms, still, detail,
        carried ?? activeRelic ?? inspection?.cell ?? -1,
        vacant ? model : undefined,
        canPlace && carried ? { key: carried, cell: anchor.id } : undefined,
      );
      return;
    }

    for (const gun of frame.guns)
      for (const key of gun.relics) {
        const from = sites[frame.relics[key]];
        if (from && !(canPlace && key === carried)) wire(w, from, sites[gun.cell], key, ms);
      }

    const latest = new Map<number, number>(),
      tips = new Map<number, Point>();
    for (const shot of frame.shots) {
      if (shot.kind !== 'missile' && shot.kind !== 'mortar') latest.set(shot.cell, shot.tick);
    }
    for (const shot of frame.projectiles ?? []) {
      latest.set(shot.cell, max(shot.tick, latest.get(shot.cell) ?? -100));
    }
    // Sort only the moving layer. Threats are painted last so an overhung
    // barrel or the Core's battlement cannot hide a breach.
    const actors: { order: number; paint: () => void }[] = [];
    const add = (cell: number, paint: (p: Site) => void) => {
      const p = sites[cell];
      actors.push({ order: depth(p.x, p.y), paint: () => paint(p) });
    };
    add(map.core, (p) => core(w, p, frame.hp / frame.maxHp, ms));
    map.entries.forEach((cell, i) => add(cell, (p) => entry(w, p, i, ms)));
    for (const key of placed) add(frame.relics[key], (p) => relic(w, p, key, ms));
    if (canPlace && carried) add(anchor.id, (p) => relic(w, p, carried, ms));
    if (model && vacant) add(model.cell, (p) => turret(w, p, model, 100, ms));
    for (const gun of frame.guns) {
      const age = still ? 100 : max(0, frame.tick - (latest.get(gun.cell) ?? -100));
      add(gun.cell, (p) => {
        tips.set(gun.cell, turret(w, p, gun, age, ms));
        if (nearby.has(gun.cell)) {
          this.outline(p, tint, 0.45);
          w.token([p.x, p.y + 0.35, p.z + 0.09], '+', 0xffffff, mix(0x123044, tint, 0.3));
        }
      });
    }
    actors.sort((a, b) => a.order - b.order);
    for (const a of actors) a.paint();
    if (sites[selected]) {
      this.outline(sites[selected], gold, 0.49);
      this.outline(sites[selected], 0xfff7ce, 0.4);
    }
    if (sites[hover] && hover !== selected) this.outline(sites[hover], 0xc3fff7, 0.47);
    if (origin && (canPlace || preview !== -1)) {
      for (const gun of frame.guns)
        if (nearby.has(gun.cell))
          wire(w, origin, sites[gun.cell], carried ?? activeRelic ?? 'haste', ms, true);
    }
    if (guide) bearing(w, guide.site, guide.facing);
    this.traffic.draw(w, map, frame.enemies, frame.shots, tips, ms, frame.tick, still, frame.projectiles);
    this.present();
  }
  destroy() {
    this.surface.canvas.width = this.surface.canvas.height = 0;
  }
}
