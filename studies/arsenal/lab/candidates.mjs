// Scripted single-wave lab. One isolated purchase fires after the regular
// support battery. No candidate enters the live shop or the replay schema.
import assert from 'node:assert/strict';
import { log } from 'node:console';
import { argv } from 'node:process';
import { canTarget, distance2, push } from '../battle.mjs';
import { coord, family, validKit } from '../catalog.mjs';
import { impact } from '../payloads.mjs';
import { start } from '../replay.mjs';
import { createBattle, step } from '../simulation.mjs';
import { fire } from '../weapons.mjs';
import { pilot, site } from './harness.mjs';

// First instance of each layout from seed 43100. Keep the same three
// armies and change only geography for the transfer check.
const transfer=argv.includes('--transfer');
const orders=transfer ? [43100,43101,43102,43104,43105].flatMap(seed=>
  [32100,32101,32102].map(army=>({seed,army}))) : pilot;

const prototypes = [
  {id:'sonic',host:'fence',part:'conductor',period:16,damage:10},
  {id:'cutter',host:'microwave',part:'plasma',period:4,damage:3},
  {id:'saw',host:'shotgun',part:'ap',period:16,damage:13},
];

function pulse(b,t,aim,special) {
  const dx=aim.x-t.x, dy=aim.y-t.y;
  const targets=b.enemies.filter(e => {
    const d=distance2(e,t);
    return d<=t.spec.range**2 && dx*(e.x-t.x)+dy*(e.y-t.y) >= Math.sqrt(d*(dx*dx+dy*dy))*Math.cos(Math.PI/6);
  });
  impact(b,t,aim,null,t.spec.damage,'impact',0,targets);
  if (special) for (const e of targets) t.effect+=push(b,e,1.5);
}

function cut(b,t,aim,special) {
  // Heat builds while the same target stays under the beam.
  t.heat=special && aim===t.lock && t.last+t.spec.period===b.tick ? Math.min(5,t.heat+1) : 0;
  t.last=b.tick;
  t.lock=aim;
  if (t.heat===5) t.effect++;
  impact(b,t,aim,null,t.spec.damage+4*t.heat,'fire',0,[aim]);
}

const flight=6;
function launch(b,t,aim) {
  const factor=t.spec.range/Math.sqrt(distance2(t,aim));
  t.blade={tick:b.tick,dx:(aim.x-t.x)*factor,dy:(aim.y-t.y)*factor,hits:new Set()};
}

function saw(b,t,special) {
  const blade=t.blade, age=b.tick-blade.tick;
  if (age>=flight*(special?2:1)) return;
  if (age===flight) blade.hits.clear();
  // Sweep the segment travelled this tick. A return can hit new targets
  // as well as the ones that survived the outward stroke.
  const a=age<flight ? age : 2*flight-age-1;
  for (const e of b.enemies) {
    if (blade.hits.has(e) || distance2(t,e)>t.spec.range**2) continue;
    const u=((e.x-t.x)*blade.dx+(e.y-t.y)*blade.dy)/t.spec.range**2;
    const f=Math.max(a/flight,Math.min((a+1)/flight,u));
    if ((e.x-t.x-f*blade.dx)**2+(e.y-t.y-f*blade.dy)**2>0.55**2) continue;
    blade.hits.add(e);
    if (age>=flight) t.effect++;
    impact(b,t,e,e,t.spec.damage,'bullet');
  }
}

function shoot(b,t,special) {
  if (t.ready<=b.tick) {
    let aim;
    if (t.lock && canTarget(b,t,t.lock)) aim=t.lock;
    else for (const e of b.enemies) {
      if (canTarget(b,t,e) && (!aim || e.remaining<aim.remaining)) aim=e;
    }
    if (aim) {
      t.ready=b.tick+t.spec.period;
      if (t.family==='sonic') pulse(b,t,aim,special);
      else if (t.family==='cutter') cut(b,t,aim,special);
      else if (t.family==='saw') launch(b,t,aim);
      else fire(b,t,aim);
      t.shots++;
    }
  }
  if (t.blade) saw(b,t,special);
}

function fixture(config,proto) {
  const {map}=start({...config,arsenal:'full'});
  const wave=11, towers=[];
  const add=id=>{
    const cell=site({map,towers,foundations:[]},id);
    assert.ok(cell>=0 && map.sites[cell].terrain==='ready');
    towers.push({site:cell,family:id,parts:[]});
  };
  for (const id of ['gun','mg','grenade','flame','sniper','gun','grenade',proto.host]) add(id);
  assert.ok(towers.reduce((sum,t)=>sum+family(t.family).cost,0)<=100+40*(wave-1));
  return {map,army:config.army,wave,towers,visual:false};
}

function encounter(f,proto,variant,fitted,noGear=false) {
  // Challenge each mechanism with a simpler way to spend the slot.
  const alternative=variant==='alternative';
  const grenade=alternative && proto.id==='sonic';
  const slot={...f.towers.at(-1),parts:fitted?[proto.part]:[]};
  if (grenade) {
    slot.family='grenade';
    slot.parts=['shock'];
  }
  assert.ok(validKit(slot.family,slot.parts));
  const b=createBattle({...f,towers:[...f.towers.slice(0,-1),slot],noGear});
  const t=b.towers.find(t=>t.site===slot.site);
  if (variant!=='standard') {
    b.towers=b.towers.filter(other=>other!==t);
    if (variant!=='stock' && !grenade) {
      t.family=proto.id;
      // Equal raw damage for the first six uninterrupted cutter hits or
      // a complete two-way saw pass. Neither guarantees actual contact.
      const damage=alternative ? (proto.id==='saw'?26:13) : proto.damage;
      t.spec={...t.spec,period:proto.period,damage};
      t.effect=0;
    }
  }
  while (!b.done) {
    step(b);
    if (!b.done && variant!=='standard') {
      shoot(b,t,variant==='prototype');
      b.enemies=b.enemies.filter(e=>e.hp>0);
    }
  }
  return {hp:b.hp,effect:t.effect,part:b.stats[slot.parts[0]]??0,leaks:b.leaks,cell:coord(t)};
}

function compare(config,proto) {
  const f=fixture(config,proto);
  const run=(...args)=>encounter(f,proto,...args);
  return {
    seed:config.seed,army:config.army,layout:f.map.layout,
    stock:run('stock',true),candidate:run('prototype',true),alternative:run('alternative',true),
    ...(!transfer && {
      bare:run('stock',false),trial:run('prototype',false),
      plain:run('plain',true),normal:run('standard',true),
      stockOff:run('stock',true,true),candidateOff:run('prototype',true,true),
    }),
  };
}

function outcome(rows,a,b) {
  const count=fn=>rows.filter(r=>fn(r[a].hp,r[b].hp)).length;
  return {
    survive:count(x=>x>0),gain:count((x,y)=>x>0 && !y),loss:count((x,y)=>!x && y>0),
    better:count((x,y)=>x>y),worse:count((x,y)=>x<y),
    total:rows.reduce((s,r)=>s+r[a].hp,0),
  };
}

for (const proto of prototypes) {
  const rows=orders.map(config=>compare(config,proto));
  const summary={};
  const comparisons=[
    ['candidate','stock'],['stock','candidate'],['candidate','alternative'],['alternative','candidate'],
    ['trial','bare'],['bare','trial'],['candidateOff','stockOff'],['stockOff','candidateOff'],
    ['plain','candidate'],['candidate','trial'],['stock','bare'],['normal','stock'],
  ];
  for (const [a,b] of comparisons) {
    if (rows[0][a] && rows[0][b]) summary[a+' vs '+b]=outcome(rows,a,b);
  }
  log(JSON.stringify({prototype:proto.id,transfer,summary,rows:argv.includes('--detail')?rows:undefined}));
}
