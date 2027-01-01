// Forecast rules inspect only the two announced waves. All ratings are
// hand-set hypotheses about useful matches, never observed fight outcomes.
import assert from 'node:assert/strict';
import { family, parts } from '../catalog.mjs';
import { equipment, foe, formation } from '../enemies.mjs';
import { waveCount } from '../replay.mjs';

const priorities = [
  'split','explosive','ap','burst','ricochet','tandem','optic','corrosive','conductor',
  'jet','shock','incendiary','emp','residue','smart','wide','tracer','napalm','capacitor',
  'plasma','gas','airburst','ghost','magnet',
];
const blueprint = ['shotgun','sniper','acid','artillery','fence','microwave','foam','mine','harpoon',
  'rail','swarm','bomber'];
const fixed = [
  ['gun'], ['mg'], ['grenade'], ['shotgun','sniper','gun'], ['acid','grenade'],
  ['sniper','gun'], ['shotgun','mg'], ['artillery','grenade'],
];

function forecast(s) {
  const front = formation(s.map,s.army,s.wave);
  if (s.wave < waveCount) front.push(...formation(s.map,s.army,s.wave+1));
  const armour = front.filter(e => foe(e.kind).armour).length / front.length;
  const fast = front.filter(e => ['bike','drone'].includes(e.kind)).length / front.length;
  const mods = new Set(front.map(e => e.gear).filter(Boolean));
  return {
    armour,fast,mods,
    emp:front.some(e => e.kind === 'drone' || equipment(e.gear)?.electronic),
    air:front.some(e => e.kind === 'drone'),
  };
}

function order(id,threat,known) {
  const {mods,armour,emp} = threat;
  const wants = [];
  if (mods.has('smoke') && family(id).range > 5) wants.push('optic');
  if (armour > 0.12) wants.push('ap','corrosive');
  if (mods.has('heat')) wants.push('plasma');
  if (emp) wants.push('emp');
  if (id === 'artillery' && !mods.has('decoy')) wants.push('smart');
  if (known.includes('gas') && !mods.has('mask') && known.includes('incendiary')) {
    wants.push('gas','incendiary');
  }
  const avoid = ['ghost','magnet','airburst'];
  if (mods.has('decoy')) avoid.push('smart');
  if (mods.has('tracks')) avoid.push('shock');
  if (mods.has('mask') || threat.air) avoid.push('gas');
  return [...wants,...priorities].filter(k => !avoid.includes(k));
}

export function adaptivePriority(t,s) {
  return order(t.family,forecast(s),s.known);
}

// Three columns for grouped foot soldiers, fast units and armoured vehicles.
// A second copy has to justify itself, especially for support roles.
const match = {
  gun:[3,4,3], mg:[2,6,1], grenade:[6,3,2], flame:[5,3,2],
  sniper:[2,3,7], artillery:[6,1,3], mine:[6,1,4], acid:[3,2,8], harpoon:[1,3,6],
  foam:[3,5,3], microwave:[3,5,6], fence:[6,5,3], shotgun:[5,5,2],
  rail:[5,4,8], bomber:[8,3,5], swarm:[4,8,4],
};
const best = (items,score) => [...items].sort((a,b) => score(b)-score(a))[0];
function rating(id,s,threat,kit) {
  const [a,b,c] = match[id];
  const {mods,armour,fast,air} = threat;
  const fitted = kit(id,s.known,order(id,threat,s.known));
  let score = a*(1-armour-fast) + b*fast + c*armour;
  if (fitted.includes('ap')) score += armour*5;
  if (id === 'mine' && (air || mods.has('sweeper'))) score -= 2;
  if (mods.has('interceptor') && ['grenade','artillery','bomber'].includes(id)) score -= 1.5;
  if (mods.has('tracks') && ['foam','harpoon'].includes(id)) score -= 3;
  if (mods.has('insulation') && id === 'fence') score -= 2;
  if (mods.has('heat') && !fitted.includes('plasma') && family(id).tags.includes('fire')) score -= 2;
  const copies = s.towers.filter(t => t.family === id).length;
  const tax = ['foam','acid','harpoon'].includes(id) ? 2 : .8;
  return score + fitted.length*.8 - copies*tax;
}

// The first complete pair fixes a new procurement line for the rest of
// this campaign. No selling, no lookahead, no forced future drop.
export const routes = [
  {pair:['gas','incendiary'],order:['artillery','grenade']},
  {pair:['explosive','split'],order:['shotgun','gun']},
  {pair:['ap','burst'],order:['shotgun','mg']},
  {pair:['tandem','corrosive'],order:['artillery','grenade']},
  {pair:['conductor','jet'],order:['acid','flame']},
];
export function route(known) {
  for (let i = 2; i <= known.length; i++) {
    const found = routes.find(r => r.pair.every(key => known.indexOf(key) >= 0 && known.indexOf(key) < i));
    if (found) return found;
  }
}

export function strategies({starters,heavies,buy,fit,kit}) {
  assert.deepEqual([...priorities].sort(),parts.map(p => p.id).sort());
  assert.deepEqual(Object.keys(match).sort(),[...starters,...blueprint].sort());
  assert.ok(blueprint.every(id => family(id)) && heavies.every(id => blueprint.includes(id)));
  for (const line of [...fixed,...routes.map(r => r.order)]) {
    assert.ok(line.every(id => family(id)) && line.some(id => starters.includes(id)));
  }
  for (const {pair,order} of routes) {
    assert.ok(order.every(id => kit(id,pair).length === 2));
  }

  function plan(name) {
    const scout = name === 'adapt' || name === 'heavy';
    return (s,go) => {
      const threat = scout && forecast(s);
      const rate = id => rating(id,s,threat,kit);
      while (s.draft) {
        let take;
        if (s.draft === 'weapon') {
          take = scout ? best(s.cards,rate) : blueprint.find(id => s.cards.includes(id));
        } else if (name !== 'skip') {
          const priority = scout ? order('gun',threat,s.known) : priorities;
          // Prefer parts the current defence can fit. If none, invest in a
          // weapon on the shelf. The pivot arm shares these exact choices.
          for (const pool of [s.towers.map(t => t.family),s.available]) {
            take = priority.find(key => s.cards.includes(key) && pool.some(id =>
              kit(id,[...s.known,key],scout ? order(id,threat,[...s.known,key]) : priority).includes(key)));
            if (take) break;
          }
        }
        s = go(['choose',s.cards.indexOf(take)]);
      }
      const branch = name === 'pivot' && route(s.known);
      const hasHeavy = () => s.towers.some(t => heavies.includes(t.family));
      for (;;) {
        let target;
        if (name === 'heavy' && s.wave >= 8 && !hasHeavy()) {
          target = best(s.available.filter(id => heavies.includes(id)),rate);
          if (!target) break; // Discovery reveals its heavy on the eleventh wave.
        } else if (scout) {
          const normal = s.available.filter(id => !heavies.includes(id));
          const budget = s.scrap + (s.wave === waveCount ? 0 : 20);
          target = best(normal.filter(id => family(id).cost <= budget),rate);
        } else {
          const line = branch ? branch.order : fixed[s.towers.length % fixed.length];
          target = line.find(id => s.available.includes(id));
        }
        if (!target) break;
        const next = buy(s,go,target);
        if (next === s) break;
        s = next;
      }
      if (name !== 'skip') {
        const preference = scout ? t => order(t.family,threat,s.known)
          : branch ? [...branch.pair,...priorities] : priorities;
        fit(s,go,preference);
      }
    };
  }
  return Object.fromEntries(['skip','commit','adapt','heavy','pivot'].map(name => [name,plan(name)]));
}
