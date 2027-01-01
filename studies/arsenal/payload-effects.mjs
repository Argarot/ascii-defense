// Every damage source, including lingering effects, carries its firing tower.
// Credit only HP actually removed, even on simultaneous hits and overkill.
import { count, distance2, event } from './feedback.mjs';
import { mitigate } from './defences.mjs';

export const inside = (area,e) => distance2(area,e) <= area.radius**2;
export const heat = t => t.parts.includes('plasma') ? 'plasma' : 'fire';

export function damage(b,t,e,amount,kind) {
  if (e.hp <= 0 || amount <= 0) return 0;
  let hit = mitigate(b,e,amount,kind,t);
  if (!hit) return 0;
  if (e.traceUntil > b.tick && (e.traceFrom !== t || e.otherTraceUntil > b.tick)) {
    hit = Math.ceil(hit * 1.25);
  }
  hit = Math.min(e.hp,hit);
  e.hp -= hit;
  b.damageByFamily[t.family] = (b.damageByFamily[t.family] ?? 0) + hit;
  if (!e.hp) {
    b.kills++;
    b.defeated[e.kind] = (b.defeated[e.kind] ?? 0) + 1;
  }
  event(b,e.hp ? 'hit' : 'death',e,e,'*','#ffc484',{kind:e.kind,damage:hit});
  return hit;
}

export function trace(b,t,e) {
  // Keep only the two most recent distinct sources. Two spotters can help
  // each other, but a single spotter never amplifies its own follow-up.
  if (e.traceFrom !== t) e.otherTraceUntil = e.traceUntil;
  e.traceFrom = t;
  e.traceUntil = b.tick+40;
  count(b,'tracer');
  event(b,'tracer',e,e,'+','#ffce74');
}

export function light(b,p) {
  let lit = false;
  for (const c of b.clouds) {
    if (c.lit || c.until <= b.tick || !inside(c,p)) continue;
    c.lit = true;
    lit = true;
  }
  return lit;
}

export function burn(b,t,e) {
  e.burnUntil = b.tick+20;
  e.burnFrom = t;
  if (heat(t) === 'plasma') {
    e.plasmaUntil = e.burnUntil;
    e.plasmaFrom = t;
  }
}

export function napalm(b,t,p) {
  const patch = {x:p.x,y:p.y,radius:1.25,until:b.tick+40,t};
  count(b,'napalm');
  b.fires.push(patch);
  event(b,'napalm',patch,patch,'^','#ff956e',{radius:patch.radius});
}

function burnSource(b,e) {
  // Ordinary fire cannot cancel a plasma bypass or extend its duration.
  const shield = e.armour > 0 || (e.gear === 'heat' && e.guard > 0);
  if (shield && e.plasmaUntil > b.tick) return e.plasmaFrom;
  let source = e.burnUntil > b.tick ? e.burnFrom : null;
  if (e.air || (source && !shield)) return source;
  for (const f of b.fires) {
    if (!inside(f,e)) continue;
    if (!shield || heat(f.t) === 'plasma') return f.t;
    source ??= f.t;
  }
  return source;
}

function exposure(b,e) {
  // Incendiary ammunition, clinging flame and burning road all share a
  // single burn timer. A flying target can burn, but flies over the road.
  const source = burnSource(b,e);
  if (source) {
    light(b,e);
    if (b.tick >= e.burnReady) {
      damage(b,source,e,2,heat(source));
      e.burnReady = b.tick+5;
    }
  }
  if (e.acidUntil > b.tick && b.tick >= e.acidReady) {
    damage(b,e.acidFrom,e,2,'acid');
    e.acidReady = b.tick+5;
  }
}

export function hazards(b) {
  if (b.fires.length) b.fires = b.fires.filter(f => f.until > b.tick);
  for (const e of b.enemies) if (e.hp > 0) exposure(b,e);

  // Ignition consumes a cloud before its next dose. The gas source gets
  // credit, including when a partner fired the spark. A mask stops poison
  // only, while a thermal shield can absorb the flash.
  let kept = 0;
  for (const c of b.clouds) {
    if (c.until <= b.tick) continue;
    const lit = c.lit || b.fires.some(f => distance2(c,f) <= (c.radius+f.radius)**2);
    if (lit) {
      count(b,'ignite');
      event(b,'ignite',c,c,'*','#ff8e60',{radius:c.radius,tandem:c.tandem});
    } else {
      b.clouds[kept++] = c;
      if ((c.until-b.tick)%10 !== 0) continue;
    }
    for (const e of b.enemies) {
      if (e.hp <= 0 || (e.air && (!lit || c.t.family === 'mine')) || !inside(c,e)) continue;
      damage(b,c.t,e,lit ? 2*c.blast : Math.ceil(c.blast/3),lit ? heat(c.t) : 'gas');
    }
  }
  b.clouds.length = kept;
}
