import { createRng, WAVE_TICKS } from '@ascii-defense/engine';
import { type Board } from '../forge/board';
import { type Weapon } from '../forge/catalogue';
import { type Encounter } from '../forge/encounter';
import { cases, loads, type Casing, type Filling, type Recipe } from '../forge/parts';
import { forgeTrial, type Invention, type Plan } from '../forge/trial';

export type Spare = 'trigger' | 'payload' | 'fresh';
type Hand = { casings: Casing[]; fillings: Filling[] };
type Menu = 'parts' | 'cards' | 'crossed' | 'diagonal';

export function firstHand(denied: boolean): Hand {
  return { casings: [denied ? 'static' : 'glass', 'grip'], fillings: ['skip', 'dust'] };
}

// A spare displaces one new part of the same kind. A guaranteed absence
// stays absent. The seed supplies the same two fresh pairs in all arms.
export function secondHand(seed: number, denied: boolean, spare: Spare): Hand {
  const rng = createRng(seed).stream('drafts');
  const casings = rng.shuffle(cases.filter(c => !['glass', 'grip', 'static'].includes(c))).slice(0, 2);
  const fillings = rng.shuffle(loads.filter(f => !['dust', 'skip'].includes(f))).slice(0, 2);
  if (spare === 'trigger') casings[0] = denied ? 'static' : 'grip';
  if (spare === 'payload') fillings[0] = denied ? 'skip' : 'dust';
  return { casings, fillings };
}

export function menu({ casings, fillings }: Hand, format: Menu): Recipe[] {
  if (format === 'parts') return casings.flatMap(casing => fillings.map(filling => ({ casing, filling })));
  // Finished pairs in a different order. Deal either both diagonals or
  // just one, retaining exactly one occurrence of each ingredient on two cards.
  const [a, b] = casings, [x, y] = fillings;
  const diagonal = [{ casing: a, filling: x }, { casing: b, filling: y }];
  const crossed = [{ casing: b, filling: x }, { casing: a, filling: y }];
  return format === 'crossed' ? crossed : format === 'diagonal' ? diagonal : crossed.concat(diagonal);
}

function firstCard(choices: Recipe[]) {
  return choices.find(r => r.casing === 'glass' && r.filling === 'skip')
    ?? choices.find(r => r.casing === 'grip' && r.filling === 'dust')
    ?? choices.find(r => r.casing === 'glass')
    ?? choices.find(r => r.casing === 'grip')!;
}

function first(choices: Recipe[], format: Menu, swap: boolean): Invention {
  const glass = choices.some(r => r.casing === 'glass');
  const recipe: Recipe = format !== 'parts' ? firstCard(choices)
    : glass ? { casing: 'glass', filling: 'skip' } : { casing: 'grip', filling: 'dust' };
  const family = (recipe.casing === 'glass') !== swap ? 'iris' : 'repeater';
  return { family, recipe };
}

// Prefer a kept part, then visible interactions from the salvage study.
// Use the order of the two new ingredients to break ties in either menu.
function second(hand: Hand, choices: Recipe[], gunner: boolean): Invention {
  const { casings, fillings } = hand;
  const casing = (['grip', 'static', 'handoff', 'triad'] as const).find(c => casings.includes(c))
    ?? casings.find(c => c !== 'ice')!;
  const filling = (['dust', 'skip', 'pitch'] as const).find(f => fillings.includes(f)) ?? fillings[0];
  const recipe = choices.find(r => r.casing === casing && r.filling === filling)!;
  const family = gunner ? 'gun' : casing === 'grip' ? 'repeater' : casing === 'static' ? 'tesla'
    : filling === 'skip' ? 'iris' : 'gun';
  return { family, recipe };
}

export const opening: Weapon[] = ['tesla', 'gun'];

// These orders depend only on each offer. Resolve the first decision
// before drawing the next hand. Let the battle enforce both thresholds.
export function plan(seed: number, denied: boolean, format: Menu, spare?: Spare, control?: 'swap' | 'gunner') {
  const choices = menu(firstHand(denied), format);
  const salvage: NonNullable<Plan['salvage']> = [{ kills: 10, choices }];
  const inventions = [first(choices, format, control === 'swap')];
  if (spare) {
    if (control === 'swap' || format === 'crossed' || format === 'diagonal') throw Error('First offer only');
    const hand = secondHand(seed, denied, spare);
    const later = menu(hand, format);
    salvage.push({ at: 3 * WAVE_TICKS, choices: later });
    inventions.push(second(hand, later, control === 'gunner'));
  }
  const orders = inventions.map((make, i) => {
    const { casing, filling } = make.recipe;
    const { choices, ...when } = salvage[i];
    if (!choices.some(r => r.casing === casing && r.filling === filling)) throw Error('Unavailable pair');
    return { when, make, next: { repeat: [make.family] } };
  });
  return { salvage, orders };
}

export function fight(map: Board, scenario: Encounter, { salvage, orders }: ReturnType<typeof plan>) {
  return forgeTrial(map, scenario, {
    opening, repeat: [], salvage,
    choose: (_, learned) => orders[learned.length],
  }, { pressure: 1.5, fit: 0 });
}
