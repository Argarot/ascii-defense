import { SELL_REFUND, TICK_HZ } from '../sim/sim';
import { pickTarget, type TargetCandidate } from '../sim/targeting';
import { advanceEnemies, impact, offspring, predict, pushBack, recover, routePoint, spawn, UNITS, type Enemy } from './foes';
import { delta } from './precision';
import { ENEMY, populationFor, WAVES, WAVE_TICKS } from './waves';
import type { BattleAction, Facing, Frame, Gun, Island, Phase, Population, Projectile, Relic, Shot, Walker } from './types';
import {
  CANNON_MULTIPLIER, CANNON_RECHARGE_SECONDS, DIRECTIONS, inFootprint, RELICS, TOWERS, towerStats,
} from './towers';

export { RELIC_BONUS } from './towers';
export const MAX_HP = 20;
export const START_SCRAP = 180;
export const WAVE_INCOME = 20;
export const GUN_COST = TOWERS.gun.cost;
export const BRANCH_COST = 40;
export const BASE_RANGE = TOWERS.gun.range;
const SHOT_LIFETIME = 6;
const MORTAR_FLIGHT = 14;

/** Preserve the small Gunner preview used by older callers. */
export function gunStats(cell: number, width: number, positions: Record<Relic, number>) {
  const { range, damage, rate, relics } = towerStats('gun', cell, width, positions);
  return { range, damage, rate, relics };
}

interface Flight {
  gun: Gun;
  damage: number;
  shot: Projectile;
  tracking?: Walker;
}

interface Tower {
  gun: Gun;
  readyAt: number;
  chargeAt?: number;
}

function validFacing(value: number): value is Facing {
  return Number.isInteger(value) && value >= 0 && value < DIRECTIONS.length;
}

function distanceSq(a: Walker, x: number, y: number): number {
  const dx = a.x - x;
  const dy = a.y - y;
  return dx * dx + dy * dy;
}

/** Each instance owns a fresh run. The island and attack schedule are
 * immutable inputs, so retry can reuse both without carrying any upgrades. */
export class Battle {
  /** In-memory test log. Commands at the same completed tick retain input order. */
  readonly inputs: { tick: number; action: BattleAction }[] = [];
  private phase: Phase = 'planning';
  private tick = 0;
  private hp = MAX_HP;
  private scrap = START_SCRAP;
  private kills = 0;
  private wave = 0;
  private launchedAt = 0;
  private cursor = 0;
  private nextId = 1;
  private nextShot = 1;
  private enemies: Enemy[] = [];
  private shots: Shot[] = [];
  private flights: Flight[] = [];
  private readonly towers = new Map<number, Tower>();
  private readonly foundations = new Set<number>();
  private readonly relics: Record<Relic, number> = { haste: -1, power: -1, range: -1 };

  private readonly waves;

  constructor(private readonly island: Island, readonly population: Population = populationFor(island.seed)) {
    this.waves = WAVES[population];
  }

  private get foundationCost(): number {
    return 20 + this.foundations.size * 10;
  }

  /** Failed commands never spend Scrap or vacate the old relic site. */
  command(action: BattleAction): string | null {
    const message = this.apply(action);
    if (message === null) this.inputs.push({ tick: this.tick, action: { ...action } });
    return message;
  }

  private apply(action: BattleAction): string | null {
    if (this.phase === 'won' || this.phase === 'lost') return 'Battle finished';
    if (action.type === 'resume') {
      if (this.phase !== 'paused') return 'Battle is not paused';
      this.phase = 'running';
      return null;
    }
    if (this.phase === 'paused') return 'Resume to make changes';
    if (action.type === 'pause') {
      if (this.phase !== 'running') return 'Launch the first wave to begin';
      this.phase = 'paused';
      return null;
    }
    if (action.type === 'start') {
      if (this.phase !== 'planning') return 'Waves already in progress';
      this.phase = 'running';
      this.launch();
      return null;
    }
    if (!('cell' in action)) return 'Unknown action';
    const { cell } = action;
    if (action.type === 'relic') {
      if (!RELICS.includes(action.relic)) return 'Unknown relic';
      if (cell === -1) return this.moveRelic(action.relic, cell);
    }
    if (!Number.isInteger(cell) || cell < 0 || cell >= this.island.cells.length) return 'Outside island';
    const tower = this.towers.get(cell);
    const terrain = this.island.cells[cell];
    if (action.type === 'rotate') {
      if (!tower || tower.gun.facing === undefined) return 'Select a directional tower';
      if (!validFacing(action.facing)) return 'Invalid direction';
      tower.gun.facing = action.facing;
      tower.gun.angle = action.facing * Math.PI / 2;
      return null;
    }
    if (action.type === 'sell') {
      if (!tower) return 'Select a tower';
      this.scrap += tower.gun.refund;
      this.towers.delete(cell);
      return null;
    }
    if (action.type === 'specialise') {
      if (!tower) return 'Select a tower';
      if (tower.gun.branch) return 'Specialisation already chosen';
      const spec = TOWERS[tower.gun.kind];
      if (!spec.branches.some(b => b.id === action.branch)) return 'Unknown specialisation';
      if (this.scrap < BRANCH_COST) return 'Not enough Scrap';
      this.scrap -= BRANCH_COST;
      tower.gun.branch = action.branch;
      tower.gun.refund = Math.round((spec.cost + BRANCH_COST) * SELL_REFUND);
      this.refresh(tower.gun);
      return null;
    }

    if (tower || Object.values(this.relics).includes(cell)) return 'Site occupied';
    if (action.type === 'foundation') {
      if (terrain !== 'rough' || this.foundations.has(cell)) return 'Choose vacant rough ground';
      if (this.scrap < this.foundationCost) return 'Not enough Scrap';
      this.scrap -= this.foundationCost;
      this.foundations.add(cell);
      return null;
    }
    if (terrain !== 'ready' && !this.foundations.has(cell)) {
      return terrain === 'rough' ? 'Build a foundation first' : 'Choose open ground';
    }
    if (action.type === 'relic') return this.moveRelic(action.relic, cell);
    if (action.type !== 'build') return 'Unknown action';
    const kind = action.kind === undefined ? 'gun' : action.kind;
    if (typeof kind !== 'string' || !Object.hasOwn(TOWERS, kind)) return 'Unknown tower';
    if (action.facing !== undefined && !validFacing(action.facing)) return 'Invalid direction';
    const facing = TOWERS[kind].directional ? action.facing ?? 0 : undefined;
    const cost = TOWERS[kind].cost;
    if (this.scrap < cost) return 'Not enough Scrap';
    this.scrap -= cost;
    const gun: Gun = {
      kind, cell, kills: 0, branch: null, refund: Math.round(cost * SELL_REFUND),
      ...(facing === undefined ? { angle: Math.PI } : { facing, angle: facing * Math.PI / 2 }),
      ...towerStats(kind, cell, this.island.width, this.relics),
    };
    this.towers.set(cell, { gun, readyAt: this.tick });
    return null;
  }

  private refresh(gun: Gun) {
    Object.assign(gun, towerStats(gun.kind, gun.cell, this.island.width, this.relics, gun.branch));
  }

  private moveRelic(relic: Relic, cell: number): null {
    this.relics[relic] = cell;
    for (const { gun } of this.towers.values()) this.refresh(gun);
    return null;
  }

  private launch(): void {
    this.wave++;
    this.launchedAt = this.tick;
    this.cursor = 0;
    if (this.wave > 1) this.scrap += WAVE_INCOME;
    this.spawnDue();
  }

  private spawnDue(): void {
    const { arrivals } = this.waves[this.wave - 1];
    while (this.cursor < arrivals.length && arrivals[this.cursor].at <= this.tick - this.launchedAt) {
      const { kind, lane } = arrivals[this.cursor++];
      this.enemies.push(spawn(kind, this.nextId++, this.island.routes[lane], this.island.width, this.tick));
    }
  }

  protected applyDamage(gun: Gun, enemy: Enemy, damage: number): Shot['hit'] {
    const strength = gun.branch === 'shatter' ? 3 : gun.kind === 'tesla' ? 2 : 1;
    return impact(enemy, this.tick, damage, strength);
  }

  protected applyControl(gun: Gun, enemy: Enemy): void {
    if (gun.kind === 'pump') pushBack(enemy, this.tick, this.island.width);
    if (gun.kind === 'frost' || gun.branch === 'relay') {
      enemy.body.chilled = true;
      if (gun.branch === 'deep') enemy.deepUntil = this.tick + 20;
      else enemy.chillUntil = Math.max(enemy.chillUntil, this.tick + (gun.branch === 'relay' ? 6 : 14));
    }
  }

  private hit(gun: Gun, enemy: Enemy, damage: number): Shot {
    const { body } = enemy;
    const hit = this.applyDamage(gun, enemy, damage);
    if (hit === 'kill') {
      this.kills++;
      gun.kills++;
      this.scrap += ENEMY[body.kind].bounty;
    }
    const shot: Shot = {
      kind: gun.kind, id: this.nextShot++, tick: this.tick, cell: gun.cell, target: body.id, x: body.x, y: body.y,
      hit,
    };
    this.shots.push(shot);
    // Capture contact before a jet moves the target. Subsequent weapons
    // see its new position and any resulting change to Hinge armour.
    if (hit !== 'kill') this.applyControl(gun, enemy);
    return shot;
  }

  private launchProjectile(gun: Gun, target: Enemy, kind: Projectile['kind']): void {
    const shell = kind === 'mortar';
    const duration = shell ? MORTAR_FLIGHT : 9;
    const radius = shell ? gun.radius! : gun.branch === 'cluster' ? 1.75 : gun.branch === 'warhead' ? 0 : 1;
    let { x, y } = target.body;
    if (shell) {
      const axis = DIRECTIONS[gun.facing!];
      x = gun.cell % this.island.width + 0.5 + gun.range * axis.dx;
      y = Math.floor(gun.cell / this.island.width) + 0.5 + gun.range * axis.dy;
    }
    // Capture payload at launch. Moving a relic cannot change it in the
    // air. A sale cannot transfer credit to a new gun in the same spot.
    // A Walker keeps its last pose when removed. All missiles see the
    // same final movement, even if an earlier hit in this volley kills it.
    this.flights.push({ gun, damage: gun.damage, tracking: shell ? undefined : target.body, shot: {
      id: this.nextShot++, kind, tick: this.tick, duration, cell: gun.cell, target: target.body.id, x, y, radius,
    } });
  }

  private advanceShots(): void {
    this.flights = this.flights.filter(flight => {
      const { shot, gun, damage, tracking } = flight;
      const age = this.tick - shot.tick;
      if (age > shot.duration) return age < shot.duration + SHOT_LIFETIME;
      if (age === shot.duration) {
        if (tracking) {
          shot.x = tracking.x;
          shot.y = tracking.y;
          flight.tracking = undefined;
        }
        for (const enemy of this.enemies) {
          if (enemy.body.hp <= 0) continue;
          if (enemy.body === tracking) this.hit(gun, enemy, damage);
          else if (shot.radius && delta(distanceSq(enemy.body, shot.x, shot.y), shot.radius ** 2) <= 0)
            this.hit(gun, enemy, shot.kind === 'missile' ? damage / 2 : damage);
        }
      }
      return true;
    });
  }

  private arc(gun: Gun, lead: Enemy): void {
    const relay = gun.branch === 'relay';
    const surge = gun.branch === 'surge';
    const count = relay ? 5 : surge ? 2 : 3;
    const hops = new Set<Enemy>([lead]);
    let previous = lead;
    let damage = gun.damage;
    this.hit(gun, lead, damage);
    // Subsequent hops may go beyond the tower's own acquisition radius.
    while (hops.size < count) {
      let best: Enemy | undefined;
      let closest = (relay ? 3 : 2) ** 2;
      for (const e of this.enemies) {
        if (hops.has(e) || e.body.hp <= 0) continue;
        const d = distanceSq(e.body, previous.body.x, previous.body.y);
        const gap = delta(d, closest);
        if (gap < 0 || (!best && gap === 0)) {
          best = e;
          closest = d;
        }
      }
      if (!best) return;
      hops.add(best);
      damage *= surge ? 0.5 : 0.7;
      this.hit(gun, best, damage).from = previous.body.id;
      previous = best;
    }
  }

  private charged(tower: Tower): boolean {
    return this.tick >= (tower.chargeAt ?? 0);
  }

  private fire(tower: Tower): void {
    if (delta(tower.readyAt, this.tick) > 0) return;
    const { gun } = tower;
    const x = gun.cell % this.island.width + 0.5;
    const y = Math.floor(gun.cell / this.island.width) + 0.5;
    const candidates: TargetCandidate[] = [];
    for (const [slot, enemy] of this.enemies.entries()) {
      if (enemy.body.hp <= 0) continue;
      let point: { x: number; y: number } = enemy.body;
      if (gun.kind === 'mortar') {
        // Fire only for an expected crossing. A later slow or speed pulse
        // can still make the shell miss its fixed impact point.
        const progress = predict(enemy, this.tick, MORTAR_FLIGHT);
        if (progress >= (enemy.route.length - 1) * UNITS) continue;
        point = routePoint(enemy.route, progress, this.island.width);
      }
      if (!inFootprint(gun.kind, point.x - x, point.y - y, gun.range, gun.minRange, gun.facing, gun.radius)) continue;
      candidates.push({
        slot, distSq: distanceSq(enemy.body, x, y), hp: enemy.body.hp + enemy.body.shield,
        // Stay in integer units so equal distances on different arms tie.
        flowDist: (enemy.route.length - 1) * UNITS - enemy.progress,
      });
    }
    // Warhead spends its one payload on the toughest body, breaking ties
    // by remaining path and finally stable arrival order.
    if (gun.branch === 'warhead') candidates.sort((a, b) => delta(b.hp, a.hp) || a.flowDist - b.flowDist);
    const target = gun.branch === 'warhead' ? candidates[0]?.slot ?? -1 : pickTarget(candidates, 'first');
    if (target < 0) return;
    const lead = this.enemies[target];
    if (gun.facing === undefined) gun.angle = Math.atan2(lead.body.y - y, lead.body.x - x);
    // Carry fractional ticks between shots, but never bank idle time.
    const previous = delta(this.tick - tower.readyAt, 1) < 0 ? tower.readyAt : this.tick;
    tower.readyAt = previous + TICK_HZ / gun.rate;
    if (gun.kind === 'mortar' || gun.kind === 'missile') {
      this.launchProjectile(gun, lead, gun.kind);
      return;
    }
    if (gun.kind === 'tesla') return this.arc(gun, lead);
    if (gun.kind === 'cannon') {
      const charged = this.charged(tower);
      this.hit(gun, lead, gun.damage * (charged ? CANNON_MULTIPLIER : 1)).charged = charged;
      // A fixed gap since the shot keeps relic moves independent of charge.
      tower.chargeAt = this.tick + CANNON_RECHARGE_SECONDS * TICK_HZ;
      return;
    }
    if (gun.kind === 'frost') {
      for (const { slot } of candidates) {
        const victim = this.enemies[slot];
        const pulse = this.hit(gun, victim, gun.damage);
        if (slot === target) pulse.radius = gun.range;
      }
      return;
    }
    if (gun.kind === 'laser' || gun.kind === 'pump') {
      const { dx, dy } = DIRECTIONS[gun.facing!];
      const first = this.hit(gun, lead, gun.damage * (gun.branch === 'focus' ? 3 : 1));
      first.endX = x + gun.range * dx;
      first.endY = y + gun.range * dy;
      if (gun.kind === 'pump') first.radius = gun.range;
      for (const { slot } of candidates) {
        if (slot !== target) this.hit(gun, this.enemies[slot], gun.damage);
      }
      return;
    }
    this.hit(gun, lead, gun.damage);
    if (gun.branch !== 'pierce') return;

    // Only distinct neighbours of the impact take the follow-through.
    // Overlap alone never turns an ordinary single shot into a blast.
    const nearby = candidates.filter(({ slot }) => slot !== target);
    for (const c of nearby) c.distSq = distanceSq(this.enemies[c.slot].body, lead.body.x, lead.body.y);
    nearby.sort((a, b) => delta(a.distSq, b.distSq) || a.slot - b.slot);
    for (const c of nearby.slice(0, 2)) {
      if (delta(c.distSq, 1) <= 0) this.hit(gun, this.enemies[c.slot], gun.damage / 2);
    }
  }

  /** One 20 Hz tick, irrespective of wall time or drawing speed. */
  step(): void {
    if (this.phase !== 'running') return;
    this.tick++;
    this.shots = this.shots.filter((shot) => this.tick - shot.tick < SHOT_LIFETIME);
    this.hp = Math.max(0, this.hp - advanceEnemies(this.enemies, this.tick, this.island.width));
    if (this.hp === 0) {
      this.phase = 'lost';
      return;
    }
    if (this.wave < this.waves.length && this.tick - this.launchedAt >= WAVE_TICKS) this.launch();
    else this.spawnDue();
    this.advanceShots();
    for (const tower of this.towers.values()) this.fire(tower);
    // The entire volley resolves before a killed Carrier releases Scouts.
    // Children enter the next tick alive and count toward the win check.
    const children: Enemy[] = [];
    this.enemies = this.enemies.filter(enemy => {
      if (enemy.body.hp > 0) return true;
      children.push(...offspring(enemy, this.island.width, this.tick, () => this.nextId++));
      return false;
    });
    this.enemies.push(...children);
    recover(this.enemies, this.tick);
    if (this.wave === this.waves.length && this.cursor === this.waves[this.wave - 1].arrivals.length && !this.enemies.length) {
      this.phase = 'won';
    }
  }

  snapshot(): Frame {
    const next = this.waves[this.wave];
    const queued = this.wave > 0 ? this.waves[this.wave - 1].arrivals.length - this.cursor : 0;
    return {
      tick: this.tick, phase: this.phase, wave: this.wave, waves: this.waves.length,
      population: this.population, upcoming: next?.forecast ?? '',
      nextIn: next && this.wave > 0 ? WAVE_TICKS - (this.tick - this.launchedAt) : 0,
      hp: this.hp, maxHp: MAX_HP, scrap: this.scrap, kills: this.kills, remaining: this.enemies.length + queued,
      foundations: [...this.foundations], foundationCost: this.foundationCost, relics: { ...this.relics },
      guns: [...this.towers.values()].map(tower => ({
        ...tower.gun, relics: [...tower.gun.relics],
        ...(tower.gun.kind === 'cannon' ? { charged: this.charged(tower) } : {}),
      })),
      enemies: this.enemies.map(({ body }) => ({ ...body })),
      // Sample after all pushes, but keep impact positions fixed.
      projectiles: this.flights.map(({ shot, tracking }) =>
        tracking ? { ...shot, x: tracking.x, y: tracking.y } : { ...shot }),
      shots: this.shots.map((shot) => ({ ...shot })),
    };
  }
}
