// Forge rules are pure. A discovery is a reusable pattern, never an automatic
// change to every copy of a weapon. Standalone combat doesn't need this module.
import { families, parts, family, part, builds } from './catalog.mjs';
import { decorate, connect } from './relay.mjs';
import { island } from './islands.mjs';
import { foes } from './enemies.mjs';
import { rng, shuffle } from './rng.mjs';

export const PRICE = 50;
export const REFUND = 35;
export const INCOME = 40;

export const modes = [
  { id: 'direct', name: 'Direct fit', description: 'Pick a part each wave. Your current towers get first pick of the haul.' },
  { id: 'assembly', name: 'Assembly', description: 'Take a part now or forge a matched pair by surviving one more wave.' },
  { id: 'harvest', name: 'Salvage', description: 'Each fallen enemy type yields its own technology. Recut one find for a tower you own.' },
  { id: 'evolution', name: 'Evolution', description: 'A part that triggers in combat can reveal its missing partner in the next draft.' },
  { id: 'relay', name: 'Switchboard', description: 'Wire two discoveries. When the first part triggers, the second powers a different tower.' },
  { id: 'shared', name: 'Shared plans', description: 'Build unlike towers within 6 tiles of each other to discover two parts together.' },
];

export function ruleText(version) {
  if (version >= 5) return 'The first shipment names two pairs of suppliers. Find out which ones have full stock over the next two drafts.';
  if (version >= 4) return 'After wave one, check the manifest. Four families have three parts in stock. The rest have one.';
  if (version >= 3) return 'One part per family is missing. Incoming pairs replace regular local offers once.';
  return version >= 2
    ? 'One part per family is missing this run. Picks 2 and 4 favour new towers.'
    : 'All parts are in the draw. Offers favour your towers.';
}

// A stock list is revealed with the first draft. Nothing the buyer does can
// reroll it. Never show the player which individual pieces will be offered.
export function abundant(s) {
  if ((s.config?.version ?? 1) < 4 || s.config.build || s.wave <= 1) return [];
  return shuffle(families, s.draw, 'manifest').slice(0, 4).map(f => f.id);
}

// The fifth trial changes only the information available to the buyer.
// Pair one real supplier with one limited supplier without leaking their order.
export function supplySignal(s) {
  const stock = abundant(s);
  if (!stock.length || s.config.version < 5 || s.wave >= 4) return stock;
  if (s.wave === 3) return stock.slice(0, 2);
  const limited = shuffle(families.map(f => f.id).filter(id => !stock.includes(id)), s.draw, 'short-stock');
  return stock.slice(0, 2).map((id,i) => shuffle([id, limited[i]], s.draw, 'pledge/' + i));
}

// Keep the missing part stable when the player sells a tower, reroutes the
// defence or tries a different mode with the same draw. Showcases are free play.
export function withheld(s) {
  if ((s.config?.version ?? 1) < 2 || s.config?.build) return [];
  const stock = abundant({ ...s, wave: 2 });
  return families.flatMap(f => {
    const missing = stock.length && !stock.includes(f.id) ? 3 : 1;
    return shuffle(f.parts, s.draw, 'withhold/' + f.id).slice(0, missing).map(p => p.id);
  });
}

export function initial({ seed, army, draw, mode = 'direct', starter = families[0].id }) {
  if (!modes.some(m => m.id === mode) || !families.some(f => f.id === starter)) {
    throw new Error('Unknown workshop mode or starter');
  }
  return {
    seed, army, draw, mode, starter,
    wave: 1, hp: 15, scrap: 100, towers: [], known: [], project: [],
    draft: false, complete: false, cards: [],
  };
}

const canBuild = s => !s.draft && !s.complete && s.hp > 0 && s.wave <= 6;

export function buy(s, site, familyId) {
  if (!canBuild(s) || s.scrap < PRICE || !Number.isInteger(site) || site < 0 ||
      !families.some(f => f.id === familyId) || s.towers.some(t => t.site === site) ||
      !island(s.seed).sites[site]) return s;

  const tower = { site, family: familyId, parts: [] };
  return { ...s, scrap: s.scrap - PRICE, towers: [...s.towers, tower] };
}

export function sell(s, site) {
  if (!canBuild(s) || !s.towers.some(t => t.site === site)) return s;
  return { ...s, scrap: s.scrap + REFUND, towers: s.towers.filter(t => t.site !== site) };
}

export function fit(s, site, id) {
  const tower = s.towers.find(t => t.site === site);
  if (!canBuild(s) || !tower || !s.known.includes(id) ||
      !family(tower.family).parts.some(p => p.id === id)) return s;
  const remove = tower.parts.includes(id);
  if (!remove && tower.parts.length >= 3) return s;
  const equipped = remove ? tower.parts.filter(p => p !== id) : [...tower.parts, id];
  return { ...s, towers: s.towers.map(t => t === tower ? { ...t, parts: equipped } : t) };
}

// Salvage follows behaviour. For instance a hooked tow line yields a grapnel,
// a swap yields a folding mechanism and an overloaded cell yields a dynamo.
const sources = {
  spool: 'escapement', dye: 'retort', link: 'yoke', tug: 'toss',
  keg: 'kiln', rook: 'morel', shuttle: 'wheel', clasp: 'fold',
  nacre: 'wheel', gasket: 'retort', glint: 'fold', lantern: 'yoke',
  leech: 'wager', cell: 'dynamo', anvil: 'kiln', winch: 'toss',
};

function salvage(s, pool, prefer, defeated, active, limit, cargo) {
  const wrecks = shuffle(foes.filter(f => defeated[f.id] > 0), s.draw, 'salvage/' + s.wave);
  const cards = cargo ? [cargo.card] : [];
  if (!wrecks.length) return cards;
  let local = 0;
  for (const f of wrecks) {
    const host = sources[f.id];
    if (active.has(host) && local >= limit) continue;
    const p = pool.find(p => p.family === host && !cards.some(c => c.parts.includes(p.id)));
    if (!p) continue;
    if (active.has(host)) local++;
    cards.push({
      name: family(p.family).name,
      description: 'Recovered from ' + defeated[f.id] + ' × ' + f.name + '.',
      parts: [p.id],
    });
    if (cards.length === (cargo ? 4 : 3)) break;
  }
  const recut = prefer.find(p => (!active.has(p.family) || (!cargo?.divert && local < limit)) &&
    !cards.some(c => c.parts.includes(p.id)));
  if (recut) cards.push({
    name: 'Recut · ' + family(recut.family).name,
    description: 'Rework the wreckage into a new pattern.',
    parts: [recut.id],
  });
  return cards;
}

function sharedPlan(s, pool) {
  const sites = island(s.seed).sites;
  for (const p of pool) {
    const partner = pool.find(q => p.family !== q.family && s.towers.some(a =>
      a.family === p.family && s.towers.some(b => b.family === q.family &&
        Math.hypot(sites[a.site].x - sites[b.site].x, sites[a.site].y - sites[b.site].y) <= 6)));
    if (partner) return {
      name: 'Shared plan',
      description: family(p.family).name + ' and ' + family(partner.family).name + ' traded patterns.',
      parts: [p.id, partner.id],
    };
  }
}

function assemble(s, active, available) {
  // The project must be usable for at least one full wave when it finishes.
  if (s.wave >= 6) return;
  const pairs = builds.filter(b => active.has(b.family) && b.parts.every(id => available.has(id)));
  const pair = shuffle(pairs, s.draw, 'mould/' + s.wave)[0];
  if (pair) return {
    name: 'Cast · ' + pair.name,
    description: 'Both parts unlock after wave ' + s.wave + '. Nothing to fit now.',
    parts: [...pair.parts],
    delayed: true,
  };
}

function evolve(s, stats, available) {
  const cards = [];
  for (const build of builds) {
    const source = build.parts.find(id => stats[id] > 0 && s.towers.some(t => t.parts.includes(id)));
    const next = build.parts.find(id => available.has(id));
    if (source && next) cards.push({
      name: 'Evolve · ' + family(build.family).name,
      description: part(source).name + ' triggered ' + stats[source] + '×. Complete ' + build.name + '.',
      parts: [next],
    });
  }
  return cards;
}

// The first boat diverts routine supplies. A second can bring a windfall
// without closing the local market. Both dates are fixed before any purchases.
function shipment(s, active, available) {
  if ((s.config?.version ?? 1) < 3 || s.config?.build || s.wave < 3) return;
  const [first, last] = shuffle([3, 4, 5, 6], s.draw, 'shipping-dates').slice(0, 2).sort();
  const divert = s.wave === first && s.config.version < 4;
  if (s.wave !== first && (s.wave !== last || rng(s.draw, 'second-ship')() >= 0.5)) return;
  const pair = shuffle(builds, s.draw, 'cargo/' + s.wave)
    .find(b => !active.has(b.family) && b.parts.every(id => available.has(id)));
  if (!pair) return;
  const cost = 'Build ' + family(pair.family).name + ' for ' + PRICE + ' Scrap to fit both free parts.';
  return {
    divert,
    card: {
      name: 'Cargo · ' + pair.name,
      description: cost + (divert ? ' Replaces regular local offers.' : ''),
      parts: [...pair.parts],
    },
  };
}

function drawCards(s, battle) {
  const active = new Set(s.towers.map(t => t.family));
  if (!active.size) active.add(s.starter);
  const missing = new Set(withheld(s));
  const pool = shuffle(parts.filter(p => !s.known.includes(p.id)), s.draw, 'parts/' + s.wave)
    .filter(p => !missing.has(p.id));
  const inDraw = new Set(pool.map(p => p.id));
  const cargo = shipment(s, active, inDraw);
  const local = pool.filter(p => active.has(p.family));
  const other = pool.filter(p => !active.has(p.family) && !cargo?.card.parts.includes(p.id));
  // Drafts happen before waves 2–6. Count a shared blueprint as one offer.
  const limit = missing.size ? (s.wave % 2 ? 1 : 2) : Infinity;
  if (s.mode === 'harvest') {
    return salvage(s, pool, [...local, ...other], battle.defeated ?? {}, active, limit, cargo);
  }

  const choices = s.mode === 'evolution' ? evolve(s, battle.stats ?? {}, inDraw).slice(0, limit) : [];
  const special = s.mode === 'assembly' ? assemble(s, active, inDraw)
    : s.mode === 'shared' ? sharedPlan(s, local) : null;
  if (special) choices.push(special);

  // Leave one opening for a change of plan even if the board has several hosts.
  // Never make someone choose between a part and the same part plus a bonus.
  const available = local.filter(p => !choices.some(c => !c.delayed && c.parts.includes(p.id)));
  const localLimit = cargo?.divert ? 0 : limit;
  const slots = Math.max(0, Math.min(localLimit, 2) - choices.length);
  if (cargo) choices.push(cargo.card);
  const singles = [...available.slice(0, slots), ...other, ...available.slice(slots, localLimit)];
  for (const p of singles.slice(0, Math.max(0, 3 - choices.length))) {
    choices.push({
      name: family(p.family).name,
      description: active.has(p.family) ? 'Fit now or keep for later.' : 'Keep for a future purchase.',
      parts: [p.id],
    });
  }
  return shuffle(choices, s.draw, 'hand/' + s.wave);
}

export function advance(s, battle) {
  if (!canBuild(s) || !battle?.done || battle.wave !== s.wave || battle.army !== s.army ||
      !Number.isFinite(battle.hp) || battle.hp > s.hp) return s;
  const hp = Math.max(0, battle.hp);
  const wave = s.wave + 1;
  if (!hp || wave > 6) return { ...s, hp, wave, complete: true, project: [] };
  const next = {
    ...s, wave, hp, scrap: s.scrap + INCOME,
    known: [...s.known, ...s.project], project: [],
  };
  const hand = drawCards(next, battle);
  const cards = s.mode === 'relay' ? decorate(next, hand) : hand;
  return { ...next, draft: cards.length > 0, cards };
}

export function offers(s) {
  return s.draft ? s.cards : [];
}

export function choose(s, index) {
  if (!s.draft || !Number.isInteger(index) || index < -1 || index >= s.cards.length) return s;
  const card = s.cards[index];
  const known = !card || card.delayed ? s.known : [...s.known, ...card.parts];
  const project = card?.delayed ? [...card.parts] : [];
  const next = { ...s, draft: false, cards: [], known, project };
  return s.mode === 'relay' ? connect(next, card) : next;
}
