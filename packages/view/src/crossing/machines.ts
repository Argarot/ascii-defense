import type { Gun, Relic } from '@ascii-defense/engine';
import { mix } from './glyphs';
import type { Site } from './landscape';
import { depth, ring, type World, type Point, type Paint } from './projection';

const { sin, cos, floor, exp, min } = Math;
const gunmetal: Paint = [0x456375, 0x2e495d, 0x11283d, 0x9ec6d0, 0x5c869d];
const iron: Paint = [0x264258, 0x1a354a, 0x0a1928, 0x789baa, 0x365779];
const casing: Paint = [0x50768c, 0x325270, 0x152d48, 0xbdedf1, 0x759aa0];
const ink = 0x071621;
const white = 0xecffff;
const gold = 0xffcb74;
export const relicInk: Record<Relic, number> = { haste: 0x52ffe8, power: 0xffad4f, range: 0xdca0ff };

/** A stone plinth remains after a sale. Its bronze edge is still visible
 * below a turret or relic and distinguishes it from an empty ready site. */
export function foundation(w: World, { x, y, z }: Site) {
  w.plate(x, y, z, 0.46, 0x173342, gold);
  w.plate(x, y, z, 0.35, 0x335567, 0x7796a4);
  if (w.density >= 3) {
    // Inset expansion joints, cross-braces and four pairs of brass anchors.
    for (const side of [-1, 1]) {
      w.line([x - 0.31, y + side * 0.18, z], [x + 0.31, y + side * 0.18, z], 0x142d3c);
      w.line([x + side * 0.19, y - 0.31, z], [x + side * 0.19, y + 0.31, z], 0x70969e);
      for (const end of [-1, 1]) {
        w.token([x + side * 0.27, y + end * 0.36, z], '=', gold);
        w.token([x + side * 0.36, y + end * 0.27, z], '=', gold);
      }
    }
  }
  w.token([x, y, z], '+', white);
  for (const dx of [-0.36, 0.36]) for (const dy of [-0.36, 0.36]) w.token([x + dx, y + dy, z], 'o', 0xffdb8a);
}

export function gunner(w: World, { x, y, z }: Site, gun: Gun, age: number, boosted: boolean): Point {
  const { angle, branch } = gun;
  const c = cos(angle),
    s = sin(angle);
  const shatter = branch === 'shatter';
  const accent = shatter ? 0xffab48 : branch === 'pierce' ? 0x7ef5ff : 0x92cfd7;
  const kick = 0.125 * exp(-age * 0.68);
  const h = z + (branch ? 0.2 : 0.15);
  w.plate(x + 0.04, y + 0.03, z, 0.39, 0x0f2532, undefined, 8, 0.34);
  w.prism(x, y, z, 0.35, h - z, iron, 4, 0, 0.3);
  for (const side of [-1, 1]) {
    w.prism(x + 0.32 * side, y + 0.11, z, 0.068, h - z + 0.02, gunmetal, 4, 0, 0.054, 0.14);
    w.token([x + 0.11 * side, y + 0.31, z + 0.062], 'o', boosted ? white : gold, ink);
  }
  w.plate(x, y, h + 0.01, 0.295, 0x162e45, accent, 8);
  const length = (shatter ? 0.58 : branch ? 0.85 : 0.63) - kick;
  const axis = h + 0.195;
  const end: Point = [x + length * c, y + length * s, axis];
  const hot = mix(0xd6f4fb, 0xffc752, exp(-age * 0.6));
  const barrels = () => {
    for (const side of shatter ? [-0.112, 0.112] : [0]) {
      const bx = x - side * s,
        by = y + side * c;
      const tip: Point = [bx + length * c, by + length * s, axis];
      w.line([bx, by, axis - 0.082], [tip[0], tip[1], axis - 0.082], 0x132538);
      w.line([bx + 0.12 * c, by + 0.12 * s, axis], tip, hot);
      if (branch === 'pierce') {
        for (const d of [0.31, 0.42, 0.53]) w.token([bx + d * c, by + d * s, axis], '+', accent, 0x127189);
      }
      w.token(tip, 'O', hot, ink);
    }
  };
  if (depth(c, s) < 0) barrels();
  w.prism(x, y, h + 0.02, 0.242, 0.248, casing, 8, angle, 0.2);
  // The sight and rear counterweight move with the firing axis.
  w.line([x - 0.21 * c, y - 0.21 * s, h + 0.27], [x + 0.08 * c, y + 0.08 * s, h + 0.27], 0x769aa7);
  w.token([x - 0.15 * c, y - 0.15 * s, h + 0.29], shatter ? '#' : branch ? '>' : '+', accent, ink);
  w.token([x, y, h + 0.28], 'o', white, ink);
  if (depth(c, s) >= 0) barrels();
  if (age < 1.35) w.token(end, '*', white, 0xffb744);
  return end;
}

export function wire(w: World, a: Site, b: Site, key: Relic, t: number, inspect = false) {
  // Keep the contact outside both plinths. A small travelling pulse
  // indicates which way the bonus flows.
  const point = (p: number): Point => [
    a.x + (b.x - a.x) * p,
    a.y + (b.y - a.y) * p,
    a.z + (b.z - a.z) * p + 0.044,
  ];
  const colour = relicInk[key];
  const start = point(inspect ? 0.26 : 0.17),
    end = point(inspect ? 0.72 : 0.89);
  w.line([start[0], start[1], start[2] - 0.085], [end[0], end[1], end[2] - 0.085], 0x0b1926);
  w.line(start, end, colour);
  if (inspect) {
    w.token(start, 'o', colour, ink);
    w.token(end, '+', white, mix(ink, colour, 0.37));
  }
  w.token(point(0.3 + 0.4 * ((t * 0.00095 + a.id * 0.36) % 1)), 'o', white, mix(ink, colour, 0.35));
}

export function relic(w: World, { x, y, z, id }: Site, key: Relic, t: number) {
  const colour = relicInk[key],
    phase = t * 0.003 + id;
  w.prism(x, y, z, 0.286, 0.105, iron, 8, 0, 0.234);
  w.plate(x, y, z + 0.11, 0.224, ink, colour, 8);
  const h = z + 0.4 + 0.027 * sin(phase);
  const glow = mix(colour, white, 0.34 + 0.24 * sin(phase));
  if (key === 'haste') {
    for (const dy of [-0.06, 0.06]) w.line([x, y + dy, z + 0.11], [x, y + dy, h + 0.22], colour);
    for (const angle of [phase * 0.55, phase * 0.55 + Math.PI / 2]) {
      const dx = 0.31 * cos(angle),
        dy = 0.31 * sin(angle);
      w.line([x - dx, y - dy, h], [x + dx, y + dy, h], colour);
      w.token([x + dx, y + dy, h], '+', glow, ink);
    }
    w.token([x, y, h + 0.23], '^', white);
  } else if (key === 'power') {
    const bottom: Point = [x, y, z + 0.13],
      top: Point = [x, y, h + 0.33];
    const belt = ring(x, y, h, 0.205, 4, phase * 0.4);
    for (let k = 0; k < 4; k++) {
      const a = belt[k],
        b = belt[(k + 1) % 4];
      w.poly([a, b, bottom], 0xa74319);
      w.poly([a, b, top], k % 2 ? 0xf88b26 : 0xcb561f);
    }
    for (const a of belt) {
      w.line(a, top, glow);
      w.line(a, bottom, colour);
    }
    w.trace(belt, gold);
    w.token([x, y, h], '*', white);
  } else {
    w.line([x, y, z + 0.11], [x, y, h + 0.05], colour);
    const arc = ring(x, y, h, 0.29, 12);
    w.trace(arc, colour);
    w.trace(ring(x, y, h + 0.11, 0.195, 8), glow);
    w.token([x, y, h + 0.24], 'O', white, 0x633a99);
    w.token([x + 0.32 * cos(phase), y + 0.32 * sin(phase), h], '*', white);
  }
}

// Follow the forecast's amber and blue approaches. The letters are sewn
// into the still part of the cloth, clear of the moving fly.
const pennants = [
  {
    cloth: 0xff983a, hem: 0xe65f2d, fold: 0xf5822f, field: 0xffc56d, dye: 0x35190d,
    deck: 0x693827, plank: 0x853f2a, seam: 0xc6793f, rim: 0xffb45a,
    letters: [
      [' xx ', 'x  x', 'xxxx', 'x  x', 'x  x'],
      ['  xx  ', ' xxxx ', 'xx  xx', 'xx  xx', 'xxxxxx', 'xxxxxx', 'xx  xx', 'xx  xx', 'xx  xx'],
      ['   xxx   ', '  xxxxx  ', '  xx xx  ', ' xx   xx ', ' xx   xx ', ' xx   xx ',
        'xxxxxxxxx', 'xxxxxxxxx', 'xx     xx', 'xx     xx', 'xx     xx', 'xx     xx'],
    ],
  },
  {
    cloth: 0x57ceec, hem: 0x1785ae, fold: 0x3ab3d8, field: 0x9cefff, dye: 0x08273d,
    deck: 0x183e58, plank: 0x235775, seam: 0x3486a0, rim: 0x85eaff,
    letters: [
      ['xxx ', 'x  x', 'xxx ', 'x  x', 'xxx '],
      ['xxxxx ', 'xxxxxx', 'xx  xx', 'xx  xx', 'xxxxx ', 'xx  xx', 'xx  xx', 'xxxxxx', 'xxxxx '],
      ['xxxxxxx  ', 'xxxxxxxx ', 'xx    xxx', 'xx     xx', 'xx    xx ', 'xxxxxxx  ',
        'xxxxxxxx ', 'xx    xxx', 'xx     xx', 'xx    xxx', 'xxxxxxxx ', 'xxxxxxx  '],
    ],
  },
];

export function entry(w: World, { x, y, z }: Site, index: number, t: number, density = 1) {
  const [a, b] = w.screen([x, y, z]);
  const i = floor(a),
    j = floor(b);
  const wave = Math.round(0.55 * sin(t * 0.005 + index));
  const flag = pennants[index];
  w.plate(x, y, z, 0.417, flag.plank, flag.rim);
  if (density >= 2) {
    // A bolted loading bay with a raised collar on the flagstaff.
    w.plate(x, y, z, 0.378, flag.deck, flag.seam);
    for (let row = -density; row <= density; row++) {
      const b = y + row * 0.3 / density;
      w.line([x - 0.34, b, z], [x + 0.34, b, z], flag.plank);
      for (const dx of [-0.334, 0.334]) w.token([x + dx, b, z], 'o', flag.rim, flag.dye);
    }
    w.prism(x - 0.09, y + 0.04, z, 0.1, 0.115, iron, 8);
    w.token([x - 0.09, y + 0.04, z + 0.11], 'O', gold, ink);
  }
  for (const d of [-1, 1]) {
    w.put(i + 3 * d * density, j, d > 0 ? '<' : '>', flag.field, ink);
    w.put(i + 4 * d * density, j, d > 0 ? '<' : '>', flag.rim);
  }
  // Like the projected plate, keep the flag the same world size when
  // the glyph pitch halves. The finer sheet also smooths the fork.
  const top = j - 10 * density;
  const pole = i - density - 1;
  for (let h = top; h < j; h++) w.put(pole, h, '\u2502', 0xffe4a1, 0x623318);
  w.put(pole, top - 1, 'o', white, 0xa95d29);
  if (density >= 3) {
    w.put(pole, top - 2, '◆', gold, 0x743524);
    for (let r = top; r < j; r++) {
      w.put(pole - 1, r, r % 4 ? '│' : '=', 0xc07b41, 0x542d1b);
      if (r === top + 1 || r === top + 15 || r === j - 3) w.put(pole, r, 'O', gold, ink);
    }
  }
  for (let u = 0; u < 8 * density; u++) {
    const notch = Math.max(0, u - 4 * density);
    const start = top + (density >= 3
      ? Math.round(1.8 * sin(t * 0.004 + index - 0.37 * u) * (u / 24))
      : notch ? wave * density : 0);
    const size = 6 * density - notch;
    for (let k = 0; k < size; k++) {
      const fold = density >= 3 && u > 11 && sin(0.41 * u - 0.09 * k - t * 0.004 + index);
      const bg = fold && fold > 0.15 ? flag.fold : flag.cloth;
      const ch = k === 0 ? '─' : fold && fold > 0.91 ? '/' : density >= 3 && k === size - 2 ? '╍' : ' ';
      w.put(i + u - density, start + k, ch, flag.field, k === size - 1 ? flag.hem : bg);
    }
  }
  // Use one glyph background per dot so the two flags can also be read
  // when the entire island is fitted into a small viewport.
  const letter = flag.letters[density - 1];
  const first = top + floor((6 * density - letter.length) / 2);
  for (const [r, row] of letter.entries())
    for (let col = 0; col < row.length; col++) {
      const edge = first === top && r === 0;
      w.put(i + col, first + r, edge ? '⎺' : ' ', flag.field, row[col] === 'x' ? flag.dye : flag.field);
    }
}

export function core(w: World, { x, y, z }: Site, health: number, ms: number, density = 1) {
  const steelBlue: Paint = [0x446cab, 0x244c81, 0x132b50, 0xaee7ff, 0x547baf];
  const phase = ms * 0.003;
  const glow = mix(health < 0.3 ? 0xff6343 : 0x4cf1ff, white, 0.23 + 0.22 * sin(phase));
  w.prism(x, y, z, 0.47, 0.186, iron, 4, 0, 0.43);
  w.prism(x, y, z + 0.18, 0.436, 0.34, steelBlue, 8, 0, 0.4);
  if (density >= 3) {
    // Cut the radiator fins off below the rim before painting the lid.
    for (let n = 0; n < 28; n++) {
      const a = n * Math.PI / 14;
      const u = x + 0.427 * cos(a), v = y + 0.427 * sin(a);
      if (depth(u - x, v - y) <= 0) continue;
      w.line([u, v, z + 0.24], [u, v, z + 0.44], n % 4 ? 0x142c51 : 0x66dbff, '┃');
      w.token([u, v, z + 0.47], n % 4 ? '·' : 'o', n % 4 ? 0x90bddd : gold, ink);
    }
  }
  w.prism(x, y, z + 0.51, 0.438, 0.1, gunmetal, 8);
  w.plate(x, y, z + 0.62, 0.345, 0x102f50, glow, 8);
  if (density >= 3) {
    w.plate(x, y, z + 0.63, 0.216, 0x0a2034, 0x22538c, 12);
    w.trace(ring(x, y, z + 0.635, 0.145, 12), glow);
    w.trace(ring(x, y, z + 0.62, 0.263, 12), 0x3174aa);
    for (let k = 0; k < 16; k++) {
      const angle = (k * Math.PI) / 8 + 0.16 * sin(phase);
      w.token([x + 0.302 * cos(angle), y + 0.302 * sin(angle), z + 0.627],
        k % 4 ? '·' : '◆', k % 4 ? 0x6cb9ec : glow);
    }
  }
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    const u = x + 0.39 * cos(a),
      v = y + 0.39 * sin(a);
    if (depth(u - x, v - y) > 0) {
      w.line([u, v, z + 0.23], [u, v, z + 0.46], glow);
      w.token([u, v, z + 0.2], 'o', 0x72c8f4, ink);
    }
  }
  for (const dy of [-0.32, 0.32]) {
    const u = x + 0.32,
      v = y + dy;
    w.prism(u, v, z + 0.17, 0.12, 0.59, steelBlue, 4, 0, 0.09);
    if (density >= 3) {
      for (const dz of [0.22, 0.61]) {
        w.prism(u, v, z + dz, 0.126, 0.052, iron);
        w.token([u, v + 0.129, z + dz + 0.022], 'o', gold, ink);
      }
      w.line([u, v + 0.12, z + 0.29], [u, v + 0.12, z + 0.58], glow, '┃');
      w.prism(u, v, z + 0.73, 0.115, 0.064, gunmetal, 4, 0, 0.08);
      w.plate(u, v, z + 0.8, 0.066, 0x0b3964, glow, 6);
    }
    w.token([u, v, z + 0.806], '+', glow, 0x1c72bb);
  }
  // The spinning crystal has a lit upper half and a shaded lower half.
  const h = z + 0.95 + 0.035 * sin(phase);
  const belt = ring(x, y, h, 0.185, 4, phase * 0.38);
  const tip: Point = [x, y, h + 0.32],
    base: Point = [x, y, h - 0.29];
  for (let i = 0; i < 4; i++) {
    const a = belt[i],
      b = belt[(i + 1) % 4];
    if (depth(a[0] - x + b[0] - x, a[1] - y + b[1] - y) < 0) continue;
    w.poly([a, b, base], 0x0865a4);
    w.poly([a, b, tip], i % 2 ? 0x139fd9 : 0x45daff);
    if (density >= 3) {
      // Inner refracted edge on each front-facing facet of the crystal.
      const mid: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, h];
      w.line(mid, tip, 0x9aefff);
      w.line(mid, base, 0x117dc4);
      w.token(mid, '◇', glow);
    }
    w.line(a, base, 0x51bef3);
    w.line(b, tip, glow);
  }
  w.trace(belt, glow);
  w.token([x, y, h], '*', white);
  w.token(tip, '+', glow);
  // The tower's luminous health segments extinguish as the Core falls.
  const [u, v] = w.screen([x, y + 0.4, z + 0.22]);
  const start = floor(u) - floor(2.5 * density);
  for (let i = 0; i < 5 * density; i++) {
    const on = floor(i / density) < min(5, health * 5);
    const bar = i % density === density - 1 ? '╸' : '━';
    w.put(start + i, floor(v), on ? bar : '·', on ? glow : 0x6382a0, ink);
  }
}
