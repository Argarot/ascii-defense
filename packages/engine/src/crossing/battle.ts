import { SELL_REFUND, TICK_HZ } from '../sim/sim';
import { SHIELD_REGEN_DELAY, SHIELD_REGEN_TICKS } from '../sim/traits';
import { pickTarget, type TargetCandidate } from '../sim/targeting';
import { ENEMY, WAVES, WAVE_TICKS } from './waves';
import type { BattleAction, Frame, Gun, Island, Phase, Projectile, Relic, Shot, Walker } from './types';

import { RELICS, TOWERS, towerStats } from './towers';

export { RELIC_BONUS } from './towers';
export const MAX_HP = 20;
export const START_SCRAP = 180;
export const WAVE_INCOME = 20;
export const GUN_COST = TOWERS.gun.cost;
export const BRANCH_COST = 40;
export const BASE_RANGE = TOWERS.gun.range;
const SHOT_LIFETIME = 6;

/** Preserve the small Gunner preview used by older callers. */
export function gunStats(cell: number, width: number, positions: Record<Relic, number>) {
  const { range, damage, rate, relics } = towerStats('gun', cell, width, positions);
  return { range, damage, rate, relics };
}

interface Flight {
  gun: Gun;
  damage: number;
  shot: Projectile;
}

interface Tower {
  gun: Gun;
  readyAt: number;
}

interface Enemy {
  body: Walker;
  route: number[];
  progress: number;
  lastHit: number;
  deepUntil: number;
  chillUntil: number;
}

// Speeds are hundredths of a cell per tick. Split each hundredth into
// five for exact 40% and 60% slows. Cold never multiplies with itself.
const UNITS = 500;
function predict(enemy: Enemy, tick: number, ticks: number): number {
  const deep = Math.max(0, Math.min(ticks, enemy.deepUntil - tick));
  const mild = Math.max(0, Math.min(ticks, enemy.chillUntil - tick) - deep);
  const speed = ENEMY[enemy.body.kind].speed;
  return enemy.progress + (ticks * 5 - deep * 3 - mild * 2) * speed;
}

/** Walkers and shell prediction follow the same precomputed bridge strand. */
function routePoint(route: number[], progress: number, width: number) {
  const i = Math.min(route.length - 2, Math.floor(progress / UNITS));
  const a = route[i];
  const b = route[i + 1];
  const fraction = Math.min(1, (progress - i * UNITS) / UNITS);
  const dx = b % width - a % width;
  const dy = Math.floor(b / width) - Math.floor(a / width);
  return { x: a % width + 0.5 + dx * fraction, y: Math.floor(a / width) + 0.5 + dy * fraction, dx, dy };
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

  constructor(private readonly island: Island) {}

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
    const cost = TOWERS[kind].cost;
    if (this.scrap < cost) return 'Not enough Scrap';
    this.scrap -= cost;
    const gun: Gun = {
      kind, cell, kills: 0, angle: Math.PI, branch: null, refund: Math.round(cost * SELL_REFUND),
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
    const { arrivals } = WAVES[this.wave - 1];
    while (this.cursor < arrivals.length && arrivals[this.cursor].at <= this.tick - this.launchedAt) {
      const { kind, lane } = arrivals[this.cursor++];
      const { hp, shield } = ENEMY[kind];
      const body: Walker = {
        kind, id: this.nextId++, hp, shield, maxHp: hp, maxShield: shield,
        ...routePoint(this.island.routes[lane], 0, this.island.width),
      };
      const enemy = { body, route: this.island.routes[lane], progress: 0, lastHit: this.tick, deepUntil: 0, chillUntil: 0 };
      this.enemies.push(enemy);
    }
  }

  private advance(): void {
    this.enemies = this.enemies.filter((enemy) => {
      const { breach } = ENEMY[enemy.body.kind];
      enemy.progress = predict(enemy, this.tick - 1, 1);
      enemy.body.chilled = Math.max(enemy.chillUntil, enemy.deepUntil) > this.tick;
      if (enemy.progress >= (enemy.route.length - 1) * UNITS) {
        this.hp = Math.max(0, this.hp - breach);
        return false;
      }
      Object.assign(enemy.body, routePoint(enemy.route, enemy.progress, this.island.width));
      return true;
    });
  }

  private hit(gun: Gun, enemy: Enemy, damage: number): Shot {
    const { body } = enemy;
    const shieldBefore = body.shield;
    const strength = gun.branch === 'shatter' ? 3 : 1;
    const absorbed = Math.min(shieldBefore, damage * strength);
    body.shield -= absorbed;
    // Shatter multiplies only what the shield takes. A fully absorbed
    // shot still interrupts regeneration for the full delay.
    body.hp -= damage - absorbed / strength;
    enemy.lastHit = this.tick;
    const killed = body.hp <= 0;
    if (killed) {
      this.kills++;
      gun.kills++;
      this.scrap += ENEMY[body.kind].bounty;
    }
    const shot: Shot = {
      kind: gun.kind, id: this.nextShot++, tick: this.tick, cell: gun.cell, target: body.id, x: body.x, y: body.y,
      hit: killed ? 'kill' : body.shield > 0 ? 'shield' : shieldBefore > 0 ? 'break' : 'hit',
    };
    this.shots.push(shot);
    return shot;
  }

  private launchProjectile(gun: Gun, target: Enemy, kind: Projectile['kind']): void {
    const shell = kind === 'mortar';
    const duration = shell ? 14 : 9;
    // A shell leads through bends and current chill, but cannot correct
    // for a later freeze. Missiles update until the target disappears.
    const aim = shell
      ? routePoint(target.route, predict(target, this.tick, duration), this.island.width)
      : target.body;
    const radius = shell
      ? gun.branch === 'wide' ? 1.9 : gun.branch === 'siege' ? 0.8 : 1.25
      : gun.branch === 'cluster' ? 1.75 : gun.branch === 'warhead' ? 0 : 1;
    const { x, y } = aim;
    gun.angle = Math.atan2(y - Math.floor(gun.cell / this.island.width) - 0.5, x - gun.cell % this.island.width - 0.5);
    // Capture payload at launch. Moving a relic cannot change it in the
    // air. A sale cannot transfer credit to a new gun in the same spot.
    this.flights.push({ gun, damage: gun.damage, shot: {
      id: this.nextShot++, kind, tick: this.tick, duration, cell: gun.cell, target: target.body.id, x, y, radius,
    } });
  }

  private advanceShots(): void {
    this.flights = this.flights.filter(({ shot, gun, damage }) => {
      const age = this.tick - shot.tick;
      if (age > shot.duration) return age < shot.duration + SHOT_LIFETIME;
      if (shot.kind === 'missile') {
        const lead = this.enemies.find(e => e.body.id === shot.target && e.body.hp > 0);
        if (lead) {
          shot.x = lead.body.x;
          shot.y = lead.body.y;
        }
      }
      if (age === shot.duration) {
        for (const enemy of this.enemies) {
          if (enemy.body.hp <= 0) continue;
          if (shot.kind === 'missile' && enemy.body.id === shot.target) this.hit(gun, enemy, damage);
          else if (shot.radius && distanceSq(enemy.body, shot.x, shot.y) <= shot.radius ** 2)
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
        if (d < closest || (!best && d === closest)) {
          best = e;
          closest = d;
        }
      }
      if (!best) return;
      hops.add(best);
      if (!surge) damage *= 0.7;
      this.hit(gun, best, damage).from = previous.body.id;
      previous = best;
    }
  }

  private fire(tower: Tower): void {
    if (tower.readyAt > this.tick) return;
    const { gun } = tower;
    const x = gun.cell % this.island.width + 0.5;
    const y = Math.floor(gun.cell / this.island.width) + 0.5;
    const candidates: TargetCandidate[] = [];
    for (const [slot, enemy] of this.enemies.entries()) {
      if (enemy.body.hp <= 0) continue;
      const distSq = distanceSq(enemy.body, x, y);
      if (distSq >= gun.minRange ** 2 && distSq <= gun.range ** 2) {
        candidates.push({ slot, distSq, hp: enemy.body.hp, flowDist: enemy.route.length - 1 - enemy.progress / UNITS });
      }
    }
    const target = pickTarget(candidates, 'first');
    if (target < 0) return;
    const lead = this.enemies[target];
    gun.angle = Math.atan2(lead.body.y - y, lead.body.x - x);
    // Carry fractional ticks between shots, but never bank idle time.
    const previous = this.tick - tower.readyAt < 1 ? tower.readyAt : this.tick;
    tower.readyAt = previous + TICK_HZ / gun.rate;
    if (gun.kind === 'mortar' || gun.kind === 'missile') {
      this.launchProjectile(gun, lead, gun.kind);
      return;
    }
    if (gun.kind === 'tesla') return this.arc(gun, lead);
    if (gun.kind === 'frost') {
      for (const { slot } of candidates) {
        const victim = this.enemies[slot];
        const pulse = this.hit(gun, victim, gun.damage);
        if (slot === target) pulse.radius = gun.range;
        victim.body.chilled = true;
        if (gun.branch === 'deep') victim.deepUntil = this.tick + 20;
        else victim.chillUntil = this.tick + 14;
      }
      return;
    }
    if (gun.kind === 'laser') {
      const dx = Math.cos(gun.angle), dy = Math.sin(gun.angle);
      const beam = this.hit(gun, lead, gun.damage * (gun.branch === 'focus' ? 3 : 1));
      beam.endX = x + gun.range * dx;
      beam.endY = y + gun.range * dy;
      const halfWidth = gun.branch === 'sweep' ? 0.75 : 0.3;
      for (const { slot } of candidates) {
        if (slot === target) continue;
        const e = this.enemies[slot];
        const u = e.body.x - x, v = e.body.y - y;
        if (u * dx + v * dy > 0 && Math.abs(u * dy - v * dx) <= halfWidth) this.hit(gun, e, gun.damage);
      }
      return;
    }
    this.hit(gun, lead, gun.damage);
    if (gun.branch !== 'pierce') return;

    // Only distinct neighbours of the impact take the follow-through.
    // Overlap alone never turns an ordinary single shot into a blast.
    const nearby = candidates.filter(({ slot }) => slot !== target);
    for (const c of nearby) c.distSq = distanceSq(this.enemies[c.slot].body, lead.body.x, lead.body.y);
    nearby.sort((a, b) => a.distSq - b.distSq || a.slot - b.slot);
    for (const c of nearby.slice(0, 2)) {
      if (c.distSq <= 1) this.hit(gun, this.enemies[c.slot], gun.damage / 2);
    }
  }

  /** One 20 Hz tick, irrespective of wall time or drawing speed. */
  step(): void {
    if (this.phase !== 'running') return;
    this.tick++;
    this.shots = this.shots.filter((shot) => this.tick - shot.tick < SHOT_LIFETIME);
    this.advance();
    if (this.hp === 0) {
      this.phase = 'lost';
      return;
    }
    if (this.wave < WAVES.length && this.tick - this.launchedAt >= WAVE_TICKS) this.launch();
    else this.spawnDue();
    this.advanceShots();
    for (const tower of this.towers.values()) this.fire(tower);
    this.enemies = this.enemies.filter(({ body }) => body.hp > 0);
    for (const { body, lastHit } of this.enemies) {
      if (body.shield < body.maxShield && this.tick - lastHit > SHIELD_REGEN_DELAY) {
        body.shield = Math.min(body.maxShield, body.shield + body.maxShield / SHIELD_REGEN_TICKS);
      }
    }
    if (this.wave === WAVES.length && this.cursor === WAVES[this.wave - 1].arrivals.length && !this.enemies.length) {
      this.phase = 'won';
    }
  }

  snapshot(): Frame {
    const next = WAVES[this.wave];
    const queued = this.wave > 0 ? WAVES[this.wave - 1].arrivals.length - this.cursor : 0;
    return {
      tick: this.tick, phase: this.phase, wave: this.wave, waves: WAVES.length, upcoming: next?.forecast ?? '',
      nextIn: next && this.wave > 0 ? WAVE_TICKS - (this.tick - this.launchedAt) : 0,
      hp: this.hp, maxHp: MAX_HP, scrap: this.scrap, kills: this.kills, remaining: this.enemies.length + queued,
      foundations: [...this.foundations], foundationCost: this.foundationCost, relics: { ...this.relics },
      guns: [...this.towers.values()].map(({ gun }) => ({ ...gun, relics: [...gun.relics] })),
      enemies: this.enemies.map(({ body }) => ({ ...body })),
      projectiles: this.flights.map(({ shot }) => ({ ...shot })),
      shots: this.shots.map((shot) => ({ ...shot })),
    };
  }
}
