// Run from the repository root. This is a lab comparison, never a gameplay
// module. Preserve the production spawn order, targeting and random streams.
import assert from 'node:assert/strict';
import console from 'node:console';
import { argv } from 'node:process';
import { island } from '../../field/islands.mjs';
import { coord, family, validKit } from '../catalog.mjs';
import { formation, gear } from '../enemies.mjs';
import { act, decode, encode } from '../replay.mjs';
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

export function pilots(policy,run=play) {
  console.log(policy);
  const rows = [];
  let reached = 0;
  const tally = Object.fromEntries(gear.map(({id}) => [id,
    {seen:0,active:0,worse:0,better:0,hpLost:0,hpSaved:0}]));
  let worst;
  for (const config of pilot) run({...config,arsenal:'full'},policy,{after(s,b) {
    reached++;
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
  console.log(reached,'reached waves. Isolate each gear type against the unchanged remainder.');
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
  if (worst && argv.includes('--details')) {
    const {row,s,effects} = worst;
    console.log('Largest late gear penalty',row,effects,s.towers,s.known);
  }
}

// The first carrier and its squad from a real forecast, including their
// original departure ticks. Remove all other squads. The chosen placements
// and part access are scripted. Nothing here is a campaign win rate.
const examples = [
  ['heat',32100,4,5,'S22.flame','S22.grenade','S22.flame.plasma'],
  ['insulation',32101,4,6,'S22.fence','S22.gun Q21.gun','S22.fence.conductor'],
  ['tracks',32102,4,3,'P17.harpoon','P17.sniper','P17.harpoon.burst'],
  ['interceptor',32100,6,3,'P20.artillery S22.grenade','P20.sniper S22.grenade','P20.artillery.burst S22.grenade'],
  ['sweeper',32101,6,3,'P20.mine Q17.gun','P20.acid Q17.gun','P20.mine Q17.gun.emp'],
  ['mask',32100,8,5,'P20.grenade.gas','P20.grenade','P20.grenade.gas.napalm'],
  ['reactive',32102,8,2,'AA16.sniper.ap','AA16.sniper','AA16.sniper.ap.burst'],
  ['repair',32100,10,3,'P20.sniper S16.mg','P20.sniper Q21.mg','P20.sniper S16.mg.emp'],
  ['decoy',32102,10,3,'C23.sniper.smart S22.sniper.smart','C23.sniper S22.sniper','C23.sniper.smart.burst S22.sniper.smart.burst'],
  ['smoke',32100,12,5,'T8.sniper S22.sniper','P20.sniper S22.sniper','T8.sniper.optic S22.sniper'],
];
const objections = {
  insulation:'S22.fence.capacitor',
  interceptor:'P20.artillery.emp S22.grenade.emp',
  reactive:'AB16.sniper',
  decoy:'C23.sniper.smart.emp S22.sniper.smart.emp',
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
        return 15-finish(b).hp;
      };
      const plain = loss(strip(squad)), equipped = loss(squad);
      rows.push({id,army,wave,cost,spec,plain,equipped});
    }
  }
  console.log('Scripted squads on island 31707. Core HP lost.');
  console.table(rows);
}

// A legal save before the last wave. All refits use the public action path.
// The comparison without plates starts from the exact same saved position.
function fork() {
  const config = {seed:31702,army:32102,draw:33105,arsenal:'full'};
  const {trace} = play(config,'adapt');
  const s = trace.at(-1).before;
  assert.equal(s.wave,15);
  const hash = encode(s);
  assert.deepEqual(decode(hash),s);
  if (argv.includes('--details')) console.log('https://argarot.github.io/ascii-defense/'+hash);
  const rows = [];
  for (const [sites,remove,add] of [
    [[],null,null], [['T12'],'ap'], [['T12'],'emp'], [['T12'],'emp','burst'],
    [['T12'],'split','burst'], [['Y18','Z18'],'emp','burst'], [['T12','Y18','Z18'],'emp','burst'],
  ]) {
    let current = s;
    for (const cell of sites) {
      const {site,parts} = current.towers.find(t => coord(s.map.sites[t.site]) === cell);
      assert.ok(parts.includes(remove) && !parts.includes(add));
      for (const id of [remove,add].filter(Boolean)) {
        const fitted = act(current,['fit',site,id]);
        assert.notEqual(fitted,current);
        current = fitted;
      }
    }
    assert.equal(current.scrap,s.scrap);
    const battle = finish(createBattle({...current,visual:false}));
    const clone = createBattle({...current,visual:false});
    clone.queue = strip(clone.queue,'reactive');
    rows.push({sites:sites.join(' '),remove,add,core:battle.hp,tanks:battle.escaped.tank ?? 0,
      plates:battle.gearStats.reactive,withoutPlates:finish(clone).hp});
  }
  assert.equal(rows[0].core,trace.at(-1).hp);
  console.log('Wave 15 on Fork. Remaining Core, tanks through and plates spent.');
  console.table(rows);
}

if (import.meta.main) {
  forecasts();
  const requested = argv.slice(2).filter(arg => arg !== '--details');
  for (const id of requested.length ? requested : ['squads','adapt','commit','fork']) {
    if (id === 'squads') scripted();
    else if (id === 'fork') fork();
    else {
      assert.ok(['adapt','commit'].includes(id));
      pilots(id);
    }
  }
}
