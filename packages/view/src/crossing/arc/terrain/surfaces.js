import { mix } from '../../glyphs';
const { sin, cos, abs, floor, max, min } = Math;
const palette = {
  meadow: {
    grass: [0x12554c, 0x3f8556, 0x96b855],
    earth: [0x684537, 0x99613f, 0xc48c55],
    trail: 0xc69665,
    rut: 0x936045,
  },
  terrace: {
    grass: [0x134644, 0x327763, 0x89b577],
    earth: [0x354156, 0x5d6473, 0x929193],
    trail: 0xba8e67,
    rut: 0x7c5447,
  },
  ruins: {
    grass: [0x154e43, 0x638044, 0xc2ae58],
    earth: [0x564240, 0x886250, 0xbb8562],
    trail: 0xc8ac89,
    rut: 0x795748,
  },
};
function grade([lo, mid, hi], t) {
  const k = min(1, max(0, Math.round(t * 10) / 10));
  return k < 0.5 ? mix(lo, mid, k * 2) : mix(mid, hi, k * 2 - 1);
}
function cliffs(land, i, j, { s, wall: h, size, shore }, r) {
  const w = land.world;
  const u = i / w.density, v = h / w.density;
  const seam = sin(u * 0.43 + s.y * 6) + cos(u * 1.03 + v * 0.21);
  if (!shore) {
    const sun = seam > -0.25;
    const lip = h === 1 && r > 0.09;
    w.put(
      i,
      j,
      lip ? '⎺' : r < 0.23 ? '/' : r > 0.63 ? '│' : ' ',
      lip ? (sun ? 0xb2a682 : 0x78866a) : 0x293546,
      h === size ? 0x222c36 : sun ? 0x736452 : 0x4d4a48,
    );
    return;
  }
  const fall = size > 1 && s.water > 0.6 && cos(u * 0.23 + sin(u * 0.09)) + 0.3 * cos(u * 0.58) < 0.28;
  if (fall) {
    if (h === 1) land.falls.push([i, j, size - 1, u % 5]);
    const light = 0.28 + r * 0.3 + 0.21 * cos(u * 2) + 0.13 * cos(u * 0.36) + (0.09 * h) / size;
    w.put(
      i,
      j,
      h === size ? '~' : '│',
      mix(0x196b98, 0xb6ffef, light),
      h === size ? 0x43a6ad : r < 0.18 ? 0x17698e : 0x1888aa,
    );
    return;
  }
  if (shore && h === size) {
    if (r < 0.54) land.spray.push([i, j + 1]);
    w.put(i, j, r > 0.68 ? '~' : '─', 0x4c9298, 0x144158);
    return;
  }
  const lip = h === 1 && shore,
    bright = seam > 0;
  const split = seam > 1.25 || seam < -1.56;
  const bg = lip ? (bright ? 0x355853 : 0x1b3934) : bright ? 0x3c5063 : 0x1c3047;
  // Let the vertical cracks interrupt the bedding on exposed rock.
  const stripe = !split && abs(sin(v * 0.64 + u * 0.11 + s.y * 1.9 + 0.37 * cos(u * 0.49))) < 0.34;
  const mark = lip ? (r > 0.6 ? 'v' : ',') : stripe ? '_' : split ? '│' : r > 0.84 ? '/' : ' ';
  w.put(
    i,
    j,
    mark,
    lip ? 0x7f9552 : stripe ? 0x698389 : split ? 0x142438 : 0x506376,
    stripe ? mix(bg, 0x868883, 0.23) : h > size * 0.74 ? mix(bg, 0x0a2035, 0.37) : bg,
  );
}

function path(w, i, j, s, style, r) {
  const { x, y, distance: d, along } = s,
    { trail, rut } = palette[style];
  const drift = sin(x * 5 - y * 6) * 0.017 + cos(x * 9 + y * 8) * 0.013;
  const verge = d + drift;
  if (verge > 0.445) return false;
  const paved = style === 'ruins',
    retained = style === 'terrace';
  const seam = (along * (paved ? 4.5 : 3.5) + (d > 0.15 ? 0.5 : 0)) % 1;
  const left = sin((x + y) * Math.PI * 2) < 0;
  if (verge > 0.35) {
    const stone = paved || retained;
    const tone = stone ? (retained ? 0x768185 : 0xbc976e) : verge > 0.39 ? 0x684736 : 0x875338;
    w.put(
      i,
      j,
      stone ? (seam < 0.26 ? '/' : '─') : r > 0.71 ? ',' : '·',
      stone ? (left ? 0xc8ccb0 : 0x928776) : 0xbe8d57,
      stone && seam < 0.22 ? 0x483d39 : tone,
    );
  } else if (paved) {
    const joint = seam < 0.105 || abs(d - 0.15) < 0.014;
    w.put(
      i,
      j,
      joint ? '_' : r < 0.17 ? '·' : ' ',
      joint ? 0x645745 : 0xebd8b1,
      mix(trail, rut, joint ? 0.38 : 0.22 + 0.09 * sin(floor(along * 4.5) * 3)),
    );
  } else {
    const wheel = abs(verge - 0.205) < 0.052;
    if (w.density >= 3) {
      // Keep the middle quiet enough to follow small units. Twin interrupted
      // tread marks sit in the existing ruts, with a bevel on the outer lip.
      const ridge = abs(verge - 0.272) < 0.014;
      const lug = wheel && (along * 9 + 0.37 * sin(5 * x + y) + (left ? 0.5 : 0)) % 1 < 0.42;
      const flint = verge > 0.28 && r > 0.77;
      const ch = lug ? (left ? '/' : '\\') : ridge ? '⎻' : flint ? 'o' : r < 0.08 ? '·' : ' ';
      const tone = mix(trail, rut, wheel ? 0.56 : 0.24 + 0.09 * cos(x * 4 + y * 2));
      w.put(i, j, ch, lug ? 0x82513a : flint ? 0xf0cf92 : 0xdcb77a, tone);
      return true;
    }
    w.put(
      i,
      j,
      r < 0.065 ? '·' : wheel && r > 0.68 ? '-' : ' ',
      wheel ? rut : 0xe4be84,
      mix(trail, rut, wheel ? 0.56 : 0.24 + 0.09 * cos(x * 4 + y * 2)),
    );
  }
  return true;
}

export function finish(land, style, i, j, sample, slope) {
  const { world: w } = land,
    { s, wall } = sample;
  const r = ((sin(i * 127.1 + j * 311.7) * 43758.55) % 1) * 0.5 + 0.5;
  if (wall) return cliffs(land, i, j, sample, r);
  if (path(w, i, j, s, style, r)) return;
  const { x, y, tree, rock, bare, water, mass, z } = s;
  const stripes = sin(x * 2 - y * 2.7) + 0.6 * cos(x * 5 + y * 3.6) + 0.25 * sin(12 * x - 8 * y);
  const level =
    0.14 + s.light * 0.43 + 0.42 * z + stripes * 0.062 + min(0.32, max(-0.38, slope * 1.08)) - 0.4 * tree;
  const { grass, earth } = palette[style];
  const bank = water + 0.027 * sin((i * 3 + j) / w.density);
  if (bank > 0.47) {
    const foam = bank < 0.57 || mass < 0.51;
    const shoal = bank < 0.71 || mass < 0.63;
    if (!shoal && r > 0.9) land.ripples.push([i, j, (i * 0.4 + j) / w.density]);
    if (w.density >= 3) {
      const reflection = sin(45 * y + 15 * x + 1.6 * sin(5 * x + 8 * y));
      const glint = reflection > 0.79 && r > 0.33;
      const pool = mix(0x115186, 0x208fac, 0.51 + 0.24 * stripes + 0.12 * reflection);
      const mark = foam ? (r > 0.6 ? 'o' : '~') : glint ? '⎼' : r < 0.065 ? '·' : ' ';
      w.put(i, j, mark, foam ? 0xcff7da : 0x65caca, foam ? 0x44b8ad : shoal ? 0x1c989f : pool);
      return;
    }
    w.put(
      i,
      j,
      foam ? '~' : r < 0.15 ? '─' : ' ',
      foam ? 0xcefff0 : 0x63c6c9,
      foam ? 0x44b8ad : shoal ? 0x1c989f : 0x16678e,
    );
    return;
  }
  if (bank > 0.28) {
    w.put(
      i,
      j,
      bank > 0.38 ? (r < 0.65 ? '·' : 'o') : r > 0.5 ? 'v' : ',',
      bank > 0.38 ? 0xefd3a0 : 0xaec467,
      bank > 0.38 ? 0x968460 : 0x336253,
    );
    return;
  }
  const fringe =
    bare +
    0.23 * rock +
    0.04 * cos(i + j) -
    (style === 'meadow' ? 0.14 + 0.1 * sin(x * 2 + y * 3) - rock * 0.18 : 0);
  if (fringe > 0.435 || rock > 0.38) {
    const edge = fringe < 0.535 && rock < 0.38;
    const ridge = sin(6 * x - 4 * y + cos(7 * y) + 0.4 * sin(x * 12));
    const patch = grade(rock > 0.09 ? palette.terrace.earth : earth, level - 0.1 + (ridge > 0.54 ? 0.18 : 0));
    const stone = style === 'terrace' || rock > 0.1;
    const paver = style === 'ruins' && ridge > 0.32;
    const joint = paver && ((x * 3) % 1 < 0.23 || (y * 3) % 1 < 0.2);
    const ink = mix(patch, 0xffdeac, stone ? 0.32 : 0.28);
    const cut = mix(patch, 0x291d2c, 0.48);
    const ch = edge
      ? r < 0.19
        ? 'o'
        : '.'
      : joint
        ? '_'
        : ridge < -0.79
          ? stone
            ? r < 0.32
              ? '/'
              : '.'
            : r < 0.31
              ? '~'
              : '·'
          : r < 0.13
            ? '^'
            : r > 0.84
              ? '·'
              : ' ';
    w.put(
      i,
      j,
      ch,
      joint || ridge < -0.79 ? cut : ink,
      edge ? cut : paver ? mix(patch, 0xffc891, 0.16) : patch,
    );
    return;
  }
  const turf = grade(grass, level - (rock + tree) * 0.18);
  const hem = fringe > 0.325 || mass < 0.53 || s.distance < 0.49;
  const tuft = sin(x * 11 + y * 3) + cos(x * 4 - y * 13) > 0.95;
  w.put(
    i,
    j,
    hem ? (r > 0.52 ? 'v' : ',') : tuft && r > 0.51 ? '╵' : r < 0.13 ? ',' : ' ',
    mix(turf, 0xd5df68, hem ? 0.45 : 0.31),
    hem ? mix(turf, 0x243738, 0.32) : turf,
  );
}
