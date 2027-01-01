// Delivery is resolved by weapons. Parts operate on that delivery in a fixed
// order, independent of fitting order. A fragment can carry the payload but
// cannot split again. A second charge, arc or lingering hit is terminal.
import { count, distance2, event, push, slow } from './battle.mjs';
import { electronics } from './defences.mjs';
import { burn, damage, heat, inside, light, napalm, trace } from './payload-effects.mjs';
export { damage, hazards, light } from './payload-effects.mjs';

function residue(b,e) {
  count(b,'residue');
  event(b,'residue',e,e,'~','#a8e5be');
}

export function foam(b,e,t) {
  const sticky = t.parts.includes('residue');
  const caught = slow(b,e,0.5,sticky ? 50 : 30);
  if (caught && sticky) residue(b,e);
  return caught;
}

function corrode(b,e) {
  if (e.armour > 0) {
    e.armour--;
    count(b,'corrosive');
    event(b,'corrosive',e,e,'-','#b4db79');
  }
}

function contact(b,t,e) {
  if (t.parts.includes('emp') && (e.air || electronics(e))) {
    count(b,'emp');
    event(b,'emp',e,e,'!','#8de2dd');
    e.disabledUntil = b.tick+40;
    if (e.air) damage(b,t,e,8,'electric');
  }
  if (e.hp <= 0 || !t.parts.includes('incendiary')) return false;
  burn(b,t,e);
  return true;
}

function discharge(b,t,source,power) {
  let best, dist = 2**2;
  for (const e of b.enemies) {
    if (e === source || e.hp <= 0) continue;
    const d = distance2(source,e);
    if (d <= dist && (!best || d < dist)) { best = e; dist = d; }
  }
  if (!best) return;
  count(b,'conductor');
  event(b,'conductor',source,best,'~','#8de2dd');
  damage(b,t,best,Math.ceil(power/2),'electric');
}

// A charge can be converted to gas. Its pressure and acid still act once on
// enemies caught at impact, never on the poison ticks or ignition.
function charge(b,t,area,power,direct,tandem=false) {
  const kit = t.parts, gas = kit.includes('gas');
  if (gas) {
    count(b,'gas');
    b.clouds.push({...area,blast:power,until:b.tick+40,t,tandem});
  }
  event(b,gas ? 'gas' : 'blast',area,area,gas ? '~' : '*',gas ? '#b4db79' : '#ffb258',
    {radius:area.radius,tandem});
  let moved = false, burned = false;
  for (const e of b.enemies) {
    if (e.hp <= 0 || (t.family === 'mine' && e.air) || !inside(area,e)) continue;
    if (kit.includes('corrosive')) corrode(b,e);
    if (!gas) damage(b,t,e,power,'blast');
    if (e.hp > 0 && e !== direct && contact(b,t,e)) burned = true;
    if (kit.includes('shock') && push(b,e,1)) moved = true;
  }
  if (moved) {
    count(b,'shock');
    event(b,'shock',area,area,'*','#a7d9ff',{radius:area.radius});
  }
  return burned;
}

function blast(b,t,p,power,radius,direct) {
  if (t.parts.includes('airburst')) {
    count(b,'airburst');
    radius *= 1.5;
    power = Math.ceil(power*0.75);
  }
  const area = {x:p.x,y:p.y,radius};
  let burned = charge(b,t,area,power,direct);
  if (t.parts.includes('tandem')) {
    count(b,'tandem');
    if (charge(b,t,area,Math.ceil(power/2),null,true)) burned = true;
  }
  return burned;
}

function spray(b,t,targets,power,kind) {
  let source;
  for (const e of targets) {
    if (e.hp <= 0) continue;
    source ??= e;
    if (t.parts.includes('corrosive')) corrode(b,e);
    if (kind === 'fire') light(b,e);
    const hit = t.family === 'microwave' && e.metal ? power*2 : power;
    damage(b,t,e,hit,kind === 'fire' ? heat(t) : kind);
    if (e.hp <= 0) continue;
    contact(b,t,e);
    // Foam applies its extended slow during the spray in weapons.
    if (t.parts.includes('residue') && t.family !== 'foam') {
      residue(b,e);
      if (kind === 'fire') burn(b,t,e);
      else {
        e.acidFrom = t;
        e.acidUntil = b.tick+20;
        e.acidReady ??= b.tick;
      }
    }
  }
  return source;
}

function deliver(b,t,p,victim,power,kind,radius,targets,fragment=false) {
  const kit = t.parts;
  let source = victim, burned = false;
  if (targets) source = spray(b,t,targets,power,kind);
  else if (victim) {
    damage(b,t,victim,power,kind === 'bullet' && kit.includes('ap') ? 'ap' : kind);
    if (victim.hp > 0) burned = contact(b,t,victim);
    if (victim.hp > 0 && kit.includes('tracer')) trace(b,t,victim);
  }
  if (source && !fragment && kit.includes('conductor')) discharge(b,t,source,power);
  if (kind === 'bullet' && kit.includes('explosive')) {
    count(b,'explosive');
    if (blast(b,t,p,Math.ceil(power/2),1.5,victim)) burned = true;
  } else if (kind === 'blast') burned = blast(b,t,p,power,radius,null);
  if (kit.includes('incendiary') && (light(b,p) || burned)) count(b,'incendiary');
  if (kit.includes('napalm')) napalm(b,t,p);
}

export function impact(b,t,p,victim,power,kind='bullet',radius=0,targets) {
  if (victim && victim.hp <= 0) return;
  deliver(b,t,p,victim,power,kind,radius,targets);
  if (!victim || kind !== 'bullet' || !t.parts.includes('split')) return;
  const nearby = b.enemies.filter(e => e !== victim && e.hp > 0 && distance2(e,p) <= 2.5**2)
    .sort((a,c) => distance2(a,p)-distance2(c,p)).slice(0,2);
  for (const e of nearby) {
    if (e.hp <= 0) continue;
    count(b,'split');
    event(b,'split',p,e,'+','#f9d480');
    deliver(b,t,{x:e.x,y:e.y},e,Math.ceil(power/2),'bullet',0,null,true);
  }
}
