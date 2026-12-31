// Each rule picks a single fixed shopping list for the whole experiment.
// This policy has no combat predictor and does not even import the enemies.
import { families, family } from '../catalog.mjs';
import { PRICE, offers } from '../forge.mjs';
import { island } from '../islands.mjs';
import { start, act } from '../replay.mjs';

function score({ x, y, terrain }, roads, range, rule) {
  const [top, bottom] = roads.map(road =>
    road.filter(p => (x - p.x) ** 2 + (y - p.y) ** 2 <= range ** 2).length);
  const reach = top + bottom;
  const both = Math.min(top, bottom);
  switch (rule) {
    case 'bend': return reach;
    case 'fork': return reach + 2 * both;
    case 'gate': return reach + 2 * x - 2 * Math.abs(y - 6);
    case 'spring': return reach + both + (terrain === 'spring' ? 12 : 0);
    default: throw new Error('Unknown placement rule');
  }
}

function order(seed, { starter, placement }) {
  const { sites, roads } = island(seed);
  const { range } = family(starter);
  return sites.map((site, i) => ({ i, score: score(site, roads, range, placement) }))
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map(entry => entry.i);
}

function pick(s, priority) {
  const cards = offers(s);
  for (const id of priority) {
    const index = cards.findIndex(card => card.parts.includes(id));
    if (index !== -1) return index;
  }
  return -1;
}

// Only emit legal actions. Unfitting before fitting matters when all slots
// are occupied. A rejected plan is a lab error, never scored as a death.
export function blind(s, policy) {
  if (s.complete) return [];
  const actions = [];
  function play(action) {
    const next = act(s, action);
    if (s === next) throw new Error('Rejected rival action ' + JSON.stringify(action));
    actions.push(action);
    s = next;
  }

  const { starter, priority, cap = Infinity } = policy;
  if (s.draft) play(['choose', pick(s, priority)]);
  if (s.scrap >= PRICE && s.towers.length < cap) {
    for (const site of order(s.seed, policy)) {
      if (s.scrap < PRICE || s.towers.length >= cap) break;
      if (!s.towers.some(t => t.site === site)) play(['buy', site, starter]);
    }
  }
  const wanted = priority.filter(id => s.known.includes(id)).slice(0, 3);
  for (const { family, site, parts } of s.towers) {
    if (family !== starter) continue;
    for (const id of parts) if (!wanted.includes(id)) play(['fit', site, id]);
    for (const id of wanted) if (!parts.includes(id)) play(['fit', site, id]);
  }
  return actions;
}

function compare(a, b) {
  return b.wins - a.wins || b.clean - a.clean || b.hp - a.hp || b.clears - a.clears;
}

function* permutations(ids) {
  if (!ids.length) yield [];
  for (const id of ids) {
    for (const rest of permutations(ids.filter(other => other !== id))) yield [id, ...rest];
  }
}

// Memoise by the exact legal command prefix on each pilot. A shared seed
// alone cannot identify a hand since purchases can change the cards.
export function train(version, mode = 'direct') {
  const pilots = new Map();
  const node = s => ({ s, branches: new Map() });
  function scorePolicy(plan, count) {
    const { starter } = plan;
    let wins = 0, clean = 0, hp = 0, clears = 0;
    for (let seed = 1; seed <= count; seed++) {
      const key = [starter, seed].join('/');
      if (!pilots.has(key)) {
        const config = { seed, draw: seed, army: seed, starter, mode, build: '', version };
        pilots.set(key, node(start(config)));
      }
      let current = pilots.get(key);
      const full = current.s.hp;
      while (!current.s.complete) {
        const actions = blind(current.s, plan);
        const choice = JSON.stringify(actions);
        if (!current.branches.has(choice)) {
          const ready = actions.reduce((s, a) => act(s, a), current.s);
          const next = act(ready, ['wave']);
          if (ready === next) throw new Error('Rival could not launch');
          current.branches.set(choice, node(next));
        }
        current = current.branches.get(choice);
        if (current.s.hp > 0) clears++;
      }
      const remaining = current.s.hp;
      hp += remaining;
      if (remaining > 0) wins++;
      if (remaining === full) clean++;
    }
    return { plan, wins, clean, hp, clears };
  }

  // Compare both default pairs on every weapon and geometry. Advance the
  // best two starts per family to all twelve pilots before refining parts.
  const board = [];
  for (const { id: starter, parts } of families) {
    const ids = parts.map(p => p.id);
    const pool = [];
    for (const placement of ['bend', 'fork', 'gate', 'spring']) {
      for (const priority of [ids, [...ids.slice(2), ...ids.slice(0, 2)]]) {
        pool.push(scorePolicy({ starter, placement, priority }, 4));
      }
    }
    for (const { plan } of pool.sort(compare).slice(0, 2)) board.push(scorePolicy(plan, 12));
  }
  board.sort(compare);
  let best = board[0];
  const refined = new Set();
  for (const { plan } of board) {
    if (best.clean === 12 || refined.size >= 3) break;
    if (refined.has(plan.starter)) continue;
    refined.add(plan.starter);
    for (const priority of permutations(plan.priority)) {
      const trial = scorePolicy({ ...plan, priority }, 12);
      if (compare(trial, best) < 0) best = trial;
      if (best.clean === 12) break;
    }
  }
  return best.plan;
}
