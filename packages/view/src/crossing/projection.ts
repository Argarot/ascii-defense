import { GW, GH, Sheet, strokes } from './glyphs';

export type Point = [number, number, number];
export type Paint = [number, number, number, number, number];
const { floor, round, min, max, abs, sin, cos } = Math;
const turn = (22 * Math.PI) / 180;
const tangent = (GH / GW) * Math.tan(turn);
const xScale = 40 / Math.sqrt(tangent),
  yScale = 1600 / xScale;
export const rise = xScale * Math.sqrt(1 - tangent * tangent);
const ca = cos(turn),
  sa = sin(turn);
// Increasing towards the viewer. Elevation tilts towards us by the
// complementary angle to the ground's foreshortening in screen().
export const depth = (x: number, y: number, z = 0) => x * sa + y * ca + z * yScale / rise;

export function ring(x: number, y: number, z: number, r: number, n = 4, angle = 0, ry = r): Point[] {
  const scale = n === 4 ? Math.SQRT2 : 1;
  return Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) * Math.PI * 2) / n;
    const u = r * scale * cos(a),
      v = ry * scale * sin(a);
    return [x + u * cos(angle) - v * sin(angle), y + u * sin(angle) + v * cos(angle), z];
  });
}

/** Orthographic camera. Keep exactly one diagonal of the grid sloped at
 * one row per column, independent of zoom. Every primitive lands here. */
export class World extends Sheet {
  private left: number;
  private top: number;
  constructor(width: number, height: number, readonly density = 1) {
    // The world extends beyond the island. Leave enough sea for a full
    // five-cell range ring even at the furthest point of a headland.
    const shoreX = Math.ceil(5 * xScale),
      shoreY = Math.ceil(5 * yScale);
    super(
      Math.ceil((xScale * (width * ca + height * sa) + 2 * shoreX) / GW) * density,
      Math.ceil((yScale * depth(width, height) + 2 * shoreY) / GH) * density,
    );
    this.left = (shoreX + xScale * height * sa) / GW;
    this.top = shoreY / GH;
  }
  screen([x, y, z]: Point): [number, number] {
    return [
      (this.left + ((x * ca - y * sa) * xScale) / GW) * this.density,
      (this.top + (depth(x, y) * yScale - z * rise) / GH) * this.density,
    ];
  }
  token(p: Point, ch: string, fg: number, bg?: number) {
    const [u, v] = this.screen(p);
    this.put(floor(u), floor(v), ch, fg, bg);
  }
  /** Fill convex polygons by glyph centres. Only the terrain pass can
   * assign owners. Vertical sides explicitly remove any owner behind. */
  poly(points: Point[], ink: number, owner?: number) {
    const p = points.map((v) => this.screen(v));
    let start = this.rows,
      end = 0;
    for (const [, y] of p) {
      start = min(start, y);
      end = max(end, y);
    }
    for (let j = max(0, floor(start)); j < min(this.rows, end); j++) {
      let left = this.cols,
        right = 0;
      const row = j + 0.5;
      for (let k = 0; k < p.length; k++) {
        const [u, v] = p[k],
          [a, b] = p[(k + 1) % p.length];
        if (v <= row === b <= row) continue;
        const x = u + ((a - u) * (row - v)) / (b - v);
        left = min(left, x);
        right = max(right, x);
      }
      for (let i = max(0, Math.ceil(left - 0.5)); i < min(this.cols, right - 0.5); i++) {
        this.put(i, j, ' ', ink, ink);
        if (owner !== undefined) this.ground[j * this.cols + i] = owner;
      }
    }
  }
  line(a: Point, b: Point, fg: number, ch?: string) {
    const [u, v] = this.screen(a),
      [s, t] = this.screen(b);
    const du = s - u,
      dv = t - v;
    const horizontal = abs(du) >= abs(dv);
    const length = max(abs(du), abs(dv));
    if (length < 0.15) return;
    if ((horizontal ? du : dv) < 0) {
      this.line(b, a, fg, ch);
      return;
    }
    const start = horizontal ? u : v;
    const slope = abs(dv / du);
    for (let k = floor(start); k < start + length - 0.04; k++) {
      const f = min(1, max(0, (k + 0.5 - start) / length));
      const x = u + du * f,
        y = v + dv * f;
      const letter =
        ch ??
        (slope < 0.68 ? strokes[floor((y - floor(y)) * 5)] : slope > 3 ? '\u2502' : du * dv > 0 ? '\\' : '/');
      this.put(horizontal ? k : floor(x), horizontal ? floor(y) : k, letter, fg);
    }
  }
  /** Quantise the sum once so a long boundary has no slash discontinuities. */
  edge(a: Point, b: Point, fg: number) {
    const [u, v] = this.screen(a),
      [s, t] = this.screen(b);
    if (abs(a[0] - b[0]) < 0.00001) {
      const sum = round((u + s + v + t) * 0.5 - 1);
      for (let j = round(min(v, t)); j < round(max(v, t)); j++) this.put(sum - j, j, '/', fg);
    } else {
      for (let i = round(min(u, s)); i < round(max(u, s)); i++) {
        const y = v + ((i + 0.5 - u) * (t - v)) / (s - u);
        this.put(i, floor(y), strokes[floor((y - floor(y)) * 5)], fg);
      }
    }
  }
  trace(p: Point[], fg: number) {
    for (let i = 0; i < p.length; i++) this.line(p[i], p[(i + 1) % p.length], fg);
  }
  plate(x: number, y: number, z: number, r: number, bg: number, outline?: number, n = 4, ry = r, angle = 0) {
    const p = ring(x, y, z, r, n, angle, ry);
    this.poly(p, bg);
    if (outline !== undefined) this.trace(p, outline);
  }
  prism(x: number, y: number, z: number, r: number, h: number, paint: Paint, n = 4, angle = 0, top = r, ry = r) {
    const lo = ring(x, y, z, r, n, angle, ry);
    const hi = ring(x, y, z + h, top, n, angle, (ry * top) / r);
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      const dx = lo[i][0] + lo[k][0] - 2 * x;
      const dy = lo[i][1] + lo[k][1] - 2 * y;
      if (depth(dx, dy) < -0.001) continue;
      this.poly([lo[i], lo[k], hi[k], hi[i]], -dx * ca + dy * sa > 0 ? paint[1] : paint[2]);
      if (h > 0.12) {
        this.line(lo[i], hi[i], paint[4]);
        this.line(lo[k], hi[k], paint[4]);
      }
    }
    this.poly(hi, paint[0]);
    this.trace(hi, paint[3]);
  }
}
