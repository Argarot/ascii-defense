import { inFootprint, TICK_HZ, towerStats, TOWERS, type Branch, type TowerKind } from '@ascii-defense/engine';
import { predict, pushBack, routePoint, UNITS } from '../../../../engine/src/crossing/foes';
import { DIRECTIONS } from '../../../../engine/src/crossing/towers';
import type { Site } from './board';
import { type Weapon, weapons } from './catalogue';
import { distance, plate, type Unit } from './encounter';
import type { Recipe, Workshop } from './parts';

function priority(kind: Weapon, site: Site, e: Unit, tick: number) {
  const b = e.body;
  switch (kind) {
    case 'rattle': return -((b.x - site.x) ** 2 + (b.y - site.y) ** 2);
    case 'auger': return Number(plate(e, tick));
    case 'lens': return Number(e.turn);
    case 'watch': return Number(b.sprinting) * 2 + Number(b.boosted);
    case 'anvil': case 'lock': return b.hp + b.shield;
    case 'sieve': return -(b.hp + b.shield);
    case 'capacitance': return b.shield;
    default: return 0;
  }
}

export class Battery {
  ready: number;
  spent = false;
  salvo = 0;
  recipe?: Recipe;
  private previous = -Infinity;
  private target = -1;
  private store = 0;
  private lastRefill = 0;
  private victims = new Set<number>();
  private candidates: Unit[] = [];
  private spec;
  private branch?: Branch;
  upgraded = -1;
  readonly x: number;
  readonly y: number;
  readonly cell: number;

  constructor(readonly kind: Weapon, readonly site: Site, readonly placed: number) {
    this.spec = weapons[kind];
    this.x = site.x;
    this.y = site.y;
    this.cell = site.cell;
    this.ready = placed;
    if (kind === 'mine') this.store = 1;
  }

  specialise(branch: Branch, tick: number) {
    const kind = this.kind as TowerKind;
    if (this.branch || !TOWERS[kind]?.branches.some(b => b.id === branch)) throw new Error('Invalid branch');
    this.upgraded = tick;
    this.branch = branch;
    this.spec = { ...this.spec, ...towerStats(kind, this.cell, 1, { haste: -1, power: -1, range: -1 }, branch) };
  }

  private acquire(units: Unit[], tick: number, width: number) {
    if (this.candidates.length) this.candidates.length = 0;
    const { kind, site, spec } = this;
    let lead: Unit | undefined;
    let best = -Infinity, remaining = Infinity;
    for (const e of units) {
      if (e.body.hp <= 0) continue;
      let p: { x: number; y: number } = e.body;
      if (kind === 'mortar') {
        const at = predict(e, tick, 14);
        if (at >= (e.route.length - 1) * UNITS) continue;
        p = routePoint(e.route, at, width);
      }
      const dx = p.x - site.x, dy = p.y - site.y;
      if (spec.shape === 'gun') {
        const d = dx * dx + dy * dy;
        if (d > spec.range ** 2 + 1e-9 || d < spec.minRange ** 2 - 1e-9) continue;
      } else if (!inFootprint(spec.shape, dx, dy, spec.range, spec.minRange, site.facing, spec.radius)) continue;
      if (kind === 'toll' && this.victims.has(e.body.id)) continue;
      if (kind === 'pendulum' && (p.y >= site.y) !== (Math.floor((tick - this.placed) / 20) % 2 === 0)) continue;
      this.candidates.push(e);
      const score = (this.branch === 'warhead' ? e.body.hp + e.body.shield :
        kind === 'spool' && e.body.id === this.target ? 1 : priority(kind, site, e, tick))
        - (tick < e.veiled ? 10000 : 0);
      const left = (e.route.length - 1) * UNITS - e.progress;
      if (score > best || (score === best && left < remaining)) {
        best = score;
        remaining = left;
        lead = e;
      }
    }
    return lead;
  }

  private arc(workshop: Workshop, tick: number, lead: Unit, damage: number) {
    const hops = [lead];
    const relay = this.branch === 'relay', surge = this.branch === 'surge';
    const hit = (e: Unit) => {
      workshop.hit(this, e, tick, damage, 2);
      if (relay) e.chillUntil = Math.max(e.chillUntil, tick + 6);
    };
    hit(lead);
    for (let i = 1; i < (relay ? 5 : surge ? 2 : 3); i++) {
      let best: Unit | undefined;
      let range = relay ? 9 : 4;
      for (const e of workshop.units) {
        if (e.body.hp <= 0 || hops.includes(e)) continue;
        const gap = distance(e, hops[i - 1]) - range;
        if (gap < -1e-9 || (!best && gap <= 1e-9)) {
          best = e;
          range += gap;
        }
      }
      if (!best) break;
      damage *= surge ? 0.5 : 0.7;
      hit(best);
      hops.push(best);
    }
  }

  private flight(workshop: Workshop, tick: number, lead: Unit, damage: number) {
    // Capture the assembly at launch. Each shot has its own casing.
    const { x, y, cell, salvo, recipe } = this;
    const shot = { kind: this.kind, x, y, cell, salvo, recipe, spent: false };
    const shell = this.kind === 'mortar';
    const radius = shell ? this.spec.radius! : this.branch === 'warhead' ? 0 : this.branch === 'cluster' ? 1.75 : 1;
    const axis = DIRECTIONS[this.site.facing];
    let cx = shell ? x + 3 * axis.dx : lead.body.x;
    let cy = shell ? y + 3 * axis.dy : lead.body.y;
    const track = (at: number) => {
      if (!shell && lead.body.hp > 0 && workshop.units.includes(lead)) {
        cx = lead.body.x;
        cy = lead.body.y;
      }
      if (at < tick + 9) { workshop.defer(at + 1, track); return; }
      for (const e of workshop.units) {
        const gap = (e.body.x - cx) ** 2 + (e.body.y - cy) ** 2;
        if ((!shell && e === lead) || (radius && gap <= radius ** 2 + 1e-9))
          workshop.hit(shot, e, at, shell || e === lead ? damage : damage / 2);
      }
    };
    workshop.defer(tick + (shell ? 14 : 1), track);
  }

  fire(workshop: Workshop, tick: number, width: number) {
    if (tick + 1e-9 < this.ready) return;
    const lead = this.acquire(workshop.units, tick, width);
    if (!lead) return;
    const { kind, candidates } = this;
    const { rate, damage } = this.spec;
    const recharge = TICK_HZ / rate;
    const gap = tick - this.previous;
    this.previous = tick;
    this.ready = kind === 'pendulum'
      ? this.placed + (Math.floor((tick - this.placed) / 20) + 1) * 20
      : (tick - this.ready < 1 ? this.ready : tick) + recharge;
    this.salvo++;
    this.spent = false;
    const hit = (e: Unit, power = damage, shield = 1, bore = false) => workshop.hit(this, e, tick, power, shield, bore);
    switch (kind) {
      case 'gun': {
        hit(lead, damage, this.branch === 'shatter' ? 3 : 1);
        if (this.branch === 'pierce') {
          const group = candidates.filter(e => e !== lead && distance(lead, e) <= 1 + 1e-9)
            .sort((a, b) => distance(a, lead) - distance(b, lead));
          for (const e of group.slice(0, 2)) hit(e, damage / 2);
        }
        break;
      }
      case 'cannon': hit(lead, gap >= 30 ? damage * 2 : damage); break;
      case 'mortar': case 'missile': this.flight(workshop, tick, lead, damage); break;
      case 'tesla': this.arc(workshop, tick, lead, damage); break;
      case 'frost':
        for (const e of candidates) {
          hit(e);
          if (this.branch === 'deep') e.deepUntil = tick + 20;
          else e.chillUntil = Math.max(e.chillUntil, tick + 14);
        }
        break;
      case 'laser': case 'pump': {
        const beam = (e: Unit) => {
          hit(e, this.branch === 'focus' && e === lead ? 3 * damage : damage);
          if (kind === 'pump') pushBack(e, tick, width);
        };
        beam(lead);
        for (const e of candidates) if (e !== lead) beam(e);
        break;
      }
      case 'press':
        hit(lead);
        if (lead.pinned <= tick) lead.pinned = tick + 6;
        break;
      case 'mine': {
        const refill = Math.floor((tick - this.placed) / recharge);
        this.store = Math.min(3, this.store + refill - this.lastRefill) - 1;
        this.lastRefill = refill;
        this.ready = Math.max(tick + 2, this.store ? 0 : this.placed + (refill + 1) * recharge);
        hit(lead);
        break;
      }
      case 'crawler': {
        let ammo = 4;
        for (const e of workshop.units) if (e.body.hp > 0 && e.route === lead.route &&
          e.progress <= lead.progress && e.progress >= lead.progress - 4 * UNITS) {
          hit(e);
          if (!--ammo) break;
        }
        break;
      }
      case 'spool':
        this.store = lead.body.id === this.target ? Math.min(3, this.store + 1) : 0;
        this.target = lead.body.id;
        hit(lead, damage + this.store * 4);
        break;
      case 'repeater': case 'sieve': {
        let victim: Unit | undefined = lead;
        for (let i = 0; i < (kind === 'sieve' ? 4 : 3) && victim; i++) {
          hit(victim);
          if (victim.body.hp <= 0) victim = candidates.find(a => a.body.hp > 0);
          else if (kind === 'sieve') break;
        }
        break;
      }
      case 'buckshot': {
        const group = candidates.slice(0, 5);
        for (let i = 0; i < 5; i++) hit(group[i % group.length]);
        break;
      }
      case 'hook':
        hit(lead);
        if (!lead.hooked && lead.body.hp > 0 && tick >= lead.bracedUntil) {
          lead.progress = Math.max(0, lead.progress - UNITS);
          Object.assign(lead.body, routePoint(lead.route, lead.progress, width));
          lead.hooked = true;
        }
        break;
      case 'auger': hit(lead, damage, 1, true); lead.exposed = tick + 32; break;
      case 'watch': hit(lead, damage * (lead.body.sprinting || lead.body.boosted ? 2 : 1)); break;
      case 'rattle':
        this.store = gap > recharge ? 1 : this.store + 1;
        if (this.store >= 6) this.ready += 14;
        hit(lead);
        break;
      case 'anvil': hit(lead, damage + Math.min(64, lead.body.hp / 5)); break;
      case 'iris': hit(lead, damage + 4 * Math.floor(Math.hypot(this.x - lead.body.x, this.y - lead.body.y))); break;
      case 'shears': {
        hit(lead);
        let tail = lead;
        for (const e of candidates) if (e.progress < tail.progress) tail = e;
        if (tail !== lead) hit(tail);
        break;
      }
      case 'siren':
        for (const e of candidates) { hit(e); e.boostUntil = 0; }
        break;
      case 'furnace':
        for (const e of candidates) {
          hit(e, e.hot > tick ? damage * 2 : damage);
          e.hot = tick + 24;
        }
        break;
      case 'gavel':
        this.ready -= Math.min(4, candidates.length) * 9;
        for (const e of candidates) hit(e);
        break;
      case 'capacitance': {
        const before = lead.body.shield;
        hit(lead, before ? damage : damage + this.store, 3);
        this.store = before ? Math.min(60, this.store + before - lead.body.shield) : 0;
        break;
      }
      case 'pike': {
        const { dx, dy } = DIRECTIONS[this.site.facing];
        hit(lead, lead.body.dx * dx + lead.body.dy * dy < 0 ? damage * 2 : damage);
        break;
      }
      case 'lock': hit(lead); lead.marked = tick + 20; break;
      case 'lens':
        for (const e of candidates) if (Math.abs(e.body.x - lead.body.x) <= 0.4 ||
          Math.abs(e.body.y - lead.body.y) <= 0.4) hit(e);
        break;
      case 'echo': {
        const { x, y } = lead.body;
        hit(lead);
        workshop.defer(tick + 20, at => {
          const victim = workshop.units.find(e => e.body.hp > 0 && (e.body.x - x) ** 2 + (e.body.y - y) ** 2 <= 0.36);
          if (victim) workshop.hit({ ...this, recipe: undefined }, victim, at, damage);
        });
        break;
      }
      case 'pendulum': for (const e of candidates) hit(e); break;
      case 'toll': hit(lead); this.victims.add(lead.body.id); break;
    }
  }
}
