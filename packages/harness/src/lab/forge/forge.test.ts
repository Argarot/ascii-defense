import { describe, it, expect } from 'vitest';
import { Battle, ENEMY, PLAYABLE_TOWERS, START_SCRAP, WAVE_INCOME, WAVE_TICKS, type TowerKind } from '@ascii-defense/engine';
import { routePoint, UNITS } from '../../../../engine/src/crossing/foes';
import { Battery } from './battery';
import { board } from './board';
import { families, options, weapons, type Weapon } from './catalogue';
import { encounter, recruit, strike } from './encounter';
import { recipes, Workshop, type Source } from './parts';
import { fixed, forgeTrial, salvage } from './trial';

const route = [0, 1, 2, 3, 4, 5, 6, 7];
const scout = (id: number) => recruit('scout', 'scout', id, route, 8, 0, 1);
function weapon(): Source {
  return { cell: 8, x: 0.5, y: 1.5, salvo: 1, spent: false, recipe: { casing: 'contact', filling: 'fuse' } };
}

describe('cartridges', () => {
  it('extends a detonation only on a fresh kill, with no re-entry to the casing', () => {
    const units = [scout(1), scout(2), scout(3), scout(4)];
    for (const u of units) u.body.x = u.body.id;
    units[3].body.x += 1;
    const work = new Workshop(units, {});
    work.hit(weapon(), units[0], 5, 40);
    expect(work.activations).toBe(1);
    expect(work.longest).toBe(3);
    expect(units.filter(u => u.body.hp > 0)).toEqual([units[3]]);
    const drone = recruit('scout', 'drone', 5, route, 8, 0, 1);
    strike(drone, [drone], 6, 100);
    expect(drone.body.hp).toBe(1);
    strike(drone, [drone], 7, 1);
    expect(drone.body.hp).toBe(0);
  });

  it('can deliberately lift the one-charge limit without spending a second volley', () => {
    for (const perContact of [false, true]) {
      const units = [scout(1), scout(2)];
      const work = new Workshop(units, { perContact });
      const source = weapon();
      source.recipe = { casing: 'contact', filling: 'gas' };
      for (const u of units) work.hit(source, u, 1, 10);
      expect(work.activations).toBe(perContact ? 2 : 1);
      expect(units[0].body.hp).toBe(11);
      expect(units[1].body.hp).toBe(perContact ? 11 : 6);
      work.land(2);
      expect(units[0].body.hp).toBeCloseTo(11 - (perContact ? 3.6 : 1.8));
    }
  });

  it('can separate a handoff between copies from one between different families', () => {
    for (const crossFamily of [false, true]) {
      const unit = recruit('heavy', 'heavy', 1, route, 8, 0, 1);
      const work = new Workshop([unit], { crossFamily });
      const source: Source = { ...weapon(), recipe: { casing: 'handoff', filling: 'gas' }, kind: 'gun' };
      work.hit(source, unit, 1, 10);
      work.hit({ ...source, cell: 9 }, unit, 2, 10);
      work.hit({ ...source, cell: 10, kind: 'mortar' }, unit, 3, 10);
      expect(work.activations).toBe(crossFamily ? 1 : 2);
    }
  });

  it('exercises all fillings against a group without non-finite effects', () => {
    for (const recipe of recipes.filter(r => r.casing === 'contact')) {
      const units = [scout(1), recruit('heavy', 'bunker', 2, route, 8, 0, 1)];
      const work = new Workshop(units, {});
      work.hit({ ...weapon(), recipe }, units[1], 10, 30);
      for (let t = 11; t <= 50; t++) work.land(t);
      expect(work.activations).toBe(1);
      for (const u of units) expect(Number.isFinite(u.body.hp)).toBe(true);
    }
  });
});

it('gives every base weapon an independent attack before assembly or upgrades', () => {
  for (const kind of families) {
    const unit = recruit('guard', 'guard', 1, route, 8, 0, 1);
    const w = weapons[kind];
    unit.progress = (w.shape === 'mortar' ? w.range : Math.max(2, Math.ceil(w.minRange))) * UNITS;
    Object.assign(unit.body, routePoint(route, unit.progress, 8));
    const b = new Battery(kind, { cell: 0, x: 0.5, y: 0.5, facing: 0, score: 1 }, 0);
    const work = new Workshop([unit], {});
    b.fire(work, 1, 8);
    for (let t = 2; t <= 25; t++) work.land(t);
    expect(b.salvo, kind).toBe(1);
    expect(unit.body.shield, kind).toBeLessThan(ENEMY.guard.shield);
  }
});

it('keeps archived families out of every Forge input, including deferred or unaffordable orders', () => {
  expect(PLAYABLE_TOWERS).toEqual(['gun', 'mortar', 'tesla', 'laser', 'cannon', 'pump']);
  for (const kind of PLAYABLE_TOWERS) expect(families).toContain(kind);
  const map = board(1), scenario = encounter('convoy', 1, false);
  const recipe = { casing: 'contact', filling: 'gas' } as const;
  for (const id of ['frost', 'missile']) {
    const family = id as Weapon; // Simulate an old JS caller.
    expect(families).not.toContain(id);
    const error = 'Unavailable Forge weapon: ' + id;
    expect(() => forgeTrial(map, scenario, { opening: [family], repeat: [] })).toThrow(error);
    expect(() => forgeTrial(map, scenario, { opening: ['laser', 'laser'], repeat: [family] })).toThrow(error);
    expect(() => forgeTrial(map, scenario, { repeat: [] },
      { specialise: { family, branch: 'deep', kills: 1000 } })).toThrow(error);
    const salvage = [{ kills: 0, choices: [recipe] }];
    expect(() => forgeTrial(map, scenario, {
      repeat: [], salvage, choose: () => ({ make: { family, recipe } }),
    })).toThrow(error);
    expect(() => forgeTrial(map, scenario, {
      repeat: [], salvage, choose: () => ({ make: { family: 'gun', recipe }, next: { repeat: [family] } }),
    })).toThrow(error);
  }
});

describe('matched runs', () => {
  it('keeps choices paired when changing drop timing, independent of the enemy schedule', () => {
    const drops = salvage(8, 1);
    expect(drops.map(d => d.kills)).toEqual([4, 32, 60]);
    expect(salvage(8, 0.04).map(d => d.choices)).toEqual(drops.map(d => d.choices));
    for (const d of drops) expect(new Set(d.choices.map(r => JSON.stringify(r))).size).toBe(4);
    for (const army of ['convoy', 'swarm', 'raid'] as const) {
      const plain = encounter(army, 8, false);
      const varied = encounter(army, 8);
      expect(varied.arrivals.map(a => ({ ...a, trait: a.kind }))).toEqual(plain.arrivals);
      expect(varied.arrivals.every(a => options(a.kind).includes(a.trait))).toBe(true);
    }
  });

  it('matches a four-purchase stop with two distinct forks in the live engine', () => {
    const map = board(927000);
    const result = forgeTrial(map, encounter('convoy', 927000, false),
      { opening: ['tesla', 'gun', 'tesla', 'gun'], repeat: [] },
      { specialise: [
        { family: 'tesla', branch: 'surge', kills: 0 },
        { family: 'gun', branch: 'shatter', kills: 0 },
      ] });
    expect(result.sites).toHaveLength(4);
    const live = new Battle(map.island, 'convoy');
    for (let tick = 0; tick < result.tick; tick++) {
      for (const [i, cell] of result.sites.entries()) {
        const kind = result.kinds[i] as TowerKind;
        if (result.times[i] === tick) expect(live.command({ type: 'build', kind, cell })).toBeNull();
        if (result.upgrades[i] === tick) {
          const branch = kind === 'tesla' ? 'surge' : 'shatter';
          expect(live.command({ type: 'specialise', branch, cell })).toBeNull();
        }
      }
      if (!tick) expect(live.command({ type: 'start' })).toBeNull();
      live.step();
    }
    const { hp, tick, kills, scrap, guns } = live.snapshot();
    expect(guns.every(g => g.branch)).toBe(true);
    expect(result).toMatchObject({ hp, tick, kills, scrap });
  });

  it('replays the blind shopping list exactly in the live engine', () => {
    const map = board(3), army = 'convoy';
    const result = forgeTrial(map, encounter(army, 0, false), { repeat: ['tesla', 'cannon', 'gun'] });
    const live = new Battle(map.island, army);
    let cursor = 0;
    for (let tick = 0; tick < 7200; tick++) {
      while (result.times[cursor] === tick) {
        const cell = result.sites[cursor];
        const kind = result.kinds[cursor++] as TowerKind;
        expect(live.command({ type: 'build', kind, cell })).toBeNull();
      }
      if (!tick) expect(live.command({ type: 'start' })).toBeNull();
      live.step();
    }
    const { hp, tick, kills, scrap } = live.snapshot();
    expect(result).toMatchObject({ hp, tick, kills, scrap });
  });

  it('charges each fitted copy only after discovery and does not carry inventions into a retry', () => {
    const map = board(0), scenario = encounter('raid', 4);
    const plan = fixed('tesla', { casing: 'contact', filling: 'gas' });
    const first = forgeTrial(map, scenario, plan, { fit: 10 });
    expect(first.fits.length).toBeGreaterThan(1);
    expect(first.fits.every(at => at >= first.assembled[0])).toBe(true);
    expect(first.sites.every(c => map.island.cells[c] === 'ready')).toBe(true);
    expect(new Set(first.sites).size).toBe(first.sites.length);
    const income = START_SCRAP + first.bounty + WAVE_INCOME * Math.min(7, Math.floor(first.tick / WAVE_TICKS));
    expect(first.scrap + first.fitting + first.kinds.length * weapons.tesla.cost).toBe(income);
    expect(first.fitting).toBe(first.fits.length * 10);
    expect(forgeTrial(map, scenario, plan, { single: true }).fits).toHaveLength(1);
    const dry = forgeTrial(map, scenario, fixed('tesla', plan.salvage![0].choices[0], 10000));
    expect(dry).toEqual(forgeTrial(map, scenario, { repeat: ['tesla'] }));
    expect(forgeTrial(map, scenario, plan, { fit: 10 })).toEqual(first);
    expect(first.kills * ENEMY.scout.bounty).toBeLessThanOrEqual(first.bounty);
  });
});
