/** Plain data at the worker boundary. All cell references are row-major indices.
 * Continuous positions are in cells, origin top left. Cell centre (x+.5,y+.5). */
export type Terrain =
  'ready' | 'rough' | 'road' | 'bridge' | 'water' | 'mountain' | 'forest' | 'core' | 'void';
export interface Island {
  seed: number;
  width: number;
  height: number;
  cells: Terrain[];
  /** N E S W bits 1 2 4 8. */
  ports: number[];
  core: number;
  entries: number[];
  /** Two active routes, including start and ending at the Core. */
  routes: number[][];
}
export type Population = 'convoy' | 'swarm' | 'raid';
export type EnemyKind = 'scout' | 'guard' | 'heavy' | 'carrier' | 'courser' | 'hinge' | 'drummer';
/** Quarter turns clockwise from world east, in radians facing * PI / 2. */
export type Facing = 0 | 1 | 2 | 3;
export type Relic = 'haste' | 'power' | 'range';
export type TowerKind = 'gun' | 'frost' | 'mortar' | 'tesla' | 'missile' | 'laser' | 'cannon' | 'pump';
export type Branch = 'pierce' | 'shatter' | 'deep' | 'shards' | 'siege' | 'wide'
  | 'relay' | 'surge' | 'warhead' | 'cluster' | 'focus' | 'sweep';
export type Phase = 'planning' | 'running' | 'paused' | 'won' | 'lost';
export interface Gun {
  charged?: boolean; /** Cannon has a heavy round ready */
  kind: TowerKind;
  facing?: Facing;
  radius?: number; /** Mortar splash radius or Laser half-width in cells */
  minRange: number;
  cell: number;
  branch: Branch | null;
  angle: number; /** radians in world space */
  range: number;
  damage: number;
  rate: number; /** shots/s */
  kills: number;
  refund: number;
  relics: Relic[];
}
export interface Walker {
  chilled?: boolean;
  id: number;
  kind: EnemyKind;
  open?: boolean;
  sprinting?: boolean;
  boosted?: boolean;
  windup?: number; /** Drummer pulse progress from 0 to 1 */
  pulse?: boolean;
  x: number;
  y: number;
  dx: number;
  dy: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
}
/** Flight destination moves only for a homing missile. The impact remains
 * visible briefly after the launch tick plus duration, even on a miss. */
export interface Projectile {
  id: number;
  kind: 'mortar' | 'missile';
  cell: number;
  target: number;
  tick: number;
  duration: number;
  x: number;
  y: number;
  radius: number;
}
export interface Shot {
  charged?: boolean; /** Cannon fired its heavy round */
  kind: TowerKind;
  from?: number; /** previous Tesla victim */
  endX?: number; /** End of beam or centre of jet front at discharge */
  endY?: number;
  radius?: number; /** Frost field or Pump reach on the first contact */
  id: number;
  tick: number;
  cell: number;
  target: number;
  x: number;
  y: number;
  hit: 'shield' | 'break' | 'kill' | 'hit';
}
export interface Frame {
  population: Population;
  tick: number;
  phase: Phase;
  wave: number;
  waves: number; /** wave=0 until called */
  scrap: number;
  hp: number;
  maxHp: number;
  kills: number;
  remaining: number;
  nextIn: number; /** ticks until auto call or 0 */
  guns: Gun[];
  enemies: Walker[];
  projectiles: Projectile[];
  shots: Shot[]; /** recent shots, last ~6 ticks */
  foundations: number[];
  foundationCost: number;
  relics: Record<Relic, number>; /** -1 available */
  upcoming: string; /** next wave's forecast text */
}
export type BattleAction =
  | { type: 'build'; cell: number; kind?: TowerKind; facing?: Facing }
  | { type: 'rotate'; cell: number; facing: Facing }
  | { type: 'foundation' | 'sell'; cell: number }
  | { type: 'specialise'; cell: number; branch: Branch }
  | { type: 'relic'; cell: number; relic: Relic } // cell=-1 returns to tray
  | { type: 'start' | 'pause' | 'resume' };
