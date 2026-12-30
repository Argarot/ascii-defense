import { expect, it } from 'vitest';
import { Battle, generateCellIsland, WAVE_TICKS, type Gun, type Island } from '@ascii-defense/engine';
import { spawn } from '../../../../engine/src/crossing/foes';
import { board } from '../brute/policy';
import { ControlBattle, controlPanel } from './control';

const route = [5, 6, 7, 8, 9];
const island: Island = {
  seed: 1, width: 5, height: 2, ports: [], entries: [5, 5], routes: [route, route], core: 9,
  cells: ['ready', 'ready', 'ready', 'ready', 'ready', 'road', 'road', 'road', 'road', 'core'],
};

function volley(battle: Battle, kind: 'pump' | 'frost' | 'tesla') {
  expect(battle.command({ type: 'build', kind, cell: 0, facing: 1 })).toBeNull();
  if (kind === 'tesla') expect(battle.command({ type: 'specialise', branch: 'relay', cell: 0 })).toBeNull();
  expect(battle.command({ type: 'start' })).toBeNull();
  battle.step();
  battle.step();
  const frame = battle.snapshot();
  expect(frame.shots).toHaveLength(2);
  return frame;
}

for (const kind of ['pump', 'frost', 'tesla'] as const) {
  it('keeps the ' + kind + ' volley while isolating movement', () => {
    const run = (cut?: ConstructorParameters<typeof ControlBattle>[2]) =>
      volley(new ControlBattle(island, 'raid', cut), kind);
    const live = volley(new Battle(island, 'raid'), kind);
    const damage = run(kind === 'pump' ? 'push' : 'slow');
    expect(run()).toEqual(live);
    expect(damage.shots).toEqual(live.shots);
    expect(damage.scrap).toBe(live.scrap);
    for (const [i, e] of damage.enemies.entries()) {
      expect(e.hp).toBe(live.enemies[i].hp);
      expect(e.hp).toBeLessThan(e.maxHp);
      expect(e.x).toBeGreaterThan(live.enemies[i].x);
    }
    if (kind === 'tesla') return;
    const pure = run(kind === 'pump' ? 'pumpHit' : 'frostHit');
    expect(pure.enemies).toEqual(live.enemies.map(e => ({ ...e, hp: e.maxHp })));
  });
}

it('keeps a control-only pulse from counting as a zero-damage hit that stops sprints', () => {
  class Pulse extends ControlBattle {
    touch(gun: Gun) {
      const enemy = spawn('courser', 1, route, island.width, 0);
      enemy.body.sprinting = true;
      this.applyDamage(gun, enemy, gun.damage);
      return enemy.body.sprinting;
    }
  }
  const gun = volley(new Battle(island, 'raid'), 'frost').guns[0];
  expect(new Pulse(island, 'raid', 'frostHit').touch(gun)).toBe(true);
  expect(new Pulse(island, 'raid', 'slow').touch(gun)).toBe(false);
});

it('matches accepted commands through the last purchase, with no later spending or relics', () => {
  const map = board(generateCellIsland(881003));
  expect(controlPanel(map, 'convoy', 50)).toBeNull();
  const panel = controlPanel(map, 'convoy', 2)!;
  const common = panel.pump.inputs.slice(0, -1);
  expect(panel.empty.inputs).toEqual(common);
  expect(panel.pump.inputs.filter(i => i.action.type === 'build')).toHaveLength(5);
  for (const row of Object.values(panel)) {
    if (row === panel.empty) continue;
    expect(row.inputs.slice(0, -1)).toEqual(common);
    expect(row.inputs.at(-1)?.tick).toBe(panel.pump.inputs.at(-1)?.tick);
    expect(row.frame.relics).toEqual({ haste: -1, power: -1, range: -1 });
  }
  expect(panel.frostDamage.inputs).toEqual(panel.frost.inputs);
  expect(panel.frostSlow.inputs).toEqual(panel.frost.inputs);
  expect(panel.pumpDamage.inputs).toEqual(panel.pump.inputs);
  expect(panel.pumpPush.inputs).toEqual(panel.pump.inputs);
  expect(panel.relayDamage.inputs).toEqual(panel.relay.inputs);

  // A whole-battle replay catches changes after the first volley, including
  // target order and Hinge armour on contact after a push.
  const full = new ControlBattle(map.island, 'convoy');
  const hits = new ControlBattle(map.island, 'convoy', 'push');
  let next = 0;
  for (let tick = 0; tick < panel.pump.frame.tick; tick++) {
    while (panel.pump.inputs[next]?.tick === tick) {
      const { action } = panel.pump.inputs[next++];
      expect(full.command(action)).toBeNull();
      expect(hits.command(action)).toBeNull();
    }
    if (tick === 7 * WAVE_TICKS) {
      expect(full.snapshot().hp).toBe(20);
      expect(hits.snapshot().hp).toBe(6);
    }
    full.step();
    hits.step();
  }
  expect(full.snapshot()).toEqual(panel.pump.frame);
  expect(hits.snapshot()).toEqual(panel.pumpDamage.frame);
  expect(panel.pump.frame.hp).toBe(1);
  expect(panel.pumpDamage.frame.phase).toBe('lost');
});
