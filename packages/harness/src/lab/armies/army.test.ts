import { describe, expect, it } from 'vitest';
import { Battle, MAX_HP, TICK_HZ, WAVES, WAVE_TICKS, type Relic } from '@ascii-defense/engine';
import { spawn, UNITS } from '../../../../engine/src/crossing/foes';
import { armies, bounty, formation } from './formations';
import { bases, board, deploy, family, type Order } from './positions';
import { trial } from './trial';
import { progressOn, Volley } from './weapons';

const solo = { schedule: 'escort', links: 'none', purse: 0, waves: 1, budget: 180 } as const;

it('has independent approaches and one shared road even with different path lengths', () => {
  const upper = [1, 6, 11, 12, 13, 14];
  const lower = [17, 12, 13, 14];
  const before = spawn('guard', 1, upper, 5, 0, 3 * UNITS - 1);
  const after = spawn('guard', 2, upper, 5, 0, 3 * UNITS + 1);
  expect(progressOn(lower, before)).toBe(Infinity);
  expect(progressOn(lower, after)).toBe(UNITS + 1);
  expect(progressOn(upper, spawn('scout', 3, lower, 5, 0, UNITS))).toBe(3 * UNITS);
});

it('never overruns a launch or gives a missed bounty to a later wave', () => {
  for (const pop of armies) for (const schedule of ['live', 'march', 'escort', 'ramp'] as const) {
    for (let i = 0; i < WAVES[pop].length; i++) {
      const rows = formation(pop, i, schedule);
      expect(rows[0].at).toBeGreaterThanOrEqual(i * WAVE_TICKS);
      expect(rows.at(-1)!.at).toBeLessThan((i + 1) * WAVE_TICKS);
      expect(bounty(rows)).toBeGreaterThan(0);
    }
  }
  const map = board(0);
  const empty = trial(map, 'swarm', [], { ...solo, purse: 60 });
  expect(empty.earned).toBe(0);
  expect(empty.leaked).toBe(24);
  expect(trial(map, 'swarm', ['mortar'], { ...solo, purse: 60 }).earned).toBeLessThanOrEqual(60.000001);
});

it('buys the base first, obeys the budget and never builds on a relic', () => {
  const map = board(3);
  const orders = ['rotary', 'mortar', 'tesla'] as const;
  const guns = deploy(map, [...orders], 'all');
  expect(guns[0].active).toBe(false);
  expect(new Set(guns.map(g => g.site.cell)).size).toBe(3);
  expect(guns.every(g => map.island.cells[g.site.cell] === 'ready')).toBe(true);
  const single = trial(map, 'raid', [...orders], { ...solo, budget: 60 });
  const basic = trial(map, 'raid', ['gun'], { ...solo, budget: 60 });
  expect(single.sites).toEqual(basic.sites);
  expect(single.shots[0]).toBe(basic.shots[0]);
  expect(single.leaked).toBe(basic.leaked);
});

describe('model checks', () => {
  it('can repeat the same purchases after playing a different army', () => {
    const map = board(1);
    const rules = { ...solo, budget: undefined, waves: 8, links: 'haste' as Relic, purse: 60 };
    const first = trial(map, 'raid', bases, rules);
    trial(map, 'convoy', bases, rules);
    expect(trial(map, 'raid', bases, rules)).toEqual(first);
    expect(first.earned).toBeLessThanOrEqual(480.000001);
  });

  it('matches live Gunner and Tesla opening volleys with identical placements and no relics', () => {
    for (const seed of [0, 6, 8]) {
      const map = board(seed);
      for (const orders of [['gun', 'gun', 'gun'], ['gun', 'tesla']] as Order[][]) {
        const live = new Battle(map.island, 'raid');
        const model = trial(map, 'raid', orders, { ...solo, schedule: 'live' });
        for (const [i, cell] of model.sites.entries()) {
          const kind = family(orders[i]);
          if (kind !== 'gun' && kind !== 'tesla') throw new Error('Expected a shared weapon');
          expect(live.command({ type: 'build', kind, cell })).toBeNull();
        }
        expect(live.command({ type: 'start' })).toBeNull();
        expect(model.tick).toBeLessThan(WAVE_TICKS);
        for (let t = 0; t < model.tick; t++) live.step();
        const f = live.snapshot();
        expect(f.remaining).toBe(0);
        expect(model.kills).toBe(f.kills);
        expect(model.leaked).toBe(MAX_HP - f.hp);
        expect(model.scrap).toBe(f.scrap);
      }
    }
  });

  it('Crimp exposes only the next direct hit and never strips armour', () => {
    const map = board(0);
    const [press, gun] = deploy(map, ['crimp', 'gun'], 'none');
    press.active = true;
    const route = press.road;
    const e = spawn('heavy', 1, route, map.island.width, 0, route.indexOf(press.site.anchor) * UNITS);
    const fire = new Volley(map.island.width, [e]);
    fire.fire(press, 1);
    const after = e.body.hp;
    expect(after).toBeLessThan(e.body.maxHp);
    gun.site = { ...gun.site, x: e.body.x, y: e.body.y };
    fire.fire(gun, 2);
    expect(after - e.body.hp).toBe(gun.damage);
    fire.fire(gun, 2 + TICK_HZ);
    expect(after - e.body.hp).toBe(2 * gun.damage - 4);
  });
});

it('buys extra base towers when the first specialisation waits for a later wave', () => {
  const map = board(0);
  const plan: Order[] = ['rivet', 'rivet', 'rivet'];
  expect(trial(map, 'convoy', plan, solo).count).toBe(2);
  const delayed = trial(map, 'convoy', plan, { ...solo, wait: 1 });
  expect(delayed.count).toBe(3);
  expect(delayed).toEqual(trial(map, 'convoy', ['gun', 'gun', 'gun'], solo));
});

it('charges each runner only once and pays nothing for killing reinforcements', () => {
  const map = board(5);
  const raid = { ...solo, schedule: 'ramp', purse: 60 } as const;
  const empty = trial(map, 'raid', [], raid);
  const ward = trial(map, 'raid', [], { ...raid, signal: 'shield' });
  const call = trial(map, 'raid', [], { ...raid, signal: 2 });
  expect(ward.calls).toBe(12);
  expect(ward.leaked).toBe(empty.leaked);
  expect(call.leaked).toBe(empty.leaked + 24);
  const armed = trial(map, 'raid', ['press', 'press'], { ...raid, signal: 'shield', split: 2 });
  expect(armed.calls).toBeLessThan(ward.calls);
  const extra = trial(map, 'raid', ['laser', 'pump', 'pump'], { ...raid, budget: 270, signal: 2 });
  expect(extra.calls).toBeGreaterThan(0);
  expect(extra.kills).toBeGreaterThan(12);
  expect(extra.earned).toBeLessThanOrEqual(60.000001);
});

it('resets the Riveter when the Gunner switches targets', () => {
  const map = board(1);
  const [gun] = deploy(map, ['rivet'], 'none');
  gun.active = true;
  const create = (id: number) => spawn('heavy', id, gun.road, map.island.width, 0);
  const lead = create(1), next = create(2);
  gun.site = { ...gun.site, x: lead.body.x, y: lead.body.y };
  const volley = new Volley(map.island.width, [lead, next]);
  for (let n = 0; n < 5; n++) volley.fire(gun, 1 + n * 10);
  expect(lead.body.hp).toBe(lead.body.maxHp - (4 + 8 + 12 + 16 + 16));
  lead.body.hp = 0;
  volley.fire(gun, 51);
  expect(next.body.hp).toBe(next.body.maxHp - 4);
});

it('keeps the alternative Press cadence local to that trial', () => {
  const map = board(6000);
  const [quick] = deploy(map, ['press'], 'none', 0, true);
  const [single] = deploy(map, ['press'], 'none');
  expect([quick.damage, quick.interval]).toEqual([24, 10]);
  expect([single.damage, single.interval]).toEqual([44, 20]);
  expect(quick.site).toEqual(single.site);
});
