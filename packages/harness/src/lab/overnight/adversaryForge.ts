import { board } from '../forge/board';
import { weapons } from '../forge/catalogue';
import { encounter } from '../forge/encounter';
import { forgeTrial, type Plan } from '../forge/trial';
import { armies } from './adversary';
import { firstHand, menu, opening } from './inventions';

// Keep the Glass-denied trigger pair. Substitute Gas for Dust in the
// original offer. Both arms learn it and switch orders at the same check.
const hand = firstHand(true);
hand.fillings[1] = 'gas';
const plan: Plan = {
  opening, repeat: [], salvage: [{ kills: 10, choices: menu(hand, 'parts') }],
  choose: () => ({
    make: { family: 'repeater', recipe: { casing: 'grip', filling: 'gas' } },
    next: { repeat: ['repeater'] },
  }),
};

export function measureRepeater(seed: number) {
  const map = board(seed);
  return armies.map(army => {
    const scenario = encounter(army, seed);
    function run(inert: boolean) {
      const result = forgeTrial(map, scenario, plan, { pressure: 1.5, fit: 0, inert });
      const { kinds, assembled, fitting, fits, activations } = result;
      if (assembled.length !== 1 || kinds[2] !== 'repeater' || kinds.slice(2).some(w => w !== 'repeater') ||
          fitting !== 0 || fits.length !== (inert ? 0 : kinds.length - 2) || (inert && activations))
        throw Error('Unexpected Repeater order on ' + seed + '/' + army);
      return { ...result, spent: kinds.reduce((s, w) => s + weapons[w].cost, 0) };
    }
    const plain = run(true), gas = run(false);
    if (plain.assembled[0] !== gas.assembled[0] ||
        [0, 1, 2].some(i => plain.sites[i] !== gas.sites[i] || plain.times[i] !== gas.times[i]))
      throw Error('Unmatched first purchase on ' + seed + '/' + army);
    return { seed, army, plain, gas };
  });
}
