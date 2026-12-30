import {
  Battle, START_SCRAP, TOWERS, WAVES, WAVE_INCOME, generateCellIsland,
  type Branch, type Population, type TowerKind,
} from '@ascii-defense/engine';
import { arsenalMap, playOrder } from '../crossingSweepArsenal';
import { price, type Purchase } from '../removal/orders';

const gun: Purchase = { kind: 'gun', branch: null };
const opening: Purchase[] = [{ kind: 'tesla', branch: null }, gun];
export const families = (Object.keys(TOWERS) as TowerKind[]).filter(k => TOWERS[k].branches.length);
export const armies = Object.keys(WAVES) as Population[];
// Include the most expensive pair. This limits total outlay, never grants money.
export const cap = opening.reduce((sum, p) => sum + price(p), 0) +
  2 * Math.max(...families.map(kind => TOWERS[kind].cost));
type Choice = 'copy' | 'save' | Branch;

// Third tower always occupies its best *base* site, even for a specialist.
// Then buy a branch, wait for another copy or go straight to cheap support.
export function compare(map: ReturnType<typeof arsenalMap>, army: Population, kind: TowerKind, budget: number) {
  const baseMap = { ...map, sites: (weapon: TowerKind) => map.sites(weapon, null) };
  const base = { kind, branch: null };
  function buy(choice: Choice) {
    const branch = choice === 'copy' || choice === 'save' ? null : choice;
    const list = [...opening, { kind, branch }];
    if (choice === 'copy') list.push(base);
    const { frame, inputs, hpAt6 } = playOrder(baseMap, list, false, army, budget, gun);
    const { hp, guns, tick, wave, scrap, phase } = frame;
    const spent = guns.reduce((sum, p) => sum + price(p), 0);
    if (spent > budget || (hp > 0) !== (phase === 'won')) throw Error('Invalid outcome on ' + map.island.seed);
    const bounty = scrap + spent - START_SCRAP - (wave - 1) * WAVE_INCOME;
    const buys = inputs.filter(i => i.action.type !== 'start');
    const funded = branch ? guns[2]?.branch === branch : guns[3]?.kind === (choice === 'copy' ? kind : 'gun');
    return { choice, hp, hpAt6, spent, bounty, wave, tick, funded, actionTick: buys[3]?.tick, inputs };
  }
  const copy = buy('copy');
  // With Gunner as the subject, both non-specialists repeat Gunner forever.
  const save = kind === gun.kind ? { ...copy, choice: 'save' as const } : buy('save');
  const branches = TOWERS[kind].branches.map(b => buy(b.id));
  return { seed: map.island.seed, army, kind, budget, copy, save, branches };
}

export function measure(seed: number, budget = Infinity, subjects = families) {
  const map = arsenalMap(generateCellIsland(seed));
  return armies.flatMap(army => subjects.map(kind => compare(map, army, kind, budget)));
}

// One-island diagnostic only. A tenth kill is a reference point for the
// discovery comparison. It gives no reward beyond the normal bounty.
type Pairing = ReturnType<typeof compare>;
export function replay({ seed, army }: Pairing, result: Pairing['copy']) {
  const battle = new Battle(generateCellIsland(seed), army);
  let tenth, breach, cashAtChoice;
  let index = 0;
  for (let tick = 0; tick < result.tick; tick++) {
    while (result.inputs[index]?.tick === tick) {
      const input = result.inputs[index++];
      if (index === 5) cashAtChoice = battle.snapshot().scrap; // Three builds and start precede the choice.
      const error = battle.command(input.action);
      if (error) throw Error(error + ' during replay on ' + seed);
    }
    battle.step();
    if (!tenth || !breach) {
      const frame = battle.snapshot();
      if (!tenth && frame.kills >= 10) tenth = { tick: frame.tick, kills: frame.kills, cash: frame.scrap };
      if (!breach && frame.hp < frame.maxHp) breach = { tick: frame.tick, hp: frame.hp };
    }
  }
  const end = battle.snapshot();
  const bounty = end.scrap + result.spent - START_SCRAP - (end.wave - 1) * WAVE_INCOME;
  if (index !== result.inputs.length || end.tick !== result.tick || end.hp !== result.hp ||
    bounty !== result.bounty || end.phase !== (result.hp ? 'won' : 'lost')) throw Error('Replay mismatch on ' + seed);
  return { tenth, breach, cashAtChoice };
}
