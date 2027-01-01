import assert from 'node:assert/strict';
import test from 'node:test';
import { maxPush, position } from './battle.mjs';
import { equip } from './defences.mjs';
import { foe, health } from './enemies.mjs';
import { createBattle, step } from './simulation.mjs';
import { fire, land, mines } from './weapons.mjs';

// Freeze a convoy on a bend to isolate a single launch, its flight and the
// real impact pipeline. The whole-wave tests cover continuous movement.
const road = [
  ...Array.from({length:17},(_,x) => ({x,y:0})),
  ...Array.from({length:12},(_,i) => ({x:16,y:i+1})),
];
function scene(family,parts=[],site={x:10,y:1}) {
  const map = {roads:[road],sites:[site]};
  return createBattle({map,army:0,wave:15,towers:[{family,parts,site:0}]});
}

function unit(b,p,gear=null,kind='truck') {
  const {metal,airborne,armour} = foe(kind);
  const hp = health(kind,b.wave);
  const e = {
    kind,hp,maxHp:hp,gear,armour,metal,air:airborne,p,lane:0,
    velocity:0,disabledUntil:0,pushBudget:maxPush,
  };
  equip(b,e);
  position(b,e);
  b.enemies.push(e);
  return e;
}

function volley(b,aim) {
  fire(b,b.towers[0],aim);
  for (const [tick,shells] of b.impacts) {
    b.tick = tick;
    for (const shell of shells) land(b,shell);
  }
}
const events = (b,type) => b.events.filter(e => e.type === type);
const lost = e => e.maxHp - e.hp;

test('rail hits in muzzle order and ghost trades power for width and uncapped piercing', () => {
  for (const ghost of [false,true]) {
    const b = scene('rail',ghost ? ['ghost'] : [],{x:-1,y:0});
    const {range,damage} = b.towers[0].spec;
    const far = unit(b,9);
    const near = [5,1,4,6,3,2].map(p => unit(b,p));
    const wide = Object.assign(unit(b,4),{y:0.7});
    const side = Object.assign(unit(b,4),{y:1});
    const behind = Object.assign(unit(b,0),{x:-2});
    const out = unit(b,range);
    volley(b,far);
    const power = ghost ? Math.ceil(0.6*damage) : damage;
    assert.deepEqual(near.map(lost),Array(6).fill(power));
    assert.deepEqual([lost(far),lost(wide)],ghost ? [power,power] : [0,0]);
    assert.deepEqual([lost(side),lost(behind),lost(out)],[0,0,0]);
    const [beam] = events(b,'rail');
    assert.equal(beam.hits,ghost ? 8 : 6);
    assert.equal(beam.tx,ghost ? range-1 : 6);
    assert.equal(b.stats.ghost ?? 0,ghost ? 2 : 0);
  }
});

test('one rail shot carries its payload through the line but only bounces once', () => {
  const b = scene('rail',['ap','ricochet'],{x:-1,y:0});
  const tanks = [3,2,1].map(p => unit(b,p,null,'tank'));
  volley(b,tanks[0]);
  const {damage} = b.towers[0].spec;
  assert.deepEqual(tanks.map(lost),[damage,damage+Math.ceil(damage/2),damage]);
  assert.equal(b.stats.ricochet,1);
  assert.equal(b.stats.ap,4);
});

test('carpet follows turns, stays short of the Core and lets one interceptor stop one drop', () => {
  const b = scene('bomber');
  volley(b,unit(b,15,'interceptor'));
  const coords = e => [e.tx,e.ty];
  assert.deepEqual(events(b,'arc').map(coords),[[13,0],[15,0],[16,1]]);
  assert.equal(events(b,'blast').length,2);
  assert.deepEqual(events(b,'blast').map(e => e.tick),[14,18]);
  assert.equal(b.gearStats.interceptor,1);
  const late = scene('bomber');
  volley(late,unit(late,27));
  assert.deepEqual(events(late,'blast').map(coords),[[16,7],[16,9],[16,11]]);
});

test('guided bombs can converge on one target or split across a convoy', () => {
  for (const part of ['smart','magnet']) {
    const b = scene('bomber',[part]);
    const trailer = unit(b,13);
    const lead = unit(b,15);
    volley(b,lead);
    const {damage} = b.towers[0].spec;
    assert.equal(lost(trailer),damage);
    assert.equal(lost(lead),damage*2);
    assert.equal(b.stats[part],3);
  }
});

test('the bomber reloads once per flyover while its three bombs land in turn', () => {
  const b = scene('bomber');
  b.queue = [{kind:'tank',lane:0,at:0}];
  const {period} = b.towers[0].spec;
  const runs = [], blasts = [];
  while (!b.done && b.tick <= period) {
    step(b);
    for (const e of events(b,'flyover')) runs.push(e.tick);
    for (const e of events(b,'blast')) blasts.push(e.tick);
  }
  assert.deepEqual(runs,[0,period]);
  assert.deepEqual(blasts,[10,14,18]);
});

test('swarm distributes five bullets between visible targets and concentrates on a lone truck', () => {
  for (const optic of [false,true]) {
    const b = scene('swarm',optic ? ['optic'] : [],{x:0,y:1});
    const convoy = [12,5,9,2].map(p => unit(b,p));
    const distant = unit(b,27);
    b.smokes.push({x:9,y:0,radius:1,until:40});
    volley(b,convoy[0]);
    const {damage} = b.towers[0].spec;
    assert.deepEqual(convoy.map(e => lost(e)/damage),optic ? [2,1,1,1] : [2,2,0,1]);
    assert.equal(lost(distant),0);
    assert.equal(b.stats.optic ?? 0,optic ? 1 : 0);
    assert.deepEqual(events(b,'hit').map(e => e.tick),[4,6,8,10,12]);
  }
  const b = scene('swarm');
  const truck = unit(b,8);
  volley(b,truck);
  assert.equal(lost(truck),5*b.towers[0].spec.damage);
});

test('harpoon reels a truck back around the bend, tracks block the pull and EMP disables repairs', () => {
  for (const gear of ['repair','tracks']) {
    const b = scene('harpoon',['emp'],{x:15,y:2});
    const truck = unit(b,17,gear);
    volley(b,truck);
    assert.equal(lost(truck),b.towers[0].spec.damage);
    if (gear === 'repair') {
      assert.deepEqual([truck.p,truck.x,truck.y],[15,15,0]);
      assert.equal(truck.disabledUntil,b.tick+40);
      assert.equal(events(b,'hook')[0].tiles,2);
    } else {
      assert.equal(truck.p,17);
      assert.equal(b.gearStats.tracks,1);
    }
  }
});

test('mines stockpile on separate cells, ignore drones and carry the fitted charge', () => {
  const b = scene('mine',['tandem']);
  const {period,damage} = b.towers[0].spec;
  const drone = unit(b,10,null,'drone');
  for (; b.tick <= 4*period; ++b.tick) mines(b);
  assert.deepEqual(events(b,'mine').map(e => e.tick),[0,period,2*period]);
  assert.deepEqual(b.mines.map(m => m.x),[10,9,11]);
  const truck = unit(b,10);
  mines(b);
  assert.equal(lost(truck),damage+Math.ceil(damage/3));
  assert.equal(lost(drone),0);
  assert.equal(b.stats.tandem,1);
  assert.equal(b.mines.length,2);
});

test('overlapping minelayers share the final stretch without stacking or mining the Core', () => {
  const sites = [{x:15,y:10},{x:17,y:10}];
  const map = {roads:[road,road.slice(14)],sites};
  const towers = sites.map((_,site) => ({site,family:'mine',parts:[]}));
  const b = createBattle({map,army:1,wave:2,towers});
  for (let i=0; i<3; ++i) {
    b.tick = i*b.towers[0].spec.period;
    mines(b);
  }
  assert.deepEqual(b.mines.map(m => m.y).sort((a,c) => a-c),[7,8,9,10,11]);
  assert.ok(b.towers.every(t => t.shots > 0 && t.shots <= 3));
});

test('a sweeper disarms the mine before contact unless disabled', () => {
  for (const disabled of [false,true]) {
    const b = scene('mine');
    const truck = unit(b,10,'sweeper');
    if (disabled) truck.disabledUntil = 40;
    mines(b);
    assert.equal(b.mines.length,0);
    assert.equal(lost(truck),disabled ? b.towers[0].spec.damage : 0);
    assert.equal(b.gearStats.sweeper ?? 0,disabled ? 0 : 1);
  }
});
