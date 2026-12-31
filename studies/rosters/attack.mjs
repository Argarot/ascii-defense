// The search and the decision rule are separate so the same saved plan
// can play every unseen run. See attack.md for the test and its limits.
import { rng } from './random.mjs';

export function attack(plan, path, offer) {
  const available = offer.choices.map(choice => choice.id);
  if (!available.length) throw Error('Empty offer');
  const order = path.length === 0 ? [plan.starter] : plan.priority;
  return order.find(id => available.includes(id)) ?? available.sort()[0];
}

function pilot(game, seed) {
  const run = game.create(seed, seed);
  // The contract makes each hand independent of earlier purchases.
  const path = [];
  const offers = [];
  for (let wave = 0; wave < 6; wave++) {
    const offer = run.offer(path);
    const ids = offer.choices.map(choice => choice.id);
    if (ids.some(id => typeof id !== 'string') || new Set(ids).size !== ids.length ||
        (wave === 0 ? ![2, 3].includes(ids.length) : ids.length !== 4 || !ids.includes('plain'))) {
      throw Error(`Invalid offer on pilot ${seed}, wave ${wave + 1}`);
    }
    offers.push(offer);
    path.push(wave === 0 ? ids[0] : 'plain');
  }

  const cache = new Map();
  function damage(path) {
    const key = JSON.stringify(path);
    if (!cache.has(key)) cache.set(key, run.battle(path).damage);
    return cache.get(key);
  }
  return { offers, damage };
}

function compare(a, b) {
  return b.wins - a.wins || b.survived - a.survived || a.damage - b.damage;
}

export function train(game) {
  const pilots = Array.from({ length: 32 }, (_, i) => pilot(game, i + 1));
  const starters = pilots[0].offers[0].choices.map(choice => choice.id)
    .filter(id => pilots.every(p => p.offers[0].choices.some(c => c.id === id))).sort();
  if (!starters.length) throw Error('No common starter on pilot offers');
  const pool = new Set();
  for (const { offers } of pilots) {
    for (const offer of offers.slice(1)) {
      for (const { id } of offer.choices) pool.add(id);
    }
  }
  pool.delete('plain');
  const parts = [...pool].sort();
  const roll = rng(1, 'attack');
  function shuffle() {
    const order = [...parts];
    for (let i = order.length - 1; i > 0; i--) {
      const j = roll(i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  }

  const seen = new Set();
  const trials = [];
  function test(starter, priority) {
    // Plain is always available. Everything below it is equivalent in play.
    const key = JSON.stringify([starter, ...priority.slice(0, priority.indexOf('plain'))]);
    if (seen.has(key)) return;
    seen.add(key);
    const trial = { starter, priority, wins: 0, survived: 0, damage: 0 };
    for (const run of pilots) {
      const path = [];
      let hp = 10;
      for (const offer of run.offers) {
        path.push(attack(trial, path, offer));
        hp -= run.damage(path);
        if (hp <= 0) break;
        trial.survived++;
      }
      trial.damage += 10 - hp;
      if (hp > 0) trial.wins++;
    }
    trials.push(trial);
    return trial;
  }

  for (const starter of starters) {
    const singles = [test(starter, ['plain', ...parts])];
    for (const part of shuffle().slice(0, 10)) {
      singles.push(test(starter, [part, 'plain', ...parts.filter(id => id !== part)]));
    }
    for (let i = singles.length; i < 16; i++) test(starter, [...shuffle(), 'plain']);
    const ranked = singles.sort(compare).map(result => result.priority[0]);
    test(starter, [...ranked, ...parts.filter(id => !ranked.includes(id))]);
  }

  // A useful pair may be hidden behind a part that beats one of them
  // on some deals. Try promoting other parts above the favourite.
  function promote({ starter, priority }) {
    for (const id of priority.slice(1)) {
      if (test(starter, [id, ...priority.filter(part => part !== id)])) return true;
    }
    return false;
  }

  // Alternate between the overall leaders and the best orders for each start.
  for (let i = 0; trials.length < 78 && i < 780; i++) {
    const start = starters[Math.floor(i / 2) % starters.length];
    const candidates = trials.filter(t => i % 2 === 0 || t.starter === start).sort(compare);
    if (i % 3 !== 2 && promote(candidates[0])) continue;

    // For other edits, touch at least one position at or above plain.
    const parent = candidates[roll(Math.min(3, candidates.length))];
    const order = [...parent.priority];
    const a = roll(order.indexOf('plain') + 1);
    const b = (a + 1 + roll(order.length - 1)) % order.length;
    if (roll(2)) [order[a], order[b]] = [order[b], order[a]];
    else order.splice(a, 0, ...order.splice(b, 1));
    test(parent.starter, order);
  }
  const { starter, priority } = trials.sort(compare)[0];
  return { starter, priority };
}
