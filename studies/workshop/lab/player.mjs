// A forward-only player. Its only inputs are the island, the current forecast,
// purchased hardware, discovered patterns, current hand and public economy.
import { families, family, part } from '../catalog.mjs';
import { armyName, formation } from '../enemies.mjs';
import { PRICE, buy, choose, fit, offers } from '../forge.mjs';
import { island } from '../islands.mjs';

// Relative value of a bare weapon, each fitting and the two recommended pairs.
// A negative value marks a risky part that needs a partner to earn its place.
// Units are preferences, not estimates of damage. See player.md.
const grades = {
  wheel:      [15, [4, 1, 7, 4], [6, 7]],
  toss:       [16, [4, 2, 3, 3], [9, 5]],
  kiln:       [16, [4, 7, 5, 2], [6, 4]],
  escapement: [13, [1, 2, 2, 4], [5, 4]],
  morel:      [14, [3, 2, 6, 6], [8, 6]],
  retort:     [14, [5, 4, 1, 4], [5, 4]],
  dynamo:     [15, [8, 4, 5, 6], [4, 6]],
  yoke:       [15, [6, 2, 2, 9], [3, 5]],
  fold:       [13, [1, 6, 3, 3], [8, 3]],
  wager:      [12, [-4, 2, 2, 3], [5, 6]],
};

// Scout by the name on the board and the kinds in the current wave.
const counters = {
  'Ink runners': { wheel: 3, toss: 1 },     // finish before a third hit
  'Tow train': { retort: 3, dynamo: 2 },   // dense, mutually defended packs
  'Powder crows': { kiln: 3, morel: 1 },    // trigger the next keg
  Switchyard: { toss: 3, wheel: 1 },       // delay fast movers
  'Shell guard': { dynamo: 3, wheel: 1 },  // cheap first hits
  'Twin lights': { yoke: 4, retort: 2 },   // synchronised opposite ranks
  'Siphon fleet': { wheel: 2, dynamo: 2 }, // outrange the leeches
  'Iron tide': { toss: 3, kiln: 2 },       // shove anvils into their escorts
};

function forecast(s) {
  const army = { ...counters[armyName(s.army)] };
  const version = s.config?.build ? 1 : s.config?.version;
  const kinds = new Set(formation(s.army, s.wave, version).map(e => e.kind));
  // Escorts change the value of forced movement and the charge network.
  if (kinds.has('anvil')) army.toss = (army.toss ?? 0) + 2;
  if (kinds.has('cell')) army.dynamo = (army.dynamo ?? 0) + 1;
  if (kinds.has('tug')) army.retort = (army.retort ?? 0) + 1;
  if (kinds.has('gasket')) army.wheel = (army.wheel ?? 0) - 1;
  if (kinds.has('lantern') && version >= 2) {
    army.toss = (army.toss ?? 0) + 2;
    army.fold = (army.fold ?? 0) + 3;
  }
  return army;
}

function kit(id, known) {
  const [, weights, pairs] = grades[id];
  const slots = family(id).parts.map(({ id }) => known.includes(id));
  let best = { parts: [], value: 0 };
  // Four components and up to three sockets. Include empty sockets, e.g.
  // advancing a target without the ability to cash out can be harmful.
  for (let mask = 1; mask < 15; mask++) {
    if (slots.some((yes, i) => !yes && (mask & 1 << i))) continue;
    let value = weights.reduce((sum, weight, i) => sum + ((mask & 1 << i) ? weight : 0), 0);
    if ((mask & 3) === 3) value += pairs[0];
    if ((mask & 12) === 12) value += pairs[1];
    if (value > best.value) {
      const parts = family(id).parts.filter((_, i) => mask & 1 << i).map(p => p.id);
      best = { value, parts };
    }
  }
  return best;
}

function pickCard(s, army) {
  let best = -1, score = 0;
  const sites = island(s.seed).sites;
  for (const [index, card] of offers(s).entries()) {
    let total = 0;
    const next = s.known.concat(card.parts);
    for (const id of new Set(card.parts.map(p => part(p).family))) {
      const before = kit(id, s.known);
      const after = kit(id, next);
      const devices = s.towers.filter(t => t.family === id);
      const copies = devices.filter(t => {
        if (id !== 'dynamo' || card.parts.includes('dynamo-echo')) return true;
        const distance = card.parts.includes('dynamo-relay') ? 100 : 36;
        return s.towers.some(a => a !== t && square(sites[a.site], sites[t.site]) <= distance &&
          (a.family !== id || s.config?.version < 2 || !card.parts.includes('dynamo-brush')));
      }).length;
      const canBuy = s.scrap >= PRICE || s.wave < 6;
      const potential = canBuy ? (copies ? .7 : .55) + (army[id] ?? 0) / 10 : 0;
      total += (after.value - before.value) * (copies + potential);
    }
    if (card.delayed) total *= s.hp < 6 || s.wave === 5 ? .45 : .8;
    if (total > score) {
      best = index;
      score = total;
    }
  }
  return best;
}

const square = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

function chooseTower(s, map, army, forceFirst) {
  const { roads, sites } = map;
  const name = armyName(s.army);
  const occupied = s.towers.map(t => sites[t.site]);
  let best = null;
  for (const { id, range } of families) {
    if (forceFirst && id !== s.starter) continue;
    const copies = s.towers.filter(t => t.family === id).length;
    const pattern = kit(id, s.known);
    const skill = grades[id][0] + (army[id] ?? 0) + pattern.value;
    for (const [site, p] of sites.entries()) {
      if (occupied.includes(p)) continue;
      const [a, b] = roads.map(road => road.filter(q => square(p, q) <= range * range).length);
      const both = Math.min(a, b);
      const distance = Math.min(...occupied.map(q => square(p, q)));
      const mixed = s.towers.some(t => t.family !== id && square(sites[t.site], p) <= 36);
      // Count useful tiles on both roads with diminishing returns on long
      // straight sections. A weapon at the exit has fewer chances to reload.
      const coverage = Math.min(16, a + b) + Math.min(6, both) - Math.max(0, p.x - 16);
      let utility = skill * (.48 + coverage / 31);
      if (p.terrain === 'spring') utility += both >= 4 ? 5 : 1;
      if (p.terrain === 'grove') utility += 2;
      if (p.terrain === 'prism') utility += name === 'Twin lights' ? 4 : 1;
      if (p.terrain === 'cliff' && name === 'Iron tide') utility += 4;
      if (p.terrain === 'copper' && distance <= 25) utility += 3;
      if (s.mode === 'shared' && mixed) utility += 4;
      if (id === 'dynamo') {
        if (distance <= 36) utility += 2;
        if (pattern.parts.includes('dynamo-brush') && !mixed && s.config?.version >= 2) utility -= 9;
        if (pattern.parts.includes('dynamo-relay') && distance > 100) utility -= 5;
      }
      if (id === 'wager' && p.x > 16) utility += 5;
      if (id === 'yoke' && both >= 4 && distance <= 36) utility += 3;
      if (id === 'toss' && copies) utility -= 4; // one throw per raider
      if (id === 'fold' && copies) utility -= 5; // one crossing per raider
      if (copies && !s.known.length) utility -= 3;
      if (!best || utility > best.utility) best = { id, site, utility };
    }
  }
  return best;
}

export function starter({ seed = 1, army = seed, mode = 'direct', version = 1 } = {}) {
  const s = { army, mode, wave: 1, towers: [], known: [], config: { version } };
  return chooseTower(s, island(seed), forecast(s), false).id;
}

const commands = { buy, choose, fit };

export function informed(state) {
  if (state.complete || !state.hp) return [];
  let s = state;
  const actions = [];
  const army = forecast(state);
  function add(op, ...args) {
    if (actions.length >= 20) return false;
    const result = commands[op](s, ...args);
    if (result === s) throw new Error('Informed player proposed an illegal action');
    actions.push([op, ...args]);
    s = result;
    return true;
  }
  if (s.draft) add('choose', pickCard(s, army));
  if (s.scrap >= PRICE) {
    const map = island(s.seed);
    while (s.scrap >= PRICE) {
      const tower = chooseTower(s, map, army, !s.towers.length && s.wave === 1);
      if (!tower || !add('buy', tower.site, tower.id)) break;
    }
  }
  for (const t of s.towers) {
    const target = kit(t.family, s.known).parts;
    for (const id of t.parts) if (!target.includes(id)) add('fit', t.site, id);
    for (const id of target) if (!t.parts.includes(id)) add('fit', t.site, id);
  }
  return actions;
}
