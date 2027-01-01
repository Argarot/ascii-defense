// Delivery determines the point of impact. Each impact then applies the same
// fitted parts, whether delivered by a bullet, its fragments, or a shell.
import { rng } from '../workshop/rng.mjs';
import { family } from './catalog.mjs';
import { point } from './islands.mjs';

export function event(b, type, from, to, glyph, color, details) {
  if (b.visual) b.events.push({
    type, x:from.x, y:from.y, tx:to.x, ty:to.y, glyph, color, tick:b.tick, ...details,
  });
}

export const distance2 = (a,b) => (a.x-b.x)**2 + (a.y-b.y)**2;
const inside = (area,e) => distance2(area,e) <= area.radius**2;
const count = (b,key) => { b.stats[key] = (b.stats[key] ?? 0) + 1; };

// Plating subtracts a flat amount from bullets. All area damage (including
// lingering fire and gas) is halved. AP only bypasses the direct bullet loss.
function damage(b,e,amount,kind='area') {
  if (e.hp <= 0) return;
  if (e.armour) {
    if (kind === 'ap') count(b,'ap');
    else {
      amount = kind === 'bullet' ? Math.max(1,amount-e.armour) : Math.ceil(amount/2);
      event(b,'armour',e,e,'#','#a7b4ca');
    }
  }
  const hit = Math.min(e.hp,amount);
  e.hp -= hit;
  if (!e.hp) {
    b.kills++;
    b.defeated[e.kind] = (b.defeated[e.kind] ?? 0) + 1;
  }
  event(b,e.hp ? 'hit' : 'death',e,e,'*','#ffc484',{kind:e.kind, damage:hit});
}

function areaHit(b,area,amount) {
  for (const e of b.enemies) if (inside(area,e)) damage(b,e,amount);
}

function napalm(b,p) {
  const patch = {x:p.x,y:p.y,radius:1.25,until:b.tick+40};
  count(b,'napalm');
  b.fires.push(patch);
  event(b,'napalm',patch,patch,'^','#ff956e',{radius:patch.radius});
}

function inCone(t,aim,e,range) {
  const d2 = distance2(t,e);
  if (d2 > range**2) return false;
  const dot = (aim.x-t.x)*(e.x-t.x) + (aim.y-t.y)*(e.y-t.y);
  return dot >= Math.sqrt(d2*distance2(t,aim)) * Math.cos(Math.PI/6);
}

function flame(b,t,aim,spec) {
  event(b,'flame',t,aim,'^',spec.color,{family:t.family,site:t.site,radius:spec.range});
  for (const cloud of b.clouds) {
    if (inCone(t,aim,cloud,spec.range)) cloud.lit = true;
  }
  for (const e of b.enemies) {
    if (e.hp > 0 && inCone(t,aim,e,spec.range)) {
      for (const cloud of b.clouds) if (inside(cloud,e)) cloud.lit = true;
      damage(b,e,spec.damage);
    }
  }
  if (t.parts.includes('napalm')) napalm(b,aim);
}

// Bullets track a target. Unguided shells land where the target *was*.
// Magnetic guidance can pull either off a soldier and onto a passing vehicle.
function predict(b,e,ticks) {
  return point(b.map,e.lane,e.p + ticks*e.speed);
}

export function fire(b,t,aim) {
  const spec = family(t.family);
  if (t.family === 'flame') return flame(b,t,aim,spec);
  const bullet = spec.tags.includes('bullet');
  const ticks = bullet ? 2 : t.family === 'grenade' ? 4 : 12;
  let {x,y} = bullet ? predict(b,aim,ticks) : aim;
  if (t.family === 'artillery') {
    const scatter = rng(b.army,'scatter/'+b.wave+'/'+t.site+'/'+t.shots++);
    const angle = scatter() * 2*Math.PI, r = Math.sqrt(scatter())*1.5;
    x += Math.cos(angle)*r;
    y += Math.sin(angle)*r;
  }
  const shell = {x,y,t,bullet,target:aim};
  if (t.parts.includes('magnet')) {
    // Lock at launch so even a bike about to outrun the blast can be caught.
    let lock, best = 2.5**2;
    for (const e of b.enemies) {
      if (!e.metal || !e.hp || e.remaining <= ticks*e.speed) continue;
      const d = distance2({x,y},e);
      if (d > best) continue;
      best = d;
      lock = e;
    }
    if (lock) Object.assign(shell,predict(b,lock,ticks),{target:lock});
  }
  const magnet = x !== shell.x || y !== shell.y;
  if (magnet) count(b,'magnet');
  event(b,bullet ? 'shot' : 'arc',t,shell,spec.glyph,spec.color,{
    family:t.family, site:t.site, ticks, magnet, aimX:x, aimY:y, ap:t.parts.includes('ap'),
  });
  const arrival = b.tick + ticks;
  if (!b.impacts.has(arrival)) b.impacts.set(arrival,[]);
  b.impacts.get(arrival).push(shell);
}

function impact(b,t,p,victim,power) {
  const kit = t.parts;
  if (victim) damage(b,victim,power,kit.includes('ap') ? 'ap' : 'bullet');
  const explosive = kit.includes('explosive');
  const radius = explosive ? 1.5 : t.family === 'grenade' ? 1.8 : t.family === 'artillery' ? 2.5 : 0;
  if (radius) {
    if (explosive) count(b,'explosive');
    const blast = explosive ? Math.ceil(power/2) : power;
    const area = {x:p.x,y:p.y,radius};
    if (kit.includes('gas')) {
      count(b,'gas');
      b.clouds.push({...area,blast,until:b.tick+40});
      event(b,'gas',area,area,'~','#b4db79',{radius});
    } else {
      areaHit(b,area,blast);
      event(b,'blast',area,area,'*','#ffb258',{radius});
    }
  }
  if (kit.includes('incendiary')) {
    count(b,'incendiary');
    for (const e of b.enemies) {
      if (e === victim || (radius && distance2(e,p) <= radius**2)) e.burnUntil = b.tick+20;
    }
    for (const cloud of b.clouds) if (inside(cloud,p)) cloud.lit = true;
  }
  if (kit.includes('napalm')) napalm(b,p);
}

export function land(b,shell) {
  const {t,bullet,target} = shell;
  const power = family(t.family).damage;
  const victim = bullet && target.hp > 0 && target.remaining > 0 ? target : null;
  impact(b,t,shell,victim,power);
  if (!victim || !t.parts.includes('split')) return;
  // One generation only. Fragments inherit the payload, never the split.
  const nearby = b.enemies.filter(e => e !== victim && e.hp > 0 && distance2(e,shell) <= 2.5**2)
    .sort((a,c) => distance2(a,shell)-distance2(c,shell)).slice(0,2);
  for (const e of nearby) {
    count(b,'split');
    event(b,'split',shell,e,'+','#f9d480');
    impact(b,t,e,e,Math.ceil(power/2));
  }
}

export function hazards(b) {
  // Burning ground and burning rounds share one burn timer per victim.
  for (const e of b.enemies) {
    if (e.hp <= 0 || (e.burnUntil <= b.tick && !b.fires.some(f => inside(f,e)))) continue;
    for (const c of b.clouds) if (inside(c,e)) c.lit = true;
    if (b.tick >= e.burnReady) {
      damage(b,e,2);
      e.burnReady = b.tick + 5;
    }
  }
  for (const c of b.clouds) {
    if (c.lit || b.fires.some(f => distance2(c,f) <= (c.radius+f.radius)**2)) {
      c.lit = true;
      count(b,'ignite');
      event(b,'ignite',c,c,'*','#ff8e60',{radius:c.radius});
      areaHit(b,c,2*c.blast);
    } else if ((c.until-b.tick)%10 === 0) {
      areaHit(b,c,Math.ceil(c.blast/3));
    }
  }
  b.clouds = b.clouds.filter(c => !c.lit);
}
