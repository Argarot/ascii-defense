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
export type Relic = 'haste' | 'power' | 'range';
export type Branch = 'pierce' | 'shatter';
export type Phase = 'planning' | 'running' | 'paused' | 'won' | 'lost';
export interface Gun {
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
  id: number;
  kind: 'scout' | 'guard' | 'heavy';
  x: number;
  y: number;
  dx: number;
  dy: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
}
export interface Shot {
  id: number;
  tick: number;
  cell: number;
  target: number;
  x: number;
  y: number;
  hit: 'shield' | 'break' | 'kill' | 'hit';
}
export interface Frame {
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
  shots: Shot[]; /** recent shots, last ~6 ticks */
  foundations: number[];
  foundationCost: number;
  relics: Record<Relic, number>; /** -1 available */
  upcoming: string; /** next wave's forecast text */
}
export type BattleAction =
  | { type: 'build' | 'foundation' | 'sell'; cell: number }
  | { type: 'specialise'; cell: number; branch: Branch }
  | { type: 'relic'; cell: number; relic: Relic } // cell=-1 returns to tray
  | { type: 'start' | 'pause' | 'resume' };
