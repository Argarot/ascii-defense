// One worked encounter with ordinary offers and player commands. No test-only grants.
import assert from 'node:assert/strict';
import { argv } from 'node:process';
import { log } from 'node:console';
import { coord, family } from '../catalog.mjs';
import { start, act, encode, decode } from '../replay.mjs';
import { createBattle, finish } from '../simulation.mjs';

const config = { seed: 1, army: 5, draw: 32 };
const pair = [110,131], partner = 130;
const reserves = [145,79,94,95,111];
const full = ['explosive','split','gas'];
const blasts = ['explosive','split'];
const ap = ['ap'];
const repeat = [...blasts,...ap];

function move(s, ...action) {
  const next = act(s,action);
  assert.notEqual(next,s,'Illegal move ' + action.join(' '));
  return next;
}

function equip(s,sites,kit) {
  for (const site of sites) {
    // Remove dependent gas before removing explosive rounds.
    const current = s.towers.find(t=>t.site===site).parts;
    for (const id of [...current].reverse()) if (!kit.includes(id)) s = move(s,'fit',site,id);
    for (const id of kit) if (!current.includes(id)) s = move(s,'fit',site,id);
  }
  return s;
}

function clear(s,part) {
  const draft = move(s,'wave');
  assert.ok(draft.draft && (!part || draft.cards.includes(part)));
  log('Wave',s.wave,'Core',draft.hp,'offer',draft.cards,'picked',part ?? 'skip');
  return move(draft,'choose',draft.cards.indexOf(part));
}

let opening = start(config);
const names = sites => sites.map(site=>coord(opening.map.sites[site]));
assert.deepEqual(names([...pair,partner,...reserves]),['Y12','Y13','X13','Z14','X10','AC11','AD11','Z12']);
assert.equal(family('flame').cost,family('grenade').cost);
for (const site of pair) opening = move(opening,'buy',site,'gun');
for (const id of full) opening = equip(clear(opening,id),pair,[...opening.known,id]);

function finalWave(support) {
  log('Partner',support);
  let s = move(opening,'buy',partner,support);
  s = clear(move(s,'buy',reserves[0],'gun'),'ap');
  for (const site of reserves.slice(1,3)) s = move(s,'buy',site,'gun');
  s = clear(equip(s,reserves.slice(0,3),ap));
  for (const site of reserves.slice(3)) s = move(s,'buy',site,'gun');
  assert.equal(s.wave,6);
  return equip(s,reserves,ap);
}

const flame = finalWave('flame');
const grenade = finalWave('grenade');
assert.deepEqual(decode('#field/fire'),flame);
assert.deepEqual(decode('#field/grenade'),grenade);
assert.equal(flame.hp,grenade.hp);
assert.equal(flame.scrap,grenade.scrap);

function play(label,state,kit,backup = ap) {
  const s = equip(equip(state,pair,kit),reserves,backup);
  const hash = encode(s);
  assert.deepEqual(decode(hash),s);
  const battle = finish(createBattle({...s,visual:false}));
  assert.equal(move(s,'wave').hp,battle.hp);
  const { split = 0, gas = 0, ignite = 0 } = battle.stats;
  log(label,{ hp:battle.hp, leaks:battle.leaks, split, gas, ignite });
  if (gas) {
    // Only the gas rifles shatter here. Each fragment makes its own cloud.
    assert.equal(gas,battle.stats.explosive);
    const primary = gas - split;
    log('At least',Math.max(0,ignite - primary),'ignited clouds came from fragments.');
  }
  if (argv.includes('--links')) log(hash);
}

for (const [name,state] of [['Fire',flame],['Grenade',grenade]]) {
  play(name + ' without gas',state,blasts);
  play(name + ' full',state,full);
  play(name + ' all seven gas',state,full,full);
  play(name + ' all seven AP and blasts',state,repeat,repeat);
}
play('Fire bare rifles',flame,[],[]);
play('Fire without explosives or gas',flame,['split']);
play('Fire without shattering',flame,['explosive','gas']);
play('Fire without AP',flame,full,[]);
play('Sold flamethrower',move(flame,'sell',partner),full);
