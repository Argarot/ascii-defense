import { Sheet, mix } from '../../../packages/view/src/crossing/glyphs';
import { depth, World } from '../../../packages/view/src/crossing/projection';
import { surface } from '../terrain/ground';
import { grove } from '../terrain/flora';
import { dress } from '../terrain/props';
import { finish } from '../terrain/surfaces';
import { canopy } from './canopy';
import { peak } from './peaks';
import { rough } from './rough';
import { broken, coastDistances, formations, headland, sunken, treatments } from './landforms';
import { bankSurface, banks, scatter } from './banks';

const { floor, sin, cos, min, max, abs } = Math;
const clamp = (t) => max(0, min(1, t));
const ease = (t) => t * t * (3 - 2 * t);
const track = (p) => p.road || p.terrain === 'core';
const site = (p) => p.terrain === 'ready' || p.terrain === 'rough';

// Art-direct the ridges on this one island. The road is the datum.
// Cap the rise behind each crest so it never swallows the site behind.
function heights(base, style, raised, coast, coastalScale) {
  const sites = base.sites.map((p) => ({ ...p }));
  const width = base.map.width;
  const amount = { meadow: 0.78, terrace: 1, ruins: 0.87 }[style];
  for (const p of sites) {
    if (p.terrain === 'void' || track(p) || p.terrain === 'water') continue;
    if (!raised) {
      p.z = 0.04;
      continue;
    }
    const { x, y } = p;
    const shelf = (u, v, a, b) => ((x - u) / a) ** 2 + ((y - v) / b) ** 2 < 1;
    const ridge =
      shelf(6, 4, 4.9, 2.7) ||
      shelf(10.4, 10.8, 3, 2.25) ||
      shelf(16.6, 10.3, 2.45, 3.25) ||
      shelf(7.1, 19.1, 2.55, 3.6) ||
      shelf(14, 18.6, 4.3, 1.32) ||
      shelf(3, 10.9, 2.4, 1.9);
    p.z =
      amount *
      (coast ? headland(p, coast[p.id], ridge) : ridge ? 0.86 + 0.15 * p.light : 0.04 + 0.11 * p.light);
    if (coast && coast[p.id] <= 3) p.z *= coastalScale;
    for (const id of [p.id - width - 1, p.id - width, p.id - width + 1, p.id - 1]) {
      const q = sites[id];
      if (!q || q.terrain === 'void' || abs(q.x - x) > 1) continue;
      const cap = q.y === y ? 0.44 : q.x > x ? 0.45 : 0.207;
      p.z = min(p.z, q.z + (track(q) ? 0.14 : cap));
    }
  }
  return sites;
}

function contours(land) {
  // Interpolate ramps continuously. At an exposed drop draw a single
  // rock face, with ledges shared across neighbouring construction sites.
  const height = (x, y, fallback) => land.at(x, y)?.z ?? fallback;
  return (s) => {
    const { x, y, p } = s;
    const x0 = floor(x - 0.5) + 0.5,
      y0 = floor(y - 0.5) + 0.5;
    const f = ease(x - x0);
    const cross = (y) => height(x0, y, p.z) * (1 - f) + height(x0 + 1, y, p.z) * f;
    const high = cross(y0),
      low = cross(y0 + 1);
    const wave = 0.086 * sin(4 * x + y0) + 0.037 * sin(10 * x - y0);
    let t = ease(y - y0);
    if (high - low > 0.195) {
      const cliff = clamp((high - low - 0.195) * 8);
      t += cliff * ((y - y0 > 0.5 + wave ? 1 : 0) - t);
    }
    s.z = high + (low - high) * t;
    if (s.distance < 0.52) s.z *= ease(clamp((s.distance - 0.38) / 0.14));
    if (s.water > 0.53) s.z = -0.04;
  };
}

const hues = {
  meadow: { grass: 0x3e8953, rock: 0x65544e, lid: 0xb8c678 },
  terrace: { grass: 0x277864, rock: 0x495368, lid: 0x99c098 },
  ruins: { grass: 0x758a41, rock: 0x765950, lid: 0xc5bb7a },
};
const earth = {
  scree: [0x89806f, 0x717e93, 0x9e7f65],
  briar: [0x6c4658, 0x5a4559, 0x75454b],
  cracks: [0xb16542, 0xaa6352, 0xa75b3d],
};

function stone(land, style, i, j, { s, wall, size }, r) {
  const { world: w, density: d } = land;
  const { rock, lid } = hues[style];
  const t = (wall - 0.5) / size,
    u = i / d;
  const fold = sin(0.81 * u + t * 1.3) + 0.48 * cos(u * 0.43 - t * 2 + s.y) + 0.28 * sin(u * 1.7);
  const light = clamp(0.66 + 0.29 * fold - 0.53 * t);
  const cleft = sin(u * 0.43 + cos(t * 7) * 0.17 + s.x * 0.4) > 0.93;
  const bg = mix(0x152037, mix(rock, 0xb89c7d, 0.26), cleft ? light * 0.45 : light);
  const band = sin(11 * t + 0.43 * u + sin(u * 0.22));
  const rim = wall === 1,
    joint = band < -0.58 || t > 0.86;
  const g = rim
    ? r > 0.83
      ? 'v'
      : '⎻'
    : joint
      ? r > 0.42
        ? '_'
        : '/'
      : cleft
        ? '│'
        : fold > 1
          ? '╱'
          : r < 0.14
            ? ','
            : ' ';
  w.put(i, j, g, rim ? lid : joint ? 0x182034 : mix(bg, lid, 0.26), rim ? mix(rock, 0x20323d, 0.52) : bg);
}

function material(land, style, i, j, sample, slope) {
  const { s, wall, shore } = sample,
    { world: w, kind, density: d } = land;
  const { x, y, z, p } = s;
  const r = abs(sin(i * 92.67 + j * 392.4) * 8354.37) % 1;
  if (wall && !shore) return stone(land, style, i, j, sample, r);
  if (wall || s.distance < 0.49 || s.water > 0.32) {
    finish(land, style, i, j, sample, slope);
    return;
  }
  const { grass, lid } = hues[style];
  // Keep a stable centre even where a border winds around a lone site.
  const centre = max(abs(p.x - x), abs(p.y - y));
  const core = clamp((0.49 - centre) * 7);
  const edge = s.bare * (1 - core) + (p.terrain === 'rough' ? core : 0);
  const weather = sin(3 * x + y) + cos(4 * y - 1.5 * x) + 0.47 * sin(9 * y + 5 * x);
  const light = clamp(0.26 + s.light * 0.41 + z * 0.27 + 0.076 * weather + 0.87 * slope - 0.4 * s.tree);
  const rough = !land.banks && edge > 0.48;
  if (rough && land.grouped) return broken(land, style, i, j, s, edge, light, r);
  const base = rough ? earth[kind][style === 'meadow' ? 0 : style === 'terrace' ? 1 : 2] : grass;
  const glint = rough ? { scree: 0xe9dcba, briar: 0xe78498, cracks: 0xf3b072 }[kind] : lid;
  const bright = mix(base, glint, rough ? 0.33 : 0.64);
  const shade = mix(base, rough ? 0x1e192c : 0x063a37, 0.52);
  const vein = sin(x * 12 - 4 * y + weather * 1.7) + cos(8 * y - 5 * x + 0.67 * sin(9 * y));
  const level = light + (rough ? vein * 0.086 : 0.038 * vein);
  const tone = mix(shade, bright, Math.round(9 * clamp(level)) / 9);
  if (p.bank) return bankSurface(land, style, i, j, s, tone, r);
  const lip = !land.banks && edge > 0.38 && edge < 0.56,
    grassland = !rough && weather > 0.38;
  let mark = ' ',
    ink = mix(tone, glint, 0.32),
    bg = tone;
  if (lip) {
    mark = r > 0.7 ? 'v' : r > 0.35 ? ',' : '·';
    ink = mix(tone, lid, 0.54);
    bg = mix(tone, 0x122332, 0.38);
  } else if (rough) {
    if (kind === 'briar') {
      mark = vein > 0.65 ? (r < 0.1 ? '*' : 'v') : r < 0.18 ? ',' : ' ';
      ink = mark === '*' ? 0xe99a8d : mix(tone, 0xe58ca5, 0.25);
    } else if (kind === 'scree') {
      mark = vein < -0.84 ? (r < 0.27 ? 'o' : '.') : r < 0.14 ? '·' : ' ';
      if (vein > 1.35) bg = mix(tone, 0x293344, 0.18);
    } else {
      mark = abs(vein) < 0.18 ? (r < 0.34 ? '/' : '_') : r < 0.1 ? '.' : ' ';
      if (abs(vein) < 0.18) ink = mix(tone, 0x472127, 0.56);
    }
  } else if (grassland || s.tree > 0.11) {
    mark = vein > 0.71 ? (r > 0.4 ? '╵' : ',') : r < 0.05 ? '.' : ' ';
    if (d === 2 && vein > 1.3 && r > 0.67) mark = 'v';
  } else if (r < 0.079) mark = ',';
  w.put(i, j, mark, ink, bg);
}

// Throw a narrowing, soft shadow from each lip onto the lower ground.
// Keep the cliff lit. A dark stripe on top reads as a fence.
function cast(land) {
  const { world: w, density: d } = land;
  for (let i = 0; i < w.cols; i++) {
    let h = 0;
    for (let j = 0; j < w.rows; j++) {
      const k = i + j * w.cols;
      if (w.ground[k] === -1) {
        if (h || (j && w.ground[k - w.cols] >= 0)) h++;
        continue;
      }
      if (h >= d) {
        for (let n = 0; n < min(4 * d, h); n++) {
          if (w.ground[k + n * w.cols] < 0) break;
          w.tint(i, j + n, 0x101d2e, 0.5 * (1 - n / h));
        }
      }
      h = 0;
    }
  }
}

export function hills(
  base,
  style,
  kind,
  density,
  raised = true,
  retainBare = false,
  joined = true,
  profile = {},
) {
  const { map } = base;
  const world = new World(map.width, map.height);
  if (density === 2) {
    Object.assign(world, new Sheet(world.cols * 2, world.rows * 2));
    world.screen = (p) => {
      const [x, y] = base.world.screen(p);
      return [x * 2, y * 2];
    };
  }
  const grouped = Object.hasOwn(treatments, kind);
  const coast = grouped && raised ? coastDistances(base) : null;
  const land = Object.assign(Object.create(Object.getPrototypeOf(base)), {
    grouped,
    map,
    world,
    kind,
    density,
    sites: heights(base, style, grouped || raised, coast, profile.coastalScale ?? 1),
    falls: [],
    ripples: [],
    spray: [],
    cells: base.sites.map(() => []),
  });
  const ordered = land.sites
    .filter((p) => p.terrain !== 'void')
    .sort((a, b) => depth(a.x, a.y) - depth(b.x, b.y));
  land.sea(ordered);
  if (grouped && joined) land.banks = banks(land, profile.pit ?? sunken);
  const shape = contours(land);
  surface(land, style, material, shape);
  cast(land);
  for (let k = 0; k < world.ground.length; k++) {
    const id = world.ground[k];
    if (id >= 0) land.cells[id].push(k);
  }
  const bare = world.words.slice();
  if (retainBare) land.simple = bare;
  for (const p of ordered) {
    if (p.terrain === 'forest') (density === 2 ? canopy : grove)(land, p, style);
    if (!grouped && p.terrain === 'mountain') peak(land, p, style);
    // Fallen trunks now mark a site that needs clearing.
    if (site(p) && style !== 'terrace') dress(land, p, style, !grouped);
  }
  if (land.banks) scatter(land, style, shape);
  if (grouped) formations(land, style, ordered);
  for (const p of ordered) {
    if (track(p)) for (const k of land.cells[p.id]) world.words.set(bare.subarray(k * 3, k * 3 + 3), k * 3);
    if (!grouped && p.terrain === 'rough') rough(land, p, style, kind);
  }
  world.cache();
  return land;
}
