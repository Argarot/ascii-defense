import {
  START_SCRAP, WAVE_INCOME, generateCellIsland, populationFor, type Island, type Population,
} from '@ascii-defense/engine';
import { arsenalMap, playOrder } from '../crossingSweepArsenal';
import { price, type Purchase } from '../removal/orders';

const tesla: Purchase = { kind: 'tesla', branch: null };
const cannon: Purchase = { kind: 'cannon', branch: null };
const openings = {
  repeat: [],
  support: [tesla, cannon],
  surge: [{ kind: 'tesla', branch: 'surge' }, cannon],
} satisfies Record<string, Purchase[]>;

// Same rule as crossing-blind.mjs, even for pads with nothing in range.
// The arsenal runner handles the real shop, clock and branch payment.
export function junctionMap(island: Island) {
  const { width, routes: [a, b] } = island;
  const join = a.find(cell => b.includes(cell));
  if (join === undefined) throw Error('No junction on island ' + island.seed);
  const distance = (cell: number) =>
    (cell % width - join % width) ** 2 + (Math.floor(cell / width) - Math.floor(join / width)) ** 2;
  const sites = island.cells.flatMap((terrain, cell) =>
    terrain === 'ready' ? [{ cell, score: -distance(cell), prism: false }] : []);
  sites.sort((x, y) => y.score - x.score || x.cell - y.cell);
  return { ...arsenalMap(island), sites: () => sites };
}

export function fight(map: ReturnType<typeof junctionMap>, army: Population, plan: keyof typeof openings) {
  const { frame, inputs, hpAt6 } = playOrder(map, openings[plan], false, army, Infinity, tesla);
  const { guns, phase, wave, tick, hp, maxHp, scrap } = frame;
  const spent = guns.reduce((sum, gun) => sum + price(gun), 0);
  const bounty = scrap + spent - START_SCRAP - (wave - 1) * WAVE_INCOME;
  const second = inputs.filter(i => i.action.type === 'build')[1]?.tick;
  return { won: phase === 'won', full: hp === maxHp, hp, hpAt6, wave, tick,
    spent, bounty, towers: guns.length, second, inputs };
}

export const armies: Population[] = ['convoy', 'swarm', 'raid'];
export function measure(seed: number) {
  const map = junctionMap(generateCellIsland(seed));
  return armies.map(army => {
    const repeat = fight(map, army, 'repeat');
    const support = fight(map, army, 'support');
    const surge = fight(map, army, 'surge');
    // One question before launch. No selection based on the result.
    const forecast = army === 'convoy' ? support : repeat;
    return { seed, army, natural: army === populationFor(seed), repeat, support, surge, forecast };
  });
}
