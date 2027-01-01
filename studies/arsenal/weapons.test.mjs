import assert from 'node:assert/strict';
import test from 'node:test';
import { family, validKit } from './catalog.mjs';
import { foe } from './enemies.mjs';
import { createBattle, step } from './simulation.mjs';

// Parallel approaches with fixed starting cells. All timing, targeting, gear,
// trajectories and damage run through the same loop as a played wave.
const at = (x,y=0,kind='truck',gear=null) => ({x,y,kind,gear});
function battle(id,parts,units,options={}) {
  assert.ok(validKit(id,parts));
  const roads = units.map(({x,y,length=31}) => Array.from({length},(_,i) => ({x:x+i,y})));
  const sites = [{x:0,y:0},{x:0,y:1}];
  const towers = [{site:0,family:id,parts}];
  const b = createBattle({map:{roads,sites},army:1,wave:15,towers,...options});
  b.queue = units.map(({kind,gear},lane) => ({kind,gear,lane,at:0}));
  return b;
}
function ticks(b,n) {
  for (let i=0;i<n;i++) step(b);
  return b;
}
const loss = e => e.maxHp-e.hp;
const damage = id => family(id).damage;

test('wide and jet trade spread for reach, and fitting both restores the original angle', () => {
  const far = Math.ceil(family('flame').range);
  const group = [at(1),at(2,1),at(1,1),at(far),at(0,1)];
  const fire = parts => step(battle('flame',parts,group));
  const caught = b => b.enemies.map(e => loss(e) > 0);
  assert.deepEqual(caught(fire([])),[true,true,false,false,false]);
  assert.deepEqual(caught(fire(['wide'])),[true,true,true,false,false]);
  assert.deepEqual(caught(fire(['jet'])),[true,false,false,true,false]);
  const both = fire(['wide','jet']);
  assert.deepEqual(caught(both),[true,true,false,true,false]);
  assert.deepEqual(both.stats,{wide:1,jet:1});
  assert.deepEqual(both.events,fire(['jet','wide']).events);
});

test('acid strips a plate for the next rifle bullet and corrosive strips another', () => {
  function shoot(parts) {
    const towers = [{site:0,family:'acid',parts},{site:1,family:'gun',parts:[]}];
    return ticks(battle('acid',parts,[at(1,0,'tank')],{towers}),3);
  }
  const armour = foe('tank').armour;
  const plain = shoot([]), etched = shoot(['corrosive']);
  assert.equal(plain.enemies[0].armour,armour-1);
  assert.equal(etched.enemies[0].armour,armour-2);
  assert.equal(etched.damageByFamily.gun,plain.damageByFamily.gun+1);
});

test('foam slows ground vehicles for thirty steps, while tracks and drones keep moving', () => {
  const b = step(battle('foam',[],[at(1),at(1,0,'tank','tracks'),at(1,0,'drone')]));
  const [truck,tank,drone] = b.enemies;
  assert.equal(truck.slowUntil,30);
  assert.equal(b.gearStats.tracks,1);
  step(b);
  assert.equal(truck.velocity,truck.speed/2);
  assert.equal(tank.velocity,tank.speed);
  assert.equal(drone.velocity,drone.speed);
});

test('microwave heats a 90 degree sector and metal takes twice the heat', () => {
  const units = [at(1,0,'drone'),at(1,1,'infantry'),at(1,1),at(0,1)];
  const b = step(battle('microwave',[],units));
  const power = damage('microwave');
  assert.deepEqual(b.enemies.map(loss),[2*power,power,2*power,0]);
  assert.equal(b.events.find(e => e.type === 'flame').halfAngle,Math.PI/4);
});

test('fence arcs to at most three neighbours and capacitor doubles the opening discharge', () => {
  const units = [at(1),at(1,-1),at(2),at(1,1,'truck','insulation'),at(3),at(5)];
  const power = damage('fence');
  const b = step(battle('fence',['capacitor'],units));
  assert.deepEqual(b.enemies.map(loss),[2*power,2*power,2*power,power,0,0]);
  assert.equal(b.events.filter(e => e.type === 'fence').length,4);
  assert.equal(b.stats.capacitor,1);
  ticks(b,family('fence').period);
  assert.equal(b.towers[0].shots,2);
  assert.equal(b.stats.capacitor,1);
});

test('shotgun directs up to five pellets into the cone and hits twice as hard up close', () => {
  const group = [at(1),at(1),at(1),at(1),at(2),at(2,1),at(0,1)];
  const b = ticks(battle('shotgun',[],group),3);
  const hit = damage('shotgun');
  assert.deepEqual(b.enemies.map(loss),[2*hit,2*hit,2*hit,2*hit,hit,0,0]);
});

test('ghost rounds pierce the next three enemies on axis, ricochet bounces once to either side', () => {
  const group = [at(1),at(1,1),at(2),at(3),at(4),at(4)];
  const b = ticks(battle('gun',['ghost','ricochet'],group),3);
  const hit = Math.ceil(damage('gun')*0.6);
  assert.deepEqual(b.enemies.map(loss),[hit,Math.ceil(hit/2),hit,hit,hit,0]);
  assert.deepEqual(b.stats,{ghost:3,ricochet:1});
  assert.equal(b.events.filter(e => e.type === 'ghost').length,3);
});

test('magnetic guidance pulls bullets off soldiers, but distant vehicles cannot divert them', () => {
  const shoot = y => ticks(battle('gun',['magnet'],[at(1,0,'infantry'),at(1,y,'tank')]),3);
  const near = shoot(1), far = shoot(3);
  assert.deepEqual(near.enemies.map(loss),[0,damage('gun')-foe('tank').armour]);
  assert.equal(near.stats.magnet,1);
  assert.deepEqual(far.enemies.map(loss),[damage('gun'),0]);
  assert.equal(far.stats.magnet,undefined);
});

test('smart rounds acquire a new target after a same-tick kill, unless diverted by a decoy', () => {
  function shoot(parts,gear=null) {
    const towers = [{site:0,family:'sniper',parts:[]},{site:1,family:'gun',parts}];
    const group = [at(1,0,'infantry'),at(1,1,'infantry',gear)];
    return ticks(battle('gun',parts,group,{wave:1,towers}),3);
  }
  const plain = shoot([]), smart = shoot(['smart']), diverted = shoot(['smart'],'decoy');
  assert.equal(loss(plain.enemies[0]),0);
  assert.equal(loss(smart.enemies[0]),damage('gun'));
  assert.equal(smart.stats.smart,1);
  assert.ok(smart.events.some(e => e.type === 'retarget'));
  assert.equal(loss(diverted.enemies[0]),0);
  assert.equal(diverted.gearStats.decoy,1);
});

test('smart bullets override nearest and strongest priorities for a bike arriving sooner', () => {
  const units = [{...at(2,0,'tank'),length:12},{...at(3,1,'bike'),length:20}];
  function selected(id,parts) {
    const b = step(battle(id,parts,units));
    const shell = b.impacts.values().next().value[0];
    return [shell.target.kind,b.stats.smart ?? 0];
  }
  for (const id of ['gun','sniper']) {
    assert.deepEqual(selected(id,[]),['tank',0]);
    assert.deepEqual(selected(id,['smart']),['bike',1]);
  }
  assert.deepEqual(selected('harpoon',['smart']),['tank',0]);
});

test('all five smart drones prioritize estimated arrival across unequal roads', () => {
  const units = [
    {...at(2,0,'tank'),length:10}, {...at(3,0,'truck'),length:14},
    {...at(4,0,'drone'),length:15}, {...at(1,1,'bike'),length:18},
    {...at(1,2,'armoured'),length:17}, {...at(1,3,'infantry'),length:21},
  ];
  const b = step(battle('swarm',['smart'],units));
  const targets = [...b.impacts.values()].map(([s]) => s.target.kind);
  assert.deepEqual(targets,['bike','drone','truck','tank','armoured']);
});

test('a guided bomb reacquires a fresh arrival without offsetting the second impact', () => {
  const group = [at(5,0,'infantry'),at(8,0,'infantry')];
  const b = battle('bomber',['smart'],group,{wave:1});
  b.queue[1].at = 11;
  ticks(b,11);
  assert.equal(b.kills,1);
  ticks(b,4);
  assert.equal(b.kills,2);
  const redirect = b.events.find(e => e.type === 'retarget');
  assert.equal(redirect.tx,b.events.find(e => e.type === 'blast').x);
});

test('burst overwhelms a single interceptor then pays for all three shots in reload time', () => {
  const b = ticks(battle('grenade',['burst'],[at(1,0,'truck','interceptor')]),9);
  assert.equal(b.towers[0].shots,3);
  assert.equal(b.towers[0].ready,Math.ceil(2.5*family('grenade').period));
  assert.deepEqual(b.stats,{burst:2});
  assert.deepEqual(b.gearStats,{interceptor:1});
  assert.equal(loss(b.enemies[0]),2*damage('grenade'));
});
