import assert from 'node:assert/strict';
import test from 'node:test';
import { island, point } from '../field/islands.mjs';
import { push, slow } from './battle.mjs';
import { foe, formation, health } from './enemies.mjs';
import { createBattle, finish, step } from './simulation.mjs';

const road = (y,length) => Array.from({length},(_,x) => ({x,y}));
const tower = (site,family,...parts) => ({site,family,parts});
const order = (kind,lane=0,at=0,gear=null) => ({kind,lane,at,gear});

// Control just the geometry and march order. Spawning, equipment,
// movement, firing, scheduled hits and accounting run in the live loop.
function encounter(queue,towers=[],sites=[{x:2,y:1}],roads=[road(0,21)]) {
  const b = createBattle({map:{roads,sites},army:2,wave:1,towers});
  b.queue = queue;
  return b;
}

test('nearest Core, strongest and vehicle targeting distinguish unequal approaches', () => {
  const roads = [road(0,21),road(2,32),road(3,41)];
  const queue = [order('tank',2),order('bike',1),order('infantry')];
  function aim(family) {
    const b = step(encounter(queue,[tower(0,family)],undefined,roads));
    return b.impacts.values().next().value[0].target.kind;
  }
  assert.equal(aim('gun'),'infantry');
  assert.equal(aim('sniper'),'tank');
  assert.equal(aim('harpoon'),'bike');
});

test('optics gain distant shots through smoke and extend range without removing a blind spot', () => {
  function shoot(family,x,parts,wait=0,gear=null) {
    const b = encounter([order('truck',0,0,gear)],[tower(0,family,...parts)],[{x,y:1}]);
    b.towers[0].ready = wait;
    while (b.tick <= wait) step(b);
    return b;
  }
  const halfway = Math.ceil(10/foe('truck').speed)-1;
  const hidden = shoot('sniper',4,[],halfway,'smoke');
  assert.equal(hidden.gearStats.smoke,1);
  assert.equal(hidden.towers[0].shots,0);
  const seen = shoot('sniper',4,['optic'],halfway,'smoke');
  assert.equal(seen.towers[0].shots,1);
  assert.equal(seen.stats.optic,1);
  assert.equal(shoot('gun',6,[]).towers[0].shots,0);
  assert.equal(shoot('gun',6,['optic']).stats.optic,1);
  assert.equal(shoot('gun',2,['optic']).stats.optic,undefined);
  assert.equal(shoot('artillery',1,['optic']).towers[0].shots,0);
});

test('simultaneous kills only credit remaining HP and delayed shots cannot kill a leak', () => {
  const sites = [{x:2,y:1},{x:2,y:2}];
  const towers = [tower(0,'sniper'),tower(1,'sniper')];
  const b = finish(encounter([order('bike')],towers,sites));
  assert.deepEqual(b.defeated,{bike:1});
  assert.deepEqual(b.damageByFamily,{sniper:health('bike',1)});
  const short = encounter([order('bike'),order('tank',0,10)],towers,sites,[road(0,2)]);
  for (const t of short.towers) t.ready = 5;
  while (short.tick < 10) step(short);
  assert.deepEqual(short.escaped,{bike:1});
  assert.deepEqual(short.damageByFamily,{});
  assert.equal(short.kills,0);
});

test('shared knockback budget and minimum speed force an end even under continuous control', () => {
  const b = step(encounter([order('tank')]));
  const [e] = b.enemies;
  let pulled = 0;
  while (!b.done) {
    pulled += push(b,e,2);
    assert.deepEqual({x:e.x,y:e.y},point(b.map,e.lane,e.p));
    assert.ok(e.p >= 0);
    slow(b,e,0,40);
    step(b);
  }
  assert.ok(Math.abs(pulled-6) < 1e-9);
  assert.equal(b.leaks,1);
  assert.ok(b.tick <= Math.ceil((20+6)/(foe('tank').speed*0.4)));
  assert.equal(b.hp,15-foe('tank').leak);
});

test('tracks and flying drones resist control, with only track activations counted', () => {
  const b = step(encounter([order('tank',0,0,'tracks'),order('drone')]));
  for (const e of b.enemies) {
    assert.equal(push(b,e,2),0);
    assert.equal(slow(b,e,0.5,30),false);
  }
  assert.equal(b.gearStats.tracks,2);
  step(b);
  for (const e of b.enemies) assert.equal(e.p,e.speed*2);
});

test('matched controls strip only equipment, preserving exact army arrivals and Core damage', () => {
  const options = {map:island(1),army:5,wave:15,towers:[],hp:300};
  const armed = finish(createBattle(options));
  const bare = finish(createBattle({...options,noGear:true}));
  const expected = formation(options.map,options.army,options.wave);
  assert.ok(expected.some(o => o.gear));
  assert.deepEqual(armed.queue,expected);
  assert.deepEqual(bare.queue,expected.map(o => ({...o,gear:null})));
  assert.deepEqual(bare.gearStats,{});
  assert.equal(armed.tick,bare.tick);
  assert.equal(armed.leaks,expected.length);
  assert.equal(armed.hp,bare.hp);
  assert.equal(bare.hp,options.hp-expected.reduce((n,o) => n+foe(o.kind).leak,0));
  const unscaled = step(createBattle({...options,sameHealth:true}));
  assert.equal(unscaled.wave,options.wave);
  assert.deepEqual(unscaled.queue,expected);
  assert.equal(unscaled.enemies[0].maxHp,health(expected[0].kind,1));
});

test('animated and instant waves agree through gear, hazards and delayed hits regardless of purchase order', () => {
  const towers = [
    tower(110,'gun','explosive','split','gas'), tower(131,'flame','napalm'),
    tower(145,'artillery','smart'), tower(79,'foam'), tower(130,'mine'),
    tower(111,'rail','emp'), tower(95,'mg','ap'),
  ];
  const input = globalThis.structuredClone(towers);
  const options = {map:island(1),army:5,wave:15,hp:300};
  const live = createBattle({...options,towers});
  let damage = 0;
  while (!live.done) {
    step(live);
    for (const e of live.events) {
      assert.equal(e.tick,live.tick-1);
      if (e.type === 'hit' || e.type === 'death') damage += e.damage;
    }
  }
  const fast = finish(createBattle({...options,towers:towers.toReversed(),visual:false}));
  assert.ok(damage > 0);
  assert.equal(damage,Object.values(live.damageByFamily).reduce((a,b) => a+b,0));
  assert.equal(live.kills+live.leaks,live.queue.length);
  assert.deepEqual({...live,visual:false,events:[]},fast);
  assert.deepEqual(towers,input);
});
