import {
  BRANCH_COST, createRng, ENEMY, MAX_HP, START_SCRAP, TICK_HZ, WAVE_INCOME, WAVE_TICKS, type Branch,
} from '@ascii-defense/engine';
import { recover } from '../../../../engine/src/crossing/foes';
import { Battery } from './battery';
import { type Board, type Rank } from './board';
import { requireWeapon, weapons, type Weapon } from './catalogue';
import { children, move, recruit, type Encounter, type Unit } from './encounter';
import { cases, loads, Workshop, type Recipe, type Physics } from './parts';

export interface Order {
  repeat: Weapon[];
  opening?: Weapon[];
  rank?: Rank;
}

export interface Invention {
  family: Weapon;
  recipe: Recipe;
}

export interface Drop {
  kills: number;
  choices: Recipe[];
}

export interface Plan extends Order {
  // Check either threshold at the next regular buying opportunity.
  salvage?: (Drop | { at: number; choices: Recipe[] })[];
  // Called once per earned offer, without knowledge of later drops or combat.
  choose?: (choices: Recipe[], learned: Invention[]) => { make: Invention; next?: Order } | undefined;
}

type Fork = { family: Weapon; branch: Branch; kills: number };

export interface Rules extends Physics {
  fit?: number;
  // Pay the ordinary branch fee as soon as the kill threshold and budget allow.
  specialise?: Fork | Fork[];
  single?: boolean;
  // Follow the same production orders with the effect disabled.
  inert?: boolean;
  // Linear ramp from live HP and shield on wave one to this factor on wave eight.
  pressure?: number;
}

export function salvage(seed: number, odds = 0.12, rounds = 3): Drop[] {
  if (!(odds > 0 && odds <= 1)) throw new Error('Expected a positive drop probability up to one');
  const rng = createRng(seed).stream('loot');
  const drafts = createRng(seed).stream('drafts');
  let kills = 0;
  return Array.from({ length: rounds }, () => {
    // A recovery opportunity begins every 4 / 28 / 28 kills, then rolls
    // once for each new kill. Keep choices matched under rarer drops.
    kills += kills ? 28 : 4;
    while (kills < 2000 && !rng.chance(odds)) kills++;
    const c = drafts.shuffle(cases).slice(0, 2), f = drafts.shuffle(loads).slice(0, 2);
    return { kills, choices: c.flatMap(casing => f.map(filling => ({ casing, filling }))) };
  });
}

export function fixed(family: Weapon, recipe: Recipe, kills = 10): Plan {
  return { repeat: [family], salvage: [{ kills, choices: [recipe] }],
    choose: () => ({ make: { family, recipe } }) };
}

// Check even unaffordable options before using an order. An unfinished run
// cannot establish that a stale fallback or unused discovery was legal.
function checkOrder({ opening, repeat }: Order) {
  opening?.forEach(requireWeapon);
  repeat.forEach(requireWeapon);
}

export function forgeTrial(map: Board, scenario: Encounter, plan: Plan, rules: Rules = {}) {
  const { island } = map;
  const { arrivals } = scenario;
  let scrap = START_SCRAP, bounty = 0, fitting = 0, kills = 0, id = 0, lost = 0;
  let cursor = 0, tick = 0, bought = 0, offers = 0, firstLeak = 0;
  const units: Unit[] = [];
  const guns: Battery[] = [];
  const workshop = new Workshop(units, rules);
  const busy = new Set<number>();
  const learned: Invention[] = [];
  const assembled: number[] = [];
  const fits: number[] = [];
  let order: Order = plan;
  const nextId = () => ++id;
  const forks = rules.specialise ? [rules.specialise].flat() : [];

  checkOrder(plan);
  for (const fork of forks) requireWeapon(fork.family);

  function build() {
    const drop = plan.salvage?.[offers];
    if (drop && ('at' in drop ? tick >= drop.at : kills >= drop.kills)) {
      offers++;
      const action = plan.choose?.(drop.choices, learned);
      if (action) {
        const { make, next } = action;
        requireWeapon(make.family);
        if (next) checkOrder(next);
        if (!drop.choices.some(r => r.casing === make.recipe.casing && r.filling === make.recipe.filling)) {
          throw new Error('Unavailable parts');
        }
        if (learned.some(i => i.family === make.family)) throw new Error('Family already committed');
        learned.push(make);
        assembled.push(tick);
        if (next) { order = next; bought = 0; }
      }
    }
    for (;;) {
      for (const fork of forks) {
        if (kills < fork.kills) continue;
        for (const gun of guns) if (gun.kind === fork.family && gun.upgraded < 0) {
          if (scrap < BRANCH_COST) return;
          gun.specialise(fork.branch, tick);
          scrap -= BRANCH_COST;
        }
      }
      for (const invention of learned) {
        if (rules.inert) continue;
        const fit = rules.fit ?? 0;
        for (const gun of guns) {
          if (gun.kind !== invention.family) continue;
          if (!gun.recipe) {
            if (scrap < fit) return;
            gun.recipe = invention.recipe;
            fits.push(tick);
            scrap -= fit;
            fitting += fit;
          }
          if (rules.single) break;
        }
      }
      const { opening = [], repeat, rank = 'balanced' } = order;
      const kind = opening[bought] ?? repeat[(bought - opening.length) % repeat.length];
      if (!kind || scrap < weapons[kind].cost) break;
      const site = map.sites(kind, rank).find(s => !busy.has(s.cell));
      if (!site) break;
      busy.add(site.cell);
      scrap -= weapons[kind].cost;
      guns.push(new Battery(kind, site, tick));
      bought++;
    }
  }

  build();
  for (;;) {
    if (tick > 0) {
      lost += move(units, tick, island.width);
      if (lost && !firstLeak) firstLeak = tick;
      if (lost >= MAX_HP) break;
      if (tick % WAVE_TICKS === 0 && tick < 8 * WAVE_TICKS) scrap += WAVE_INCOME;
    }
    while (cursor < arrivals.length && arrivals[cursor].at <= tick) {
      const a = arrivals[cursor++];
      const strength = 1 + a.wave / 7 * ((rules.pressure ?? 1) - 1);
      units.push(recruit(a.kind, a.trait, nextId(), island.routes[a.lane], island.width, tick, strength));
    }
    if (tick > 0) {
      workshop.land(tick);
      if (units.length) {
        for (const gun of guns) gun.fire(workshop, tick, island.width);
        let kept = 0;
        const born: Unit[] = [];
        for (const e of units) {
          if (e.body.hp > 0) { units[kept++] = e; continue; }
          scrap += ENEMY[e.body.kind].bounty;
          bounty += ENEMY[e.body.kind].bounty;
          kills++;
          if (e.body.kind === 'carrier') born.push(...children(e, tick, island.width, nextId));
        }
        units.length = kept;
        units.push(...born);
        recover(units, tick);
      }
      if (cursor === arrivals.length && units.length === 0) break;
      if (tick % (2 * TICK_HZ) === 0) build();
    }
    tick++;
    if (tick > 8 * WAVE_TICKS + 120 * TICK_HZ) throw new Error('Unfinished trial');
  }
  return {
    won: lost < MAX_HP, hp: Math.max(0, MAX_HP - lost), firstLeak, tick, kills, bounty, fitting, scrap,
    learned, assembled, offers, fits, activations: workshop.activations, cascades: workshop.cascades,
    longest: workshop.longest, kinds: guns.map(g => g.kind), shots: guns.map(g => g.salvo),
    upgrades: guns.map(g => g.upgraded), sites: guns.map(g => g.cell), times: guns.map(g => g.placed),
  };
}

export type Result = ReturnType<typeof forgeTrial>;
