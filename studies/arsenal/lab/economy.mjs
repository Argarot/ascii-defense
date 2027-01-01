// Pilot only. Match the schedule comparison and the saving comparison on
// the same adaptive campaign, then fork savers at the actual shop decision.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { argv, stdout } from 'node:process';
import { island } from '../../field/islands.mjs';
import { family, parts, validKit } from '../catalog.mjs';
import { act, arsenals, decode, encode, waveCount } from '../replay.mjs';
import { fit, heavies, kit, pilot, play, site, starters } from './harness.mjs';
import { adaptivePriority, route } from './strategies.mjs';

const count = (rows,predicate) => rows.filter(predicate).length;
const sum = values => values.reduce((a,b) => a+b,0);
const cost = id => family(id).cost;
const print = row => stdout.write(JSON.stringify(row)+'\n');
const paired = (a,b) => {
  assert.equal(a.length,b.length);
  return {
    runs:a.length, wins:[count(a,Boolean),count(b,Boolean)],
    gained:count(b,(hp,i) => hp && !a[i]), lost:count(a,(hp,i) => hp && !b[i]),
    hp:[sum(a),sum(b)], better:count(b,(hp,i) => hp>a[i]), worse:count(b,(hp,i) => hp<a[i]),
  };
};

function differences(a,b) {
  return a.flatMap((run,i) => run.hp===b[i].hp ? [] : [[run.config.draw,run.hp,b[i].hp]]);
}

function canRefit({towers,known},key) {
  // A free refit can also add up to two known prerequisites.
  return towers.some(({family:id}) => validKit(id,[key]) ||
    known.some(k => validKit(id,[k,key]) || known.some(j => validKit(id,[k,j,key]))));
}

const ordinary = [2,4,6,8,10,12,14,15]; // The planning wave after an award.
const extraWaves = [3,5,7,9];
function offers(runs,extra=false) {
  const rows = [];
  for (const {trace} of runs) {
    for (const {wave,entry,cards,draft,choice} of trace) {
      assert.equal(draft==='part',ordinary.includes(wave) || (extra && extraWaves.includes(wave)));
      if (draft!=='part') continue;
      assert.ok(cards.some(key=>starters.some(id=>validKit(id,[key]))));
      assert.equal(new Set(cards).size,3);
      const fits = key => entry.towers.some(t => validKit(t.family,[...t.parts,key]));
      const used = choice && trace.find(r => r.wave>=wave && r.before.towers.some(t => t.parts.includes(choice)));
      const refit = used && used.before.towers.some(t => t.parts.includes(choice) &&
        entry.towers.some(prev => prev.site===t.site && prev.parts.some(id=>!t.parts.includes(id))));
      rows.push({wave,draw:entry.draw,cards,choice,used:!!used,refit,open:count(cards,fits), legal:count(cards,key => canRefit(entry,key))});
    }
  }
  return rows;
}

function supply(rows) {
  return {
    offers:rows.length,noOpen:count(rows,r => !r.open),noFit:count(rows,r => !r.legal),
    oneFit:count(rows,r => r.legal===1),skipped:count(rows,r => !r.choice),
    installed:count(rows,r => r.used),refits:count(rows,r => r.refit),unused:count(rows,r => r.choice && !r.used),
    distinct:new Set(rows.flatMap(r => r.cards)).size,
  };
}

function breadth(rows,runs) {
  const seen = runs.map(({config}) => new Set(rows.filter(r=>r.draw===config.draw).flatMap(r=>r.cards)));
  return {
    uniquePerRun:sum(seen.map(keys=>keys.size))/runs.length,
    reachedEight:count(runs,r=>r.trace.length>=8),
    fittedPairByEight:count(runs,r=>r.trace.slice(0,8).some(w=>w.before.towers.some(t=>route(t.parts)))),
  };
}

function frequency(arsenal,standard,frequent) {
  const base = offers(standard);
  print({arsenal,standard:supply(base),...breadth(base,standard)});
  if (!frequent.length) return base;
  const all = offers(frequent,true);
  const extra = all.filter(r => extraWaves.includes(r.wave));
  print({arsenal,frequent:supply(all),extra:supply(extra),...breadth(all,frequent),
    eightToTwelve:paired(standard.map(r=>r.hp),frequent.map(r=>r.hp)),differences:differences(standard,frequent)});
  return base;
}

// Price matches fixed before fighting. A cheap alternative can spend the
// entire reserve on ordinary weapons available in every arsenal.
const batteries = {
  190:['mg','mg','grenade','flame'],
  170:['gun','grenade','grenade','flame'],
};
for (const id of heavies) assert.equal(sum(batteries[cost(id)].map(cost)),cost(id));

function firstHeavy({trace}) {
  const row = trace.find(r => r.before.towers.some(t => heavies.includes(t.family)));
  if (!row) return;
  let s = {...row.entry,map:island(row.entry.seed)};
  while (s.draft) {
    const next = act(s,row.before.actions[s.actions.length]);
    assert.notEqual(next,s);
    s = next;
  }
  const [op,,id] = row.before.actions[s.actions.length];
  assert.ok(op==='buy' && heavies.includes(id) && s.scrap >= cost(id));
  return {s,id};
}

function reserve(arsenal,regular,savers) {
  const purchases = savers.map(firstHeavy);
  const affordable = ({trace}) => trace.some(({entry,before}) => before.available.some(id =>
    heavies.includes(id) && entry.scrap >= cost(id)));
  const bought = purchases.filter(Boolean);
  const damage = [], total = [];
  for (const [i,{trace}] of savers.entries()) {
    const p = purchases[i];
    if (!p) continue;
    const fights = trace.slice(p.s.wave-1);
    damage.push(...fights.map(r => r.damageByFamily[p.id] ?? 0));
    total.push(...fights.map(r => sum(Object.values(r.damageByFamily))));
  }
  print({arsenal,spendToSave:paired(regular.map(r=>r.hp),savers.map(r=>r.hp)),
    differences:differences(regular,savers),
    canAfford:[count(regular,affordable),count(savers,affordable)],
    bought:bought.map(p=>[p.s.draw,p.s.wave,p.id]),beforePurchaseLoss:count(savers,(r,i)=>!purchases[i] && !r.hp),
    fights:damage.length,zeroDamage:count(damage,n=>!n),damage:sum(damage),allDamage:sum(total),
    plannedWaves:sum(bought.map(({s})=>waveCount-s.wave+1))});
  return bought;
}

function order(state,ids) {
  const towers = [...state.towers];
  return ids.map(id => {
    const cell = site({...state,towers},id);
    assert.ok(cell>=0);
    const t = {family:id,site:cell,parts:[]};
    towers.push(t);
    return t;
  });
}

function branch(state,pack,fitted,reinforcements,memo) {
  let index = 0;
  return play(state.config,(s,go) => {
    while (s.draft) {
      assert.equal(s.draft,'part');
      s = go(['choose',-1]);
    }
    function place(t,fit) {
      s = go(['buy',t.site,t.family]);
      if (fit) {
        for (const key of kit(t.family,s.known,adaptivePriority(t,s))) s = go(['fit',t.site,key]);
      }
    }
    if (s.wave===state.wave) for (const t of pack) place(t,fitted);
    while (s.scrap>=cost('gun')) place(reinforcements[index++],true);
  },{state,memo});
}

function compare(state,id,memo,inspect) {
  const battery = order(state,batteries[cost(id)]);
  const heavy = order(state,[id]);
  // Use a union of occupied cells only for scoring future Rifle sites.
  // The exact same reinforcements then go to both boards at the same price.
  const occupied = new Map([...battery,...heavy].map(t => [t.site,t]));
  const budget = state.scrap-cost(id)+40*(waveCount-state.wave);
  const rifles = order({...state,towers:[...state.towers,...occupied.values()]},
    Array(Math.floor(budget/cost('gun'))).fill('gun'));
  const pairs = [], shares = [];
  for (const fitted of [false,true]) {
    const [a,b] = [battery,heavy].map(pack => branch(state,pack,fitted,rifles,memo));
    for (let i=0;i<Math.min(a.trace.length,b.trace.length);i++) {
      const x = a.trace[i], y = b.trace[i], n = state.towers.length;
      assert.equal(x.scrap,y.scrap);
      assert.deepEqual(x.before.towers.slice(0,n),y.before.towers.slice(0,n));
      assert.deepEqual(x.before.towers.slice(n+battery.length),y.before.towers.slice(n+heavy.length));
    }
    pairs.push([a.hp,b.hp]);
    const inflicted = sum(b.trace.map(r => r.damageByFamily[id] ?? 0));
    const total = sum(b.trace.map(r => sum(Object.values(r.damageByFamily))));
    shares.push(total ? inflicted/total : 0);
    if (inspect) for (const r of [a,b]) {
      const first = r.trace[0].before;
      const hash = encode(first);
      assert.deepEqual(decode(hash),first);
      print({id,fitted,order:first.towers.slice(state.towers.length),hp:r.trace.map(x=>x.hp),hash});
    }
  }
  return {id,draw:state.draw,wave:state.wave,bare:pairs[0],fit:pairs[1],shares};
}

// Hindsight check. Keep the saver's purchases, later choices and refitting
// rule. Only compare plans whose original order reaches the last wave.
function swap({config,trace},wave,alternative) {
  assert.equal(trace.length,waveCount);
  const first = trace[wave-1];
  assert.ok(first.draft==='part' && first.cards.includes(alternative) && first.choice!==alternative);
  const hash = encode(first.entry);
  assert.deepEqual(decode(hash),first.entry);
  print({config,wave,cards:first.cards,choice:first.choice,alternative,hash});
  for (const key of [first.choice,alternative]) {
    const next = play(config,(s,go) => {
      const row = trace[s.wave-1];
      if (s.draft) {
        const pick = s.wave===wave ? key : row.choice;
        assert.ok(!pick || s.cards.includes(pick),'Cannot repeat a later choice');
        s = go(['choose',s.cards.indexOf(pick)]);
      }
      for (const t of row.before.towers.slice(s.towers.length)) s = go(['buy',t.site,t.family]);
      fit(s,go,adaptivePriority);
    },{state:first.entry});
    if (key===first.choice) for (const row of next.trace) {
      assert.deepEqual(row.before.towers,trace[row.wave-1].before.towers);
      assert.equal(row.hp,trace[row.wave-1].hp);
    }
    const {escaped,damageByFamily,before} = next.trace.at(-1);
    print({key,hp:next.trace.map(r=>r.hp),escaped,damageByFamily,towers:before.towers});
  }
}

function report(arsenal,rows) {
  for (const id of heavies) {
    const cases = rows.filter(r=>r.id===id);
    if (!cases.length) continue;
    const stats = key => paired(cases.map(r=>r[key][0]),cases.map(r=>r[key][1]));
    const share = [0,1].map(i=>sum(cases.map(r=>r.shares[i]))/cases.length);
    print({arsenal,id,bare:stats('bare'),fitted:stats('fit'),share,
      differences:cases.filter(r=>r.fit[0]!==r.fit[1]).map(r=>[r.draw,...r.fit])});
  }
}

// The campaign pilot can supply its two completed traces to avoid
// repeating the same battles. The standalone command needs no files.
function study(adapt,heavy) {
  const choices = [];
  for (const arsenal of arsenals) {
    const regular = [], frequent = [], savers = [];
    for (const base of pilot) {
      const config = {...base,arsenal};
      const memo = new Map();
      function use(rows,name) {
        if (!rows) return play(config,name,{memo});
        const result = rows.find(r => r.config.draw===base.draw && r.config.arsenal===arsenal);
        assert.ok(result && result.config.seed===base.seed && result.config.army===base.army);
        return result;
      }
      regular.push(use(adapt,'adapt'));
      savers.push(use(heavy,'heavy'));
      if (arsenal!=='discovery') frequent.push(play({...config,frequency:'often'},'adapt',{memo}));
    }
    choices.push(...frequency(arsenal,regular,frequent));
    const bought = reserve(arsenal,regular,savers);
    const rows = [];
    for (const {s} of bought) {
      const memo = new Map();
      for (const id of heavies) {
        if (s.available.includes(id) && s.scrap>=cost(id)) rows.push(compare(s,id,memo,false));
      }
    }
    report(arsenal,rows);
  }
  print({parts:parts.map(({id})=>[id,count(choices,r=>r.cards.includes(id)),
    count(choices,r=>r.choice===id),count(choices,r=>r.choice===id && r.used)])});
}
if (argv.length===2) study();
else if (argv[2]==='--traces') {
  const load = name => JSON.parse(readFileSync('out/arsenal/'+name+'.json','utf8'));
  study(load('adapt'),load('heavy'));
} else {
  const [, , arsenal, draw, id] = argv;
  const config = pilot.find(c=>c.draw===Number(draw));
  assert.ok(config && arsenals.includes(arsenal));
  const saver = play({...config,arsenal},'heavy');
  if (id==='--part') swap(saver,Number(argv[5]),argv[6]);
  else {
    const purchase = firstHeavy(saver);
    assert.ok(purchase,'No heavy reached in this run');
    const {s} = purchase;
    assert.ok(heavies.includes(id) && s.available.includes(id) && s.scrap>=cost(id),'Unavailable or over budget');
    print({config:s.config,wave:s.wave,hp:s.hp,scrap:s.scrap});
    compare(s,id,new Map(),true);
  }
}
