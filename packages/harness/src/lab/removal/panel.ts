import { generateCellIsland, MAX_HP, WAVES, type Population } from '@ascii-defense/engine';
import { arsenalMap } from '../crossingSweepArsenal';
import { plans, price, trial } from './orders';

export const armies = Object.keys(WAVES) as Population[];
export const orders = plans();
export interface Settings {
  start: number;
  train: number;
  test: number;
  cap: number | null;
  links: boolean;
}

export interface Panel {
  settings: Settings;
  revision: string;
  orderIds: string[];
  rows: Row[];
}
export interface Row {
  seed: number;
  army: Population;
  fights: ReturnType<typeof trial>[];
}

export function checkSettings({ start, train, test, cap, links }: Settings) {
  if (![start, train, test].every(Number.isSafeInteger) || start < 0 || train < 1 || test < 1 ||
    start + train + test > 1000000 || typeof links !== 'boolean' ||
    (cap !== null && (!Number.isSafeInteger(cap) || cap < 1))) {
    throw Error('Need two nonempty samples, playable island codes and an optional positive spending limit');
  }
}

// Every strategy sees the same island and each army. No choice depends on
// what other purchases were legal, so we can simulate once and filter later.
export function measure(seed: number, settings: Settings): Row[] {
  const map = arsenalMap(generateCellIsland(seed));
  return armies.map(army => ({
    seed, army,
    fights: orders.map(plan => trial(map, plan, army, settings.cap ?? Infinity, settings.links)),
  }));
}

export function checkPanel({ settings, orderIds, rows }: Panel) {
  checkSettings(settings);
  if (orderIds.length !== orders.length || orders.some(({ id }, i) => orderIds[i] !== id))
    throw Error('Order registry changed. Run a new comparison.');
  const { start, train, test, cap } = settings;
  const seen = new Set<string>();
  for (const { seed, army, fights } of rows) {
    const key = seed + '/' + army;
    if (!Number.isInteger(seed) || seed < start || seed >= start + train + test ||
        !armies.includes(army) || seen.has(key) || fights.length !== orders.length) {
      throw Error('Broken pairing at ' + key);
    }
    seen.add(key);
    for (const [i, r] of fights.entries()) {
      const { opening, repeat } = orders[i];
      const matches = Array.isArray(r.buys) && r.buys.every(({ kind, branch }, j) => {
        const expected = opening[j] ?? repeat;
        return expected.kind === kind && (expected.branch === branch ||
          (branch === null && j === r.buys.length - 1));
      });
      if (!Number.isInteger(r.hp) || r.hp < 0 || r.hp > MAX_HP || r.won !== (r.hp > 0) ||
          !Number.isInteger(r.spent) || r.spent < 0 || r.spent > (cap ?? Infinity) ||
          !matches || r.spent !== r.buys.reduce((sum, p) => sum + price(p), 0)) {
        throw Error('Invalid battle outcome at ' + key);
      }
    }
  }
  if (seen.size !== (train + test) * armies.length) throw Error('Incomplete island bank');
}
