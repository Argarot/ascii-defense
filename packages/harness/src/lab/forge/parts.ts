import { UNITS } from '../../../../engine/src/crossing/foes';
import { distance, neighbours, plate, strike, type Unit } from './encounter';

// Ordered assembly. The casing opens on a visible pre-impact condition.
// Half that hit is diverted to the filling. Rare opportunities carry more charge.
export const casings = {
  contact: [1, 'Any contact'],
  ram: [2, 'Against closed armour'],
  static: [2, 'Against a shield'],
  fresh: [1.8, 'Undamaged hull and intact shield'],
  final: [2, 'Below half hull'],
  elbow: [1.7, 'At a bend'],
  straight: [1.3, 'On a straight'],
  traffic: [1.6, 'Two or more nearby allies'],
  duel: [1.7, 'No nearby allies'],
  chase: [2.5, 'Sprinting or under a speed boost'],
  ice: [2, 'Slowed by chill'],
  handoff: [1.8, 'Last direct hit came from another tower'],
  grip: [2, 'Last direct hit came from this tower'],
  spark: [1.8, 'First hit after a second without damage'],
  double: [1.5, 'Hit again within half a second'],
  near: [2, 'Within two cells of the weapon'],
  far: [1.6, 'At least three cells from the weapon'],
  outbound: [1.8, 'Moving away from the weapon'],
  inbound: [1.8, 'Approaching the weapon'],
  triad: [2.7, 'Every third volley'],
  tollgate: [2, 'First half of the route'],
  reserve: [1.7, 'Last six cells of the route'],
  freight: [1.6, 'At least 70 maximum hull'],
  glass: [1.6, 'At most 40 maximum hull'],
} as const;

export const fillings = {
  gas: 'Cloud lingers on the road for four armour-bypassing ticks.',
  slag: 'A hot pool burns twice. Scorched victims take more heat.',
  fleck: 'Broken casing showers neighbours. More fragments off closed plate.',
  wake: 'A pressure wave rolls back along the incoming file.',
  wedge: 'Fragments fly forward down the victim’s heading.',
  ring: 'Skip the centre. A ring of metal hits the surrounding ranks.',
  skip: 'Lodge a time charge. Burst at the victim’s new position.',
  dust: 'A dusty patch exposes armour for the next two seconds.',
  pitch: 'Tar clings to passing treads and makes the next direct hit bite.',
  acid: 'Etch a hole and punch through the exposed hull.',
  drain: 'Burn through shields. An exposed shield battery discharges into nearby units.',
  stitch: 'Sew a mark into the hull. The next direct hit consumes it.',
  hookwire: 'Pin a mobile target once, then tear the wire.',
  surge: 'Harvest excess motion. Stop a charge and convert speed into damage.',
  fuse: 'Strike the lead body. Fuel from each kill bursts into the next rank.',
  cork: 'Block recovery. Repeatedly punch through the same plate.',
  echo: 'A second blow lands where the victim used to be.',
  embers: 'A burning victim lights the next cluster on death.',
  bore: 'Drill the same hull. Larger targets supply more pressure.',
  scissor: 'Shear across the road into a neighbouring file.',
  sap: 'Leave a small mine just upstream for one pursuer.',
  shear: 'Force an exposed hinge or damaged joint apart.',
  pulse: 'Fire on three nearby contacts, sharing one charge.',
  beacon: 'Mark nearby allies of the target for later direct fire.',
} as const;

export type Casing = keyof typeof casings;
export type Filling = keyof typeof fillings;
export interface Recipe { casing: Casing; filling: Filling }
export const cases = Object.keys(casings) as Casing[];
export const loads = Object.keys(fillings) as Filling[];
export const recipes = cases.flatMap(casing => loads.map(filling => ({ casing, filling })));

export interface Source {
  kind?: string;
  cell: number;
  x: number;
  y: number;
  salvo: number;
  recipe?: Recipe;
  spent: boolean;
}

export function opens(casing: Casing, s: Source, e: Unit, units: Unit[], tick: number) {
  const b = e.body;
  switch (casing) {
    case 'contact': return true;
    case 'ram': return plate(e, tick);
    case 'static': return b.shield > 0;
    case 'fresh': return b.hp === b.maxHp && b.shield >= b.maxShield;
    case 'final': return b.hp < b.maxHp / 2;
    case 'elbow': return e.turn;
    case 'straight': return !e.turn;
    case 'traffic': return neighbours(e, units) >= 2;
    case 'duel': return neighbours(e, units) === 0;
    case 'chase': return !!b.sprinting || e.boostUntil > tick;
    case 'ice': return Math.max(e.chillUntil, e.deepUntil) > tick;
    case 'handoff': return e.lastDirect >= 0 && e.lastDirect !== s.cell;
    case 'grip': return e.lastDirect === s.cell;
    case 'spark': return tick - e.lastHit >= 20;
    case 'double': return e.lastDirect >= 0 && tick - e.lastHit <= 10;
    case 'near': return (b.x - s.x) ** 2 + (b.y - s.y) ** 2 <= 4;
    case 'far': return (b.x - s.x) ** 2 + (b.y - s.y) ** 2 >= 9;
    case 'outbound': return (b.x - s.x) * b.dx + (b.y - s.y) * b.dy > 0;
    case 'inbound': return (b.x - s.x) * b.dx + (b.y - s.y) * b.dy < 0;
    case 'triad': return s.salvo % 3 === 0;
    case 'tollgate': return e.progress * 2 < (e.route.length - 1) * UNITS;
    case 'reserve': return e.progress >= (e.route.length - 7) * UNITS;
    case 'freight': return b.maxHp >= 70;
    case 'glass': return b.maxHp <= 40;
  }
}

export interface Physics {
  perContact?: boolean;
  bonus?: boolean;
  power?: number;
  noSpread?: boolean;
  crossFamily?: boolean;
}

interface Timer {
  at: number;
  act: (tick: number) => void;
}

// Only fresh kills extend a cascade. The indirect channel never reopens
// casings and the same victim cannot take a second lethal blow.
export class Workshop {
  activations = 0;
  cascades = 0;
  longest = 0;
  private timers: Timer[] = [];
  private previous = new Map<number, string>();
  constructor(readonly units: Unit[], readonly rules: Physics) {}

  defer(at: number, act: Timer['act']) { this.timers.push({ at, act }); }

  land(tick: number) {
    let kept = 0;
    for (const timer of this.timers) {
      if (timer.at === tick) timer.act(tick);
      else this.timers[kept++] = timer;
    }
    this.timers.length = kept;
  }

  hit(s: Source, e: Unit, tick: number, damage: number, shield = 1, bore = false) {
    if (e.body.hp <= 0) return;
    const part = s.recipe;
    let sameFamily = false;
    if (this.rules.crossFamily && s.kind) {
      sameFamily = this.previous.get(e.body.id) === s.kind;
      this.previous.set(e.body.id, s.kind);
    }
    if (!part || (s.spent && !this.rules.perContact) || (sameFamily && part.casing === 'handoff') ||
      !opens(part.casing, s, e, this.units, tick)) {
      strike(e, this.units, tick, damage, s.cell, shield, bore);
      return;
    }
    const charged = e.body.shield > 0;
    const rushing = e.body.sprinting || tick < e.boostUntil;
    const charge = damage * 0.5 * casings[part.casing][0] * (this.rules.power ?? 1);
    strike(e, this.units, tick, this.rules.bonus ? damage : damage / 2, s.cell, shield, bore);
    this.activations++;
    s.spent = true;
    this.release(part.filling, e, tick, charge, charged, !!rushing);
  }

  private release(filling: Filling, e: Unit, tick: number, q: number, charged: boolean, rushing: boolean) {
    const { units } = this;
    const { x, y, dx, dy } = e.body;
    const hurt = (a: Unit, multiplier: number, at = tick, bore = false) =>
      strike(a, units, at, q * multiplier, -1, 1, bore);
    const patch = (r: number, action: (a: Unit) => void) => {
      for (const a of units) if (a.body.hp > 0 && (a.body.x - x) ** 2 + (a.body.y - y) ** 2 <= r * r) action(a);
    };
    switch (filling) {
      case 'gas':
        for (let k = 0; k < 4; k++) this.defer(tick + k * 8 + 1, at => patch(1.25, a => hurt(a, 0.36, at, true)));
        break;
      case 'slag':
        for (const delay of [1, 11]) this.defer(tick + delay, at => patch(1, a => {
          hurt(a, a.hot > at ? 1 : 0.64, at);
          a.hot = at + 24;
        }));
        break;
      case 'fleck': {
        const fragments = plate(e, tick) ? 1.4 : 0.65;
        patch(1.6, a => hurt(a, a === e ? 0.6 : fragments));
        break;
      }
      case 'wake':
        for (const a of units) if (a.route === e.route && a.progress <= e.progress &&
          e.progress - a.progress <= 3 * UNITS) hurt(a, 0.8);
        break;
      case 'wedge':
        patch(2, a => { if ((a.body.x - x) * dx + (a.body.y - y) * dy >= 0) hurt(a, 0.9); });
        break;
      case 'ring':
        patch(2.1, a => { if (distance(e, a) >= 0.36) hurt(a, 1.1); });
        break;
      case 'skip':
        this.defer(tick + 15, at => {
          for (const a of units) if (distance(e, a) <= 1.5) hurt(a, 1.2, at);
        });
        break;
      case 'dust':
        for (const delay of [1, 11, 21]) this.defer(tick + delay, at => patch(1.1, a => {
          a.exposed = Math.max(a.exposed, at + 40);
          hurt(a, 0.38, at);
        }));
        break;
      case 'pitch':
        for (const delay of [1, 11]) this.defer(tick + delay, at => patch(1.1, a => {
          a.chillUntil = Math.max(a.chillUntil, at + 12);
          a.marked = at + 20;
          hurt(a, 0.28, at);
        }));
        break;
      case 'acid': e.exposed = tick + 48; hurt(e, 1.5); break;
      case 'drain':
        strike(e, units, tick, q, -1, 4);
        if (charged) patch(1.5, a => hurt(a, 1));
        break;
      case 'stitch': e.marked = tick + 60; hurt(e, 1); break;
      case 'hookwire':
        if (tick >= e.bracedUntil && e.body.kind !== 'heavy' && e.body.kind !== 'carrier') {
          e.pinned = tick + 9;
          e.bracedUntil = tick + 30;
        }
        hurt(e, 1.15);
        break;
      case 'surge': e.boostUntil = 0; hurt(e, rushing ? 3 : 1.15); break;
      case 'fuse': case 'embers': {
        hurt(e, 1.4);
        if (e.body.hp > 0 || this.rules.noSpread) break;
        const stack = [e];
        for (const origin of stack) {
          for (const a of units) {
            if (a.body.hp <= 0 || distance(origin, a) > (filling === 'fuse' ? 1.5 : 3)) continue;
            hurt(a, filling === 'fuse' ? 0.95 : a.hot > tick ? 1.5 : 0.55);
            a.hot = tick + 40;
            if (a.body.hp <= 0) stack.push(a);
          }
        }
        this.cascades += stack.length - 1;
        this.longest = Math.max(this.longest, stack.length);
        break;
      }
      case 'cork':
        for (const delay of [1, 13, 25]) this.defer(tick + delay, at => {
          if (units.includes(e)) hurt(e, 0.66, at, true);
        });
        break;
      case 'echo': this.defer(tick + 18, at => patch(1.25, a => hurt(a, 1.6, at))); break;
      case 'bore': hurt(e, 1 + Math.min(1.5, e.body.maxHp / 180), tick, true); break;
      case 'scissor':
        patch(2.5, a => { if (Math.abs((a.body.x - x) * dx + (a.body.y - y) * dy) <= 0.6) hurt(a, 1.35); });
        break;
      case 'sap': {
        const cell = e.progress - UNITS;
        const check = (at: number) => {
          const victim = units.find(a => a.body.hp > 0 && a.route === e.route && Math.abs(a.progress - cell) < UNITS / 2);
          if (victim) hurt(victim, 2, at);
          else if (at < tick + 38) this.defer(at + 2, check);
        };
        this.defer(tick + 2, check);
        break;
      }
      case 'shear': hurt(e, e.body.open || e.body.hp < e.body.maxHp / 2 ? 2 : 1); break;
      case 'pulse': {
        const group = units.filter(a => a.body.hp > 0 && distance(a, e) <= 4).slice(0, 3);
        for (const a of group) hurt(a, 2.4 / group.length);
        break;
      }
      case 'beacon': patch(2, a => { a.marked = tick + 24; hurt(a, 0.48); }); break;
    }
  }
}
