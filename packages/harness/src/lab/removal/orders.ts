import { BRANCH_COST, TOWERS, type Branch, type Population, type TowerKind } from '@ascii-defense/engine';
import { type arsenalMap, playOrder } from '../crossingSweepArsenal';

export interface Purchase { kind: TowerKind; branch: Branch | null }
export interface Plan { id: string; opening: Purchase[]; repeat: Purchase }

export function price({ kind, branch }: Purchase) {
  return TOWERS[kind].cost + (branch ? BRANCH_COST : 0);
}

function plan(opening: Purchase[], repeat: Purchase): Plan {
  const id = [...opening, repeat].map(({ kind, branch }) => branch ? kind + '.' + branch : kind).join('>') + '*';
  return { id, opening: opening.map(p => ({ ...p })), repeat: { ...repeat } };
}

/** Try every ordered pair. A>A* is just A*. Also let each repeat buy
 * the cheapest base once as its second purchase before continuing. */
export function plans(): Plan[] {
  const kinds = (Object.keys(TOWERS) as TowerKind[]).sort();
  const choices: Purchase[] = kinds.flatMap(kind => [
    { kind, branch: null }, ...TOWERS[kind].branches.map(({ id }) => ({ kind, branch: id })),
  ]);
  const cheap = choices.reduce((a, b) => price(a) <= price(b) ? a : b);
  const result: Plan[] = [];
  for (const first of choices) {
    for (const repeat of choices) result.push(plan(first === repeat ? [] : [first], repeat));
    if (first !== cheap) result.push(plan([first, cheap], first));
  }
  return result;
}

export function trial(map: ReturnType<typeof arsenalMap>, plan: Plan, population: Population, budget: number, links = false) {
  const { frame } = playOrder(map, plan.opening, links, population, budget, plan.repeat);
  const { hp, phase, tick, wave, kills, guns } = frame;
  // playOrder never sells. Guns retain build order and any unfunded branch stays null.
  const buys = guns.map(({ kind, branch }) => ({ kind, branch }));
  const spent = buys.reduce((sum, p) => sum + price(p), 0);
  if (spent > budget) throw new Error('Order exceeded spending cap on seed ' + map.island.seed);
  return { hp, won: phase === 'won', spent, tick, wave, kills, buys };
}
