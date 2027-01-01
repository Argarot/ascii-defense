import test from 'node:test';
import assert from 'node:assert/strict';
import { equip, intercepted } from './defences.mjs';
import { damage, foam, hazards, impact, light } from './payloads.mjs';

const tower = (family,...parts) => ({family,parts});
const enemy = (x,gear=null) => ({
  x,y:0,hp:200,kind:'truck',metal:true,air:false,gear,armour:0,
  p:x,lane:0,pushBudget:6,burnReady:0,disabledUntil:0,slowFactor:1,slowUntil:0,
});
const drone = x => ({...enemy(x),air:true,kind:'drone'});
function battle(...enemies) {
  const b = {
    enemies,tick:0,kills:0,visual:true,events:[],fires:[],clouds:[],
    stats:{},gearStats:{},damageByFamily:{},defeated:{},
    map:{roads:[Array.from({length:18},(_,x) => ({x,y:0}))]},
  };
  for (const e of enemies) equip(b,e);
  return b;
}
function advance(b,ticks) {
  for (let i=0; i<ticks; i++) {
    hazards(b);
    b.tick++;
  }
}
const loss = e => 200-e.hp;
const centre = {x:4,y:0};
const blast = (b,t,power=12) => impact(b,t,centre,null,power,'blast',2);

test('overkill credits actual HP once and cannot trigger new hits on a dead victim', () => {
  const e = enemy(4), b = battle(e), t = tower('gun','explosive');
  e.hp = 4;
  impact(b,t,centre,e,12);
  impact(b,t,centre,e,12);
  assert.deepEqual(b.damageByFamily,{gun:4});
  assert.deepEqual(b.defeated,{truck:1});
  assert.equal(b.kills,1);
  assert.equal(b.events.filter(ev => ev.type === 'death').length,1);
  assert.equal(b.stats.explosive,1);
});

test('shattering bullets produce exactly three gas clouds consumed once by another tower', () => {
  const b = battle(enemy(4),enemy(4.2),enemy(4.4),enemy(4.6));
  impact(b,tower('gun','split','explosive','gas'),centre,b.enemies[0],11);
  assert.deepEqual(b.stats,{split:2,explosive:3,gas:3});
  assert.deepEqual(b.enemies.map(loss),[11,4,4,0]);
  assert.deepEqual(b.clouds.map(c => c.blast),[4,2,2]);
  impact(b,tower('flame'),centre,null,4,'fire',0,[b.enemies[0]]);
  advance(b,42);
  assert.equal(b.stats.ignite,3);
  assert.equal(b.clouds.length,0);
  assert.deepEqual(b.damageByFamily,{gun:19+4*16,flame:4});
});

test('masks stop all four poison ticks, ignition burns through masks and consumes gas before dosing', () => {
  const e = enemy(4,'mask'), b = battle(e,enemy(5),drone(4));
  const gas = tower('grenade','gas');
  blast(b,gas);
  advance(b,41);
  assert.deepEqual(b.enemies.map(loss),[0,16,0]);
  assert.equal(b.gearStats.mask,4);
  assert.equal(b.clouds.length,0);
  blast(b,gas);
  light(b,centre);
  advance(b,41);
  assert.deepEqual(b.enemies.map(loss),[24,40,24]);
  assert.equal(b.stats.ignite,1);
});

test('napalm and incendiaries share a timer, expire and ignore flyers over a mine', () => {
  const b = battle(enemy(4),drone(4));
  for (let i=0;i<2;i++) blast(b,tower('mine','gas','napalm'));
  advance(b,41);
  assert.deepEqual(b.enemies.map(loss),[48+8*2,0]);
  assert.equal(b.fires.length,0);
  blast(b,tower('grenade','napalm','incendiary'));
  advance(b,41);
  assert.deepEqual(b.enemies.map(loss),[64+12+8*2,12+4*2]);
});

test('EMP on a direct explosive bullet only zaps each drone once and suppresses electronic escorts for 2 s', () => {
  const e = enemy(4,'interceptor'), b = battle(e,drone(4),drone(4.8));
  impact(b,tower('gun','emp','explosive'),centre,b.enemies[1],10);
  assert.deepEqual(b.enemies.map(loss),[4,10+4+8,4+8]);
  assert.equal(b.stats.emp,3);
  const shell = {...centre,kind:'blast'};
  b.tick = 39;
  assert.equal(intercepted(b,shell),false);
  b.tick++;
  assert.equal(intercepted(b,shell),true);
});

test('plasma carries through residue and bypasses heat shields, microwave doubles direct heat on metal', () => {
  const e = enemy(4,'heat'), b = battle(e);
  impact(b,tower('microwave'),centre,null,8,'fire',0,[e]);
  assert.equal(e.guard,16);
  impact(b,tower('flame','plasma','residue'),centre,null,8,'fire',0,[e]);
  advance(b,41);
  assert.equal(loss(e),8+4*2);
  assert.equal(e.guard,16);
  assert.equal(b.stats.plasma,5);
});

test('airburst applies the radius and power trade-off once to both tandem charges, including reactive armour', () => {
  const b = battle(enemy(4),enemy(6.25,'reactive'),enemy(6.26));
  impact(b,tower('gun','explosive','airburst','tandem'),centre,b.enemies[0],32);
  assert.deepEqual(b.enemies.map(loss),[32+9+3,5+2,0]);
  assert.equal(b.gearStats.reactive,2);
  assert.equal(b.stats.airburst,1);
  assert.equal(b.stats.tandem,1);
  assert.deepEqual(b.events.filter(e=>e.type === 'blast').map(e=>e.tandem),[false,true]);
});

test('tandem gas preserves a second flash and ignites both charges exactly once', () => {
  const b = battle(enemy(4));
  blast(b,tower('grenade','tandem','gas','incendiary'),13);
  advance(b,40);
  assert.equal(b.stats.incendiary,1);
  for (const type of ['gas','ignite']) {
    assert.deepEqual(b.events.filter(e=>e.type === type).map(e=>e.tandem),[false,true]);
  }
  assert.equal(loss(b.enemies[0]),26+10+4*2);
});

test('only partner towers profit from tracers and multiple marks never multiply', () => {
  const e = enemy(4), b = battle(e), a = tower('gun','tracer'), c = tower('gun','tracer');
  const shot = t => damage(b,t,e,8,'bullet');
  impact(b,a,centre,e,8);
  assert.equal(shot(a),8);
  assert.equal(shot(c),10);
  b.tick = 10;
  impact(b,c,centre,e,8);
  assert.equal(shot(a),10);
  assert.equal(shot(c),10);
  assert.equal(shot(tower('sniper')),10);
  b.tick = 40;
  assert.equal(shot(c),8);
  assert.equal(shot(a),10);
  b.tick = 50;
  assert.equal(shot(a),8);
});

test('corrosive spray strips one plate, acid residue does not stack, electrical arcs jump only once', () => {
  const e = enemy(4), b = battle(e,enemy(5,'insulation'),enemy(5.5));
  e.armour = 3;
  const t = tower('acid','residue','corrosive','conductor');
  for (let i=0;i<2;i++) impact(b,t,centre,null,8,'acid',0,[e]);
  advance(b,41);
  assert.equal(e.armour,1);
  assert.deepEqual(b.enemies.map(loss),[16+4*2,2*2,0]);
  assert.equal(b.stats.conductor,2);
});

test('shock and corrosion apply at gas delivery only, foam residue extends slow while tracks resist both', () => {
  const e = enemy(4), heavy = enemy(4,'tracks'), b = battle(e,heavy);
  e.armour = 3;
  blast(b,tower('grenade','gas','shock','corrosive'));
  advance(b,41);
  assert.equal(e.armour,2);
  assert.equal(e.p,3);
  assert.equal(heavy.p,4);
  const t = tower('foam','residue');
  assert.equal(foam(b,e,t),true);
  assert.equal(foam(b,heavy,t),false);
  assert.equal(e.slowUntil,b.tick+50);
  assert.equal(b.stats.residue,1);
});

test('plasma burn bypass survives ordinary burning ground or incendiary overlap without extra ticks', () => {
  for (const onRoad of [false,true]) {
    const e = enemy(4,'heat'), b = battle(e);
    const hot = tower('flame','plasma',onRoad ? 'napalm' : 'residue');
    impact(b,hot,centre,null,2,'fire',0,[e]);
    impact(b,tower('gun','incendiary'),centre,e,2);
    advance(b,20);
    assert.equal(loss(e),2+2+4*2);
    assert.equal(e.guard,32);
  }
});

test('incendiary activations count a burn or ignition once per landing and skip empty misses', () => {
  const b = battle(enemy(4),enemy(4.4));
  const t = tower('grenade','incendiary');
  impact(b,t,{x:10,y:0},null,12,'blast',2);
  assert.equal(b.stats.incendiary,undefined);
  blast(b,t);
  assert.equal(b.stats.incendiary,1);
  impact(b,tower('grenade','gas','incendiary'),{x:10,y:0},null,12,'blast',2);
  assert.equal(b.stats.incendiary,2);
  hazards(b);
  assert.equal(b.stats.ignite,1);
});
