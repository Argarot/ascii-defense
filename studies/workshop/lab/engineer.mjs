// Read the public stock list and compare a part on the board with a part
// on the best tower we could afford. No simulation or future draws.
import { families } from '../catalog.mjs';
import { formation } from '../enemies.mjs';
import { PRICE, supplySignal, choose, offers } from '../forge.mjs';
import { island } from '../islands.mjs';
import { act } from '../replay.mjs';

export const engineerStarter = () => 'escapement';

// Relative value of a bare tower, four parts, then completing each pair.
// These are preferences known before seeing the hand, not combat damage.
const value = {
  escapement: [17, 2, 3, 6, 9, 6, 9],
  yoke:       [16, 9, 4, 3, 5, 4, 5],
  wheel:      [14, 5, 3, 9, 5, 4, 9],
  dynamo:     [15, 8, 4, 6, 6, 6, 6],
  retort:     [14, 7, 5, 5, 3, 5, 9],
  morel:      [14, 4, 3, 5, 7, 5, 5],
  kiln:       [13, 3, 4, 6, 3, 3, 4],
  toss:       [14, 4, 2, 4, 4, 5, 4],
  fold:       [12, 1, 6, 4, 2, 5, 3],
  wager:      [12,-3, 4, 3, 4, 4, 5],
};

const close = (a, b, range) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= range * range;

// One of each pair is stocked. When two names are confirmed, distribute
// the remaining two across the other eight, using only this turn's hints.
function confidence(signal, id) {
  if (Array.isArray(signal[0])) return signal.some(pair => pair.includes(id)) ? .5 : 1 / 3;
  if (signal.includes(id)) return 1;
  return signal.length === 2 ? .25 : 0;
}

function survey(s) {
  const { roads, sites } = island(s.seed);
  const kinds = new Set(formation(s.army, s.wave, s.config.build ? 1 : s.config.version).map(e => e.kind));
  const stock = supplySignal(s);
  const plans = [];
  for (const f of families) for (const [site, p] of sites.entries()) {
    const existing = s.towers.find(t => t.site === site);
    if (existing && existing.family !== f.id) continue;
    if (s.wave === 1 && f.id !== engineerStarter()) continue;
    const near = s.towers.filter(t => t.site !== site && close(p, sites[t.site], 6));
    const mixed = near.some(t => t.family !== f.id);
    const [a, b] = roads.map(r => r.filter(q => close(p, q, f.range)).length);
    const both = Math.min(a, b);
    let reach = a + b + both;
    if (p.terrain === 'spring' && both >= 3) reach += 8;
    if (p.terrain === 'copper' && near.some(t => close(p, sites[t.site], 5))) reach += 4;
    if (p.terrain === 'cliff' && kinds.has('anvil')) reach += 6;
    if (kinds.has('lantern') && roads.every(r => r.slice(0, 14).some(q => close(p, q, f.range)))) reach += 3;
    if (s.mode === 'shared' && mixed) reach += 4;

    const weights = [...value[f.id]];
    if (s.wave <= 4) weights[0] += confidence(stock, f.id) * 3 * (5 - s.wave);
    if (kinds.has('nacre') && f.id === 'dynamo') weights[0] += 3; // chip the shell
    if (kinds.has('gasket') && f.id === 'retort') weights[0] -= 4; // catalyst and blast coincide
    if (f.id === 'dynamo' && !mixed) weights[1] = 0;
    if (f.id === 'dynamo' && !near.length) weights[2] = 0;
    if (f.id === 'yoke' && near.length) weights[0] += 3;
    if (f.id === 'yoke' && kinds.has('glint')) weights[0] += 4;
    if (f.id === 'retort' && !both) weights[1] = weights[2] = 0;
    if (f.id === 'toss') {
      if (kinds.has('anvil')) weights[0] += 4;
      // Other Tumblers can consume the sole throw on each enemy.
      if (s.towers.some(t => t.family === f.id && t.site !== site)) weights[0] -= 4;
    }
    if (f.id === 'wager' && p.x <= 16) weights[2] = 0;
    plans.push({ site, f, existing, weights, reach: .5 + reach / 60 });
  }
  return plans;
}

function score(plan, known) {
  const { f, weights, reach } = plan;
  const points = f.parts.map((p, i) => known.includes(p.id) ? weights[i + 1] : 0);
  if (points[0] && points[1]) points[0] += weights[5];
  if (points[2] && points[3]) points[2] += weights[6];
  return reach * (weights[0] + points.reduce((a, b) => a + b));
}

function shop(plans, known, funded = true) {
  let best, top = 0, board = 0;
  for (const plan of plans) {
    const strength = score(plan, known);
    if (plan.existing) board += strength;
    else if (strength > top) {
      best = plan;
      top = strength;
    }
  }
  return { best, strength: board + (funded ? top : 0) };
}

function draft(s) {
  const plans = survey(s);
  const funded = s.scrap >= PRICE;
  const stand = shop(plans, s.known, funded).strength;
  let pick = -1, high = 0;
  for (const [i, card] of offers(s).entries()) {
    const next = choose(s, i);
    const gain = shop(plans, [...next.known, ...next.project], funded).strength - stand;
    const score = card.delayed ? gain * (s.hp <= 5 ? .4 : .8) : gain;
    if (score > high) {
      high = score;
      pick = i;
    }
  }
  return pick;
}

export function engineer(s) {
  if (s.complete) return [];
  const commands = [];
  function play(action) {
    const next = act(s, action);
    if (next === s) throw new Error('Illegal engineer action ' + JSON.stringify(action));
    commands.push(action);
    s = next;
  }
  if (s.draft) play(['choose', draft(s)]);
  while (s.scrap >= PRICE && (s.wave > 1 || !s.towers.length)) {
    const { best } = shop(survey(s), s.known);
    if (!best) break;
    play(['buy', best.site, best.f.id]);
  }
  for (const { existing, f } of survey(s)) {
    if (!existing) continue;
    const available = f.parts.filter(p => s.known.includes(p.id) &&
      (p.id !== 'wager-advance' || s.known.includes('wager-call')));
    let sockets = 3 - existing.parts.length;
    for (const p of available) {
      if (commands.length >= 20) return commands;
      if (!sockets) break;
      if (existing.parts.includes(p.id)) continue;
      play(['fit', existing.site, p.id]);
      sockets--;
    }
  }
  return commands;
}
