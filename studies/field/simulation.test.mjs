import test from 'node:test';
import assert from 'node:assert/strict';
import { family } from './catalog.mjs';
import { aid, foe } from './enemies.mjs';
import { createBattle, finish, step } from './simulation.mjs';

// Small controlled encounters. Spawn, movement, targeting, flight, damage and
// cleanup still go through the live battle loop, with no mocked hit events.
const road = (y,length=31) => Array.from({length},(_,x) => ({x,y}));
const sites = [4,1,9,0].map(x => ({x,y:1}));
const tower = (family,parts=[],site=0) => ({family,parts,site});
function encounter(towers,order,roads=[road(0)]) {
  const b = createBattle({map:{roads,sites},army:1,wave:1,towers});
  b.queue = order.map(kind => typeof kind === 'string' ? {kind,lane:0,at:0} : kind);
  return b;
}
function ticks(b,n) {
  for (let i=0;i<n;i++) step(b);
  return b;
}
const loss = e => e.maxHp-e.hp;

test('machine gun catches a bike in three shots while tank plating stops most of each bullet', () => {
  const shoot = (kind,kit) => ticks(encounter([tower('mg',kit)],[kind]),11);
  assert.equal(shoot('bike').kills,1);
  const plain = shoot('tank');
  const pierced = shoot('tank',['ap']);
  assert.equal(loss(plain.enemies[0]),3);
  assert.equal(loss(pierced.enemies[0]),3*family('mg').damage);
  assert.equal(pierced.stats.ap,3);
  assert.ok(plain.events.some(e=>e.type==='armour'));
});

test('splitting carries armour piercing to exactly two secondary targets', () => {
  const b = ticks(encounter([tower('gun',['split','ap'])],Array(4).fill('tank')),3);
  const hit = family('gun').damage, shard = Math.ceil(hit/2);
  assert.deepEqual(b.enemies.map(loss),[hit,shard,shard,0]);
  assert.equal(b.stats.ap,3);
  assert.equal(b.stats.split,2);
});

test('sniper singles out a distant tank while rifle prioritizes the nearer Core approach', () => {
  const s = ticks(encounter([tower('sniper',[],2)],['bike','tank']),3);
  assert.equal(loss(s.enemies[0]),0);
  assert.equal(loss(s.enemies[1]),family('sniper').damage-foe('tank').armour);
  const r = ticks(encounter([tower('gun')],['bike',{kind:'tank',lane:1,at:0}],
    [road(0),road(2,22)]),3);
  assert.equal(loss(r.enemies[0]),0);
  assert.equal(loss(r.enemies[1]),family('gun').damage-foe('tank').armour);
});

test('magnet pulls a rifle round away from infantry only with nearby metal', () => {
  const gun = tower('gun',['magnet']);
  const guided = ticks(encounter([gun],['infantry','tank']),3);
  assert.equal(loss(guided.enemies[0]),0);
  assert.equal(loss(guided.enemies[1]),family('gun').damage-foe('tank').armour);
  assert.equal(guided.stats.magnet,1);
  const far = ticks(encounter([gun],['infantry',{kind:'tank',lane:1,at:0}],
    [road(0),road(4)]),3);
  assert.equal(loss(far.enemies[0]),family('gun').damage);
  assert.equal(far.stats.magnet,undefined);
});

test('artillery has a dead zone, scatter and enough flight time for a bike to outrun a shell', () => {
  const near = ticks(encounter([tower('artillery',[],1)],['bike']),12);
  assert.equal(near.towers[0].ready,0);
  const shoot = kit => step(encounter([tower('artillery',kit)],['bike']));
  const plain = shoot([]), guided = shoot(['magnet']);
  const arc = plain.events.find(e=>e.type==='arc');
  const scatter = Math.hypot(arc.tx-plain.enemies[0].x,arc.ty-plain.enemies[0].y);
  assert.ok(scatter > 0 && scatter <= 1.5);
  assert.equal(arc.ticks,12);
  assert.equal(guided.events.find(e=>e.type==='arc').aimX,arc.tx);
  assert.equal(ticks(guided,11).kills,0);
  assert.equal(step(guided).kills,1);
  assert.equal(ticks(plain,12).kills,0);
});

test('grenade blast hits the group after four ticks, halved against APCs and tanks', () => {
  const b = ticks(encounter([tower('grenade')],['armoured','tank','truck']),4);
  assert.deepEqual(b.enemies.map(loss),[0,0,0]);
  const hit = family('grenade').damage;
  assert.deepEqual(step(b).enemies.map(loss),[Math.ceil(hit/2),Math.ceil(hit/2),hit]);
});

test('armour piercing boosts the direct hit while the blast still loses half damage', () => {
  const b = ticks(encounter([tower('gun',['ap','explosive'])],['tank','armoured','truck']),3);
  const hit = family('gun').damage, blast = Math.ceil(hit/2);
  assert.deepEqual(b.enemies.map(loss),[Math.ceil(blast/2),Math.ceil(blast/2),hit+blast]);
  const armoured = ticks(encounter([tower('gun',['ap','explosive'])],['tank']),3);
  assert.equal(loss(armoured.enemies[0]),hit+Math.ceil(blast/2));
});

test('flame hits a group in front while an equally close enemy behind it walks past', () => {
  const b = step(encounter([tower('flame',[],3)],
    ['bike','tank',{kind:'infantry',lane:1,at:0}],[road(0),road(2)]));
  assert.deepEqual(b.enemies.map(loss),[family('flame').damage,Math.ceil(family('flame').damage/2),0]);
});

test('two fragments inherit explosive gas, then a different tower ignites each cloud once', () => {
  const kit = ['split','explosive','gas'];
  const b = ticks(encounter([tower('gun',kit),tower('flame',[],1)],Array(4).fill('truck')),3);
  assert.deepEqual(b.stats,{split:2,explosive:3,gas:3});
  assert.equal(b.clouds.length,3);
  assert.equal(b.events.some(e=>e.type==='blast'),false);
  assert.equal(b.kills,0);
  ticks(b,3);
  assert.equal(b.stats.ignite,3);
  assert.equal(b.clouds.length,0);
  assert.ok(b.kills > 0);
  ticks(b,5);
  assert.equal(b.stats.ignite,3);
});

test('gas replaces the blast, deals periodic damage and burns on napalm or incendiary contact', () => {
  const shoot = kit => ticks(encounter([tower('grenade',['gas',...kit])],['tank']),5);
  const b = shoot([]);
  const dose = Math.ceil(Math.ceil(family('grenade').damage/3)/2);
  assert.equal(loss(b.enemies[0]),dose);
  assert.equal(loss(ticks(b,9).enemies[0]),dose);
  assert.equal(loss(step(b).enemies[0]),2*dose);
  for (const key of ['napalm','incendiary']) {
    const hot = shoot([key]);
    assert.equal(hot.stats.ignite,1);
    assert.equal(hot.clouds.length,0);
    assert.equal(loss(hot.enemies[0]),family('grenade').damage+1);
  }
});

test('overlapping patches burn once per quarter second, then expire', () => {
  const b = ticks(encounter([tower('grenade',['napalm']),tower('grenade',['napalm'],1)],['tank']),5);
  // Isolate the first two impacts and let the tank walk through both fires.
  for (const t of b.towers) t.ready = b.deadline;
  const direct = Math.ceil(family('grenade').damage/2) * 2;
  assert.equal(loss(b.enemies[0]),direct+1);
  assert.equal(loss(ticks(b,5).enemies[0]),direct+2);
  assert.equal(ticks(b,34).fires.length,2);
  assert.equal(step(b).fires.length,0);
});

test('two simultaneous hits only defeat a target once and cannot kill it after it leaks', () => {
  const towers = [tower('sniper'),tower('sniper',[],1)];
  const b = ticks(encounter(towers,['bike']),3);
  assert.equal(b.kills,1);
  assert.equal(b.events.filter(e=>e.type==='death').length,1);
  const short = encounter(towers,['bike',{kind:'tank',lane:0,at:10}],[road(0,2)]);
  for (const t of short.towers) t.ready = 5;
  ticks(short,8);
  assert.equal(short.leaks,1);
  assert.equal(short.kills,0);
});

test('a medic heals one wounded infantryman, then waits a second', () => {
  const b = ticks(encounter([tower('grenade')],['infantry','infantry','medic','truck']),6);
  const damage = family('grenade').damage;
  assert.deepEqual(b.enemies.map(loss),[damage-aid.heal,damage,damage,damage]);
  assert.equal(b.enemies[2].aidReady,b.tick-1+aid.period);
  assert.equal(b.events.filter(e=>e.type==='heal').length,1);
  assert.equal(loss(step(b).enemies[1]),damage);
});

test('instant resolution agrees with animated ticks after reversing purchase order', () => {
  const towers = [tower('artillery',['gas','magnet']),tower('flame',['napalm'],1),
    tower('gun',['split','explosive','gas'],2)];
  const options = {map:{roads:[road(0)],sites},army:2,wave:6,hp:150};
  const live = createBattle({...options,towers});
  while (!live.done) step(live);
  const fast = finish(createBattle({...options,towers:towers.toReversed(),visual:false}));
  assert.equal(live.kills+live.leaks,live.queue.length);
  assert.deepEqual({...live,visual:false,events:[]},fast);
});

test('very long roads finish naturally and each leak costs the right Core HP', () => {
  const b = createBattle({map:{roads:[road(0,152)],sites},army:2,wave:6,towers:[],hp:150});
  finish(b);
  assert.ok(b.tick > 2400);
  assert.equal(b.hp,150-b.queue.reduce((n,q)=>n+foe(q.kind).leak,0));
  assert.equal(b.leaks,b.queue.length);
});
