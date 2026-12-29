import { stone, crag, tooth, bluff, pine, scree } from './peaks';

const { floor, sin, cos, abs, min, max } = Math;

// Like the smaller crags, each knot is a depth down from the skyline
// and three horizontal offsets in Fit glyphs. A long illuminated rib
// runs towards the viewer, turning across the darker eastern face.
const summit = [
  [0, -1, -0.4, 0.2],
  [2, -2.8, -0.7, 0.8],
  [5, -3.5, -1, 1.1],
  [6, -5, -0.6, 2.5],
  [7, -5.3, 0.3, 3.9],
  [9, -7.1, 0.5, 4.3],
  [12, -7.7, -1.5, 7],
  [14, -10.3, -2, 8],
  [16, -12.4, -2.2, 7.6],
  [18, -12, -4.2, 9.8],
  [21, -14, -6.1, 11.2],
  [22, -14, -6.3, 13],
  [25, -16, -8, 14],
  [27, -11, -5, 11],
  [29, -6, -3, 6],
];

// A broken knife edge and a leaning spire give the two ranges
// different profiles even where the same stone is exposed.
const spur = [
  [0, -1, -0.5, 0.6],
  [2, -1.4, 0.3, 2.7],
  [4, -3, 1.4, 2.8],
  [6, -5.6, 1.5, 5],
  [7, -6.8, 1.3, 7],
  [9, -6.4, -0.6, 8],
  [12, -7, 0, 9],
  [15, -9.3, -1, 12.4],
  [17, -9.6, -2.8, 10.5],
  [19, -6.4, -4, 6],
];
const spire = [
  [0, 2.5, 3, 3.5],
  [2, 0.5, 2.8, 4],
  [5, 0, 2, 3.6],
  [7, -2.4, 1.7, 5],
  [8, -3.8, 0, 5.3],
  [11, -5.6, -0.6, 4.5],
  [13, -6, -2.2, 6.4],
  [16, -6.5, -1.6, 7.2],
  [19, -8.6, -3, 8.6],
  [21, -11, -5, 9],
  [23, -13.5, -4, 12],
  [25, -9, -3, 8],
  [26, -5, -2, 6],
];

// A low shelf joins every pair of adjacent sites, including diagonal
// saddles. Taper the projected shadow into the valley below the feet.
function foothills(land, sites, c) {
  const { world: w, density: d } = land;
  for (const { u, v } of sites) {
    for (let j = -3 * d; j <= 3 * d; j++)
      for (let i = -10 * d; i <= 12 * d; i++) {
        const shadow = 0.89 - (i / (11 * d)) ** 2 - (j / (3.7 * d)) ** 2;
        if (shadow > 0) w.tint(floor(u + 2 * d + i), floor(v + d + j), c[0], shadow);
      }
  }
  for (const { u, v, p } of sites)
    for (const { u: x, v: y, p: q } of sites) {
      if (q.id >= p.id || max(abs(q.x - p.x), abs(q.y - p.y)) > 1) continue;
      const span = abs(x - u) / d;
      const depth = abs(y - v) / d;
      crag(land, c, p.salt * 37, (u + x) / 2, (v + y) / 2 + d, bluff, 0.76 + span / 20, 0.9 + depth / 11);
    }
}

// The snow cornice on the cold island and the sunlit split stone of
// the other two share the same contours. Thin seams come into focus
// at the closer scale. They turn with the folds of the main face.
function crown(land, c, u, v) {
  const { world: w, density: d } = land;
  const frost = c === stone.terrace;
  function vein(x, y, steps, lit, edge) {
    let i = floor(u + d * x),
      j = floor(v + d * y);
    for (const ch of steps) {
      const turn = ch === '/' ? -1 : ch === '\\' ? 1 : 0;
      w.put(i, j, ch, c[lit]);
      if (edge !== undefined) w.tint(i, j, c[edge], 0.56);
      i += turn;
      j++;
    }
  }
  if (d >= 3) {
    vein(-0.5, 0, '/||/|//|/|///|', 5, frost ? 5 : 4);
    vein(0.4, 1, '\\|\\\\|\\|', 3, 2);
    vein(-4.5, 10, '//||/|//|/|/', 2, 1);
    vein(2.6, 11, '\\|\\|\\\\|', 3, 2);
    vein(-5.4, 17, '//|//|||//|', 5, 4);
  } else vein(-0.5, 0, d === 2 ? '//|/|/|//' : '/|//', 5, frost ? 5 : 4);
  if (d === 1) return;
  vein(-0.8, 2, '/||\\|\\', 5, frost ? 5 : 4);
  vein(-2.3, 5, '||/|///|', 3, 2);
  vein(-2.1, 6, '||/|///', 5, frost ? 5 : 4);
  vein(1.3, 6, '\\|\\\\\\|', 2, 1);
  vein(-1.5, 9, '//|///||////|/', 5, 4);
  vein(1.8, 10, '\\\\\\|\\\\|||', 0, 0);
  vein(3.3, 10, '\\\\|\\\\|', 3, 2);
  vein(-4.5, 14, '/|///|//||', 5, 4);
  vein(-7.5, 15, '//||//', 2, 2);
}

// The tallest face belongs where there is open sky above its foot.
// Measure clearance in world space so the same peak wins at both zooms.
export function massif(land, group, style, peaks) {
  const { world: w, density: d } = land;
  const sites = group.map((p) => {
    const [u, v] = w.screen([p.x, p.y, p.z]);
    let clearance = 29;
    for (const q of land.sites) {
      if (!q.road && q.terrain !== 'core') continue;
      const [x, y] = w.screen([q.x, q.y, q.z]);
      if (y < v && abs(u - x) < 10 * d) clearance = min(clearance, (v - y) / d - 4);
    }
    return { p, u, v, clearance: max(6, clearance) };
  });
  sites.sort((a, b) => a.v - b.v);
  const c = stone[style];
  foothills(land, sites, c);

  function rock(site, form, dx, dy, width, height, phase) {
    const { u, v, p } = site;
    crag(land, c, p.salt * 37 + phase, u + dx * d, v + dy * d, form, width, height);
  }
  // A wide range supports a broad summit. Two or three peaks share
  // a needle, with the rest stepping down into the surrounding foothills.
  const high = sites.reduce((a, b) => (a.clearance >= b.clearance ? a : b));
  for (const s of sites) peaks.set(s.p, () => {
    const { u, v, p, clearance } = s;
    if (s === high && sites.length > 1 && clearance >= 20) {
      if (sites.length >= 4 && clearance >= 29) {
        rock(s, summit, 1, 1, 1, 1, 0);
        crown(land, c, u + d, v - 28 * d);
        rock(s, spur, 2.2, 1.6, 0.57, 0.73, 6);
      } else {
        rock(s, spire, -2.3, 1, 0.95, min(1, clearance / 26), 0);
        rock(s, spur, -2, 2, 0.63, 0.76, 3);
      }
    } else {
      const form = p.salt < 0.36 ? spur : tooth;
      const height = min(clearance, 11 + p.light * 6) / form.at(-1)[0];
      rock(s, form, 0, 1, form === spur ? 0.8 : 1.12, height, 0);
    }
    // Keep the apron with its own peak. A nearer crown can hide both.
    const seed = p.salt * 37;
    rock(s, bluff, -2.7, 1.7, 0.63, 0.46 + p.light * 0.29, 10);
    rock(s, tooth, 2.6, 1.6, 0.57, 0.28 + p.salt * 0.26, 11);
    if (d > 1)
      for (let n = 0; n < 5; n++) {
        const a = seed + n * 2.41;
        rock(s, bluff, 5.6 * cos(a), 2.2 + 0.5 * sin(a), 0.2, 0.17 + 0.12 * sin(a), n);
      }
    scree(land, u, v, seed, c);
    const side = s.u < high.u ? -1 : 1;
    pine(land, u + side * 5.4 * d, v + 1.7 * d, 4 + floor(p.light * 2), style);
    pine(land, u + side * 3.5 * d, v + 2.5 * d, 2.8, style);
  });
}
