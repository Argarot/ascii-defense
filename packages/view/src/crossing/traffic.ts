import type { EnemyKind, Island, Walker } from '@ascii-defense/engine';
import { mix, Sheet, strokes } from './glyphs';
import { sheetImage } from './lettering';
import { modelPortrait } from './arc/portrait';
import type { Point, World } from './projection';

const { sin, floor, min, abs } = Math;
const red = 0xff5531,
  amber = 0xffba49,
  white = 0xfff5c2,
  iron = 0x271622,
  shield = 0xff88df;
export const walkerInk = { red, amber, white, iron, shield };

export interface Pose {
  body: Walker;
  p: Point;
  i: number;
  j: number;
  u: number;
  v: number;
}

/** One offset per walker, irrespective of who else is alive this tick.
 * Alternating pairs cover single and simultaneous two-front spawns. */
export function stance(map: Island, body: Walker, spread = true): Point {
  const { x, y, dx, dy } = body;
  const port = map.ports[floor(x) + map.width * floor(y)];
  let amount = spread ? (body.kind === 'heavy' ? 0.145 : 0.205) : 0;
  if (port !== 5 && port !== 10 && map.cells[floor(x) + map.width * floor(y)] !== 'bridge') {
    const dist = Math.hypot(x - floor(x) - 0.5, y - floor(y) - 0.5);
    const f = min(1, 2 * dist);
    amount *= f * f * (3 - 2 * f);
  }
  const n = body.id - 1;
  const side = (n ^ (n >> 1)) & 1 ? amount : -amount;
  return [x - side * dy, y + side * dx, 0.048];
}

/** Resolve a tie for the centre glyph on the same frame. This assigns a
 * separate eye to each coincident body, never changes road progress. */
export function poses(w: World, map: Island, bodies: Walker[], spread = true) {
  const occupied = new Set<number>();
  const poses = new Map<number, Pose>();
  for (const body of bodies) {
    const p = stance(map, body, spread);
    const [u, v] = w.screen(p);
    let i = floor(u),
      j = floor(v);
    for (let n = 0; occupied.has(j * w.cols + i); n++) {
      const side = n % 2 === 0 ? 1 : -1;
      const r = side * (1 + floor(n / 2));
      i = floor(u) + (body.dx === 0 ? r : 0);
      j = floor(v) + (body.dy === 0 ? r : 0);
      if (n >= 8) {
        i = floor(u) + r;
        j = floor(v);
      }
    }
    occupied.add(j * w.cols + i);
    poses.set(body.id, { body, p, i, j, u, v });
  }
  return poses;
}

function foot(w: Sheet, x: number, y: number, ch: string, colour: number) {
  const u = x - 0.5,
    v = y - 0.5;
  for (let i = floor(u); i <= floor(u) + 1; i++)
    for (let j = floor(v); j <= floor(v) + 1; j++) {
      const weight = (1 - abs(i - u)) * (1 - abs(j - v));
      if (weight < 0.09 || i < 0 || j < 0 || i >= w.cols || j >= w.rows) continue;
      const bg = w.words[(j * w.cols + i) * 3 + 2];
      w.put(i, j, ch, mix(bg, colour, Math.sqrt(weight)));
    }
}

export function walk(w: Sheet, { body, u, v, i, j }: Pose, ms: number) {
  // Keep the gait attached to its own centre when neighbouring eyes are separated.
  u += i - floor(u);
  v += j - floor(v);
  const { kind } = body;
  const heavy = kind === 'heavy',
    guard = kind === 'guard';
  const r = heavy || kind === 'carrier' ? 2 : 1;
  const armour = heavy ? 0xff7440 : guard ? 0xff8257 : 0xffb131;
  const step = sin(ms * (body.sprinting ? 0.029 : 0.017) + body.id * 1.24);
  for (const sign of [-1, 1]) {
    const f = step * sign;
    foot(w, u + sign * (r + 0.76), v + 0.88 + f * 0.33, f > 0 ? '/' : '\\', armour);
    if (heavy || guard || kind === 'carrier')
      foot(w, u + sign * (r + 0.67), v - 0.86 - f * 0.31, f > 0 ? '\\' : '/', red);
  }
  if (kind === 'carrier') {
    // Two cradles of small Scout eyes preview what will spill out.
    for (const side of [-1, 1]) {
      w.put(i + 2 * side, j, side < 0 ? '{' : '}', 0xffce63, 0xaf4220);
      w.put(i + side, j - 1, 'o', white, 0xae3421);
      w.put(i + side, j, 'o', white, 0xde6026);
      w.put(i + side, j + 1, side < 0 ? '\\' : '/', amber, iron);
    }
    w.put(i, j - 1, '=', amber, iron);
  } else if (kind === 'hinge') {
    // The plates separate at a bend. Leave the bright vulnerable core exposed.
    for (const side of [-1, 1]) {
      const plate = i + side * (body.open ? 2 : 1);
      w.put(plate, j - 1, side < 0 ? '/' : '\\', white, 0x5b3340);
      w.put(plate, j, side < 0 ? '[' : ']', 0xffb185, 0x90364d);
      w.put(plate, j + 1, side < 0 ? '\\' : '/', white, 0x5b3340);
      if (body.open) w.put(i + side, j, '-', amber, iron);
    }
    w.put(i, j - 1, body.open ? '^' : '#', white, body.open ? 0xff5c29 : 0x7e3d4d);
  } else if (kind === 'courser') {
    // A low swept wing with exhaust trailing opposite actual projected motion.
    const sign = body.dx < 0 || body.dy > 0 ? -1 : 1;
    for (const side of [-1, 1]) {
      w.put(i - sign, j + side, side * sign < 0 ? '\\' : '/', white, 0xe65021);
      if (body.sprinting) w.put(i - sign * 2, j + side, '=', 0xffe555, 0xa32e1e);
    }
    w.put(i + sign, j, sign < 0 ? '<' : '>', white, 0xdd3f21);
    if (body.sprinting) w.put(i - sign * 3, j, '-', amber);
  } else if (kind === 'drummer') {
    const charge = body.windup ?? 0;
    const raised = charge > 0.35;
    for (const side of [-1, 1]) {
      w.put(i + side, j, side < 0 ? '(' : ')', 0xffdab2, 0xb32560);
      w.put(i + side, j - 1, side < 0 ? '\\' : '/', white, iron);
      w.put(i + side * 2, j - (raised ? 2 : 1), 'o', white, mix(0xb02262, 0xffac25, charge));
      if (body.pulse) w.put(i + side * 3, j, side < 0 ? '(' : ')', white, 0xe15560);
    }
    w.put(i, j - 1, charge > 0.7 ? '!' : '=', white, 0xa21a57);
    w.put(i, j + 1, '=', white, 0x851b38);
  } else {
    // Interpolate the edge brightness as the mass moves between glyphs.
    // Leave a dark outline behind the shield even on a brightly lit road.
    const ux = u - floor(u),
      vy = v - floor(v);
    const cap = mix(armour, white, 0.18 + 0.46 * (1 - vy));
    for (const side of [-1, 1]) {
      const colour = mix(armour, white, 0.69 * (side < 0 ? 1 - ux : ux));
      w.put(i + side, j, side < 0 ? '[' : ']', colour, 0xd53312);
      if (!heavy && !guard) w.put(i + side, j - 1, side < 0 ? '/' : '\\', colour, iron);
      if (heavy) {
        w.put(i + side * 2, j, '#', armour, iron);
        w.put(i + side, j - 1, '=', cap, 0x8a2d37);
        w.put(i + side, j + 1, '\u2500', red, iron);
      }
      if (body.shield > 0) {
        const ratio = body.shield / body.maxShield;
        const s = side < 0 ? (ratio < 0.4 ? '<' : '(') : ratio < 0.4 ? '>' : ')';
        w.put(i + (r + 1) * side, j, s, mix(0xe65cbe, white, 0.16 + 0.72 * ratio), 0xb70865);
        if (ratio > 0.6) w.put(i + side * r, j - 1, side < 0 ? '/' : '\\', white, 0xc32a81);
      }
    }
    w.put(i, j - 1, heavy ? '#' : guard ? '=' : strokes[floor(vy * 5)], cap, heavy ? 0x9d1535 : 0xe43e12);
    if (body.shield > 0) {
      const ratio = body.shield / body.maxShield;
      w.put(
        i,
        j - 1,
        ratio >= 0.99 ? '\u2500' : ratio > 0.5 ? 'v' : '.',
        white,
        mix(0x702349, shield, ratio * 0.76),
      );
    }
    if (heavy) w.put(i, j + 1, '=', red, iron);
  }
  if (body.boosted) w.put(i, j - 2, '^', white, 0xae2062);
  if (body.chilled) w.put(i, j + 1, '*', 0xd2fdff, 0x117ba6);
}

// Even when sprites overlap, draw every identification mark above all armour and fire.
const marks: Record<EnemyKind, string> = {
  scout: 'o',
  guard: 'O',
  heavy: 'X',
  carrier: '#',
  hinge: '=',
  courser: '>',
  drummer: '*',
};
export function eye(w: Sheet, body: Walker, i: number, j: number, flash?: number) {
  let mark = marks[body.kind];
  if (body.kind === 'hinge' && body.open) mark = '\u25c6';
  if (body.kind === 'courser' && (body.dx < 0 || body.dy > 0)) mark = '<';
  const damaged = body.hp / body.maxHp < 0.36;
  w.put(i, j, mark, iron, flash ?? (damaged ? 0xff5938 : white));
}

/** The forecast and archived comparisons use this same compact portrait. */
export function portraitBody(kind: EnemyKind): Walker {
  return {
    id: 1,
    kind,
    x: 0,
    y: 0,
    dx: 1,
    dy: 0,
    hp: 1,
    maxHp: 1,
    shield: kind === 'guard' ? 1 : 0,
    maxShield: 1,
    sprinting: kind === 'courser',
    windup: kind === 'drummer' ? 0.6 : 0,
  };
}

export function portraitSheet(kind: EnemyKind, scale: 1 | 2 = 1) {
  if (scale === 2) {
    // Reuse the battlefield model at native glyph resolution. Centre it
    // in exactly twice the compact footprint so the HUD stays put.
    const hull = modelPortrait(portraitBody(kind), true);
    const tile = new Sheet(18, 12);
    if (hull.cols > tile.cols || hull.rows > tile.rows) throw Error('Forecast hull exceeds its stamp');
    const left = Math.floor((tile.cols - hull.cols) / 2);
    const top = Math.floor((tile.rows - hull.rows) / 2);
    const stride = hull.cols * 3;
    for (let y = 0; y < hull.rows; y++) {
      tile.words.set(hull.words.subarray(y * stride, (y + 1) * stride), 3 * ((y + top) * tile.cols + left));
    }
    return tile;
  }
  const sheet = new Sheet(9, 6);
  const body = portraitBody(kind);
  walk(sheet, { body, i: 4, j: 3, u: 4.5, v: 3.5, p: [0, 0, 0] }, 0);
  eye(sheet, body, 4, 3);
  return sheet;
}

const portraits = new Map<string, ReturnType<typeof sheetImage>>();
export function enemyPortrait(kind: EnemyKind, scale: 1 | 2 = 1) {
  const key = kind + scale;
  let image = portraits.get(key);
  if (!image) {
    image = sheetImage(portraitSheet(kind, scale));
    portraits.set(key, image);
  }
  return image;
}
