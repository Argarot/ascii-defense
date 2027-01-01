// Draw solids directly into the same character lattice as the island. Depth
// selects a face, then neighbouring faces give each letter its edge and ink.
import { World } from '../../projection';
import { mix } from '../../glyphs';
import { Stencil, Stamp } from './stamp';
const strokes = new Stencil();
const { floor, round, max, min, cos, sin, abs, PI, hypot } = Math;
const view = new World(2, 2);
const [x0, y0] = view.screen([0, 0, 0]),
  [x1, y1] = view.screen([1, 0, 0]),
  [x2, y2] = view.screen([0, 1, 0]);
const dx = x1 - x0,
  dy = y1 - y0,
  rx = x2 - x0,
  ry = y2 - y0,
  rise = y0 - view.screen([0, 0, 1])[1];
const axis = hypot(dy, ry) ** 2 / rise;
const body = {
  haste: 0x148887,
  power: 0xc84c1c,
  range: 0x814ac3,
  gun: 0x477da3,
  cannon: 0xb5752d,
  pump: 0x2364c6,
  mortar: 0xc06529,
  laser: 0x22856e,
  tesla: 0x6a49ae,
  frost: 0x3a8cae,
  missile: 0xb63832,
};
export const light = {
  haste: 0x52ffe8,
  power: 0xffad4f,
  range: 0xdca0ff,
  gun: 0xffc555,
  cannon: 0xffd43e,
  pump: 0x4bdfff,
  mortar: 0xff9237,
  laser: 0x53ffab,
  tesla: 0xc285ff,
  frost: 0x78edff,
  missile: 0xff5b43,
};
const materials = {
  dark: 0x293748,
  steel: 0x55677b,
  silver: 0x98adbe,
  ceramic: 0xdad0b8,
  copper: 0xb06637,
  bore: 0x0b101b,
  amber: 0xffb449,
};
const plus = (p, a, t) => [p[0] + a[0] * t, p[1] + a[1] * t, p[2] + a[2] * t];
const diff = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function unit(v) {
  const r = hypot(...v) || 1;
  return [v[0] / r, v[1] / r, v[2] / r];
}
const colours = new Map();
function shade(base, level) {
  const key = base * 32 + level;
  if (!colours.has(key))
    colours.set(key, level > 11 ? mix(base, 0xfff5d4, (level - 11) / 11) : mix(0x071024, base, level / 11));
  return colours.get(key);
}

// Scale before projection so the banding and silhouette are resampled
// on the island's lattice. The shot origin uses this same transform.
export function foundry(kind, style, density, angle, size, paint = {}) {
  const arc = style === 'arc';
  const palette = {
    ...paint.accents,
    ...materials,
    body: paint.body ?? body[kind],
    trim: arc ? 0x9bbcd6 : 0xca8938,
    energy: paint.energy ?? light[kind],
    hot: mix(paint.energy ?? light[kind], 0xffffff, 0.76),
  };
  if (arc) {
    palette.steel = 0x425474;
    palette.dark = 0x1b253e;
    palette.ceramic = 0xcbdde1;
  }
  const W = 28 * density,
    X = 14 * density,
    Y = (kind === 'missile' ? 18 : 16) * density;
  const pitch = density * size;
  const Z = new Float32Array(W * W).fill(-100),
    faceAt = new Uint16Array(W * W),
    faces = [undefined],
    marks = [];
  let start = W * W, end = 0;
  let co = 1,
    si = 0,
    num = 0;
  function rotate(a) {
    co = cos(a);
    si = sin(a);
  }
  rotate(angle);
  function orient([u, v, z]) {
    return [u * co - v * si, u * si + v * co, z];
  }
  function project(p) {
    const [x, y, z] = orient(p);
    return [
      X + (dx * x + rx * y) * pitch,
      Y + (dy * x + ry * y - rise * z) * pitch,
      (dy * x + ry * y + axis * z) / 10,
    ];
  }
  // Barycentric depth in the orthographic projection. A polygon's fan
  // keeps one face identity, so no seams appear across its diagonals.
  function triangle([x, y, z], b, c, f) {
    const u = b[0] - x,
      v = b[1] - y,
      r = c[0] - x,
      s = c[1] - y;
    const det = u * s - v * r;
    if (abs(det) < 0.001) return;
    const minX = max(1, floor(min(x, b[0], c[0]))),
      maxX = min(W - 2, floor(max(x, b[0], c[0])));
    const minY = max(1, floor(min(y, b[1], c[1]))),
      maxY = min(W - 2, floor(max(y, b[1], c[1])));
    start = min(start, minY * W + minX);
    end = max(end, maxY * W + maxX);
    for (let j = minY; j <= maxY; j++)
      for (let i = minX; i <= maxX; i++) {
        const a = ((i + 0.5 - x) * s - (j + 0.5 - y) * r) / det;
        if (a < 0 || a > 1) continue;
        const t = ((j + 0.5 - y) * u - (i + 0.5 - x) * v) / det;
        if (t < 0 || a + t > 1.000001) continue;
        const k = i + j * W,
          dep = z + a * (b[2] - z) + t * (c[2] - z);
        if (dep > Z[k] - 0.00001) {
          Z[k] = dep;
          faceAt[k] = f;
        }
      }
  }
  function face(points, material, p) {
    const [a, b, c] = points;
    let [nx, ny, nz] = orient(unit(cross(diff(b, a), diff(c, a))));
    if (nx * dy + ny * ry + nz * axis < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    const bright = -0.79 * nx + 0.04 * ny + 0.62 * nz;
    const level = round(max(1, min(17, 6.9 + bright * 9.2 + 1.37 * nz)));
    const glow = material === 'hot' || material === 'energy' || material === 'amber';
    const base = palette[material];
    if (base === undefined) throw Error('Unknown metal ' + material);
    const ink = material === 'bore' ? 1 : level;
    const f = {
      id: num,
      level: ink,
      glow,
      bg: glow ? base : shade(base, ink),
      shine: glow ? 0xfffbdc : shade(base, min(20, ink + 5)),
      dark: shade(base, max(0, ink - 5)),
      diag: nx * dx + ny * rx > 0 ? '\\' : '/',
    };
    const index = faces.push(f) - 1;
    for (let i = 1; i < points.length - 1; i++) triangle(p[0], p[i], p[i + 1], index);
  }
  function panel(points, m) {
    num++;
    face(points, m, points.map(project));
  }
  function bridge(a, b, m) {
    num++;
    const lo = a.map(project), hi = b.map(project);
    face(a, m, lo);
    face(b, m, hi);
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      face([a[i], a[j], b[j], b[i]], m, [lo[i], lo[j], hi[j], hi[i]]);
    }
  }
  function tube(a, b, r, m, t = r, n = 10) {
    const dir = unit(diff(b, a));
    const side = unit(cross(dir, abs(dir[2]) > 0.98 ? [0, 1, 0] : [0, 0, 1]));
    const up = cross(dir, side),
      lo = [],
      hi = [];
    for (let i = 0; i < n; i++) {
      const phase = (2 * PI * (i + 0.5)) / n;
      const axis = side.map((v, k) => v * cos(phase) + up[k] * sin(phase));
      lo.push(plus(a, axis, r));
      hi.push(plus(b, axis, t));
    }
    bridge(lo, hi, m);
  }
  function box(centre, [length, width, height], m, pitch = 0, yaw = 0) {
    const a = [cos(pitch) * cos(yaw), cos(pitch) * sin(yaw), sin(pitch)],
      b = [-sin(yaw), cos(yaw), 0],
      c = cross(a, b);
    const rim = (t) =>
      [
        [1, 1],
        [1, -1],
        [-1, -1],
        [-1, 1],
      ].map(([u, v]) =>
        plus(plus(plus(centre, a, (u * length) / 2), b, (v * width) / 2), c, (t * height) / 2),
      );
    bridge(rim(-1), rim(1), m);
  }
  function mark(p, ch, material) {
    const [u, v, z] = project(p);
    marks.push({ k: floor(u) + floor(v) * W, z, ch, fg: palette[material] });
  }
  function finish(height = 0, tip) {
    // Convert local face depth back to the same world units as the
    // mounting point. A long barrel can pass in front of another base.
    const units = (10 * size) / hypot(dy, ry);
    for (let k = start; k <= end; k++) {
      const f = faces[faceAt[k]];
      if (!f) continue;
      const x = (k % W) - X,
        y = floor(k / W) - Y;
      const l = faces[faceAt[k - 1]],
        r = faces[faceAt[k + 1]],
        t = faces[faceAt[k - W]],
        b = faces[faceAt[k + W]];
      const rim = !l || !r || !t || !b;
      const left = l?.id !== f.id && Z[k] > Z[k - 1] + 0.014;
      const right = r?.id !== f.id && Z[k] > Z[k + 1] + 0.014;
      const up = t?.id !== f.id && Z[k] > Z[k - W] + 0.014;
      const down = b?.id !== f.id && Z[k] > Z[k + W] + 0.014;
      const bevel = left || up;
      const edge = right || down;
      const seam = t !== f && t?.level < f.level - 2;
      let ch = ' ',
        fg = f.shine,
        bg = f.bg;
      if (f.glow) ch = (x + 2 * y) % 5 === 0 ? '+' : '.';
      else if (bevel || edge || seam) {
        if ((left || right) && (up || down)) ch = left === up ? '/' : '\\';
        else ch = left || right ? '|' : up || seam ? '⎺' : '_';
        if (edge && !bevel) fg = f.dark;
        if (rim && f.level < 10) bg = shade(f.bg, 7);
      } else if (!b || !r || (l !== f && r !== f) || (f.level < 7 && (x + y) % 3 === 0)) {
        ch = f.diag;
        fg = f.dark;
      } else if ((x + 3 * y) % 5 === 0) {
        ch = ',';
        fg = shade(bg, 9);
      }
      const depth = Z[k] * units;
      if (!l) strokes.add(x - 1, y, '|', 0x101526, undefined, depth);
      if (!r) strokes.add(x + 1, y, '|', 0x101526, undefined, depth);
      if (!b) strokes.add(x, y + 1, '⎺', 0x101526, undefined, depth);
      strokes.add(x, y, ch, fg, bg, depth);
    }
    for (const { k, z, ch, fg } of marks)
      if (z + 0.055 > Z[k])
        strokes.add((k % W) - X, floor(k / W) - Y, ch, fg, faces[faceAt[k]]?.bg, max(z, Z[k]) * units);
    return new Stamp(strokes.seal(), height, tip);
  }
  return { rotate, orient, finish, tube, box, panel, mark, rod: (a, b, r, m) => tube(a, b, r, m, r, 6) };
}
