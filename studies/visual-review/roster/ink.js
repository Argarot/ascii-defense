import { poses, stance } from '../../../packages/view/src/crossing/traffic';
import { mix, atlas } from '../../../packages/view/src/crossing/glyphs';
import { atDistance, island } from './film';

export const inks = {
  scout: 0xffe942,
  guard: 0x51ddff,
  heavy: 0xff6848,
  carrier: 0xc49aff,
  hinge: 0xb1ff4d,
  courser: 0xfff9e6,
  drummer: 0xff75b3,
};
const dark = 0x0a101f;
const { floor, sin, cos, round, abs } = Math;
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

// Three sets of poses. The semicolon is a backslash in the source drawings.
// The two phases animate anatomy, wheels or moving punctuation.
const brood = {
  scout: [
    ['; /', '>o<', '/ ;'],
    ['/ ;', '<o>', '; /'],
  ],
  guard: [
    ['n   n', ' (O) ', '/ V ;'],
    ['u   u', ' (O) ', '; V /'],
  ],
  heavy: [
    ['Y   Y', ';_W_/', '(X#X)', '/| |;'],
    ['Y   Y', ';_W_/', '(X#X)', ';| |/'],
  ],
  carrier: [
    [' /A; ', '{ooo}', '(o@o)', '/v v;'],
    [' ;A/ ', '(ooo)', '{o@o}', ';v v/'],
  ],
  courser: [
    ['<; />', '  v  ', ' / ; '],
    ['     ', '>;v/<', ' / ; '],
  ],
  drummer: [
    [' ; / ', 'o(@)o', ' / ; '],
    ['o   o', ' ; / ', ' (@) ', ' / ; '],
  ],
};
const foundry = {
  scout: [
    [' -^- ', '<(o)>', ' v v '],
    ['  v  ', '=(x)=', ' / ; '],
  ],
  guard: [
    [' ___ ', '[=V=]', ' O O '],
    [' ___ ', '[=V=]', ' X X '],
  ],
  heavy: [
    [' _II_ ', '[#==#]', '[XXXX]', '=o==o='],
    [' _II_ ', '[=##=]', '[XXXX]', 'o====o'],
  ],
  carrier: [
    ['[] []', '[:::]', '[#=#]', 'o---o'],
    ['[] []', '[:::]', '[#=#]', '-o-o-'],
  ],
  courser: [
    ['  __ ', '--==>', '  ~~ '],
    [' ~__ ', '-===>', '  -- '],
  ],
  drummer: [
    [';___/', '  T  ', '[===]', ' o o '],
    [') | (', ' -+- ', '[===]', ' x x '],
  ],
};
// Oversized typographic signs built out of their smaller counterparts.
const cipher = {
  scout: [
    ['; /', ' * ', '/ ;'],
    [' | ', '-*-', ' | '],
  ],
  guard: [
    [' ( ) ', '((O))', ' ( ) '],
    ['  O  ', '((O))', '  O  '],
  ],
  heavy: [
    [' | | ', '=###=', ' | | ', '=###=', ' | | '],
    [' | | ', '-###-', ' | | ', '-###-', ' | | '],
  ],
  carrier: [
    [' { } ', '{ooo}', ' { } '],
    [' { } ', '{.o.}', ' { } '],
  ],
  courser: [
    ['; ; ', ' > >', '/ / '],
    ['; ; ', '->->', '/ / '],
  ],
  drummer: [
    [' ! ', ' ! ', '   ', ' o '],
    ['  !  ', ') ! (', '  !  ', '  o  '],
  ],
};
const art = { brood, foundry, cipher };
function sprite(mode, b, ms) {
  const beat = sin(ms * (b.sprinting ? 0.03 : 0.018) + b.id * 1.7) > 0 ? 1 : 0;
  let rows = art[mode][b.kind][b.kind === 'drummer' ? Number(b.windup > 0.42 || !!b.pulse) : beat];
  if (b.kind === 'guard') {
    if (b.shield > 0 && mode !== 'cipher')
      rows = rows.map((row, i) => (i === 1 ? '(' + row + ')' : ' ' + row + ' '));
    if (b.shield === 0)
      rows = mode === 'cipher' ? [' o '] : mode === 'foundry' ? [' -=- ', ' o o '] : [' ;o/ ', ' / ; '];
  }
  if (b.kind === 'courser') {
    if (mode === 'cipher' && !b.sprinting) rows = [' ; ', '  >', ' / '];
    if (b.dx < 0 || b.dy > 0)
      rows = rows.map((row) =>
        row
          .split('')
          .reverse()
          .map((c) => ({ '<': '>', '>': '<', ';': '/', '/': ';' })[c] ?? c)
          .join(''),
      );
  }
  return rows;
}

// Extra letters for this standalone study, using the island's own 4x5 face.
const extras = {
  n: '00655',
  u: '00557',
  V: '55552',
  W: '55775',
  Y: '55222',
  '@': '25542',
  I: '72227',
  T: '72222',
};
for (const [ch, mask] of Object.entries(extras)) atlas[ch.charCodeAt(0)] = parseInt(mask, 16);

export class Typesetter {
  cells = new Map();
  put(x, y, ch, ink, fill) {
    this.cells.set(y * 8192 + x, { x, y, ch: ch === ';' ? '\\' : ch, ink, fill });
  }
  clear() {
    this.cells.clear();
  }
  print(world) {
    for (const { x, y, ch, ink, fill } of this.cells.values()) world.put(x, y, ch, ink, fill);
  }
  key(ctx) {
    ctx.clearRect(0, 0, 156, 105);
    for (const { x, y, ch, ink, fill } of this.cells.values()) {
      const mask = atlas[ch.charCodeAt(0)];
      ctx.fillStyle = hex(fill);
      ctx.fillRect(x * 12, y * 15, 12, 15);
      ctx.fillStyle = hex(ink);
      for (let n = 0; n < 20; n++)
        if (mask & (1 << (19 - n))) ctx.fillRect(x * 12 + (n % 4) * 3, y * 15 + floor(n / 4) * 3, 3, 3);
    }
  }
}

// A Hinge has one simulated centre. Its body follows arc length along the
// actual route, so a trailing foot cannot cut across the inside of a bend.
function centipede(page, mode, b, ms, point) {
  const green = inks.hinge;
  const count = 8;
  let prev;
  for (let n = -count; n <= count; n++) {
    const t = n / count;
    const [u, v] = point(t),
      [u0, v0] = point(t - 0.08),
      [u1, v1] = point(t + 0.08);
    const dx = u1 - u0,
      dy = v1 - v0;
    const x = floor(u),
      y = floor(v);
    const head = n === count;
    const end = n === -count;
    const exposed = b.open && abs(n) <= 1;
    const walking = sin(ms * 0.024 - n * 0.9) > 0;
    const leg = mode === 'brood' ? (walking ? '/' : ';') : mode === 'foundry' ? '|' : ':';
    const norm = Math.hypot(dx, dy) || 1;
    const ink = exposed ? 0xfffcaa : mix(green, 0x388343, (n % 2 === 0 ? 0 : 0.32) + 0.12 * (1 - t));
    if (n % 2 === 0 && !end) {
      for (const side of [-1, 1]) {
        const reach = exposed ? 2 : 1;
        const nx = x + round((-dy / norm) * side * reach),
          ny = y + round((dx / norm) * side * reach);
        const tooth = mode === 'brood' && head ? 'Y' : leg;
        page.put(nx, ny, exposed ? (side < 0 ? '(' : ')') : tooth, exposed ? 0xfffaac : green, 0x193916);
      }
    }
    const link = abs(dx) > abs(dy) ? '-' : '|';
    if (prev) {
      const steps = Math.max(abs(x - prev[0]), abs(y - prev[1]));
      for (let k = 1; k < steps; k++) {
        page.put(
          round(prev[0] + ((x - prev[0]) * k) / steps),
          round(prev[1] + ((y - prev[1]) * k) / steps),
          link,
          ink,
          0x315715,
        );
      }
    }
    const char = mode === 'brood' ? 'O' : mode === 'foundry' ? '#' : n % 4 === 0 ? ':' : '=';
    page.put(
      x,
      y,
      head ? '@' : end ? '~' : exposed ? '*' : n % 2 === 0 ? char : link,
      exposed || head ? 0xfff7d1 : ink,
      exposed ? 0xff9029 : head ? 0x62a11c : n % 2 === 0 ? 0x4e7e18 : 0x203412,
    );
    prev = [x, y];
  }
}

function paint(page, mode, b, x, y, ms) {
  const rows = sprite(mode, b, ms);
  const ink = inks[b.kind];
  const fill = mix(dark, ink, 0.25);
  for (const [j, row] of rows.entries()) {
    for (let k = 0; k < row.length; k++) {
      const ch = row[k];
      if (ch === ' ') continue;
      const edge = j === rows.length - 1 && rows.length > 2;
      const accent = '@#XODCY!H>'.includes(ch);
      const core = mode !== 'cipher' && j === floor(rows.length / 2) && abs(k - floor(row.length / 2)) <= 1;
      page.put(
        x + k - floor(row.length / 2),
        y + j - floor(rows.length / 2),
        ch,
        core
          ? mix(ink, 0xffffff, 0.66)
          : edge
            ? mix(ink, dark, 0.12)
            : accent
              ? mix(ink, 0xffffff, 0.28)
              : ink,
        core ? mix(dark, ink, 0.55) : edge ? dark : fill,
      );
    }
  }
  if (b.kind === 'drummer') {
    if (b.windup > 0.7) page.put(x, y - floor(rows.length / 2) - 1, '!', 0xffffff, 0x912047);
    if (b.pulse) for (const s of [-1, 1]) page.put(x + s * 3, y, s < 0 ? '(' : ')', ink, fill);
  }
  if (b.kind === 'courser' && b.sprinting) {
    const s = b.dx < 0 || b.dy > 0 ? 1 : -1;
    page.put(x + s * 3, y, '=', ink, dark);
  }
  if (b.boosted) page.put(x, y - floor(rows.length / 2) - 1, '^', 0xff95be, dark);
  if (b.chilled) page.put(x, y + Math.ceil(rows.length / 2), '*', 0x9ae6ff, 0x0e3a61);
}

export function creatures(page, mode, w, bodies, ms) {
  page.clear();
  const active = [...poses(w, island, bodies).values()];
  for (const { body: b } of active)
    if (b.kind === 'hinge') {
      centipede(page, mode, b, ms, (t) => w.screen(stance(island, atDistance(b, t * 0.94))));
    }
  for (const { body: b, i, j } of active) if (b.kind !== 'hinge') paint(page, mode, b, i, j, ms);
  // Keep the exposed joint even when bodies overlap.
  for (const { body: b, i, j } of active) {
    if (b.kind === 'hinge') {
      if (b.open) {
        page.put(i - 1, j, '(', 0xfff9bc, 0xd05b12);
        page.put(i, j, '*', 0x592213, 0xfff9bc);
        page.put(i + 1, j, ')', 0xfff9bc, 0xd05b12);
      } else page.put(i, j, 'O', inks.hinge, 0x284513);
    }
  }
}

export function portrait(page, mode, kind, ms) {
  page.clear();
  const body = { kind, id: 3, shield: 1, dx: 1, dy: 0, sprinting: true, windup: 0.8 };
  if (kind === 'hinge')
    centipede(page, mode, body, ms, (t) => [6.5 + 5 * t, 2.8 + 0.83 * cos(t * 3.1 + ms * 0.003)]);
  else paint(page, mode, body, 6, 3, ms);
}
