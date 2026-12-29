import { GW, GH, type Sheet } from './glyphs';
import { ocean, type Landscape } from './landscape';

const { min, max, floor, round } = Math;
const clamp = (x: number, a: number, b: number) => min(b, max(a, x));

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
export class GlyphCamera {
  protected density = 1;
  protected readonly ctx: CanvasRenderingContext2D;
  private readonly surface: CanvasRenderingContext2D;
  private bitmap!: ImageData;
  private pixels!: Uint32Array;
  protected width = 1;
  protected height = 1;
  protected left = 0;
  protected top = 0;
  protected scale = 1;
  protected fit = 1;
  protected dirty = true;

  constructor(
    canvas: HTMLCanvasElement,
    protected land: Landscape,
    private readonly bounds = islandBounds(land),
  ) {
    const ctx = canvas.getContext('2d', { alpha: false });
    const surface = document.createElement('canvas').getContext('2d', { alpha: false });
    if (!surface || !ctx) throw new Error('The battlefield needs a 2D canvas');
    this.ctx = ctx;
    this.surface = surface;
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

  protected present(sheet: Sheet, left: number, top: number) {
    const scale = this.scale / this.density;
    if (!this.bitmap || this.bitmap.width !== sheet.cols * GW || this.bitmap.height !== sheet.rows * GH)
      this.allocate(sheet.cols, sheet.rows);
    const change = { x: 0, y: 0, width: 0, height: 0 };
    if (sheet.raster(this.pixels, change)) {
      this.surface.putImageData(this.bitmap, 0, 0, change.x, change.y, change.width, change.height);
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

  destroy() {
    this.surface.canvas.width = this.surface.canvas.height = 0;
  }
}
