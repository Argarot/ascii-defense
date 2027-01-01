// Offline diagnostic. Check kit reachability once, then stop each paired
// encounter as soon as the new part has changed an enemy's HP or movement.
import assert from 'node:assert/strict';
import { log } from 'node:console';
import { argv } from 'node:process';
import { island } from '../../field/islands.mjs';
import { compatible, effective, families, family, parts, validKit } from '../catalog.mjs';
import { act, decode, encode, start } from '../replay.mjs';
import { createBattle, finish, step } from '../simulation.mjs';
import { site } from './harness.mjs'; // Includes the shared pre-combat roster checks.

const ids = parts.map(p => p.id);

const key = kit => kit.toSorted().join('/');
function* subsets(prefix=[],i=0) {
  yield prefix;
  if (prefix.length < 3) {
    for (let j=i; j<ids.length; j++) yield* subsets([...prefix,ids[j]],j+1);
  }
}

function audit(family) {
  const accepted = new Map(), minimum = new Map();
  let orders = 0;
  function visit(kit) {
    const name = key(kit);
    assert.ok(validKit(family,kit),family+' rejected '+kit);
    const spec = effective(family,kit);
    if (accepted.has(name)) assert.deepEqual(spec,accepted.get(name));
    else accepted.set(name,spec);
    orders++;
    if (kit.length === 3) return;
    for (const id of ids) {
      if (!compatible(family,kit,id)) continue;
      if (!minimum.has(id) || kit.length < minimum.get(id).length) minimum.set(id,kit);
      visit([...kit,id]);
    }
  }
  visit([]);
  for (const kit of subsets()) {
    assert.equal(validKit(family,kit),accepted.has(key(kit)),family+' '+kit);
    if (!accepted.has(key(kit))) continue;
    assert.equal(validKit(family,kit.toReversed()),true);
    if (kit.length) assert.ok(kit.some(id => validKit(family,kit.filter(k => k !== id))));
  }
  return {family,kits:accepted.size,orders,minimum};
}

// Script only the bench loadout and extra Core HP to keep the whole convoy
// observable. Use the unmodified live march order, gear, targeting and combat.
function changes(family,kit,id,[seed,site,army,wave,partner]) {
  const map = island(seed);
  function battle(loadout) {
    const towers = [{site,family,parts:loadout}];
    if (partner) towers.push({site:site-1,family:partner,parts:[]});
    for (const t of towers) assert.equal(map.sites[t.site].terrain,'ready');
    return createBattle({map,army,wave,towers,hp:300,visual:false});
  }
  const a = battle(kit), b = battle([...kit,id]);
  while (!b.done) {
    step(a);
    step(b);
    if (!b.stats[id]) continue;
    if (a.kills !== b.kills || a.leaks !== b.leaks || a.enemies.some((e,i) => {
      const other = b.enemies[i];
      return other?.id !== e.id || e.hp !== other.hp || e.p !== other.p;
    })) return b.tick;
  }
  return 0;
}

function coverage() {
  const rows = families.map(f => audit(f.id));
  const total = column => rows.reduce((n,row) => n+row[column],0);
  log('Reachable kits including stock',total('kits'),'legal installation orders',total('orders'));
  const witnessed = new Map(ids.map(id => [id,[]])), unknown = [];
  for (const {family,minimum} of rows) {
    for (const [id,kit] of minimum) {
      const support = id === 'tracer' || id === 'smart' ? 'mg' : null;
      const probes = [
        [9,44,3,15,support], [9,45,3,3,'mg'], [9,45,3,3,family],
        [1,112,4,14,'gun'], [1,113,3,11,'sniper'], [3,150,4,9,'mg'],
      ];
      let tick;
      const probe = probes.find(p => (tick = changes(family,kit,id,p)));
      if (probe) witnessed.get(id).push(family);
      else unknown.push([family,...kit,id]);
      if (argv.includes('--details')) log(family,kit,id,'first divergence',tick,'probe',probe);
    }
  }
  for (const [id,list] of witnessed) {
    log(id,list.length,list.join(' '));
    assert.ok(list.length >= 2,'Too few families with a measured effect for '+id);
  }
  log('Pairs with evidence',[...witnessed.values()].flat().length,'unresolved',unknown);
}

// Follow up the saturation seen in the campaign pilot. Compare two scripted
// batteries at about half a run's income, with and without their fittings.
function pressure() {
  const plans = [
    ['gun',[],['split','explosive'],['split','explosive','burst'],['split','ap','burst']],
    ['grenade',[],['tandem','burst'],['tandem','corrosive','burst']],
  ];
  for (const [id,...kits] of plans) {
    for (const parts of kits) {
      assert.ok(validKit(id,parts));
      const losses = [];
      for (const seed of [1,9]) {
        const state = start({seed,arsenal:'full'});
        const n = Math.floor(315/family(id).cost);
        for (let i=0; i<n; i++) state.towers.push({site:site(state,id),family:id,parts});
        for (const army of [3,4,5]) {
          const b = finish(createBattle({...state,army,wave:15,hp:300,visual:false}));
          losses.push(300-b.hp);
        }
      }
      log(id,parts,'Core damage',losses);
    }
  }
}

function move(s,...action) {
  const next = act(s,action);
  if (s === next) throw new Error('Rejected move '+action.join(' ')+' wave '+s.wave);
  return next;
}

// Reconstruct real, shareable runs. All offers, purchases, waves and sales
// go through the player API. Compare both sides of the last fitting.
function opening(seed,draw,site,id,picks) {
  let s = start({seed,army:3,draw,arsenal:'rotating'});
  s = move(move(s,'buy',site,id),'buy',site+1,'gun');
  for (const [i,pick] of picks.entries()) {
    if (i) s = move(s,'wave');
    s = move(s,'wave');
    assert.ok(s.cards.includes(pick));
    log('After',s.wave-1,s.cards,'pick',pick);
    s = move(s,'choose',s.cards.indexOf(pick));
    if (i < 2) for (const t of s.towers) s = move(s,'fit',t.site,pick);
  }
  return s;
}

function checkpoint(s) {
  const hash = encode(s);
  assert.deepEqual(decode(hash),s);
  if (argv.includes('--links')) log(hash);
}

function compare(s,site) {
  const b = finish(createBattle({...s,visual:false}));
  const t = b.towers.find(t => t.site === site);
  log(t.family,t.parts,'wave',s.wave,'Scrap',s.scrap,'HP',s.hp,'to',b.hp,
    'leaks',b.leaks,'volleys',t.shots,b.damageByFamily,b.stats);
  const next = act(s,['wave'],b);
  assert.notEqual(next,s);
  return next.draft ? move(next,'choose',-1) : next;
}

function cases() {
  const shot = opening(9,15,44,'shotgun',['split','explosive','ghost']);
  checkpoint(shot);
  compare(shot,44);
  compare(move(shot,'fit',44,'ghost'),44);

  // Sell the starting defence. Hold the third slot open until the last two
  // waves, then test every subset of the three earned parts without spending.
  let rail = opening(1,971,110,'gun',['explosive','split','capacitor']);
  rail = move(rail,'buy',144,'rail');
  for (const i of [110,111]) rail = move(rail,'sell',i);
  rail = move(move(rail,'fit',144,'split'),'fit',144,'explosive');
  while (rail.wave < 14) {
    const next = move(rail,'wave');
    assert.ok(!next.complete,'Railgun lost before wave 14');
    rail = next.draft ? move(next,'choose',-1) : next;
  }
  checkpoint(rail);
  for (let mask=0; mask<8; mask++) {
    let branch = rail;
    for (const [i,id] of rail.known.entries()) {
      const wanted = Boolean(mask & (1 << i));
      if (wanted !== rail.towers[0].parts.includes(id)) branch = move(branch,'fit',144,id);
    }
    while (!branch.complete) branch = compare(branch,144);
  }
}

if (!argv.includes('--cases')) {
  coverage();
  pressure();
}
cases();
