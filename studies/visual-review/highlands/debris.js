import { mix, strokes } from '../../../packages/view/src/crossing/glyphs';

const { abs, cos, floor, min, max, round, sin } = Math;
// Crevice, shade, reflected light, stone, sun, rim. The same broken
// material appears in the banks of the hollows.
export const rubble = {
  meadow: [0x182a31, 0x374446, 0x62655b, 0x8e8871, 0xbdb693, 0xe4daa9],
  terrace: [0x162536, 0x2a3a53, 0x475e79, 0x658395, 0x90aeb6, 0xc6dbd7],
  ruins: [0x27212a, 0x513e3c, 0x786054, 0x9a896e, 0xbeb085, 0xf2d398],
};
const timber = [0x231e23, 0x42302b, 0x674030, 0x905338, 0xc0844d, 0xf2c785];

// A length of fluted stone or splintered trunk, partly buried at the
// high end. Foreshorten the broken end into an ellipse facing us.
function fallen(w, u, v, d, side, c, lean) {
  const wood = c === timber;
  const r = (wood ? 0.94 : 1.44) * d;
  const length = round((wood ? 6.2 : 5.3) * d);
  const end = floor(u + 2.8 * d * side);
  const base = v + 1.14 * d - r;
  for (let x = 0; x <= length; x++) {
    const i = end - x * side;
    const y = base - x * lean;
    for (let j = round(y - r); j < round(y + r); j++) {
      const t = (j + 0.5 - y) / r;
      const light = t < -0.53 ? 4 : t < 0 ? 3 : t < 0.49 ? 2 : 1;
      const collar = !wood && x === length - d;
      const notch = wood ? (x + j) % 7 === 0 : x === length - 2 * d;
      const mark = notch ? (side > 0 ? '/' : '\\') : strokes[floor((y - floor(y)) * 5)];
      w.put(i, j, collar ? '|' : mark, c[notch ? 0 : light + 1], c[collar ? light + 1 : light]);
    }
  }
  if (wood) {
    const i = end - 4 * d * side;
    const j = floor(base - 4 * d * lean - r);
    for (let k = 0; k < d; k++) w.put(i + k * side, j - k, side > 0 ? '/' : '\\', c[4], c[2]);
    w.put(i + d * side, j - d, 'v', c[5]);
    w.put(i - d * side, j, '\\', c[3]);
  }
  for (let j = round(base - r); j < round(base + r); j++) {
    const t = (j + 0.5 - base) / r;
    for (let x = -d; x <= d; x++) {
      const f = (x / (r * 0.74)) ** 2 + t * t;
      if (f > 1.15) continue;
      const split = !x && j === floor(base);
      const ink = split ? (wood ? 'o' : '/') : f > 0.5 ? (x > 0 ? ')' : '(') : '.';
      const face = wood || side < 0 ? 4 : 2;
      w.put(end + x, j, ink, c[split ? 1 : face + 1], c[face]);
    }
  }
}

export function debris({ world: w, density: d }, p, style) {
  const [u, v] = w.screen([p.x, p.y, p.z]);
  const c = rubble[style];
  const shale = style === 'terrace',
    block = style === 'ruins';
  let phase = p.salt * 93;
  const roll = () => abs(sin(phase++ * 17.3) * 497.1) % 1;
  const side = roll() > 0.5 ? 1 : -1;
  const tilt = (roll() < 0.5 ? 1 : -1) * (0.1 + roll() * (shale ? 0.45 : 0.29));
  const lift = 0.72 + roll() * 0.51;

  // A cast shadow to the lower right, darkest directly under the pile.
  for (let y = -d; y <= 2 * d; y++)
    for (let x = -4 * d; x <= 6 * d; x++) {
      const i = floor(u) + x,
        j = floor(v) + y;
      if (w.ground[i + w.cols * j] !== p.id) continue;
      const shade = 0.93 - ((x / d - 1) / 5.5) ** 2 - ((y / d - 0.7) / 2) ** 2;
      if (shade > 0) w.tint(i, j, c[0], shade);
    }

  for (let n = 0; n < 3 * d; n++) {
    const a = p.salt * 16 + n * 2.4;
    const i = floor(u + 4.65 * d * sin(a)),
      j = floor(v + 1.97 * d * cos(a));
    if (w.ground[i + j * w.cols] === p.id) {
      w.put(i, j, n % 2 ? ',' : '/', c[n % 2 ? 1 : 4], n % 2 ? undefined : c[2]);
      if (w.ground[i + 1 + j * w.cols] === p.id) w.tint(i + 1, j, c[0], 0.43);
    }
  }

  // Cut a crown, lit shoulder and darker return face in each column.
  // A longer, slanting break follows the bedding planes in the shale.
  function chunk(x, y, width, height, slope) {
    const mid = u + x * d,
      foot = v + y * d;
    const r = width * d * 0.5;
    const ridge = roll() * 0.74 - 0.38;
    const sun = mix(c[3], c[4], 0.4 + p.light * 0.45 + roll() * 0.15);
    const crack = roll() * 1.4 - 0.7;
    const moss = style === 'meadow' && roll() < 0.78;
    for (let i = round(mid - r); i < round(mid + r); i++) {
      const a = (i + 0.5 - mid) / r;
      const t = (a - ridge) / (a < ridge ? 1 + ridge : 1 - ridge);
      const bevel = max(0, abs(t) - (block ? 0.81 : 0.32));
      const roof = foot - height * d + r * (a * slope + bevel * (shale ? 0.24 : 0.83));
      const bed = foot + (block ? a * r * slope * 0.6 : 0) - 0.54 * d * abs(t);
      const crown = roof + min(height * 0.4, shale ? 0.85 : 1.36) * d * (1 - 0.52 * abs(t));
      const lit = t < 0;
      const edge = abs(a) > 1 - 1 / r;
      const grain = sin(phase + i * 2);
      const slash = lit ? '/' : '\\';
      const bottom = max(round(roof) + 1, round(bed));
      for (let j = round(roof); j < bottom; j++) {
        const h = j + 0.5 - crown;
        const split = d > 1 && !shale && abs((a - crack) * r + h * sin(phase)) < 0.49;
        let tone = h < 0 ? sun : c[lit ? 3 : abs(t) > 0.74 ? 2 : 1];
        let ink = lit ? c[4] : c[0];
        let mark = edge ? (block ? '|' : slash) : sin(i + j * 4 + phase) < -0.71 ? ',' : ' ';
        if (moss && h < (0.43 + grain * 0.65) * d && abs(a + crack) < 0.51) {
          ink = 0xb2c45e;
          tone = h < 0 ? 0x899448 : 0x4e6a3f;
          mark = grain > 0.6 ? 'v' : ',';
        } else if (j === round(roof)) {
          mark = edge ? slash : strokes[round(2 + 4 * (roof - j))];
          ink = lit ? c[5] : c[4];
        } else if (shale && h > 0.26) {
          const layer = (h / d + 0.25) % 1.24;
          if (edge && layer > 0.93) continue;
          const joint = layer > 0.64;
          tone = mix(tone, joint ? c[0] : c[4], joint ? 0.52 : 0.18);
          ink = joint ? c[0] : c[lit ? 4 : 3];
          const seam = ((joint ? 0.94 : 0.32) - layer) * d;
          mark = abs(seam) < 0.5 ? strokes[round(2 + seam * 4)] : slash;
        } else if (split) {
          mark = sin(phase) > 0 ? '/' : '\\';
          ink = c[0];
        } else if (abs(h) < 0.5) {
          mark = edge ? slash : strokes[round(2 - h * 4)];
          ink = lit ? c[5] : c[3];
        } else if (j === bottom - 1) {
          mark = edge ? (lit ? '\\' : '/') : '_';
          ink = c[0];
          tone = mix(tone, c[0], 0.44);
        }
        w.put(i, j, mark, ink, tone);
      }
      if (!edge || grain > 0) w.put(i, bottom, strokes[0], c[0]);
    }
  }

  // Alternate the silhouette and the spill direction independently.
  const windfall = !shale && roll() < (block ? 0.29 : 0.19);
  if (windfall) {
    fallen(w, u, v, d, side, block ? c : timber, 0.11 + roll() * 0.27);
    chunk(-side * (2 + roll()), 0.86, 3.44, 2.35 * lift, tilt);
  } else {
    if (roll() < 0.69) chunk(2.55 * side, 0.48, 2.64 + roll(), 2.86 * lift, -tilt * 0.6);
    const size = (block ? 3.72 : 4.38) + roll() * 1.99;
    chunk(-roll() * side, 0.97, size, (block ? 3.34 : 3.9) * lift, tilt);
    chunk((2 + roll() * 1.3) * side, 1.42, 2.24 + roll() * 1.5, (1.77 + roll()) * lift, shale ? tilt : -tilt);
  }
  if (roll() < 0.8) chunk(-roll() * 3.55 * side, 1.89, 1.93 + roll(), 1.68, tilt * 0.6);
  if (d > 1) chunk(roll() * 2 - 1, 2.04, 1.45, 1.02, -tilt);
}
