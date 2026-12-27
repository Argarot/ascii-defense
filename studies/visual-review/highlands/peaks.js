import { mix } from '../../../packages/view/src/crossing/glyphs';

const { abs, sin, cos, floor, min, max } = Math;
const stone = {
  // Deep cracks, shade, reflected light, granite, sun, edge, ledge growth.
  meadow: [0x152b33, 0x2d4450, 0x4d6970, 0x717d7c, 0xb7ad8a, 0xe6d8aa, 0xa6c45b],
  terrace: [0x162537, 0x2a405c, 0x486882, 0x627f95, 0x92b0b8, 0xd3e7d8, 0xc2e2e1],
  ruins: [0x222a34, 0x4b3d45, 0x705051, 0x96644e, 0xd59760, 0xf4d099, 0xc4ba59],
};

// Profiles in Fit glyphs, from the crown down to the toe. Each row
// locates a break in the left edge, the sunlit ridge and the far edge.
const horn = [
  [0, 0.2, 0.6, 1],
  [2, -0.72, 0.4, 1],
  [4, -0.68, 0.5, 1.3],
  [6, -0.5, 1.4, 3.6],
  [7, -1, 1.5, 4.4],
  [10, -4.8, 0, 4.3],
  [12, -5.3, -0.6, 3.3],
  [14, -7, -1, 3.8],
  [16, -8, -2, 7.5],
  [18, -4, -3, 5],
];
const tooth = [
  [0, 1.45, 1.8, 2.1],
  [2, -0.2, 1.5, 2.8],
  [3, -2.5, 1, 3.3],
  [5, -3, 1, 3.3],
  [7, -5.7, -0.7, 3.4],
  [9, -6, -2, 4.5],
  [10, -7, -2.5, 6.5],
  [11, -6, -2, 4],
];
const bluff = [
  [0, -4, -2.5, -2],
  [1, -4, -2.5, 0],
  [3, -4.5, -1.5, 1.5],
  [4, -5, 0, 3.5],
  [6, -6.6, 1, 4.5],
  [7, -6, 0, 7],
  [8, -4, 0, 5],
];

// Keep the saddle open between the two spurs at the bend. On the
// headland, a single narrow stack rises behind a much lower apron.
const ranges = [
  [9, 10, tooth, 1.17],
  [9, 11, bluff, 0.73],
  [10, 9, horn, 0.95],
  [11, 9, tooth, 0.94],
  [11, 10, bluff, 1.05],
  [7, 21, tooth, 0.88],
  [8, 21, horn, 0.91],
  [8, 22, bluff, 1.03],
];

function crag({ world: w, density: d }, c, seed, u, v, profile, width, height) {
  const end = profile.at(-1)[0];
  const top = v - end * height * d;
  let k = 1;
  for (let j = floor(top); j < floor(v); j++) {
    const y = max(0, (j + 0.5 - top) / (d * height));
    while (y > profile[k][0]) k++;
    const a = profile[k - 1],
      b = profile[k];
    const f = (y - a[0]) / (b[0] - a[0]);
    const at = (n) => (a[n] + f * (b[n] - a[n]) + 0.23 * sin(seed + y * 2 + n)) * width;
    const l = at(1),
      r = at(3),
      ridge = at(2);
    for (let i = floor(u + l * d + 0.27); i < u + r * d - 0.27; i++) {
      const x = (i + 0.5 - u) / d;
      const h = y / end;
      const sun = x < ridge;
      const edge = min(x - l, r - x);
      const facet = sun ? (ridge - x) / (ridge - l) : (x - ridge) / (r - ridge);
      // Strata dip towards the viewer and break across the fold.
      const bed = y - 0.35 * abs(x - ridge) + 0.25 * sin(x + seed) + x * cos(seed) * 0.26;
      const seam = sin(bed * 1.27 + seed);
      const rib = facet + 0.11 * cos(y * 0.8 + seed);
      const light = sun ? (rib > 0.41 && rib < 0.79 ? 3 : 4) : rib < 0.43 || rib > 0.88 ? 1 : 2;
      const chip = sin(i * 92 + j * 3.6 + seed);
      const cut = d > 1 && abs(rib - 0.43) < 0.07 && h > 0.18 && width > 0.35;
      const dark = min(0.85, 0.54 * h ** 3 + 0.13 * (seam < -0.65) + 0.34 * cut);
      let tone = mix(c[light], c[0], dark);
      let mark = chip > 0.73 ? '.' : ' ';
      let ink = sun ? c[1] : c[0];
      const frost = c === stone.terrace;
      if (seam > 0.83 && (frost ? h < 0.45 : h > 0.53) && chip > -0.82) {
        mark = frost || c === stone.ruins ? '_' : chip > 0.4 ? 'v' : ',';
        tone = mix(tone, frost ? c[6] : 0x4b793f, frost && sun ? 0.71 : 0.33);
        ink = c[6];
      } else if (cut) mark = '|';
      else if (edge < 0.84 / d || abs(x - ridge) < 0.5 / d) {
        const face = edge < 0.84 / d ? (sun ? 1 : 3) : 2;
        const slope = (b[face] - a[face]) / (b[0] - a[0]);
        mark = abs(slope) < 0.4 ? '|' : slope > 0 ? '\\' : '/';
        ink = sun ? (h < 0.74 ? c[5] : c[3]) : c[0];
      } else if (seam < -0.86) mark = '_';
      else if (chip > 0.88) {
        ink = sun ? c[5] : c[3];
        mark = sun ? '/' : '\\';
      }
      w.put(i, j, mark, ink, tone);
    }
  }
}

function pine({ world: w, density: d }, u, v, h, style) {
  const sun = style === 'terrace' ? 0x78b69b : 0xadc450;
  const leaf = style === 'terrace' ? 0x316858 : 0x538047;
  const i = floor(u),
    j = floor(v);
  w.put(i, j, '|', 0xa97a4f, 0x102c32);
  for (let n = 1; n <= h * d; n++) {
    const side = floor((h * d - n) * (n % 2 ? 0.52 : 0.36));
    for (let x = -side; x <= side; x++)
      w.put(i + x, j - n, x < 0 ? '/' : x ? '\\' : '^', x <= 0 ? sun : leaf, x < 0 ? leaf : 0x163c35);
  }
}

// Loose stones and grass fan out from the foot of each couloir.
function scree({ world: w, density: d }, u, v, seed, c) {
  for (let n = 0; n < 11 * d; n++) {
    const a = seed + n * 2.41;
    const x = 7.5 * cos(a);
    const y = 2.9 - 0.32 * abs(x) + 0.65 * sin(3 * a);
    const i = floor(u + x * d),
      j = floor(v + y * d);
    if (sin(a) > 0.38) {
      w.put(i, j, 'v', c === stone.terrace ? 0x68a891 : 0x98ba52, 0x265843);
      if (d > 1) w.put(i + 1, j, ',', 0x7b9f61);
    } else {
      w.tint(i + 1, j, c[0], 0.58);
      w.put(i, j, n % 2 ? '_' : '^', c[n % 3 ? 3 : 4], c[1]);
      if (d > 1 && sin(a) < -0.4) w.put(i - 1, j, '/', c[4], c[2]);
    }
  }
}

export function peak(land, p, style) {
  const { world: w, density: d } = land;
  const [u, v] = w.screen([p.x, p.y, p.z]);
  const [, , shape, height] = ranges.find(([x, y]) => x === floor(p.x) && y === floor(p.y));
  const c = stone[style],
    seed = p.salt * 37;
  for (let j = -3 * d; j <= 3 * d; j++)
    for (let i = -8 * d; i <= 9 * d; i++) {
      const shadow = 0.85 - (i / (9 * d)) ** 2 - (j / (3.5 * d)) ** 2;
      if (shadow > 0) w.tint(floor(u + d + i), floor(v + d + j), c[0], shadow);
    }
  crag(land, c, seed, u, v + d, shape, 1, height);
  if (shape !== bluff) crag(land, c, seed + 1, u - 4 * d, v + d, tooth, 0.48, 0.37 + p.salt * 0.3);
  crag(land, c, seed + 5, u + d * 2.5, v + 2 * d, bluff, 0.62, 0.43 + p.light * 0.29);
  if (d > 1) {
    for (let i = 0; i < 3; i++)
      crag(land, c, i, u + (2 * i - 3) * d, v + d * 2.4, bluff, 0.18, 0.13 + 0.09 * sin(seed + i));
  }
  scree(land, u, v, seed, c);
  const dir = shape === bluff ? -1 : 1;
  pine(land, u - 5 * d * dir, v + 2 * d, 3, style);
  pine(land, u + 5 * d * dir, v + 2.5 * d, 4 + floor(p.salt * 2), style);
}

export { stone, crag, tooth, bluff, pine, scree };
