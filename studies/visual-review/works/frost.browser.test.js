import { expect, test } from 'vitest';
import { TOWERS } from '@ascii-defense/engine';
import { liveFire } from '../../../packages/view/src/crossing/arc/live-fire';
import { model } from '../../../packages/view/src/crossing/arc/works/models';

test('a Frost contact drives the jaws without changing the firing point or choosing a bearing', () => {
  for (const branch of [null, ...TOWERS.frost.branches.map(b => b.id)]) {
    const gun = { kind: 'frost', branch, angle: 0, cell: 0 };
    const fire = liveFire({ width: 4 });
    const shot = { id: 1, kind: 'frost', cell: 0, tick: 5, x: 1.5, y: 0.5, hit: 'hit', target: 1 };
    const frame = { guns: [gun], enemies: [], projectiles: [], shots: [shot] };
    const kick = tick => fire.sample({ ...frame, tick }).pose(gun).kick;
    const idle = kick(4.9), firing = kick(5), settling = kick(7), spent = kick(14);
    for (const d of [2, 4, 6]) {
      const pose = (k, angle = 0) => model('frost', branch, 'arc', angle, k, 0.75, d);
      const ready = pose(idle), open = pose(firing);
      expect(open.tip).toEqual(ready.tip);
      expect(open.height).toBe(ready.height);
      // Freeze the idle cycle and ignore colour so only the physical
      // assembly can distinguish discharge, recovery and rest.
      const shape = m => m.cells.map(c => [c.x, c.y, c.ch]).join('/');
      expect(new Set([ready, open, pose(settling)].map(shape)).size).toBe(3);
      expect(shape(pose(firing, Math.PI / 2))).toBe(shape(open));
      expect(shape(pose(spent))).toBe(shape(ready));
    }
  }
});
