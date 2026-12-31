import { expect, it } from 'vitest';
import { WAVE_TICKS } from '@ascii-defense/engine';
import { board } from '../forge/board';
import { encounter } from '../forge/encounter';
import { fight, firstHand, menu, plan, secondHand } from './inventions';

it('deals the same four outcomes and displaces only one fresh ingredient', () => {
  for (const denied of [true, false]) {
    const first = firstHand(denied);
    const fresh = secondHand(4, denied, 'fresh');
    const trigger = secondHand(4, denied, 'trigger');
    const payload = secondHand(4, denied, 'payload');
    expect(trigger).toEqual({ casings: [denied ? 'static' : 'grip', fresh.casings[1]], fillings: fresh.fillings });
    expect(payload).toEqual({ casings: fresh.casings, fillings: [denied ? 'skip' : 'dust', fresh.fillings[1]] });
    for (const hand of [first, fresh, trigger, payload]) {
      const parts = new Set(menu(hand, 'parts'));
      expect(parts).toEqual(new Set(menu(hand, 'cards')));
      expect(parts).toEqual(new Set([...menu(hand, 'diagonal'), ...menu(hand, 'crossed')]));
      expect(new Set(hand.casings).size * new Set(hand.fillings).size).toBe(4);
      if (denied) expect(hand.casings).not.toContain('glass');
    }
  }
});

it('reuses only equivalent orders on the study panel', () => {
  for (let seed = 82600; seed <= 82623; seed++) for (const denied of [true, false]) {
    for (const spare of [undefined, 'trigger', 'payload'] as const) {
      const parts = plan(seed, denied, 'parts', spare).orders;
      expect(parts).toEqual(plan(seed, denied, 'cards', spare).orders);
      if (!spare) expect(parts).toEqual(plan(seed, denied, 'diagonal').orders);
      if (!denied && spare === 'payload') expect(parts).toEqual(plan(seed, denied, 'parts', spare, 'gunner').orders);
    }
  }
});

it('preserves the actual order through a change of menu and honours the spare at wave four', () => {
  const map = board(82600), scenario = encounter('convoy', 82600);
  for (const denied of [true, false]) {
    const spare = denied ? 'trigger' : 'payload';
    const parts = plan(82600, denied, 'parts', spare);
    const cards = plan(82600, denied, 'cards', spare);
    expect(parts.orders).toEqual(cards.orders);
    const part = fight(map, scenario, parts);
    expect(fight(map, scenario, cards)).toEqual(part);
    expect(part.assembled[1]).toBe(3 * WAVE_TICKS);
    expect(part.kinds.slice(0, 3)).toEqual(['tesla', 'gun', denied ? 'repeater' : 'iris']);
    expect(part.learned[1].recipe).toMatchObject(denied ? { casing: 'static' } : { filling: 'dust' });
    expect(part.kinds[part.times.findIndex(t => t >= 3 * WAVE_TICKS)]).toBe(denied ? 'tesla' : 'gun');
  }
});
