import { mix } from '../../../packages/view/src/crossing/glyphs';

const { cos, sin, floor, PI } = Math;
const directions = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
];

function meadow(w, p, neighbours, fallenTrees) {
  const { x, y, z, salt: s } = p;
  const bank = neighbours.findIndex((q) => q?.terrain === 'water');
  if (bank >= 0 && s < 0.87) {
    const [dx, dy] = directions[bank];
    for (let i = -3; i <= 3; i++) {
      const t = i * 0.1,
        h = 0.22 + 0.13 * sin(i * 4 + x);
      const a = x + dx * 0.41 + dy * t,
        b = y + dy * 0.41 - dx * t;
      const tip = [a + i * 0.03, b, z + h];
      w.line([a, b, z], tip, i % 2 ? 0xb7c75d : 0x49865b);
      if (h > 0.26) w.token(tip, '\u2579', 0xe9bd75);
    }
    return;
  }
  const wood = neighbours.findIndex((q) => q?.terrain === 'forest');
  if (wood >= 0 && s > 0.68) {
    // A windthrow at the treeline. The cut end sits above the contact shadow.
    const [dx, dy] = directions[wood];
    const end = (t, h) => [x + dx * 0.29 + (dy + dx * 0.3) * t, y + dy * 0.29 - dx * t, z + h];
    if (fallenTrees && s > 0.78) {
      for (let i = -4; i <= 4; i++) {
        w.token(end(i * 0.08, 0), '_', 0x152c2b, 0x49372d);
        w.token(end(i * 0.08, 0.11), i % 3 ? '-' : '/', 0xc68c53, 0x85553c);
      }
      w.token(end(0, 0.21), '/', 0x764832);
      w.token(end(dx > 0 || dy < 0 ? -0.32 : 0.32, 0.08), 'O', 0xe1b275, 0x674435);
    }
    for (const t of [-0.19, -0.04, 0.07]) {
      const [a, b] = end(t, 0),
        base = [a - dx * 0.15, b - dy * 0.15, z];
      w.token(base, '\u2575', 0xe3d6a5);
      w.token([base[0], base[1], z + 0.1], t < -0.1 ? '\u256d' : '\u256e', 0xf09258);
    }
    return;
  }
  if (p.terrain === 'rough') {
    // Dry brooms on exposed patches, leaning in the same wind.
    if (s > 0.18 || p.light > 0.66) return;
    for (let i = -2; i <= 2; i++) {
      const a = x - 0.18 + i * 0.09,
        h = 0.13 + 0.09 * cos(i + x);
      w.line([a, y - 0.2, z], [a + 0.08, y - 0.2, z + h], i % 2 ? 0xac964b : 0x4f7039);
      w.token([a + 0.08, y - 0.2, z + h], 'v', 0xe0bd58);
    }
    return;
  }
  if (s > 0.43) return;
  // Bend a spray round the open grass, with one colour carried by each drift.
  const angle = 19 * s,
    ink = sin(y + x * 0.6) > 0 ? 0xffda58 : 0xffa9ae;
  for (let i = -5; i <= 5; i++) {
    const a = angle + i * 0.26,
      r = 0.37 + 0.11 * sin(i * 4 + y);
    const u = x + cos(a) * r,
      v = y + sin(a) * r;
    w.token([u, v, z], i % 2 ? 'v' : ',', i % 3 ? 0x507e3f : 0xb5c961);
    if (i % 2 === 0) w.token([u + 0.03, v, z + 0.14], i ? 'x' : '*', i ? ink : 0xffefb5);
  }
}

function shard(w, x, y, z, r, h) {
  const lo = [x - r, y, z],
    hi = [x + r, y, z],
    ridge = [x, y + r * 0.72, z];
  const tip = [x + r * (0.5 * cos(x * 6 + y) - 0.2), y, z + h];
  const chip = [x + r * 0.63, y, z + h * (0.7 + 0.2 * sin(y * 7))];
  w.poly([lo, ridge, tip], 0x94a6a4);
  w.poly([ridge, hi, chip, tip], 0x2c4253);
  w.line(ridge, tip, 0x536d80);
  w.line(lo, tip, 0xcad4c3);
  w.line(tip, chip, 0xe4ddbe);
}

function terrace(w, p, neighbours) {
  const { x, y, z, salt: s } = p;
  const peak = neighbours.some((q) => q?.terrain === 'mountain');
  const drop = neighbours.some((q) => q && z - q.z > 0.08);
  if (!peak && (p.terrain !== 'rough' || s > (drop ? 0.45 : 0.12))) return;
  const a = x + (sin(p.id) > 0 ? 0.26 : -0.26),
    b = y - 0.19;
  w.plate(a, b, z, 0.23, 0x354748, undefined, 7, 0.13);
  if (!peak && s < 0.075) {
    const slate = [0xaeb6ac, 0x697b82, 0x354454, 0xdbd7b3, 0x36424c];
    for (let i = 0; i < 4; i++) {
      const r = 0.21 - i * 0.036;
      w.prism(a + sin(i * 4) * 0.04, b, z + i * 0.13, r, 0.13, slate, 6, i, r * 0.83);
    }
  } else {
    shard(w, a + 0.13, b - 0.08, z, 0.13, 0.22);
    shard(w, a, b, z, 0.22, (peak ? 0.41 : 0.21) + 0.25 * s);
    shard(w, a - 0.13, b + 0.13, z, 0.1, 0.12);
  }
  w.token([a - 0.1, b + 0.21, z], 'v', 0xc4ba6d);
}

const limestone = [0xa7ac89, 0x869078, 0x455f5b, 0xd7cb99, 0x374f50];

function ivy(w, point, n) {
  const [u, v] = w.screen(point);
  for (let j = 0; j < n; j++) {
    const i = floor(u) + (j % 4 === 2 ? 1 : 0);
    w.put(i, floor(v) + j, j % 2 ? 'v' : ',', j % 3 ? 0x91bc5b : 0x669f55, 0x275943);
  }
}

function arcade(w, { x, y, z }, broken) {
  for (const side of [-1, 1]) {
    const u = x + side * 0.37,
      stump = broken && side > 0;
    w.plate(u + 0.05, y + 0.03, z, 0.24, 0x35483b, undefined, 8, 0.14);
    w.prism(u, y, z, 0.15, 0.12, limestone);
    const n = stump ? 1 : 3;
    for (let i = 0; i < n; i++) w.prism(u, y, z + 0.12 + i * 0.18, 0.11, 0.18, limestone);
    if (stump) continue;
    w.prism(u, y, z + 0.66, 0.15, 0.09, limestone);
    // Wedge stones turn inward from each springing. Show the recessed soffit.
    const arc = (i, r, d) => [x + side * r * cos((i * PI) / 8), y + d, z + 0.75 + r * sin((i * PI) / 8)];
    for (let i = 0; i < (broken ? 3 : 4); i++) {
      const a = arc(i, 0.27, 0.09),
        b = arc(i + 1, 0.27, 0.09);
      const c = arc(i + 1, 0.48, 0.09),
        d = arc(i, 0.48, 0.09);
      w.poly([a, b, arc(i + 1, 0.27, -0.09), arc(i, 0.27, -0.09)], 0x304442);
      w.poly([d, c, arc(i + 1, 0.48, -0.09), arc(i, 0.48, -0.09)], 0xb6b694);
      w.poly([a, b, c, d], i % 2 ? 0x8b967e : 0xa0a184);
      w.line(a, d, 0x566d5e);
      w.line(d, c, 0xdfd3a2);
    }
    ivy(w, arc(side > 0 ? 1 : 3, 0.48, 0.12), side > 0 ? 3 : 5);
  }
}

// Compose a few groups of remains on the comparison island. Leave the bend clear.
const gates = [
  [9, 1],
  [17, 8],
];
const breaks = [
  [3, 11],
  [15, 21],
  [18, 23],
];
const walls = [
  [2, 5],
  [8, 5],
  [15, 4],
  [4, 14],
  [19, 14],
  [7, 17],
  [12, 22],
  [8, 24],
];

function ruins(w, p) {
  const { x, y, z, salt: s } = p;
  const here = ([a, b]) => floor(x) === a && floor(y) === b;
  const broken = breaks.some(here);
  if (gates.some(here) || broken) return arcade(w, p, broken);
  if (walls.some(here)) {
    const turn = s < 0.4 ? PI / 2 : 0;
    for (let k = 0; k < 3; k++) {
      const t = (k - 1) * 0.32;
      const u = x + t * cos(turn) - 0.24 * sin(turn),
        v = y + t * sin(turn) - 0.23 * cos(turn);
      const courses = s > 0.7 ? [1, 2, 4] : turn ? [4, 1, 0] : [3, 2, 1];
      w.plate(u + 0.04, v + 0.03, z, 0.18, 0x3a4a3d, undefined, 6, 0.12);
      for (let j = 0; j < courses[k]; j++) {
        w.prism(u, v, z + j * 0.17, 0.16, 0.17, limestone, 4, turn, 0.15, 0.11);
      }
      if (courses[k] > 1) ivy(w, [u - 0.07, v + 0.11, z + courses[k] * 0.17], courses[k]);
    }
  }
  const near = [...gates, ...breaks, ...walls].some(([a, b]) => Math.hypot(x - a - 0.5, y - b - 0.5) < 1.5);
  if (!near || s < 0.23) return;
  for (let i = 0; i < 3; i++) {
    const t = (i - 1) * 0.32;
    const a = s > 0.5 ? x + t : x + 0.3,
      b = s > 0.5 ? y + 0.29 + 0.08 * sin(i + x) : y + t;
    w.plate(a, b, z, 0.13, mix(0x456154, 0x88987d, s), 0x969775, 4, 0.1, i * 0.38);
    w.token([a + 0.08, b + 0.04, z], 'v', 0x588844);
  }
}

export function dress(land, p, style, fallenTrees = true) {
  if (style === 'ruins') return ruins(land.world, p);
  const neighbours = directions.map(([dx, dy]) => land.at(p.x + dx, p.y + dy));
  if (style === 'meadow') meadow(land.world, p, neighbours, fallenTrees);
  if (style === 'terrace') terrace(land.world, p, neighbours);
}
