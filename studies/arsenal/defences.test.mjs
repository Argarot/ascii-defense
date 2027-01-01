import test from 'node:test';
import assert from 'node:assert/strict';
import { island } from '../field/islands.mjs';
import { family } from './catalog.mjs';
import { createBattle, step } from './simulation.mjs';
import { gear, foe, aid, kit } from './enemies.mjs';
import { maxPush, push, slow } from './battle.mjs';
import {
  decoy, electronics, equip, intercepted, mitigate, support, swept, visible,
} from './defences.mjs';

function scene() {
  return {
    tick:0, visual:true, enemies:[], events:[], smokes:[], stats:{}, gearStats:{},
    map:{roads:[Array.from({length:21},(_,x) => ({x,y:0}))]},
  };
}

function unit(b,kind,gear=null,x=10) {
  const {hp,armour,metal} = foe(kind);
  const e = {
    hp, maxHp:hp, armour, metal, kind, gear, x, y:0, lane:0, p:x, remaining:20-x,
    pushBudget:maxPush, slowFactor:1, aidReady:0, disabledUntil:0,
  };
  equip(b,e);
  b.enemies.push(e);
  return e;
}

test('APCs carry two reactive plates and tanks six, consumed only by AP or blast hits', () => {
  for (const [kind,charges] of [['armoured',2],['tank',6]]) {
    const b = scene();
    const protectedUnit = unit(b,kind,'reactive'), plain = unit(b,kind);
    for (const e of [protectedUnit,plain]) {
      assert.equal(mitigate(b,e,5,'bullet'),1);
      assert.equal(mitigate(b,e,11,'impact'),6);
      assert.equal(mitigate(b,e,11,'electric'),11);
      assert.equal(mitigate(b,e,11,'acid'),11);
    }
    assert.equal(protectedUnit.guard,charges);
    const pair = e => [mitigate(b,e,17,'ap'),mitigate(b,e,9,'blast')];
    for (let i=0; i<charges; i+=2) assert.deepEqual(pair(protectedUnit),[9,3]);
    assert.equal(protectedUnit.guard,0);
    assert.deepEqual(pair(plain),[17,5]);
    assert.deepEqual(pair(protectedUnit),pair(plain));
    assert.deepEqual(b.gearStats,{reactive:charges});
    assert.equal(b.stats.ap,charges/2 + 3);
    const plates = b.events.filter(e => e.type === 'gear' && e.gear === 'reactive');
    assert.deepEqual(plates.map(e => e.broken),[...Array(charges-1).fill(false),true]);
  }
});

test('gas masks still allow ignition damage, insulation only halves electric hits', () => {
  const b = scene();
  const mask = unit(b,'infantry','mask'), rubber = unit(b,'infantry','insulation');
  const doses = e => ['gas','fire','electric','blast'].map(kind => mitigate(b,e,7,kind));
  assert.deepEqual(doses(unit(b,'infantry')),[7,7,7,7]);
  assert.deepEqual(doses(mask),[0,7,7,7]);
  assert.deepEqual(doses(rubber),[7,7,4,7]);
  assert.deepEqual(b.gearStats,{mask:1,insulation:1});
});

test('heat shields absorb damage after armour, leak excess and let plasma straight through', () => {
  const b = scene();
  const e = unit(b,'armoured','heat');
  assert.equal(mitigate(b,e,40,'fire'),0);
  assert.equal(mitigate(b,e,40,'plasma'),20);
  assert.equal(e.guard,12);
  assert.equal(mitigate(b,e,40,'fire'),8);
  assert.equal(e.guard,0);
  assert.equal(mitigate(b,e,40,'fire'),20);
  assert.equal(mitigate(b,e,40,'plasma'),20);
  assert.equal(b.stats.plasma,1);
  assert.equal(b.gearStats.heat,2);
  assert.deepEqual(b.events.filter(e => e.gear === 'heat').map(e => e.broken),[false,true]);
});

test('tracks resist pulls and slowing without changing impact damage or spending the pull budget', () => {
  const b = scene();
  const tracks = unit(b,'tank','tracks'), plain = unit(b,'tank');
  assert.equal(push(b,tracks,2),0);
  assert.equal(slow(b,tracks,.5,20),false);
  assert.equal(tracks.pushBudget,maxPush);
  assert.equal(push(b,plain,2),2);
  assert.equal(slow(b,plain,.5,20),true);
  assert.equal(mitigate(b,tracks,10,'impact'),mitigate(b,plain,10,'impact'));
  assert.equal(b.gearStats.tracks,2);
});

test('a stationary smoke screen conceals nearby allies once, even across a second midpoint crossing', () => {
  const b = scene();
  const carrier = unit(b,'truck','smoke',9), ally = unit(b,'infantry',null,12.5);
  const far = {x:18,y:0};
  support(b);
  assert.equal(visible(b,far,ally),true);
  Object.assign(carrier,{x:10,p:10,remaining:10});
  support(b);
  assert.equal(visible(b,far,ally),false);
  assert.equal(visible(b,{x:17.5,y:0},ally),true);
  assert.equal(visible(b,far,{x:12.51,y:0}),true);
  push(b,carrier,2);
  b.tick = kit.smoke.duration-1;
  support(b);
  assert.equal(visible(b,far,ally),false);
  b.tick++;
  Object.assign(carrier,{x:10,p:10,remaining:10});
  support(b);
  assert.equal(visible(b,far,ally),true);
  assert.equal(b.gearStats.smoke,1);
});

test('medics and repair teams treat one living ally each, in range, without self-healing', () => {
  const b = scene();
  const truck = unit(b,'truck','repair'), medic = unit(b,'medic');
  const near = unit(b,'armoured',null,13), far = unit(b,'bike',null,13.1);
  const soldier = unit(b,'infantry'), dead = unit(b,'bike');
  for (const e of b.enemies) e.hp = 1;
  dead.hp = 0;
  truck.disabledUntil = 1;
  support(b);
  assert.equal(soldier.hp,1+aid.heal);
  assert.equal(near.hp,1);
  b.tick++;
  support(b);
  assert.equal(near.hp,1+kit.repair.heal);
  assert.deepEqual([truck.hp,medic.hp,dead.hp,far.hp,soldier.hp],[1,1,0,1,1+aid.heal]);
  b.tick = kit.repair.period;
  support(b);
  assert.equal(near.hp,1+kit.repair.heal);
  b.tick++;
  near.hp = near.maxHp-1;
  support(b);
  assert.equal(near.hp,near.maxHp);
  assert.equal(b.gearStats.repair,2);
  assert.equal(b.events.filter(e => e.type === 'heal' && e.gear === 'repair').length,2);
});

test('EMP shuts down precisely the electronic devices', () => {
  const ids = gear.map(g => g.id).filter(gear => electronics({gear}));
  assert.deepEqual(ids.sort(),['decoy','interceptor','repair','sweeper']);
  assert.equal(electronics({gear:null}),false);
});

for (const [id,block] of [
  ['interceptor',(b,p) => intercepted(b,{...p,kind:'blast'})],
  ['decoy',(b,p) => decoy(b,{...p,smart:true})],
  ['sweeper',swept],
]) {
  test(id + ' protects once at the edge of its radius, then leaves a window', () => {
    const b = scene(), plain = scene();
    const e = unit(b,'truck',id);
    unit(plain,'truck');
    const {range,period} = kit[id], p = {x:e.x+range,y:e.y};
    assert.equal(block(plain,p),false);
    assert.equal(block(b,{x:p.x+.01,y:0}),false);
    e.disabledUntil = 1;
    assert.equal(block(b,p),false);
    b.tick++;
    assert.equal(block(b,p),true);
    assert.equal(block(b,p),false);
    b.tick = period;
    assert.equal(block(b,p),false);
    b.tick++;
    assert.equal(block(b,p),true);
    b.tick += period;
    e.hp = 0;
    assert.equal(block(b,p),false);
    assert.deepEqual(b.gearStats,{[id]:2});
    assert.deepEqual(plain.gearStats,{});
  });
}

test('interceptors ignore bullets and hooks, and overlapping escorts spend one charge per bomb', () => {
  const b = scene();
  unit(b,'truck','interceptor');
  unit(b,'drone','interceptor');
  const salvo = ['bullet','impact','blast','blast','blast'];
  assert.deepEqual(salvo.map(kind => intercepted(b,{x:10,y:0,kind})),[false,false,true,true,false]);
  assert.equal(b.gearStats.interceptor,2);
});

test('decoys divert locked shots only', () => {
  const b = scene(), target = unit(b,'truck','decoy');
  assert.equal(decoy(b,{x:10,y:0,kind:'bullet'}),false);
  assert.equal(decoy(b,{x:10,y:0,target,magnet:true}),true);
  assert.equal(decoy(b,{x:10,y:0,target,smart:true}),false);
  assert.equal(b.gearStats.decoy,1);
});

test('an EMP round opens a window for a grenade, but an intercepted EMP grenade cannot disable its own counter', () => {
  // Actual opening convoy on this island. Inspect the first volley before
  // the APC enters. Match both fits against the identical truck without gear.
  function volley(empOn,noGear=false) {
    const towers = ['gun','grenade'].map((family,i) => ({
      family, site:49+i, parts:empOn === family ? ['emp'] : [],
    }));
    const b = createBattle({map:island(1),army:7,wave:6,towers,noGear});
    while (b.tick <= 4) step(b);
    assert.equal(b.enemies.length,1);
    const [truck] = b.enemies;
    assert.equal(truck.kind,'truck');
    return [truck.maxHp-truck.hp, b.gearStats.interceptor ?? 0, b.stats.emp ?? 0];
  }
  const bullet = family('gun').damage, full = bullet + family('grenade').damage;
  for (const fit of [null,'gun','grenade']) assert.deepEqual(volley(fit,true),[full,0,0]);
  assert.deepEqual(volley(null),[bullet,1,0]);
  assert.deepEqual(volley('grenade'),[bullet,1,0]);
  assert.deepEqual(volley('gun'),[full,0,1]);
});
