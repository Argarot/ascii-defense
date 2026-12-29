import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../sim/sim';
import { advanceEnemies, impact, offspring, predict, pushBack, recover, spawn, UNITS, type Enemy } from './foes';
import { ENEMY, populationFor, WAVES, WAVE_TICKS } from './waves';

const width = 64;
const road = Array.from({ length: width }, (_, i) => i);
const dogleg = [0, 1, width + 1, width * 2 + 1, width * 2 + 2, width * 2 + 3];

function walk(enemies: Enemy[], from: number, to: number) {
  for (let tick = from + 1; tick <= to; tick++) advanceEnemies(enemies, tick, width);
}

describe('formations', () => {
  it('deals all populations reproducibly from the seed, with a shared opening then different lessons', () => {
    const seeds = Array.from({ length: 48 }, (_, i) => i);
    const sequence = seeds.map(populationFor);
    expect(sequence).toEqual(seeds.map(populationFor));
    expect(new Set(sequence)).toEqual(new Set(Object.keys(WAVES)));
    for (const schedule of Object.values(WAVES)) {
      expect(schedule).toHaveLength(8);
      expect(schedule[0]).toEqual(WAVES.convoy[0]);
    }
    expect(WAVES.convoy[1].arrivals[0].kind).toBe('hinge');
    expect(WAVES.swarm[1].arrivals[0].kind).toBe('carrier');
    expect(WAVES.raid[1].arrivals[0].kind).toBe('courser');
  });

  it('previews complete packs in launch order, with every new threat appearing before the finale', () => {
    const kinds = new Set<string>();
    for (const schedule of Object.values(WAVES)) {
      const seen = new Set<string>();
      for (const [index, wave] of schedule.entries()) {
        expect(wave.title.length).toBeLessThanOrEqual(15);
        expect(wave.arrivals[0].at).toBe(0);
        const total = wave.forecast.split(' + ').reduce((n, label) => n + parseInt(label), 0);
        expect(total).toBe(wave.arrivals.length);
        let previous = 0;
        const started = new Set<string>();
        for (const { at, groupAt, kind, lane } of wave.arrivals) {
          expect(at).toBeGreaterThanOrEqual(previous);
          expect(at).toBeLessThan(WAVE_TICKS);
          const key = [lane, kind, groupAt].join('/');
          if (at === groupAt) started.add(key);
          expect(started.has(key)).toBe(true);
          if (index === schedule.length - 1) expect(seen.has(kind)).toBe(true);
          seen.add(kind);
          kinds.add(kind);
          previous = at;
        }
      }
    }
    expect(kinds).toEqual(new Set(Object.keys(ENEMY)));
  });
});

describe('enemy movement and impacts', () => {
  it('retraces the bend on the original approach and cannot hold a deeply chilled Hinge in place', () => {
    const hinge = spawn('hinge', 1, dogleg, width, 0, 1.25 * UNITS);
    expect(hinge.body).toMatchObject({ dx: 0, dy: 1, x: 1.5, y: 0.75 });
    hinge.deepUntil = hinge.chillUntil = 100;
    pushBack(hinge, 0, width);
    expect(hinge.body).toMatchObject({ dx: 1, dy: 0, x: 1.25, y: 0.5 });
    for (let t = 1; t <= 2 * TICK_HZ; t++) {
      advanceEnemies([hinge], t, width);
      pushBack(hinge, t, width);
    }
    // 0.56 cells/second under the strongest slow, minus one half-cell push.
    expect(hinge.progress).toBe(0.87 * UNITS);
  });

  it('opens a Hinge only on its own bends, including both half-cell boundaries', () => {
    for (const [progress, open] of [[249, false], [250, true], [750, true], [751, false]] as const) {
      const hinge = spawn('hinge', 1, dogleg, width, 0, progress);
      expect(hinge.body.open).toBe(open);
      impact(hinge, 0, 8, 1);
      expect(hinge.body.maxHp - hinge.body.hp).toBe(open ? 8 : 2);
    }
    const hinge = spawn('hinge', 1, dogleg, width, 0);
    walk([hinge], 0, 8);
    expect(hinge.body.open).toBe(true);
    walk([hinge], 8, 22);
    expect(hinge.body.open).toBe(false);
  });

  it('blunts small hits without immunity, and distinguishes armour from a regenerating shield', () => {
    const heavy = spawn('heavy', 1, road, width, 0);
    expect(heavy.body.shield).toBe(0);
    expect(impact(heavy, 0, 4, 3)).toBe('hit');
    expect(heavy.body.maxHp - heavy.body.hp).toBe(1);
    impact(heavy, 0, 32, 1);
    expect(heavy.body.maxHp - heavy.body.hp).toBe(1 + 28);
    const guard = spawn('guard', 2, road, width, 0);
    expect(impact(guard, 1, 8, 3)).toBe('shield');
    recover([guard], 41);
    expect(guard.body.shield).toBe(24);
    recover([guard], 42);
    expect(guard.body.shield).toBeGreaterThan(24);
    const fresh = spawn('guard', 3, road, width, 0);
    expect(impact(fresh, 0, 20, 3)).toBe('break');
    expect(fresh.body.hp).toBe(12);
  });

  it('breaks a half-regenerated Guard shield exactly and leaves no fraction of HP after lethal damage', () => {
    const guard = spawn('guard', 1, road, width, 0);
    impact(guard, 0, 48, 1);
    for (let t = 1; t <= 90; t++) recover([guard], t);
    // Fifty recovery ticks restore 24 shield, exactly one Shatter round.
    expect(impact(guard, 91, 8, 3)).toBe('break');
    expect(guard.body.shield).toBe(0);
    expect(impact(guard, 92, 16, 1)).toBe('kill');
    expect(guard.body.hp).toBe(0);
  });

  it('gives a Courser a runway, breaks the sprint on contact and predicts its return through overlapping slows', () => {
    const runner = spawn('courser', 1, road, width, 50);
    walk([runner], 50, 90);
    expect(runner.progress).toBe(3.6 * UNITS);
    expect(runner.body.sprinting).toBe(true);
    walk([runner], 90, 100);
    expect(runner.progress).toBe(5.4 * UNITS);
    impact(runner, 100, 1, 1);
    expect(runner.body.sprinting).toBe(false);
    runner.chillUntil = 120;
    runner.deepUntil = 110;
    const predicted = predict(runner, 100, 150 - 100);
    walk([runner], 100, 120);
    expect(runner.progress).toBe(6.3 * UNITS);
    expect(runner.body.chilled).toBe(false);
    walk([runner], 120, 150);
    expect(runner.body.sprinting).toBe(true);
    expect(runner.progress).toBe(predicted);
    expect(runner.progress).toBe(9.9 * UNITS);
  });

  it('telegraphs a pulse, checks the moved positions once, refreshes speed without stacking, then expires', () => {
    const start = 27;
    const drummer = spawn('drummer', 1, road, width, start);
    const second = spawn('drummer', 2, road, width, start);
    const guard = spawn('guard', 3, road, width, start, 3.3 * UNITS);
    const outside = spawn('guard', 4, road, width, start, 3.3 * UNITS + 1);
    const group = [drummer, second, guard, outside];
    const beat = start + 4 * TICK_HZ;
    walk(group, start, beat - 10);
    expect(drummer.body.windup).toBe(0.5);
    expect(drummer.body.pulse).toBe(false);
    expect(guard.body.boosted).toBe(false);
    walk(group, beat - 10, beat);
    expect(drummer.body.pulse).toBe(true);
    expect(guard.body.boosted).toBe(true);
    expect(outside.body.boosted).toBe(false);
    const initial = guard.progress;
    const predicted = predict(guard, beat, 41);
    walk(group, beat, beat + 41);
    expect(guard.progress).toBe(predicted);
    expect(guard.progress - initial).toBe(40 * 60 + 40);
    expect(guard.body.boosted).toBe(false);
    expect(drummer.body.pulse).toBe(false);
    walk(group, beat + 41, beat + 4 * TICK_HZ);
    expect(drummer.body.pulse).toBe(true);
  });

  it('includes allies exactly on the pulse edge anywhere along the road', () => {
    for (let x = 1; x <= 25; x++) {
      // At the beat the two centres will be x+.55 and x+3.05.
      const drummer = spawn('drummer', 1, road, width, 0, x * UNITS + 25 - 45);
      const guard = spawn('guard', 2, road, width, 0, x * UNITS + 1275 - 40);
      const outside = spawn('guard', 3, road, width, 0, guard.progress + 1);
      advanceEnemies([drummer, guard, outside], 4 * TICK_HZ, width);
      expect(guard.body.boosted, 'offset ' + x).toBe(true);
      expect(outside.body.boosted).toBe(false);
    }
  });

  it('releases three fresh Scouts behind a destroyed Carrier on the same route, never ahead or outside', () => {
    const carrier = spawn('carrier', 1, dogleg, width, 0, 1.5 * UNITS);
    let id = 1;
    const children = () => offspring(carrier, width, 20, () => ++id);
    expect(children()).toEqual([]);
    expect(impact(carrier, 20, carrier.body.hp, 1)).toBe('kill');
    const scouts = children();
    expect(scouts.map(e => e.body.id)).toEqual([2, 3, 4]);
    expect(scouts.map(e => [e.body.x, e.body.y])).toEqual([[1.5, 1], [1.5, 0.5], [1, 0.5]]);
    expect(scouts.every(e => e.route === carrier.route && e.body.kind === 'scout')).toBe(true);
    carrier.progress = 0;
    expect(children().map(e => e.progress)).toEqual([0, 0, 0]);
    impact(scouts[0], 21, 999, 1);
    expect(offspring(scouts[0], width, 21, () => ++id)).toEqual([]);
  });

  it('charges every simultaneous breach once, keeping surviving targets in spawn order', () => {
    const group = [
      spawn('carrier', 1, dogleg, width, 0, 5 * UNITS - 1),
      spawn('scout', 2, dogleg, width, 0),
      spawn('heavy', 3, dogleg, width, 0, 5 * UNITS - 1),
      spawn('guard', 4, dogleg, width, 0),
    ];
    expect(advanceEnemies(group, 1, width)).toBe(12);
    expect(group.map(e => e.body.id)).toEqual([2, 4]);
    expect(advanceEnemies(group, 2, width)).toBe(0);
  });
});
