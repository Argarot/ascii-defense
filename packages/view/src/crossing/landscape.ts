import type { Island, Terrain } from '@ascii-defense/engine';
import { mix } from './glyphs';
import { depth, ring, rise, World, type Point } from './projection';

const { sin, cos, floor, min, max } = Math;
const seaLevel = -0.88;
export const ocean = 0x091d2e;
// ring() starts at the south-east corner, so its sides are S, W, N, E.
const sides = [
  [0, 1, 4],
  [-1, 0, 8],
  [0, -1, 1],
  [1, 0, 2],
];
const grass = [0x225649, 0x266a50, 0x337c59, 0x4a8d61, 0x659f68, 0x89ae71];

export interface Site {
  x: number;
  y: number;
  z: number;
  id: number;
  terrain: Terrain;
  salt: number;
  light: number;
  road: boolean;
  active: boolean;
  entry: boolean;
}

export class Landscape {
  readonly sites: Site[];
  readonly world: World;
  readonly cells: number[][];
  private ripples: [number, number, number][] = [];
  private falls: [number, number, number, number][] = [];
  private spray: [number, number][] = [];
  // Live Arc only needs the sites. The older field painter is still
  // available to the comparison studies that display its original sheet.
  constructor(readonly map: Island, paint = true) {
    const { width, height, seed } = map;
    const w = (this.world = new World(width, height));
    const active = new Set(map.routes.flat());
    this.sites = map.cells.map((terrain, id) => {
      const x = (id % width) + 0.5,
        y = floor(id / width) + 0.5;
      // Position-derived phases keep regions continuous, including across tile seams.
      const salt = ((sin(x * 77.9 + y * 19.3 + (seed % 32749)) * 984.9) % 1) * 0.5 + 0.5;
      const light = min(
        1,
        max(
          0,
          0.47 +
            0.21 * sin(x * 0.51 + y * 0.39 + (seed % 131)) +
            0.21 * cos(y * 0.77 - x * 0.18) +
            0.1 * sin(x * 0.93 - y * 0.68) +
            0.18 * (salt - 0.5),
        ),
      );
      const road = terrain === 'road' || terrain === 'bridge';
      const z = road || terrain === 'core' ? 0 : terrain === 'water' ? -0.04 : Math.round(light * 4) * 0.034;
      return { x, y, z, id, terrain, salt, light, road, active: active.has(id), entry: map.entries.includes(id) };
    });
    this.cells = this.sites.map(() => []);
    if (!paint) return;
    const ordered = this.sites
      .filter((p) => p.terrain !== 'void')
      .sort((a, b) => depth(a.x, a.y) - depth(b.x, b.y));
    this.sea(ordered);
    for (const p of ordered) this.field(p);
    // Edge ownership is fixed now. Save the list for highlights and protect
    // roads from scenery, wherever the generator happened to put a peak.

    const under = w.words.slice();
    for (let k = 0; k < w.ground.length; k++) {
      const id = w.ground[k];
      if (id >= 0) this.cells[id].push(k);
    }
    for (const p of ordered) {
      const { x, y, z, salt } = p;
      if (p.terrain === 'forest') {
        this.fir(x - 0.22, y - 0.16, z, salt > 0.44 ? 6 : 5, false);
        this.fir(x + 0.18, y - 0.14, z, salt > 0.68 ? 8 : 6, true);
        this.fir(x + 0.1, y + 0.28, z, 3, salt > 0.35);
      } else if (p.terrain === 'mountain') {
        this.peak(p);
        this.fir(x - 0.23, y + 0.29, z, 3, true);
      }
    }
    for (const p of ordered) {
      if (p.road || p.terrain === 'core') {
        for (const k of this.cells[p.id]) w.words.set(under.subarray(k * 3, k * 3 + 3), k * 3);
      }
      // Never lose a building site's centre to an overhanging tree.
      if (p.terrain === 'ready' || p.terrain === 'rough') {
        const [u, v] = w.screen([p.x, p.y, p.z]);
        for (let i = floor(u) - 1; i <= floor(u) + 1; i++) {
          const k = floor(v) * w.cols + i;
          w.words.set(under.subarray(k * 3, k * 3 + 3), k * 3);
        }
      }
    }
    w.cache();
  }
  private at(x: number, y: number) {
    if (x < 0 || y < 0 || x >= this.map.width || y >= this.map.height) return;
    const site = this.sites[floor(y) * this.map.width + floor(x)];
    return site.terrain === 'void' ? undefined : site;
  }

  private sea(land: Site[]) {
    const w = this.world;
    // A finer sheet samples the same swells. Measuring these in sheet
    // columns used to replace the entire sea at each zoom threshold.
    const pitch = 1 / w.density;
    for (let j = 0; j < w.rows; j++)
      for (let i = 0; i < w.cols; i++) {
        const x = i * pitch, y = j * pitch;
        const band =
          sin(y * 0.163 + x * 0.034) +
          cos(x * 0.071 - y * 0.129) +
          0.45 * sin(y * 0.061) +
          0.36 * sin(x * 0.107 + y * 0.64);
        const strength = min(1, min(i, w.cols - 1 - i) * pitch * 0.1, min(j, w.rows - 1 - j) * pitch * 0.09);
        const bg = mix(ocean, band > 0.9 ? 0x112d41 : band > -0.8 ? 0x0e2539 : 0x0a2035, strength);
        const d = sin(x * 0.15 + y * 1.49) + cos(x * 0.14 - y * 1.43) + 0.33 * cos(y * 2 + x * 0.54);
        w.put(
          i,
          j,
          d > 1.95 ? '~' : d > 1.81 ? '\u2812' : ' ',
          mix(ocean, d > 2.11 ? 0x235068 : 0x183a50, strength),
          bg,
        );
      }
    const shore = land.filter((p) => sides.some(([dx, dy]) => !this.at(p.x + dx, p.y + dy)));
    for (const [r, bg] of [
      [0.97, 0x0e384b],
      [0.82, 0x125067],
      [0.69, 0x1a777c],
    ]) {
      for (const { x, y } of shore) w.plate(x, y, seaLevel, r, bg, undefined, 8);
    }
  }

  private cliff(a: Point, b: Point, p: Site, left: boolean) {
    const { x, y, z } = p,
      w = this.world;
    const point = (f: number, h: number): Point => [a[0] * (1 - f) + b[0] * f, a[1] * (1 - f) + b[1] * f, h];
    const shades = left
      ? [0x344354, 0x304556, 0x253849, 0x354a57, 0x2b3c50]
      : [0x1c2c42, 0x192f44, 0x22374c, 0x19283e, 0x1d3449];
    for (let k = 0; k < 5; k++) {
      const f = k / 5,
        g = (k + 1) / 5,
        crack = 0.03 * sin(k * 34 + x + 2 * y),
        half = (z + seaLevel) * 0.5 + crack * 3;
      w.poly([point(f, z), point(g, z), point(g, seaLevel), point(f, seaLevel)], shades[k]);
      w.poly([point(f, z), point(g, z), point(g, half + 0.13), point(f, half - 0.07)], left ? 0x425560 : 0x31435a);
      w.line(point(f, z - 0.12), point(f, half - 0.15), left ? 0x29374d : 0x162538);
      w.line(point(f, seaLevel), point(g, seaLevel), 0x2f7c84);
      if (k % 2 === 1) this.spray.push(w.screen(point(f, seaLevel - 0.045)));
      if (p.terrain !== 'water' && !p.road) {
        const h = z - 0.1 + crack * 2;
        w.poly([point(f, z), point(g, z), point(g, h), point(f, h - 0.065)], left ? 0x326050 : 0x214a47);
        if (k === 1 || k === 3) w.line(point(f + 0.05, z - 0.012), point(f + 0.05, h - 0.11), 0x588458, '\u2502');
      }
    }
    if (p.terrain === 'water') {
      w.poly([point(0.14, z), point(0.88, z), point(0.88, seaLevel), point(0.14, seaLevel)], 0x14749b);
      for (let k = 0; k < 6; k++) {
        const t = 0.14 + (0.74 * k) / 5;
        w.line(point(t, z), point(t, seaLevel), [0x6edcde, 0x359fca, 0xb2f3ed, 0x48c6d0, 0x2c93b9, 0x78dbe2][k]);
        const [i, j] = w.screen(point(t, z));
        this.falls.push([floor(i), floor(j), floor(((z - seaLevel) * rise) / 5), k]);
      }
      w.plate(...point(0.5, seaLevel - 0.045), 0.39, 0x37a7b6, 0x99e5df, 8, 0.17);
    }
  }

  private field(p: Site) {
    const { x, y, z, terrain, id, road, light } = p,
      w = this.world;
    const rim = ring(x, y, z, 0.5);
    const water = terrain === 'water',
      rough = terrain === 'rough';
    const green = grass[Math.round(light * 5)];
    const top = road
      ? p.entry && p.active
        ? 0x8d453b
        : p.active
          ? 0x806a60
          : 0x635c60
      : water
        ? 0x147fa3
        : rough
          ? 0x624f41
          : terrain === 'ready'
            ? green
            : mix(green, 0x14303c, 0.55);
    for (const n of [0, 3]) {
      const [dx, dy] = sides[n];
      const next = this.at(x + dx, y + dy);
      const lo = next?.z ?? seaLevel;
      if (lo >= z) continue;
      const a = rim[n],
        b = rim[(n + 1) % 4];
      w.poly([a, b, [b[0], b[1], lo], [a[0], a[1], lo]], n === 3 ? 0x102e3a : 0x1d4547, -1);
      if (!next) this.cliff(a, b, p, n === 0);
    }
    w.poly(rim, top, id);
    sides.forEach(([dx, dy, port], n) => {
      const next = this.at(x + dx, y + dy),
        a = rim[n],
        b = rim[(n + 1) % 4];
      if (water) {
        if (next?.terrain === 'water') return;
        const inset = ([x, y, h]: Point): Point => [x - dx * 0.14, y - dy * 0.14, h];
        w.poly([a, b, inset(b), inset(a)], n === 0 || n === 3 ? 0x2ba5ae : 0x115c7c);
        w.edge(a, b, next ? 0x5ab5ad : 0x93e3df);
      } else if (road) {
        // Contact alone is insufficient. Only route ports remove a kerb.
        if (!(this.map.ports[id] & port)) w.edge(a, b, p.active ? 0xf1be87 : 0xb59782);
      } else {
        const colour = next?.road
          ? next.active
            ? 0xeeba89
            : 0xb79d84
          : next && next.z > z
            ? 0x193d39
            : rough
              ? 0x98785a
              : mix(top, 0xc5e5a5, next?.z === z ? 0.23 : 0.43);
        w.edge(a, b, colour);
      }
    });
    if (water) {
      for (let k = 0; k < 4; k++) {
        const [a, b] = w.screen([x + sin(k * 2 + x) * 0.28, y + cos(k * 2 + y) * 0.28, z]);
        this.ripples.push([floor(a), floor(b), p.salt * 12 + k * 2.2]);
      }
    } else if (road) {
      w.token([x - 0.14, y - 0.09, z], '\u2812', p.active ? 0xc9a080 : 0x8d796f);
      w.token([x + 0.2, y + 0.2, z], '\u2808', 0xc19982);
      if (terrain === 'bridge') {
        for (const dy of [-0.41, 0.41]) {
          w.line([x - 0.5, y + dy, z], [x + 0.5, y + dy, z], 0xefce97);
          for (const dx of [-0.43, 0.43]) w.token([x + dx, y + dy, z], 'o', 0xf4d1a9, 0x423132);
        }
      }
    } else if (rough) {
      for (const dx of [-0.27, 0.27])
        for (const dy of [-0.27, 0.27]) w.token([x + dx, y + dy, z], '\u2812', 0x9d7e5d);
      w.token([x, y, z], '#', 0xe4b774);
    } else if (terrain === 'ready') {
      w.token([x, y, z], '+', mix(green, 0xe5ffc0, 0.62));
      w.token([x - 0.22, y + 0.27, z], '\u2802', mix(green, 0xf8e8ad, 0.32));
    }
  }

  private fir(x: number, y: number, z: number, r: number, sun: boolean) {
    const w = this.world,
      [a, b] = w.screen([x, y, z]);
    const i = floor(a),
      j = floor(b),
      light = sun ? 0x9ac679 : 0x66aa80,
      base = sun ? 0x3b8660 : 0x216559;
    // Grow short saplings alongside the road rather than chopping off
    // the canopy when restoring the road layer.
    for (let h = 1; h <= r; h++) {
      if (this.sites[w.ground[(j - h) * w.cols + i]]?.road) {
        r = h - 1;
        break;
      }
    }
    if (r < 2) {
      w.put(i, j, '^', light, base);
      return;
    }
    w.put(i, j, '\u2502', 0xb98a58, 0x103335);
    for (let u = 0; u < r; u++) {
      const rad = u === r - 1 ? 0 : (r >= 7 ? [3, 2, 1, 2, 1, 1, 0] : r >= 5 ? [2, 1, 2, 1, 0] : [1, 1, 1])[u];
      for (let k = -rad; k <= rad; k++) {
        const s = k === 0 ? (u === r - 1 ? '^' : '\u2502') : k < 0 ? '/' : '\\';
        w.put(i + k, j - u - 1, s, k <= 0 ? light : base, k < 0 ? base : k === 0 ? 0x154e49 : 0x0c3337);
      }
    }
  }
  private peak({ x, y, z, salt }: Site) {
    const w = this.world;
    const foot = ring(x, y, z, 0.56 + salt * 0.05, 8, 0.13, 0.46);
    const top: Point = [x - 0.18 + 0.36 * salt, y + 0.06, z + 0.91 + 0.48 * salt];
    const [u, v] = w.screen(top);
    const bottom = floor(w.screen([x, y, z])[1]);
    for (let j = bottom; j >= floor(v); j--) {
      if (this.sites[w.ground[j * w.cols + floor(u)]]?.road) {
        top[2] = z + max(0.36, ((bottom - j - 1) * 5) / rise);
        break;
      }
    }
    const snow = foot.map(([a, b], i): Point => {
      const f = 0.62 + 0.18 * cos(i * 4.3 + 5 * salt);
      return [a + (top[0] - a) * f, b + (top[1] - b) * f, z + (top[2] - z) * f];
    });
    w.poly(foot, 0x183544);
    for (const i of [4, 5, 3, 6, 2, 7, 1, 0]) {
      const j = (i + 1) % 8;
      w.poly(
        [foot[i], top, foot[j]],
        [0x3e5365, 0x698190, 0x778993, 0x4d627c, 0x283649, 0x27364b, 0x263852, 0x354864][i],
      );
      w.line(foot[i], top, [0x364459, 0x8da3ab, 0xa3b8b7, 0x6a7e85, 0x344055, 0x25364e, 0x314358, 0x2b394f][i]);
      w.poly(
        [snow[i], top, snow[j]],
        [0x89aec3, 0xd5e4de, 0xf9f2da, 0xafc5c9, 0x7491ab, 0x7994ab, 0x597890, 0x6293a9][i],
      );
    }
  }
  animate(ms: number) {
    const w = this.world,
      t = ms * 0.03;
    for (const [i, j, phase] of this.ripples) {
      const x = i + floor(2.5 * w.density * sin(0.055 * t + phase));
      if (this.sites[w.ground[x + w.cols * j]]?.terrain === 'water')
        w.put(x, j, phase > 11 ? '~' : '\u2812', mix(0x126b93, 0xa6ffff, 0.51 + 0.43 * sin(0.088 * t + phase)));
    }
    for (const [i, j, length, k] of this.falls) {
      const y = j + (floor((t * 0.55 + k * 3) * w.density) % length);
      if (w.ground[i + y * w.cols] === -1) w.put(i, y, '\u2502', 0xd9ffff);
      if (w.ground[i + (j + length) * w.cols] === -1)
        w.put(i, j + length, floor(t / 3 + k) % 4 < 2 ? '~' : '\u2836', 0xbdfff7, 0x47abba);
    }
    for (const [u, v] of this.spray) {
      const i = floor(u),
        j = floor(v);
      if (w.ground[i + j * w.cols] !== -1) continue;
      const swell = sin(t * 0.054 + (u * 0.22 + v * 0.11) / w.density);
      if (swell > 0.26) w.put(i, j, swell > 0.7 ? '~' : '\u2812', mix(0x165266, 0x5bb3ab, swell));
    }
  }
}
