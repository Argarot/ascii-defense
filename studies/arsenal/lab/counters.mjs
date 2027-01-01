// Run from the repository root. This is a lab comparison, never a gameplay
// module. Preserve the production spawn order, targeting and random streams.
import assert from 'node:assert/strict';
import console from 'node:console';
import { argv } from 'node:process';
import { island } from '../../field/islands.mjs';
import { coord, family, validKit } from '../catalog.mjs';
import { formation, gear } from '../enemies.mjs';
import { createBattle, finish } from '../simulation.mjs';
import { pilot, play } from './harness.mjs';

const strip = (orders,id) => orders.map(o => !id || o.gear === id ? {...o,gear:null} : o);
const sum = values => values.reduce((a,b) => a+b,0);

function forecasts() {
  const seen = new Set();
  let checked = 0;
  for (const {seed,army} of pilot) {
    const map = island(seed);
    const site = map.sites.findIndex(s => s.terrain === 'ready');
    for (let wave=1;wave<=15;wave++) {
      const expected = formation(map,army,wave);
      for (const o of expected) if (o.gear) seen.add(o.gear);
      for (const towers of [[],[{family:'gun',site,parts:['ap','smart','explosive']}],
        [{family:'flame',site,parts:['plasma','wide']}]]) {
        assert.deepEqual(createBattle({map,army,wave,towers}).queue,expected);
      }
      checked++;
    }
  }
  assert.deepEqual(seen,new Set(gear.map(g => g.id)));
  console.log('Identical orders across empty, armed bullet and spray boards',checked);
}

function pilots(policy) {
  console.log(policy);
  const rows = [];
  const tally = Object.fromEntries(gear.map(({id}) => [id,
    {seen:0,active:0,worse:0,better:0,hpLost:0,hpSaved:0}]));
  let worst;
  for (const config of pilot) play({...config,arsenal:'full'},policy,{after(s,b) {
    // Only ordinary waves advance the run. Replay each clone from exactly
    // the same checkpoint. A control never changes the next purchase.
    const replay = options => createBattle({...s,visual:false,...options});
    const effects = {};
    const equipped = new Set(b.queue.map(o => o.gear).filter(Boolean));
    for (const id of equipped) {
      const t = tally[id];
      t.seen++;
      if (!b.gearStats[id]) continue;
      t.active++;
      const clone = replay();
      clone.queue = strip(clone.queue,id);
      const delta = finish(clone).hp-b.hp;
      if (delta > 0) { t.worse++; t.hpLost += delta; }
      if (delta < 0) { t.better++; t.hpSaved -= delta; }
      if (delta) console.log('Gear changed Core HP',{...config,wave:s.wave,id,delta});
      effects[id] = delta;
    }
    if (s.wave < 12) return;
    const bare = replay({noGear:true});
    const flat = replay({sameHealth:true});
    const both = replay({noGear:true,sameHealth:true});
    assert.deepEqual(flat.queue,b.queue);
    assert.deepEqual(bare.queue,strip(b.queue));
    assert.deepEqual(both.queue,bare.queue);
    assert.equal(flat.healthWave,1);
    const [live,noGear,fixed,neither] = [b,finish(bare),finish(flat),finish(both)].map(run => s.hp-run.hp);
    const row = {...config,wave:s.wave,enter:s.hp,live,noGear,fixed,neither};
    rows.push(row);
    if (live > noGear && (!worst || live-noGear > worst.row.live-worst.row.noGear)) worst = {row,s,effects};
  }});
  console.log('All reached waves. Isolate each gear type against the unchanged remainder.');
  console.table(tally);
  console.log('Core HP lost at waves 12–15. Each control starts from the same actual planning position.');
  if (argv.includes('--details')) console.table(rows);
  console.log(rows.length,'late checkpoints');
  console.table(['live','noGear','fixed','neither'].map(key => ({
    variant:key,lost:sum(rows.map(r => r[key])),deaths:rows.filter(r => r[key]===r.enter).length,
    rescued:rows.filter(r => r.live===r.enter && r[key]<r.enter).length,
    killed:rows.filter(r => r.live<r.enter && r[key]===r.enter).length,
    improved:rows.filter(r => r.live>r[key]).length,worsened:rows.filter(r => r.live<r[key]).length,
  })));
  if (worst) {
    const {row,s,effects} = worst;
    console.log('Largest late gear penalty',row,effects,s.towers,s.known);
  }
}

// The first carrier and its squad from a real forecast, including their
// original departure ticks. Remove all other squads. The chosen placements
// and part access are scripted. Nothing here is a campaign win rate.
const examples = [
  ['heat',32100,4,5,'S22.flame','S22.grenade','S22.flame.plasma'],
  ['insulation',32101,4,6,'C23.fence','C23.gun D23.gun','C23.fence.conductor'],
  ['tracks',32102,4,3,'P17.harpoon','P17.sniper','P17.harpoon.burst'],
  ['interceptor',32100,6,3,'P20.grenade S22.grenade','P20.grenade Q21.grenade','P20.grenade.burst S22.grenade.burst'],
  ['sweeper',32101,6,3,'P20.mine S22.gun','P20.acid S22.gun','P20.mine S22.gun.emp'],
  ['mask',32100,8,5,'P20.grenade.gas','P20.grenade','P20.grenade.gas.napalm'],
  ['reactive',32102,8,2,'AB16.sniper.ap','P20.sniper','AB16.sniper.ap.burst'],
  ['repair',32100,10,3,'P20.sniper S22.gun','P20.sniper J21.gun','P20.sniper S22.gun.emp'],
  ['decoy',32102,10,3,'P20.sniper.smart S22.sniper.smart','P20.sniper S22.sniper','P20.sniper.smart.burst S22.sniper.smart.burst'],
  ['smoke',32100,12,5,'W8.sniper S22.sniper','P20.sniper S22.sniper','W8.sniper.optic S22.sniper.optic'],
];
const objections = {
  insulation:'C23.fence.capacitor',
  interceptor:'P20.flame S22.flame',
  reactive:'AB16.sniper',
  decoy:'P20.sniper.smart.emp S22.sniper.smart.emp',
};

function scripted() {
  const map = island(31707);
  const rows = [];
  assert.deepEqual(new Set(examples.map(x => x[0])),new Set(gear.map(g => g.id)));
  for (const [id,army,wave,n,...specs] of examples) {
    const orders = formation(map,army,wave);
    const i = orders.findIndex(o => o.gear === id);
    const squad = orders.slice(i,i+n);
    assert.ok(i >= 0 && squad.length === n && squad.every(o => !o.gear || o.gear === id));
    let cost;
    if (objections[id]) specs.push(objections[id]);
    for (const [j,spec] of specs.entries()) {
      const towers = spec.split(' ').map(description => {
        const [cell,id,...parts] = description.split('.');
        const site = map.sites.findIndex(s => coord(s) === cell);
        assert.equal(map.sites[site]?.terrain,'ready',cell);
        assert.ok(validKit(id,parts));
        if (j===1) assert.equal(parts.length,0);
        return {site,family:id,parts};
      });
      assert.equal(new Set(towers.map(t => t.site)).size,towers.length);
      const spent = sum(towers.map(t => family(t.family).cost));
      cost ??= spent;
      assert.equal(spent,cost,id);
      assert.ok(cost <= 100+40*(wave-1));
      const loss = queue => {
        const b = createBattle({army,map,wave,towers,visual:false});
        b.queue = queue;
        return b.hp-finish(b).hp;
      };
      rows.push({id,army,wave,cost,spec,plain:loss(strip(squad)),equipped:loss(squad)});
    }
  }
  console.log('Scripted squads on island 31707. Core HP lost.');
  console.table(rows);
}

forecasts();
const requested = argv.slice(2).filter(arg => arg !== '--details');
for (const id of requested.length ? requested : ['squads','adapt','commit']) {
  if (id === 'squads') scripted();
  else {
    assert.ok(['adapt','commit'].includes(id));
    pilots(id);
  }
}
