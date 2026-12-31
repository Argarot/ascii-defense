// The first draft reveals the manifest. Pick a family once, then ignore
// future supply signals, enemies, HP, wave results and part interactions.
// Starting with a single Escapement saves the second purchase for that cue.
import { families, part } from '../catalog.mjs';
import { island } from '../islands.mjs';
import { PRICE, offers, abundant } from '../forge.mjs';
import { act } from '../replay.mjs';

const ranking = ['escapement', 'yoke', 'wheel', 'dynamo', 'retort', 'morel', 'kiln', 'toss', 'fold', 'wager'];
const preferences = {
  escapement: ['escapement-echo', 'escapement-pawl', 'escapement-fan', 'escapement-throw'],
  dynamo: ['dynamo-brush', 'dynamo-starter', 'dynamo-relay', 'dynamo-echo'],
  yoke: ['yoke-ledger', 'yoke-fork', 'yoke-snap', 'yoke-scent'],
};
const order = id => preferences[id] ?? families.find(f => f.id === id).parts.map(p => p.id);

function targetFamily(s, mode) {
  if (s.wave === 1 || ['all', 'first', 'zero'].includes(mode)) return 'escapement';
  if (s.towers.length >= 2) return s.towers[1].family;
  const stocked = abundant(s);
  if (!stocked.length) throw new Error('Expected the public manifest after wave one');
  return mode === 'stock' ? ranking.find(id => stocked.includes(id)) : stocked[0];
}

function pick(s, mode, target) {
  if (mode === 'decline') return -1;
  if (mode === 'leftmost') return 0;
  const cards = offers(s);
  if (mode === 'compatible') return cards.findIndex(card => card.parts.some(id =>
    [target, 'escapement'].includes(part(id).family)));
  const desired = [...order(target), ...order('escapement')];
  const id = desired.find(p => cards.some(card => card.parts.includes(p)));
  return id ? cards.findIndex(card => card.parts.includes(id)) : -1;
}

export function manifestVariant(state, mode, forcedTarget) {
  if (state.complete) return [];
  const actions = [];
  let s = state;
  const play = action => {
    const next = act(s, action);
    if (next === s) throw new Error('Rejected manifest action ' + JSON.stringify(action));
    s = next;
    actions.push(action);
  };
  const target = forcedTarget ?? targetFamily(s, mode);
  const map = island(s.seed);
  const placement = map.sites.map((p, site) => {
    const [a, b] = map.roads.map(path => path.filter(q => Math.hypot(q.x - p.x, q.y - p.y) <= 5.5).length);
    return { site, score: a + b + Math.min(a, b) + (p.terrain === 'spring' ? 8 : 0) };
  }).sort((a, b) => b.score - a.score);

  if (s.draft) play(['choose', pick(s, mode, target)]);
  while (s.scrap >= PRICE && (s.wave > 1 || !s.towers.length)) {
    const site = placement.find(p => !s.towers.some(t => t.site === p.site));
    if (!site) break;
    play(['buy', site.site, target]);
  }
  const count = mode === 'first' ? 1 : mode === 'zero' ? 0 : 3;
  for (const t of s.towers) {
    const wanted = s.known.filter(id => order(t.family).includes(id)).slice(0, count);
    for (const id of wanted) if (!t.parts.includes(id)) play(['fit', t.site, id]);
  }
  return actions;
}

// Call once before each wave. The caller owns launch and combat.
export function manifest(s) {
  return manifestVariant(s, 'stock');
}
