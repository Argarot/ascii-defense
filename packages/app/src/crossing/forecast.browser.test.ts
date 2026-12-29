import { describe, expect, it } from 'vitest';
import { Battle, generateCellIsland, WAVES, ENEMY } from '@ascii-defense/engine';
import { enemyPortrait } from '@ascii-defense/view';
import { briefing, laneGroups } from './forecast';

describe('Incoming enemies', () => {
  it('reports the actual order, counts and first tick on each road', () => {
    const allKinds = new Set<string>();
    for (const population of ['convoy', 'swarm', 'raid'] as const) {
      const frame = new Battle(generateCellIsland(1), population).snapshot();
      for (const [wave, schedule] of WAVES[population].entries())
        for (const lane of [0, 1] as const) {
          const groups = laneGroups(schedule, lane);
          const units = schedule.arrivals.filter((u) => u.lane === lane);
          expect(groups.reduce((n, g) => n + g.count, 0)).toBe(units.length);
          const inspector = document.createElement('div');
          inspector.innerHTML = briefing(frame, { wave, lane });
          expect(inspector.querySelector('dialog')).toBeNull();
          expect(inspector.querySelectorAll('.pack')).toHaveLength(groups.length);
          for (const [group, g] of groups.entries()) {
            const pack = units.filter((u) => u.groupAt === g.at && u.kind === g.kind);
            expect(pack).toHaveLength(g.count);
            expect(pack[0].at).toBe(g.at);
            allKinds.add(g.kind);
            inspector.innerHTML = briefing(frame, { wave, lane, group });
            expect(inspector.textContent).toContain(ENEMY[g.kind].description);
            const active = inspector.querySelectorAll('.pack[aria-pressed=true]');
            expect(active).toHaveLength(1);
            expect(active[0]).toBe(inspector.querySelectorAll('.pack')[group]);
            const portrait = active[0].querySelector('img')!;
            expect(portrait.src).toBe(enemyPortrait(g.kind).url);
            expect(portrait.srcset).toBe(enemyPortrait(g.kind, 2).url + ' 2x');
          }
        }
    }
    expect([...allKinds].sort()).toEqual(Object.keys(ENEMY).sort());
  });
});
