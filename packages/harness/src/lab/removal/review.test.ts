import { expect, it } from 'vitest';
import { MAX_HP, PLAYABLE_TOWERS, START_SCRAP, TOWERS, WAVE_INCOME, generateCellIsland } from '@ascii-defense/engine';
import { board, play } from '../brute/policy';
import { arsenalMap } from '../crossingSweepArsenal';
import { armies, checkPanel, orders, type Panel, type Row } from './panel';
import { price, trial } from './orders';
import { compare, forkEffects, legal, report } from './review';

function sample(): Panel {
  return {
    revision: 'fixture', orderIds: orders.map(p => p.id),
    settings: { start: 1, train: 1, test: 1, cap: null },
    rows: [1, 2].flatMap(seed => armies.map(army => ({
      seed, army, fights: orders.map(({ opening, repeat }) => {
        const first = opening[0] ?? repeat;
        return { won: false, hp: 0, spent: price(first), buys: [first], wave: 1, kills: 0, tick: 1 };
      }),
    }))),
  };
}

function result(row: Row, id: string, hp: number) {
  const r = row.fights[orders.findIndex(p => p.id === id)];
  Object.assign(r, { hp, won: hp > 0 });
  return r;
}

it('rejects invalid cuts and drops intentions, including later or unfunded specialisations', () => {
  const n = PLAYABLE_TOWERS.length;
  expect(legal(['upgrades'])).toHaveLength(n * n + n - 1);
  expect(legal(['mortar', 'surge']).map(i => orders[i].id))
    .toEqual(orders.map(o => o.id).filter(id => !/mortar|surge/.test(id)));
  expect(() => legal(['unknown'])).toThrow(/Expected cuts/);
  expect(() => legal([...PLAYABLE_TOWERS])).toThrow(/No legal/);
});

it('freezes plans on the first island and selects a legal substitute from the same training set', () => {
  const panel = sample();
  const train = panel.rows.filter(r => r.seed === 1);
  const test = panel.rows.filter(r => r.seed === 2);
  for (const r of train) {
    result(r, 'pump*', 12);
    result(r, 'gun*', r.army === 'raid' ? MAX_HP : 0);
  }
  for (const r of test) {
    result(r, 'gun*', 7);
    result(r, 'tesla*', MAX_HP);
  }
  const base = compare(train, test, []);
  expect(base.fixed).toBe('pump*');
  expect(base.readings.every(r => !r.fixed.won && r.best === MAX_HP)).toBe(true);
  expect(base.readings.filter(r => r.informed.won).map(r => r.army)).toEqual(['raid']);
  expect(compare(train, test, ['pump']).fixed).toBe('gun*');
  expect(report(panel, ['pump'])).toContain(' +3 -0 ');
});

it('reports branch rescues and reversals separately and omits an unfunded fork', () => {
  const { rows } = sample();
  result(rows[0], 'mortar.siege>gun*', 1);
  result(rows[1], 'mortar>gun*', 1);
  result(rows[2], 'mortar.siege>gun*', 1);
  result(rows[2], 'mortar.wide>gun*', 1);
  const last = result(rows[3], 'mortar.siege>gun*', 1);
  last.buys = [{ kind: 'mortar', branch: null }];
  last.spent = TOWERS.mortar.cost;
  expect(forkEffects(rows).find(x => x.id === 'siege')).toMatchObject({
    gained: 2, lost: 1, funded: rows.length * PLAYABLE_TOWERS.length - 1,
    unique: ['1/' + rows[0].army + '/gun'],
  });
});

it('refuses unpaired, stale or mislabelled results before scoring', () => {
  const panel = sample();
  expect(() => checkPanel(panel)).not.toThrow();
  const invalid = (edit: (p: Panel) => void) => {
    const p = sample();
    edit(p);
    expect(() => checkPanel(p)).toThrow();
  };
  invalid(p => p.rows.pop());
  invalid(p => { p.rows[0] = p.rows[1]; });
  invalid(p => { p.settings.start = -1; });
  invalid(p => p.orderIds.reverse());
  invalid(p => { p.rows[0].fights[0].hp = 1; });
  invalid(p => { p.rows[0].fights[0].spent++; });
  invalid(p => p.rows[0].fights.reverse());
  invalid(p => { p.settings.cap = 1; });
});

it('can replay every unmodified family in a real battle without relics or upgrades', () => {
  const map = arsenalMap(generateCellIsland(821000));
  for (const order of orders.filter(o => !o.opening.length && !o.repeat.branch)) {
    const stop = price(order.repeat);
    const fight = trial(map, order, 'convoy', stop);
    expect(fight.buys).toEqual([order.repeat]);
    expect(fight).toEqual(trial(map, order, 'convoy', stop));
  }
});

it('keeps wave grants in reserve while allowing new kills to pay for the same list', () => {
  const map = board(generateCellIsland(824011));
  const policy = { repeat: ['tesla'] as const, stop: 6 };
  const live = play(map, policy, 'raid');
  const held = play(map, { ...policy, reserveWaveIncome: true }, 'raid');
  expect(held.frame.scrap).toBeGreaterThanOrEqual(WAVE_INCOME * (held.frame.wave - 1));
  expect(held.spent).toBeLessThanOrEqual(START_SCRAP + held.bounty);
  expect(held.spent).toBeGreaterThan(START_SCRAP);
  const purchases = (run: typeof live) => run.frame.guns.map(g => g.cell);
  expect(purchases(held)).toEqual(purchases(live).slice(0, held.frame.guns.length));
});
