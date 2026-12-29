import { mix, strokes } from '../../glyphs';
import { rubble } from './debris';

const { abs, cos, sin, min, max, round } = Math;
const clamp = (t) => min(1, max(0, t));
const roll = (a) => abs(sin(a * 127.19) * 16131.47) % 1;
const soil = { meadow: 0x64633e, terrace: 0x495867, ruins: 0x775338 };
const sides = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
];

// Build a single perimeter for each contiguous patch. A diagonal pair
// leaves a gap and a road always breaks the deposit.
export function banks(land, sunken) {
  const remaining = new Set(land.sites.filter((p) => p.terrain === 'rough'));
  const result = [];
  for (const first of remaining) {
    const group = { members: [first], edges: [], pit: sunken(first, land.kind), seed: first.salt * 52 };
    remaining.delete(first);
    for (const p of group.members) {
      p.bank = group;
      for (const [dx, dy] of sides) {
        const q = land.at(p.x + dx, p.y + dy);
        if (remaining.delete(q)) group.members.push(q);
        if (q?.terrain !== 'rough') group.edges.push([p.x + dx * 0.5, p.y + dy * 0.5, dx, dy]);
      }
    }
    result.push(group);
  }
  return result;
}

// Work in map space. Exposed edges erode, interior seams disappear.
// Flakes collect along a common fold that crosses the site boundaries.
function profile(bank, x, y) {
  const s = bank.seed;
  const u = x + 0.074 * sin(4.6 * y + s + 1.4 * x) + 0.047 * cos(9.8 * y + 3.7 * x);
  const v = y + 0.073 * cos(5 * x + s - 2 * y) + 0.04 * sin(8.8 * x + 7.8 * y);
  let dist = 2,
    face = 0;
  for (const [a, b, dx, dy] of bank.edges) {
    const i = u - a,
      j = v - b;
    const n = -dx * i - dy * j;
    const along = max(0, abs(i * dy + j * dx) - 0.5);
    const r = n * n + along * along;
    if (r < dist) {
      dist = r;
      face = -0.54 * dx - 0.86 * dy;
    }
  }
  const cut = Math.sqrt(dist) + 0.028 * sin(17 * u + 7 * v);
  const fold =
    0.5 + 0.24 * cos(4.8 * x + 3.1 * y + s) + 0.18 * sin(3.4 * x - 5 * y + s) + 0.08 * cos(15 * y + 7 * x);
  const bed = clamp((cut - 0.018) * 3.24);
  return { cut, bed, face, fold };
}

export function bankSurface(land, style, i, j, s, grass, r) {
  const { p, x, y } = s;
  const { pit } = p.bank,
    c = rubble[style];
  const { cut, bed, face, fold } = profile(p.bank, x, y);
  const dirt = mix(soil[style], c[3], 0.17 + 0.3 * fold);
  const weight = clamp(0.12 + 0.54 * bed + 0.29 * (fold - 0.4));
  const turf = !pit && fold + 0.12 * sin(11 * x - 4 * y) + 0.14 * cos(5 * x + 14 * y) < 0.34;
  let tone = mix(grass, dirt, turf ? weight * 0.36 : weight);
  let ink = mix(tone, c[4], 0.31),
    glyph = r > 0.87 ? ',' : ' ';
  const seam = sin(14 * x + 17 * y + cos(5 * x) + sin(8 * y) * 0.75);
  if (pit) {
    const depth = clamp((cut - 0.075) * 4.4);
    const rim = clamp(1 - abs(cut - 0.108) * 11);
    const wall = clamp(1 - abs(cut - 0.245) * 7);
    tone = mix(tone, dirt, 0.34 * bed);
    const strata = sin(34 * cut + 3 * x + 2.3 * fold);
    tone = mix(tone, c[0], clamp(depth * (0.2 + 0.16 * fold) + max(face, 0) * wall * (0.46 + 0.19 * strata)));
    if (cut > 0.29) {
      // The bed gradually silts up on the sheltered side.
      tone = mix(tone, dirt, 0.34 * fold);
      if (r > 0.6 && (seam > 0.4 || seam < -0.76)) glyph = r > 0.83 ? ',' : seam > 0 ? '/' : '_';
    }
    tone = mix(tone, c[4], rim * (0.27 - 0.12 * face) + max(-face, 0) * wall * 0.37);
    ink = mix(tone, rim > 0.5 ? c[4] : c[0], 0.46);
    if (rim > 0.58) glyph = seam > 0.4 ? '/' : strokes[1];
    else if (wall > 0.34)
      glyph = style === 'ruins' && seam < -0.4 ? '|' : style === 'terrace' ? '_' : r > 0.62 ? '\\' : ',';
  } else {
    tone = mix(tone, c[0], max(0, 0.13 - 0.18 * face) * bed);
    if (turf && r > 0.77) {
      glyph = r > 0.92 ? 'v' : ',';
      ink = mix(grass, 0xadbe72, 0.51);
    } else if (seam > 0.7 && bed > 0.35) {
      glyph = fold > 0.62 ? '/' : '_';
      ink = mix(tone, c[1], 0.5);
    }
  }
  land.world.put(i, j, glyph, ink, tone);
}

// Scatter low, broken stones across the whole bank. Their positions,
// lighting and scale are fixed in world space when detail changes.
export function scatter(land, style, shape) {
  const { world: w, density: d } = land;
  const c = rubble[style];
  const stones = [];
  for (const bank of land.banks)
    for (const p of bank.members) {
      for (let k = 0; k < 19; k++) {
        const seed = bank.seed + p.id * 2.37 + k * 8.03;
        const x = p.x + roll(seed) - 0.5,
          y = p.y + roll(seed + 1) - 0.5;
        const { bed, cut, fold } = profile(bank, x, y);
        const amount = bank.pit
          ? clamp(1 - abs(cut - 0.2) * 4) * 0.46 + bed * (0.12 + 0.46 * fold)
          : bed * (0.47 + fold * 0.72);
        if (roll(seed + 2) > amount) continue;
        const s = { x, y, p, z: p.z };
        shape(s);
        const [u, v] = w.screen([x, y, s.z]);
        const size = (0.46 + roll(seed + 3) ** 2 * 1.68) * (0.63 + amount * 0.5) * (bank.pit ? 0.82 : 1);
        stones.push({ u, v, bank, size, seed });
      }
    }
  stones.sort((a, b) => a.v - b.v);
  for (const { u, v, bank, size, seed } of stones) {
    const slab = style === 'terrace',
      brick = style === 'ruins';
    const w2 = max(0.56, size * (0.92 + 0.46 * roll(seed + 10)) * (slab ? 1.26 : 1)) * d;
    const h = d * size * (0.72 + roll(seed + 4) * 0.56) * (slab ? 0.8 : 1);
    const slope = (roll(seed + 5) - 0.5) * (slab ? 1.35 : 0.83);
    const moss = style === 'meadow' && roll(seed + 6) > 0.57;
    const colour = moss ? 0xa2ac69 : c[4];
    const strength = 0.39 + 0.24 * roll(seed + 7);
    const apex = roll(seed + 8) * 0.8 - 0.47;
    const yaw = roll(seed + 9) - 0.5;
    for (let i = round(u - w2); i < round(u + w2); i++) {
      const a = (i + 0.5 - u) / w2,
        bevel = max(0, abs(a) - 0.67);
      const y = v + h * (a * yaw * 0.39 - abs(a) * 0.22);
      const roof =
        y - h * (1 - abs(apex - a) * (brick ? 0.12 : 0.43) + a * slope) + h * bevel * (brick ? 0.2 : 1.17);
      const bottom = round(y),
        top = min(bottom - 1, round(roof));
      for (let j = top; j <= bottom; j++) {
        const k = i + w.cols * j;
        if (land.sites[w.ground[k]]?.bank !== bank) continue;
        const ground = w.words[k * 3 + 2],
          edge = abs(a) > 1 - 1 / w2;
        const crest = j === top;
        const lit = a < apex - 0.14;
        const cut = slab && (j - top) % 3 === 2;
        const shadow = j === bottom;
        const ink = shadow || cut ? c[0] : crest ? (lit && size > 1.46 ? c[5] : colour) : lit ? colour : c[0];
        const stone = shadow || cut ? c[0] : crest ? (lit ? colour : c[3]) : lit ? c[3] : c[1];
        const stroke = lit ? '/' : '\\';
        let g = ' ';
        if (shadow) g = edge ? '·' : '_';
        else if (crest) g = edge ? stroke : strokes[round(2 + 4 * (roof - round(roof)))];
        else if (brick && edge) g = '|';
        else if (cut) g = '_';
        else if (edge || abs(a - apex) < 0.18) g = stroke;
        else if (d >= 3 && j === top + 1 && lit) g = '⎺';
        else if (d >= 3 && slope * a > 0.07) g = '╱';
        else if (roll(seed + j + i) < 0.22) g = ',';
        w.put(
          i,
          j,
          g,
          mix(ground, ink, shadow ? 0.38 : crest ? 0.56 : 0.68),
          mix(ground, stone, shadow ? 0.31 : strength),
        );
      }
    }
  }
}
