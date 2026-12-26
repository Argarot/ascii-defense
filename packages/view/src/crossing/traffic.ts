import type { EnemyKind, Island, Projectile, Shot, Walker } from '@ascii-defense/engine';
import { discharge, flight } from './ordnance';
import { mix, Sheet, strokes } from './glyphs';
import { sheetImage } from './lettering';
import type { Point, World } from './projection';

const { sin, floor, round, min, max, abs } = Math;
const red = 0xff5531,
  amber = 0xffba49,
  white = 0xfff5c2,
  iron = 0x271622,
  shield = 0xff88df;

interface Pose {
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

function walk(w: Sheet, { body, u, v, i, j }: Pose, ms: number) {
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
function eye(w: Sheet, body: Walker, i: number, j: number, flash?: number) {
  let mark = marks[body.kind];
  if (body.kind === 'hinge' && body.open) mark = '\u25c6';
  if (body.kind === 'courser' && (body.dx < 0 || body.dy > 0)) mark = '<';
  const damaged = body.hp / body.maxHp < 0.36;
  w.put(i, j, mark, iron, flash ?? (damaged ? 0xff5938 : white));
}

/** A single resting pose on transparent paper, shared with the live road. */
export function portraitSheet(kind: EnemyKind) {
  const sheet = new Sheet(9, 6);
  const body: Walker = {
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
  walk(sheet, { body, i: 4, j: 3, u: 4.5, v: 3.5, p: [0, 0, 0] }, 0);
  eye(sheet, body, 4, 3);
  return sheet;
}

const portraits = new Map<EnemyKind, ReturnType<typeof sheetImage>>();
export function enemyPortrait(kind: EnemyKind) {
  let image = portraits.get(kind);
  if (!image) {
    image = sheetImage(portraitSheet(kind));
    portraits.set(kind, image);
  }
  return image;
}

function impact(
  w: World,
  shot: Shot,
  target: Pose | undefined,
  end: Point,
  tip: Point | undefined,
  tick: number,
  still: boolean,
) {
  const age = max(0, tick - shot.tick);
  const colour = shot.hit === 'shield' || shot.hit === 'break' ? shield : amber;
  const [u, v] = w.screen(end);
  const i = target?.i ?? floor(u),
    j = target?.j ?? floor(v);
  if (tip && (!shot.kind || shot.kind === 'gun') && age < 2) {
    w.line(tip, end, mix(0xfff7b2, colour, 0.4 * age));
    w.token(tip, '*', white, 0xd9681e);
  }
  if (shot.hit === 'break' || shot.hit === 'kill') {
    const burst = still ? 2 : 2 + round(age * 0.51);
    const light = mix(colour, 0x7e4852, min(1, age * 0.18));
    for (const dx of [-1, 1])
      for (const dy of [-1, 1]) {
        w.put(i + dx * burst, j + dy * round(burst * 0.55), dx === dy ? '\\' : '/', light);
      }
  }
  if (shot.hit === 'kill' && age <= 3) w.put(i, j, age < 2 ? '*' : 'x', white, age < 2 ? red : iron);
}

/** Aimed hits and bodies share one projection. Remember the last pose
 * of a killed walker just long enough to draw the impact at that pose. */
export class Traffic {
  private ends = new Map<number, Point>();
  private launches = new Map<number, Point>();
  private lastTick = -1;
  draw(
    w: World,
    map: Island,
    bodies: Walker[],
    shots: Shot[],
    tips: Map<number, Point>,
    ms: number,
    tick: number,
    still: boolean,
    projectiles: Projectile[] = [],
  ) {
    if (tick < this.lastTick) {
      this.ends.clear();
      this.launches.clear();
    }
    this.lastTick = tick;
    const now = poses(w, map, bodies);
    const next = new Map<number, Point>();
    const flashing = new Map<number, number>();
    // Recoil, a sale or a replacement cannot pull a round off its original trajectory.
    const launches = new Map<number, Point>();
    for (const shot of projectiles) {
      const origin: Point = this.launches.get(shot.id) ??
        tips.get(shot.cell) ?? [(shot.cell % map.width) + 0.5, floor(shot.cell / map.width) + 0.5, 0.7];
      launches.set(shot.id, origin);
      flight(w, shot, origin, tick, still);
    }
    for (const shot of shots) {
      const target = now.get(shot.target);
      const end = target?.p ?? this.ends.get(shot.target) ?? [shot.x, shot.y, 0.048];
      next.set(shot.target, end);
      let tip = shot.from === undefined ? tips.get(shot.cell) : next.get(shot.from);
      // Keep a fading beam aligned to the shot if its emitter turns or is sold.
      if (shot.kind === 'laser' && shot.endX !== undefined) {
        tip = this.launches.get(shot.id) ?? tip;
        if (tip) launches.set(shot.id, tip);
      }
      if (tip) discharge(w, shot, tip, end, max(0, tick - shot.tick), still);
      impact(w, shot, target, end, tip, tick, still);
      if (tick - shot.tick < 2) flashing.set(shot.target, shot.hit === 'shield' ? shield : white);
    }
    for (const pose of now.values()) {
      next.set(pose.body.id, pose.p);
      walk(w, pose, ms);
    }
    for (const { body, i, j } of now.values()) {
      const flash = flashing.get(body.id);
      eye(w, body, i, j, flash);
    }
    this.ends = next;
    this.launches = launches;
  }
}
