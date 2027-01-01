// A policy sees the public planning state and plays ordinary replay actions.
// The same placement and fitting helpers are available to every comparison.
import assert from 'node:assert/strict';
import { compatible, families, family, parts, validKit } from '../catalog.mjs';
import { foes, gear } from '../enemies.mjs';
import { act, atEditLimit, start, waveCount } from '../replay.mjs';
import { createBattle, finish } from '../simulation.mjs';
import { strategies } from './strategies.mjs';

export const pilot = [31700,31702,31703,31705,31707].flatMap((seed,i) =>
  [32100,32101,32102].map((army,j) => ({seed,army,draw:33100+3*i+j})));

export const starters = ['gun','mg','grenade','flame'];
export const heavies = ['rail','bomber','swarm'];
export const specialists = ['sniper','artillery','mine','acid','harpoon','foam','microwave','fence','shotgun'];
const weapons = [...starters,...specialists,...heavies];
const drops = [
  'ap','split','explosive','gas','incendiary','napalm','emp','tandem','tracer','corrosive','plasma',
  'conductor','residue','shock','magnet','ghost','ricochet','airburst','smart','wide','jet','capacitor','burst','optic',
];
const enemies = ['infantry','bike','truck','armoured','tank','medic','drone'];
const mods = ['mask','reactive','heat','interceptor','insulation','tracks','smoke','repair','decoy','sweeper'];
for (const [catalog,ids] of [[families,weapons],[parts,drops],[foes,enemies],[gear,mods]]) {
  assert.deepEqual(catalog.map(x => x.id).sort(),[...ids].sort());
}
assert.equal(waveCount,15);

function check(s) {
  assert.ok(s.available.every(id => weapons.includes(id)) && starters.every(id => s.available.includes(id)));
  assert.ok(s.cards.every(id => (s.draft === 'weapon' ? weapons : drops).includes(id)));
  assert.ok(s.known.every(id => drops.includes(id)));
  assert.ok(s.towers.every(t => s.available.includes(t.family) && validKit(t.family,t.parts)));
}

// A road's first cells matter more than its twentieth. Credit a shared
// junction once per approach using it. Fit effects never influence siting.
const coverage = new WeakMap();
function rings(map,id) {
  if (!coverage.has(map)) coverage.set(map,new Map());
  const cache = coverage.get(map);
  const {range,minRange} = family(id);
  const key = [range,minRange].join(',');
  if (!cache.has(key)) {
    cache.set(key,map.sites.map(({x,y}) => map.roads.map(road => road.reduce((n,p) => {
      const d = (p.x-x)**2 + (p.y-y)**2;
      return n + Number(d <= range**2 && d >= minRange**2);
    },0))));
  }
  return cache.get(key);
}

export function site(s,id) {
  const used = new Set(s.towers.map(t => t.site));
  const covered = s.map.roads.map(() => 4);
  for (const t of s.towers) {
    rings(s.map,t.family)[t.site].forEach((n,i) => { covered[i] += n; });
  }
  let cell = -1, best = 0;
  rings(s.map,id).forEach((counts,i) => {
    if (used.has(i) || (s.map.sites[i].terrain !== 'ready' && !s.foundations.includes(i))) return;
    const score = counts.reduce((sum,n,lane) => sum + Math.log1p(n/covered[lane]),0);
    if (score > best) { best = score; cell = i; }
  });
  return cell;
}

export function buy(s,go,id) {
  assert.ok(weapons.includes(id));
  if (!s.available.includes(id) || s.scrap < family(id).cost) return s;
  const cell = site(s,id);
  return cell < 0 ? s : go(['buy',cell,id]);
}

export function kit(id,known,priority=known) {
  const result = [];
  while (result.length < 3) {
    const k = priority.find(key => known.includes(key) && compatible(id,result,key));
    if (!k) break;
    result.push(k);
  }
  return result;
}

export function fit(s,go,priority=s.known) {
  for (const t of s.towers) {
    const order = typeof priority === 'function' ? priority(t,s) : priority;
    const wanted = kit(t.family,s.known,order);
    // Keep the common parts if they still have their prerequisites.
    let kept = t.parts.filter(k => wanted.includes(k));
    if (!validKit(t.family,kept)) kept = [];
    const edits = [...t.parts].reverse().filter(k => !kept.includes(k))
      .concat(wanted.filter(k => !kept.includes(k)));
    for (const key of edits) {
      if (atEditLimit(s)) return s;
      s = go(['fit',t.site,key]);
    }
  }
  return s;
}

export const policies = strategies({starters,heavies,buy,fit,kit});

// Optional memo is local to one seed/army/draw comparison. Battle inputs
// exclude interface, shop, wallet and offer mode. Only reuse exact matches.
function resolve(s,{memo,noGear=false}) {
  const key = memo && JSON.stringify([s.seed,s.army,s.wave,s.hp,s.towers,noGear]);
  const prior = memo?.get(key);
  if (prior?.map === s.map) return prior;
  const b = createBattle({...s,visual:false,noGear});
  assert.ok(b.queue.every(e => enemies.includes(e.kind) && (!e.gear || mods.includes(e.gear))));
  finish(b);
  memo?.set(key,b);
  return b;
}

export function play(config,policy,options={}) {
  const decide = typeof policy === 'function' ? policy : policies[policy];
  assert.equal(typeof decide,'function');
  let s = options.state ?? start(config);
  const trace = [];
  while (!s.complete) {
    const entry = s, {wave,draft,cards} = s;
    const picks = [];
    check(s);
    decide(s,action => {
      assert.notEqual(action[0],'wave');
      const next = act(s,action);
      if (next === s) throw new Error('Rejected move '+JSON.stringify({config,wave,action}));
      if (s.draft) {
        picks.push({draft:s.draft,cards:s.cards,choice:s.cards[action[1]] ?? null});
        check(next);
      }
      s = next;
      return s;
    },trace);
    assert.ok(!s.draft && s.towers.length);
    const before = s;
    options.before?.(before,trace);
    const b = resolve(before,options);
    options.after?.(before,b,trace);
    s = act(s,['wave'],b);
    assert.notEqual(s,before);
    const {damageByFamily,stats,gearStats,leaks,kills,tick,escaped} = b;
    trace.push({
      wave,entry,before,hp:s.hp,scrap:before.scrap,damageByFamily,stats,gearStats,leaks,kills,ticks:tick,
      escaped,cards,draft,choice:picks[0]?.choice ?? null,picks,
    });
  }
  return {config,hp:s.hp,won:s.hp>0,trace,state:s};
}
