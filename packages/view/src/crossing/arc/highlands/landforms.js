import { mix } from '../../glyphs';
import { depth } from '../../projection';
import { debris } from './debris';
import { hollow } from './hollows';
import { massif } from './massifs';

const { max, min, cos, sin } = Math;
export const treatments = {
  mixed: 'Piles and pits',
  piles: 'Debris piles',
  pits: 'Sunken ground',
};

// Distance from open sea, counting diagonals. Inland pools are not coastline.
export function coastDistances(base) {
  const result = new Uint16Array(base.sites.length);
  const queue = base.sites.filter((p) => p.terrain !== 'void' && neighbours(base, p).some((q) => !q));
  for (const p of queue) result[p.id] = 1;
  for (const p of queue) {
    for (const q of neighbours(base, p)) {
      if (q && !result[q.id]) {
        result[q.id] = result[p.id] + 1;
        queue.push(q);
      }
    }
  }
  return result;
}
function neighbours(land, p) {
  const near = [];
  for (let y = -1; y <= 1; y++)
    for (let x = -1; x <= 1; x++) if (x || y) near.push(land.at(p.x + x, p.y + y));
  return near;
}

// Keep broad headlands, with folds thinning towards the interior. A few
// inland outcrops tie the two mountain groups to the surrounding terrain.
export function headland(p, distance, ridge) {
  const { x, y, terrain } = p;
  const edge = distance <= 2;
  const weather = sin(0.67 * x + 0.36 * y) + 0.71 * cos(0.69 * y - 0.42 * x);
  if (terrain === 'mountain') return 0.68;
  if (edge && (weather > -0.35 || ridge)) return 0.87 + 0.15 * p.light;
  if (ridge && distance <= 3) return 0.65 + 0.12 * p.light;
  return (ridge ? 0.15 : 0.045) + 0.125 * p.light + max(0, weather) * 0.033;
}

// Group neighbouring sites into loose bands. Keep pits and piles in the
// same place when inspecting another biome, zoom level or cliff profile.
export function sunken(p, kind) {
  if (kind !== 'mixed') return kind === 'pits';
  return 0.4 * sin(1.43 * p.x + 0.58 * p.y) + 0.31 * cos(p.y * 1.32 - p.x * 0.62) + p.salt - 0.5 < -0.19;
}

// Angular flakes and short exposed seams run under both kinds of obstacle.
// The centre feature carries the construction rule even without colour.
export function broken(land, style, i, j, s, edge, light, r) {
  const { x, y } = s;
  const [low, mid, high] = {
    meadow: [0x394332, 0x726c47, 0xb89d68],
    terrace: [0x303b4c, 0x646f7e, 0x99a7a6],
    ruins: [0x503b3b, 0x91664a, 0xbe9668],
  }[style];
  const cut = sin(y * 13 - x * 6 + sin(y * 4 + x * 6)) + cos(7 * x + y * 5);
  const level = min(1, max(0, 0.12 + 0.66 * light + 0.13 * cut));
  const tone = level < 0.5 ? mix(low, mid, level * 2) : mix(mid, high, (level - 0.5) * 2);
  const rim = edge < 0.56;
  const ch = rim
    ? r > 0.6
      ? 'v'
      : ','
    : cut < -1
      ? r > 0.5
        ? '_'
        : '.'
      : r < 0.14
        ? '·'
        : r > 0.947
          ? '^'
          : ' ';
  land.world.put(i, j, ch, rim || cut >= -1 ? mix(tone, high, 0.58) : low, rim ? mix(low, tone, 0.45) : tone);
}

export function ranges(land) {
  const available = new Set(land.sites.filter((p) => p.terrain === 'mountain'));
  const groups = [];
  for (const p of available) {
    const group = [p];
    available.delete(p);
    for (const member of group)
      for (const q of neighbours(land, member)) if (available.delete(q)) group.push(q);
    groups.push(group);
  }
  return groups.sort((a, b) => depth(a[0].x, a[0].y) - depth(b[0].x, b[0].y));
}

export function formations(land, style, ordered, trees) {
  const w = land.world;
  if (!land.banks)
    for (const p of ordered)
      if (p.terrain === 'rough') (sunken(p, land.kind) ? hollow : debris)(land, p, style);

  // Shape each massif as a group, then paint peaks and trees back to
  // front together. A rear summit must not bisect a nearer trunk.
  const before = w.words.slice();
  const peaks = new Map();
  for (const group of ranges(land)) massif(land, group, style, peaks);
  for (const p of ordered) {
    if (p.terrain === 'forest') trees(land, p, style);
    else peaks.get(p)?.();
  }
  // Keep the original ground by site. An occupied pad needs its cutaway
  // even after the placement grid closes, otherwise guns float on cliffs.
  land.obscured = [];
  for (const p of ordered) {
    if (p.terrain !== 'ready' && p.terrain !== 'rough') continue;
    const cells = [];
    for (const k of land.cells[p.id]) {
      const n = k * 3;
      if (before[n] !== w.words[n] || before[n + 1] !== w.words[n + 1] || before[n + 2] !== w.words[n + 2])
        cells.push(n, before[n], before[n + 1], before[n + 2]);
    }
    if (!cells.length) continue;
    const covered = cells.length / 4;
    const halo = covered >= 0.25 * land.cells[p.id].length ? overhang(land, p, before) : [];
    land.obscured.push({ id: p.id, cells, halo });
  }
}

// Fade the adjoining rock or canopy when at least a quarter of the pad
// is covered. A hard rectangular cut alone leaves a detached peak above
// the weapon. Keep the cached ground and all road addresses unchanged.
function overhang({ world: w, sites, density: d }, p, before) {
  const halo = [];
  const [x, y] = w.screen([p.x, p.y, p.z]);
  for (let j = Math.floor(y - 29 * d); j <= y + 5 * d; j++) {
    for (let i = Math.floor(x - 12 * d); i <= x + 12 * d; i++) {
      const k = i + j * w.cols;
      const site = sites[w.ground[k]];
      if (site === p || site?.road || site?.terrain === 'core') continue;
      const n = k * 3;
      if (before[n] === w.words[n] && before[n + 1] === w.words[n + 1] && before[n + 2] === w.words[n + 2])
        continue;
      const dist = ((j - y) / ((j > y ? 6 : 29) * d)) ** 2 + ((i - x) / (12 * d)) ** 2;
      const a = min(0.82, 1.04 - dist * 1.55);
      if (a > 0) halo.push(n, before[n], before[n + 1], before[n + 2], a);
    }
  }
  return halo;
}

export function reveal(land, grid, focus, frame) {
  const { obscured, world: w } = land;
  if (!obscured) return;
  const occupied = frame && !grid
    ? new Set([...frame.guns.map((g) => g.cell), ...Object.values(frame.relics), ...frame.foundations])
    : null;
  for (const { id, cells, halo } of obscured) {
    if (!grid && focus !== id && !occupied?.has(id)) continue;
    if (!grid) {
      for (let k = 0; k < halo.length; k += 5) {
        const i = halo[k], a = halo[k + 4];
        if (a > 0.72) w.words[i] = halo[k + 1];
        w.words[i + 1] = mix(w.words[i + 1], halo[k + 2], a);
        w.words[i + 2] = mix(w.words[i + 2], halo[k + 3], a);
      }
    }
    for (let k = 0; k < cells.length; k += 4) {
      const i = cells[k];
      w.words[i] = cells[k + 1];
      w.words[i + 1] = cells[k + 2];
      w.words[i + 2] = cells[k + 3];
    }
  }
}
