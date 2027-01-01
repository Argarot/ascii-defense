// Delivery owns timing, aim and contact geometry. Every hit then goes through
// the same armour, equipment and fitted payloads, even after a bounce.
import { point } from '../field/islands.mjs';
import { rng } from '../workshop/rng.mjs';
import { canTarget, count, distance2, event, recordOptic, schedule } from './battle.mjs';
import { decoy, intercepted } from './defences.mjs';
import { bombPoint, heavy, heavyLand } from './heavy.mjs';
import { foam, impact } from './payloads.mjs';

export { mines } from './heavy.mjs';

function nearest(b,p,range,accept) {
  let best, limit = range**2;
  for (const e of b.enemies) {
    if (e.hp <= 0) continue;
    const d = distance2(p,e);
    if (d > limit || (best && d === limit) || !accept(e)) continue;
    best = e;
    limit = d;
  }
  return best;
}

function predict(b,e,ticks) {
  return point(b.map,e.lane,e.p + ticks*e.velocity);
}

// Metal can steal the lock at launch. Smart guidance follows the chosen
// target and can acquire a new one if it dies in flight. Bombers keep the
// spacing of the carpet even when the entire formation changes course.
function launch(b,t,aim,power,kind,ticks,details={}) {
  const direct = kind !== 'blast';
  const p = direct ? predict(b,aim,ticks) : aim;
  const {x=p.x,y=p.y} = details;
  const bomber = t.family === 'bomber';
  const lock = t.parts.includes('magnet') && nearest(b,bomber ? aim : {x,y},2.5,
    e => e.metal && e.remaining > ticks*e.velocity);
  const target = lock || aim;
  const smart = t.parts.includes('smart'), magnet = !!lock;
  const shell = {t,target,x,y,power,kind,ticks,radius:0,...details,magnet,smart};
  if (smart || magnet) {
    const pos = bomber
      ? bombPoint(b,{lane:target.lane,p:target.p+ticks*target.velocity},shell.step)
      : predict(b,target,ticks);
    shell.x = pos.x;
    shell.y = pos.y;
    if (magnet && (target !== aim || !direct)) count(b,'magnet');
    if (smart && !direct && !magnet) count(b,'smart');
  }
  event(b,details.event ?? (direct ? 'shot' : 'arc'),t,shell,t.spec.glyph,t.spec.color,{
    family:t.family, site:t.site, ticks, group:t.shots, aimX:x, aimY:y, smart, magnet,
    ap:t.parts.includes('ap'), ghost:t.parts.includes('ghost'), air:direct && target.air,
    capacitor:t.charged, burst:t.parts.includes('burst'),
  });
  schedule(b,ticks,shell);
}

function fence(b,t,aim,power) {
  const others = b.enemies.filter(e => e !== aim && e.hp > 0 && distance2(aim,e) <= 2.5**2)
    .sort((a,c) => distance2(aim,a)-distance2(aim,c)).slice(0,3);
  event(b,'fence',t,aim,t.spec.glyph,t.spec.color,{family:t.family,site:t.site,capacitor:t.charged});
  for (const e of others) event(b,'fence',aim,e,t.spec.glyph,t.spec.color);
  impact(b,t,aim,null,power,'electric',0,[aim,...others]);
}

function cone(b,t,aim,power) {
  const wide = t.parts.includes('wide'), jet = t.parts.includes('jet');
  const halfAngle = t.family === 'microwave' ? Math.PI/4 : Math.PI/6*(wide ? 2 : 1)/(jet ? 2 : 1);
  const range = t.spec.range;
  const length = Math.sqrt(distance2(t,aim));
  const limit = Math.cos(halfAngle)*length;
  function inside(e,threshold=limit) {
    const d = distance2(t,e);
    const dot = (aim.x-t.x)*(e.x-t.x) + (aim.y-t.y)*(e.y-t.y);
    return d <= range**2 && dot >= threshold*Math.sqrt(d);
  }
  const targets = b.enemies.filter(e => e.hp > 0 && inside(e));
  event(b,'flame',t,aim,t.spec.glyph,t.spec.color,{
    family:t.family, site:t.site, radius:range, halfAngle, capacitor:t.charged,
  });
  if (t.family === 'shotgun') {
    // Keep the aimed enemy even with a dense crowd between it and the gun.
    const others = targets.filter(e => e !== aim).sort((a,c) => distance2(t,a)-distance2(t,c));
    for (const e of [aim,...others.slice(0,4)]) {
      launch(b,t,e,distance2(t,e) <= 4 ? 2*power : power,'bullet',2);
    }
    return;
  }
  if (wide && targets.some(e => !inside(e,Math.cos(halfAngle/2)*length))) count(b,'wide');
  if (jet && targets.some(e => distance2(t,e) > (range-2)**2)) count(b,'jet');
  let kind = 'fire';
  if (t.family === 'foam') {
    kind = 'impact';
    for (const e of targets) foam(b,e,t);
  } else if (t.family === 'acid') {
    kind = 'acid';
    for (const e of targets) e.armour = Math.max(0,e.armour-1);
  } else {
    for (const cloud of b.clouds) if (inside(cloud)) cloud.lit = true;
  }
  impact(b,t,aim,null,power,kind,0,targets);
}

function shotPower(b,t) {
  const idle = t.lastFire === undefined ? Infinity : b.tick-t.lastFire;
  const {period,damage} = t.spec;
  t.lastFire = b.tick;
  t.charged = t.parts.includes('capacitor') && idle >= 40;
  if (t.charged) count(b,'capacitor');
  if (t.parts.includes('burst')) {
    // Reacquire between rounds. After a long gap start a fresh volley.
    t.round = idle >= period ? 0 : (t.round+1)%3;
    if (t.round) count(b,'burst');
    t.ready = b.tick + (t.round === 2 ? 2*period-4 : 2);
  }
  return t.charged ? 2*damage : damage;
}

export function fire(b,t,aim) {
  const power = shotPower(b,t);
  switch (t.family) {
    case 'gun':
    case 'mg':
    case 'sniper':
      return launch(b,t,aim,power,'bullet',2);
    case 'grenade':
      return launch(b,t,aim,power,'blast',4,{radius:1.8});
    case 'artillery': {
      const scatter = rng(b.army,'scatter/'+b.wave+'/'+t.site+'/'+t.shots);
      const a = scatter()*2*Math.PI, r = Math.sqrt(scatter())*1.5;
      return launch(b,t,aim,power,'blast',12,{
        x:aim.x+r*Math.cos(a), y:aim.y+r*Math.sin(a), radius:2.5,
      });
    }
    case 'shotgun':
    case 'flame':
    case 'foam':
    case 'acid':
    case 'microwave':
      return cone(b,t,aim,power);
    case 'fence':
      return fence(b,t,aim,power);
    default:
      return heavy(b,t,aim,power,launch);
  }
}

function behind(b,t,p) {
  const x = p.x-t.x, y = p.y-t.y, length2 = x*x+y*y;
  return b.enemies.filter(e => {
    if (e.hp <= 0 || distance2(t,e) > t.spec.range**2) return false;
    const ex = e.x-t.x, ey = e.y-t.y;
    return x*ex+y*ey > length2 && (x*ey-y*ex)**2 <= 0.65**2*length2;
  }).sort((a,c) => distance2(t,a)-distance2(t,c)).slice(0,3);
}

function contactPoint(e) {
  return {x:e.x,y:e.y,air:e.air};
}

function hit(b,shell,victim=shell.target) {
  const {t} = shell;
  const ghost = t.family !== 'rail' && t.parts.includes('ghost');
  const power = ghost ? Math.ceil(shell.power*0.6) : shell.power;
  const p = victim.hp > 0 ? contactPoint(victim) : {x:shell.x,y:shell.y};
  const line = ghost ? behind(b,t,p) : [];
  const contact = victim.hp > 0;
  impact(b,t,p,contact ? victim : null,power,'bullet');
  for (const e of line) {
    if (e.hp <= 0) continue;
    count(b,'ghost');
    event(b,'ghost',p,e,'»','#99cfff');
    impact(b,t,contactPoint(e),e,power,'bullet');
  }
  // One bounce per original projectile, even on a piercing rail shot.
  if (contact && !shell.bounced && t.parts.includes('ricochet')) {
    const other = nearest(b,p,4,e => e !== victim);
    if (!other) return;
    shell.bounced = true;
    count(b,'ricochet');
    event(b,'ricochet',p,other,'>','#f9d480');
    impact(b,t,contactPoint(other),other,Math.ceil(power/2),'bullet');
  }
}

export function land(b,shell) {
  const {t,smart,magnet,kind,target} = shell;
  if (smart && shell.target.hp <= 0) {
    const replacement = nearest(b,shell,3,e => canTarget(b,t,e));
    if (replacement) {
      shell.target = replacement;
      recordOptic(b,t,replacement);
      count(b,'smart');
    }
  }
  if (shell.target.hp > 0 && (kind !== 'blast' || smart || magnet)) {
    const p = t.family === 'bomber' ? bombPoint(b,shell.target,shell.step) : shell.target;
    if (target !== shell.target || distance2(shell,p) > 0.5**2) {
      event(b,'retarget',shell,p,'>','#9bf2d1',{air:kind !== 'blast' && p.air});
    }
    shell.x = p.x;
    shell.y = p.y;
  }
  if (intercepted(b,shell) || decoy(b,shell)) return;
  if (t.family === 'rail' || t.family === 'harpoon') return heavyLand(b,shell,hit);
  if (kind === 'blast') return impact(b,t,shell,null,shell.power,kind,shell.radius);
  hit(b,shell);
}
