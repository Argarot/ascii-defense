import type { BattleAction, Frame, Island } from '@ascii-defense/engine';

export type Request = { type: 'new'; seed: number; generator: 'tiles' | 'cells' } | { type: 'speed'; speed: 1 | 2 } | BattleAction;
export type Update =
  | { type: 'ready'; island: Island; frame: Frame }
  | { type: 'tick'; frame: Frame }
  | { type: 'reject' | 'error'; message: string };
