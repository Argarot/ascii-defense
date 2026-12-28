import { TICK_HZ } from '@ascii-defense/engine';
import { impact, predict, routePoint, UNITS, type Enemy } from '../../../../engine/src/crossing/foes';
import { covers, type Weapon } from './positions';

const left = (e: Enemy) => (e.route.length - 1) * UNITS - e.progress;
const gap = (a: Enemy, b: Enemy) => (a.body.x - b.body.x) ** 2 + (a.body.y - b.body.y) ** 2;
const heavy = (e: Enemy) => e.body.kind === 'heavy' || e.body.kind === 'carrier';
interface Shell { weapon: Weapon; land: number }
interface Drone { road: number[]; limit: number; progress: number; ammo: number; board: boolean; weapon: Weapon; next: number }

// One instance per trial. No writes to engine definitions or map geometry.
export class Volley {
  private shells: Shell[] = [];
  private drones: Drone[] = [];
  private marked = new WeakSet<Enemy>();
  private held = new WeakMap<Enemy, number>();
  private braced = new WeakMap<Enemy, number>();
  private streak = new WeakMap<Weapon, { target: number; bonus: number }>();

  constructor(readonly width: number, readonly enemies: Enemy[], readonly ammo = 3) {}

  private hit(e: Enemy, tick: number, damage: number, strength = 1, direct = false) {
    const armourOpen = direct && this.marked.delete(e);
    const previous = e.body.open;
    if (armourOpen) e.body.open = true;
    impact(e, tick, damage, strength);
    if (armourOpen) e.body.open = previous;
  }

  beforeMove(tick: number) {
    // Suppress movement only. The engine still updates pulses and status.
    for (const e of this.enemies) {
      if ((this.held.get(e) ?? 0) >= tick) e.progress -= predict(e, tick - 1, 1) - e.progress;
    }
  }

  private push(e: Enemy, tick: number) {
    if (heavy(e) || tick < (this.braced.get(e) ?? 0)) return;
    e.progress = Math.max(0, e.progress - UNITS / 2);
    Object.assign(e.body, routePoint(e.route, e.progress, this.width));
    this.braced.set(e, tick + TICK_HZ);
  }

  land(tick: number) {
    if (this.shells.length) this.shells = this.shells.filter(({ weapon, land }) => {
      if (tick < land) return true;
      for (const e of this.enemies) {
        if (e.body.hp > 0 && covers(weapon.site, 'mortar', e.body.x, e.body.y)) this.hit(e, tick, weapon.damage);
      }
      return false;
    });
    if (this.drones.length) this.drones = this.drones.filter(d => {
      d.progress -= UNITS / 10;
      if (d.progress < d.limit) return false;
      if (tick >= d.next) {
        const target = this.enemies.find(e => e.body.hp > 0 &&
          Math.abs(progressOn(d.road, e) - d.progress) <= UNITS);
        if (target) {
          const spent = d.board && heavy(target) ? d.ammo : 1;
          this.hit(target, tick, spent * d.weapon.damage, 1, true);
          d.next = tick + 5;
          d.ammo -= spent;
        }
      }
      return d.ammo > 0;
    });
  }

  private arc(lead: Enemy, gun: Weapon, tick: number) {
    const loop = gun.active && gun.order === 'loop';
    let previous = lead;
    this.hit(lead, tick, gun.damage, 2);
    for (let hop = 1; hop <= 2; hop++) {
      let nearest: Enemy | undefined;
      let distance = loop ? 1.5 ** 2 : 4;
      for (const e of this.enemies) {
        if (e === lead || e === previous || e.body.hp <= 0) continue;
        const d = gap(e, previous);
        if (d < distance - 1e-9 || (!nearest && d <= distance + 1e-9)) {
          nearest = e;
          distance = d;
        }
      }
      if (!nearest) return;
      this.hit(nearest, tick, gun.damage * 0.7 ** hop, 2);
      previous = nearest;
    }
    if (loop && lead.body.hp > 0 && gap(previous, lead) <= 2.25) this.hit(lead, tick, gun.damage, 2);
  }

  fire(gun: Weapon, tick: number) {
    if (gun.ready - tick > 1e-8) return;
    const { site, kind, damage } = gun;
    const mode = gun.active ? gun.order : kind;
    if (mode === 'mine') {
      if (tick >= gun.loadAt && gun.stock < 3) {
        gun.stock++;
        gun.loadAt = tick + gun.interval;
      }
      if (!gun.stock) return;
    }
    let lead: Enemy | undefined;
    for (const e of this.enemies) {
      if (e.body.hp <= 0) continue;
      const point = e.body;
      if (kind === 'patrol') {
        const exit = gun.road.indexOf(site.anchor);
        if (exit < 0 || progressOn(gun.road, e) > exit * UNITS) continue;
      } else if (kind === 'mortar' && mode !== 'mine') {
        const progress = predict(e, tick, 14);
        if (progress >= (e.route.length - 1) * UNITS) continue;
        const p = routePoint(e.route, progress, this.width);
        if (!covers(site, kind, p.x, p.y)) continue;
      } else if (!covers(site, kind, point.x, point.y)) continue;
      if (!lead || (mode === 'siege' && e.body.hp !== lead.body.hp ? e.body.hp > lead.body.hp : left(e) < left(lead))) lead = e;
    }
    if (!lead) return;

    const cycle = tick - gun.ready < 1 - 1e-9 ? gun.ready : tick;
    const continuous = tick - gun.last <= gun.interval + 1;
    gun.last = tick;
    gun.ready = cycle + gun.interval;
    gun.shots++;
    switch (kind) {
      case 'gun': {
        let bonus = 0;
        if (mode === 'rivet') {
          const previous = this.streak.get(gun);
          if (continuous && previous?.target === lead.body.id) bonus = Math.min(1.5, previous.bonus + 0.5);
          this.streak.set(gun, { target: lead.body.id, bonus });
        }
        this.hit(lead, tick, damage * (1 + bonus), 1, true);
        if (mode === 'rotary' && continuous) gun.ready = cycle + gun.interval * 0.6;
        break;
      }
      case 'cannon':
        this.hit(lead, tick, damage * (mode === 'siege' ? 3.2 : continuous ? 1 : 2), 1, true);
        if (mode === 'siege') gun.ready = cycle + 2.2 * gun.interval;
        break;
      case 'press':
        this.hit(lead, tick, damage);
        if (lead.body.hp > 0) {
          if (!this.held.has(lead)) this.held.set(lead, tick + 8);
          if (mode === 'crimp') this.marked.add(lead);
        }
        break;
      case 'mortar':
        if (mode === 'mine') {
          if (gun.stock === 3) gun.loadAt = tick + gun.interval;
          gun.stock--;
          for (const e of this.enemies) {
            if (e.body.hp > 0 && covers(site, kind, e.body.x, e.body.y)) this.hit(e, tick, damage);
          }
          gun.ready = tick + 1;
        } else this.shells.push({ weapon: gun, land: tick + 14 });
        break;
      case 'patrol':
        this.drones.push({ road: gun.road, progress: gun.road.indexOf(site.anchor) * UNITS,
          limit: Math.max(0, gun.road.indexOf(site.anchor) - 12) * UNITS,
          ammo: this.ammo, board: mode === 'board', next: tick, weapon: gun });
        break;
      case 'tesla':
        this.arc(lead, gun, tick);
        break;
      case 'laser':
      case 'pump':
        for (const e of this.enemies) {
          if (e.body.hp <= 0 || !covers(site, kind, e.body.x, e.body.y)) continue;
          if (mode === 'focus' && e !== lead) continue;
          this.hit(e, tick, mode === 'focus' && e === lead ? damage * 3 : damage);
          if (kind === 'pump') {
            if (mode === 'chill') e.chillUntil = Math.max(e.chillUntil, tick + 25);
            else this.push(e, tick);
          }
        }
        break;
    }
  }
}

// Road identity ceases to distinguish bodies once the approaches join.
export function progressOn(road: number[], e: Enemy) {
  if (e.route === road) return e.progress;
  const shift = road.length - e.route.length;
  const index = Math.floor(e.progress / UNITS);
  return e.route[index] === road[index + shift] ? e.progress + shift * UNITS : Infinity;
}
