import { mix, strokes } from '../../../packages/view/src/crossing/glyphs';
import { rubble } from './debris';

const { sin, cos, floor, min, max } = Math;
const clamp = (n) => max(0, min(1, n));

// Pairs of far and near edges sampled across the mouth, in Fit rows.
// A washout, a broken shelf with a tongue of spoil and a diagonal cut.
// prettier-ignore
const mouths = [
  [[-0.4, 0], [-1.8, 0.4], [-2.2, 1.8], [-2.5, 1.3], [-1.5, 2.4], [-1, 2], [0.1, 1.1], [0.2, 0.5]],
  [[-0.2, 0.5], [-1.4, 1.3], [-0.6, 0.7], [-2.3, 2], [-2.2, 2.3], [-2.3, 0.5], [-1.8, 1.1], [-0.5, 0]],
  [[1.1, 1.3], [0.1, 2.1], [-1, 2.1], [-1.6, 1.7], [-2.3, 1.5], [-1.6, 0.3], [-2.1, 0.2], [-1.6, -1.1]],
];

// Expose roots, the ends of slate beds or courses of old brick in the
// retreating wall. The base of each face disappears into its own shadow.
function wall(c, style, x, y, t, s, grain) {
  const vein = sin(x * (1.5 + 0.74 * sin(s)) - y * cos(s) + s);
  const sun = clamp(0.42 + 0.28 * vein + 0.1 * x);
  const soot = mix(c[0], c[1], 0.23);
  let tone = mix(c[1], c[3], sun * 0.71);
  let ink = c[0],
    mark = ' ';
  if (style === 'ruins') {
    const row = floor(y * 2 + x * 0.22);
    const brick = (x + 30 + row * 0.91 + s) / 1.72;
    const joint = brick - floor(brick) < 0.26;
    tone = mix(tone, 0xc5633c, 0.34 + 0.24 * cos(row + floor(brick) * 4));
    mark = joint ? '|' : grain < -0.63 ? ',' : '_';
  } else if (style === 'terrace') {
    const seam = sin(4 * y + 0.9 * x + s);
    mark = seam < -0.43 ? '_' : vein > 0.59 && t < 0.78 ? '/' : ' ';
    if (vein > 0.58) ink = c[3];
  } else {
    tone = mix(tone, 0x87472b, 0.42);
    mark = vein < -0.87 ? '\\' : grain > 0.57 ? ',' : ' ';
  }
  return [mark, ink, mix(tone, soot, clamp(t ** 2 * 1.4 + 0.1 * grain))];
}

export function hollow({ world: w, density: d }, p, style) {
  const [cx, cy] = w.screen([p.x, p.y, p.z]);
  const c = rubble[style],
    s = p.salt * 43;
  const shape = mouths[floor(p.salt * mouths.length)];
  const span = 6.1 + sin(s);
  const u = cx + d * (7 - span) * 0.81 * cos(s * 5);
  const v = cy + d * 0.44 * sin(s * 3);
  const reflect = cos(s * 3) > 0 ? 1 : -1;
  const squash = 1.07 + 0.16 * cos(s * 2);
  const depth = 0.57 + 0.13 * sin(s * 4);
  const glint = mix(c[4], c[5], 0.22 + 0.59 * p.light);
  const put = (i, j, ...paint) => {
    if (w.ground[i + j * w.cols] === p.id) w.put(i, j, ...paint);
  };

  function profile(x) {
    const f = clamp(0.5 + (reflect * x) / (2 * span)) * (shape.length - 1);
    const k = min(shape.length - 2, floor(f));
    const edge = (n) => {
      const r = shape[k][n] + (shape[k + 1][n] - shape[k][n]) * (f - k);
      return v + d * (r * squash + x * 0.19 * cos(s * 7) + 0.18 * sin(s + 2.3 * x + n));
    };
    return [edge(0), edge(1)];
  }

  for (let i = floor(u - span * d); i < u + span * d; i++) {
    const x = (i + 0.5 - u) / d;
    const [far, near] = profile(x);
    const start = floor(far + 0.5),
      end = floor(near + 0.5);
    const cleft = 0.64 * sin(s + 1.43 * x) + 0.36 * cos(2.3 * s + x * 0.77);
    const foot = far + (near - far) * (depth + 0.07 * cleft - 0.025 * x);
    if (cleft > -0.62) {
      const turf = style === 'meadow' && cleft > 0.45;
      put(i, start - 1, turf ? 'v' : strokes[4], turf ? 0x95a756 : c[1], turf ? 0x49543a : c[2]);
    }
    for (let j = start; j < end; j++) {
      const y = (j + 0.5 - v) / d;
      const grain = sin(21.3 * i + 45.7 * j + s);
      if (j + 0.5 < foot) {
        const t = (j + 0.5 - far) / (foot - far);
        put(i, j, ...wall(c, style, x, y, t, s, grain));
      } else {
        // A sliver of sun catches the opposite bank. Keep a dry, visible
        // floor between the two slopes and let it widen on the right.
        const light = clamp(0.84 - (near - j - 0.5) / (1.45 * d) + 0.06 * x + 0.32 * cleft);
        const tone = mix(c[1], c[4], light);
        const ch = grain > 0.73 ? ',' : grain < -0.8 ? '_' : '.';
        put(i, j, ch, grain > 0.2 ? c[1] : mix(tone, glint, 0.41), tone);
      }
    }
    if (cleft > -0.43) {
      const tone = mix(c[3], c[4], 0.35 + 0.55 * cleft);
      put(i, end, cleft > 0.72 ? '/' : strokes[0], glint, tone);
      if (cleft > 0.41) put(i, end + 1, strokes[0], c[1]);
    } else if (cleft > -0.8) {
      put(i, end, x < 0 ? '\\' : '/', c[2]);
    }
  }

  // A few chips tumble from one bank to the other. Use the same stones
  // as the raised piles. At close range show their broken shaded sides.
  for (let n = 0; n < 6; n++) {
    const x = span * (n ? sin(s + n * 2.39) : 0.47 * cos(s));
    const [far, near] = profile(x);
    const i = floor(u + d * x),
      j = floor(n === 0 ? near - d : n % 2 ? far : near);
    if (n > 2 && cos(s + n) < -0.34) continue;
    const large = n > 0 && (d === 2 || n === 1);
    const brick = style === 'ruins' && n % 2;
    put(i, j, brick ? '|' : '/', glint, c[2]);
    if (large) {
      const width = d === 2 && n % 2 ? 2 + floor(sin(s + n) + 1) : 1;
      for (let a = 0; a < width; a++) {
        put(i + a, j - 1, strokes[4], glint);
        if (a) put(i + a, j, brick ? '_' : '/', c[2], brick ? 0xba774d : c[3]);
      }
      put(i + width, j, brick ? '|' : '\\', c[1], c[3]);
    }
    put(i, j + 1, strokes[0], c[0]);
  }
  if (style === 'meadow') {
    const x = 2.6 * sin(3 * s);
    const i = floor(u + d * x),
      j = floor(profile(x)[0]);
    put(i, j - 1, 'v', 0xa9bc5a, 0x516338);
    put(i, j, reflect > 0 ? '\\' : '/', 0xc69156);
    if (d === 2) {
      put(i + reflect, j + 1, '|', 0xad744c);
      put(i, j + 2, '/', 0x915f44);
      put(i + 2 * reflect, j + 2, '\\', 0x915f44);
    }
  }
}
