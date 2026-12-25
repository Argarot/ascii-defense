import { SELL_REFUND, TICK_HZ } from '../sim/sim';
import { SHIELD_REGEN_DELAY, SHIELD_REGEN_TICKS } from '../sim/traits';
import { pickTarget, type TargetCandidate } from '../sim/targeting';
import { ENEMY, WAVES, WAVE_TICKS } from './waves';
import type { BattleAction, Frame, Gun, Island, Phase, Relic, Shot, Walker } from './types';

export const MAX_HP = 20;
export const START_SCRAP = 180;
export const WAVE_INCOME = 20;
export const GUN_COST = 60;
export const BRANCH_COST = 40;
export const BASE_RANGE = 4;
export const RELIC_BONUS: Record<Relic, number> = { haste: 0.25, power: 0.5, range: 0.25 };

const RELICS = Object.keys(RELIC_BONUS) as Relic[];
const SHOT_LIFETIME = 6;

/** Previews and combat use the same eight-neighbour rule. */
export function gunStats(cell: number, width: number, positions: Record<Relic, number>) {
  const relics = RELICS.filter((key) => {
    const other = positions[key];
    return other >= 0 && cell !== other && Math.abs(cell % width - other % width) <= 1
      && Math.abs(Math.floor(cell / width) - Math.floor(other / width)) <= 1;
  });
  const factor = (key: Relic) => 1 + (relics.includes(key) ? RELIC_BONUS[key] : 0);
  return { range: BASE_RANGE * factor('range'), damage: 8 * factor('power'), rate: 2 * factor('haste'), relics };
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
}

/** The route is already resolved through the correct bridge strand. Only
 * the view may offset walkers to either side of the centreline. */
function locate({ body, route, progress }: Enemy, width: number): void {
  const i = Math.floor(progress / 100);
  const a = route[i];
  const b = route[i + 1];
  const fraction = (progress % 100) / 100;
  body.dx = b % width - a % width;
  body.dy = Math.floor(b / width) - Math.floor(a / width);
  body.x = a % width + 0.5 + body.dx * fraction;
  body.y = Math.floor(a / width) + 0.5 + body.dy * fraction;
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
      if (!tower) return 'Select a Gunner';
      this.scrap += tower.gun.refund;
      this.towers.delete(cell);
      return null;
    }
    if (action.type === 'specialise') {
      if (!tower) return 'Select a Gunner';
      if (tower.gun.branch) return 'Specialisation already chosen';
      if (action.branch !== 'pierce' && action.branch !== 'shatter') return 'Unknown specialisation';
      if (this.scrap < BRANCH_COST) return 'Not enough Scrap';
      this.scrap -= BRANCH_COST;
      tower.gun.branch = action.branch;
      tower.gun.refund = Math.round((GUN_COST + BRANCH_COST) * SELL_REFUND);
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
    if (this.scrap < GUN_COST) return 'Not enough Scrap';
    this.scrap -= GUN_COST;
    const gun: Gun = {
      cell, kills: 0, angle: Math.PI, branch: null, refund: Math.round(GUN_COST * SELL_REFUND),
      ...gunStats(cell, this.island.width, this.relics),
    };
    this.towers.set(cell, { gun, readyAt: this.tick });
    return null;
  }

  private moveRelic(relic: Relic, cell: number): null {
    this.relics[relic] = cell;
    for (const { gun } of this.towers.values()) {
      Object.assign(gun, gunStats(gun.cell, this.island.width, this.relics));
    }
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
        kind, id: this.nextId++, hp, shield, maxHp: hp, maxShield: shield, x: 0, y: 0, dx: 0, dy: 0,
      };
      const enemy = { body, route: this.island.routes[lane], progress: 0, lastHit: this.tick };
      locate(enemy, this.island.width);
      this.enemies.push(enemy);
    }
  }

  private advance(): void {
    this.enemies = this.enemies.filter((enemy) => {
      const { speed, breach } = ENEMY[enemy.body.kind];
      enemy.progress += speed;
      if (enemy.progress >= (enemy.route.length - 1) * 100) {
        this.hp = Math.max(0, this.hp - breach);
        return false;
      }
      locate(enemy, this.island.width);
      return true;
    });
  }

  private hit(gun: Gun, enemy: Enemy, damage: number): void {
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
    this.shots.push({
      id: this.nextShot++, tick: this.tick, cell: gun.cell, target: body.id, x: body.x, y: body.y,
      hit: killed ? 'kill' : body.shield > 0 ? 'shield' : shieldBefore > 0 ? 'break' : 'hit',
    });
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
      if (distSq <= gun.range * gun.range) {
        candidates.push({ slot, distSq, hp: enemy.body.hp, flowDist: enemy.route.length - 1 - enemy.progress / 100 });
      }
    }
    const target = pickTarget(candidates, 'first');
    if (target < 0) return;
    const lead = this.enemies[target];
    gun.angle = Math.atan2(lead.body.y - y, lead.body.x - x);
    tower.readyAt = this.tick + Math.round(TICK_HZ / gun.rate);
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
      shots: this.shots.map((shot) => ({ ...shot })),
    };
  }
}
