import {
  Battle, TICK_HZ, type BattleAction, type Gun, type Island, type Population, type Shot,
} from '@ascii-defense/engine';
import type { Enemy } from '../../../../engine/src/crossing/foes';
import { board, play } from '../brute/policy';
import { sweepLimit } from '../crossingSweep';

type Cut = 'slow' | 'push' | 'frostHit' | 'pumpHit';

/** Test one effect on a fresh instance, never a shared tower definition. */
export class ControlBattle extends Battle {
  constructor(island: Island, army: Population, private readonly cut?: Cut) {
    super(island, army);
  }

  protected override applyDamage(gun: Gun, enemy: Enemy, damage: number): Shot['hit'] {
    // Even a zero-damage impact interrupts a sprint or shield recovery.
    // Keep the visual contact only and let the movement effect resolve.
    if ((this.cut === 'frostHit' && gun.kind === 'frost') || (this.cut === 'pumpHit' && gun.kind === 'pump'))
      return enemy.body.shield ? 'shield' : 'hit';
    return super.applyDamage(gun, enemy, damage);
  }

  protected override applyControl(gun: Gun, enemy: Enemy): void {
    if (this.cut === 'slow' && (gun.kind === 'frost' || gun.branch === 'relay')) return;
    if (this.cut === 'push' && gun.kind === 'pump') return;
    super.applyControl(gun, enemy);
  }
}

/** Use the existing shop to find the first tick when Pump is affordable.
 * No further purchases. Every arm sees identical inputs until this choice,
 * so any subsequent differences in bounty cannot change the shopping list. */
export function controlPanel(map: ReturnType<typeof board>, army: Population, pairs: number) {
  if (!Number.isSafeInteger(pairs) || pairs < 1) throw new Error('Need a Tesla and Cannon opening');
  const opening = Array.from({ length: pairs }, () => ['tesla', 'cannon'] as const).flat();
  const pump = play(map, { opening, repeat: ['pump'], rank: 'balanced', stop: opening.length + 1 }, army);
  const last = pump.inputs.at(-1)!;
  if (last.action.type !== 'build' || last.action.kind !== 'pump') return null;
  const used = pump.frame.guns.slice(0, -1).map(g => g.cell);

  function build(kind: 'frost' | 'gun' | 'mortar'): BattleAction {
    const site = map.sites(kind, 'balanced').find(s => !used.includes(s.cell));
    if (!site) throw new Error('No site for ' + kind + ' on ' + map.island.seed);
    return { type: 'build', kind, cell: site.cell, facing: site.facing };
  }

  function replay(choice?: BattleAction, cut?: Cut) {
    const battle = new ControlBattle(map.island, army, cut);
    let t = 0;
    for (const input of pump.inputs) {
      while (t < input.tick) {
        battle.step();
        t++;
      }
      const action = input === last ? choice : input.action;
      if (!action) continue;
      const error = battle.command(action);
      if (error) throw new Error(error + ' on ' + map.island.seed);
    }
    const interval = 2 * TICK_HZ;
    const limit = sweepLimit(army);
    for (; t <= limit; t += interval) {
      const frame = battle.snapshot();
      if (frame.phase === 'won' || frame.phase === 'lost') return { frame, inputs: battle.inputs };
      for (let i = 0; i < interval; i++) battle.step();
    }
    throw new Error('Unfinished battle on ' + map.island.seed);
  }

  const frost = build('frost');
  const relay: BattleAction = { type: 'specialise', cell: used[0], branch: 'relay' };
  return {
    empty: replay(), gun: replay(build('gun')), mortar: replay(build('mortar')),
    surge: replay({ ...relay, branch: 'surge' }),
    frost: replay(frost), frostDamage: replay(frost, 'slow'), frostSlow: replay(frost, 'frostHit'),
    pump, pumpDamage: replay(last.action, 'push'), pumpPush: replay(last.action, 'pumpHit'),
    relay: replay(relay), relayDamage: replay(relay, 'slow'),
  };
}
