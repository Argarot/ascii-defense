// A formation assigns at most one piece of gear to each carrier. Charges,
// cooldowns and EMP outages belong to that individual, never to its lane.
import { aid, equipment, kit } from './enemies.mjs';
import { count, distance2, event, gearCount } from './feedback.mjs';

export const electronics = e => equipment(e.gear)?.electronic ?? false;

export function equip(b,e) {
  if (electronics(e)) e.gearReady = 0;
  if (e.gear === 'heat') e.guard = kit.heat.capacity;
  if (e.gear === 'reactive') e.guard = e.kind === 'tank' ? kit.reactive.tankCapacity : kit.reactive.capacity;
  if (e.gear === 'smoke') e.smoked = false;
}

function activate(b,e,target=e) {
  gearCount(b,e.gear);
  if (b.visual) {
    const {glyph,color} = equipment(e.gear);
    event(b,'gear',e,target,glyph,color,{gear:e.gear,broken:e.guard === 0});
  }
}

const ready = (b,e) => e.gearReady <= b.tick && e.disabledUntil <= b.tick;

function heal(b,source,repair) {
  const spec = repair ? kit.repair : aid;
  let injured;
  for (const e of b.enemies) {
    if (e === source || e.hp <= 0 || e.hp >= e.maxHp) continue;
    if (repair ? !e.metal : e.kind !== 'infantry') continue;
    if ((!injured || e.hp < injured.hp) && distance2(source,e) <= spec.range**2) injured = e;
  }
  if (!injured) return;
  injured.hp = Math.min(injured.hp + spec.heal,injured.maxHp);
  if (repair) {
    source.gearReady = b.tick + spec.period;
    gearCount(b,'repair');
  } else source.aidReady = b.tick + spec.period;
  event(b,'heal',source,injured,'+','#93ffa8',{gear:repair ? 'repair' : null});
}

export function support(b) {
  if (b.smokes.length) b.smokes = b.smokes.filter(s => s.until > b.tick);
  for (const e of b.enemies) {
    if (e.hp <= 0) continue;
    if (e.kind === 'medic' && e.aidReady <= b.tick) heal(b,e,false);
    if (e.gear === 'repair' && ready(b,e)) heal(b,e,true);
    if (e.gear === 'smoke' && !e.smoked && e.p >= e.remaining) {
      // Leave a stationary screen for the convoy, even if the carrier dies
      // or is pulled back across the middle of its route.
      e.smoked = true;
      b.smokes.push({x:e.x,y:e.y,radius:kit.smoke.radius,until:b.tick+kit.smoke.duration});
      activate(b,e);
    }
  }
}

// Optics can override a blocked sight line during target selection. Smoke
// doesn't erase shots already in flight, splash or persistent ground damage.
export function visible(b,t,e) {
  return !b.smokes.length || distance2(t,e) <= kit.smoke.sight**2 ||
    !b.smokes.some(s => distance2(s,e) <= s.radius**2);
}

// A landing spends just one escort's charge, even where cover overlaps.
// Resolve in formation order so identical simultaneous hits replay exactly.
function defend(b,id,target) {
  const spec = kit[id];
  for (const e of b.enemies) {
    if (e.gear !== id || e.hp <= 0 || !ready(b,e) || distance2(e,target) > spec.range**2) continue;
    e.gearReady = b.tick + spec.period;
    activate(b,e,target);
    return true;
  }
  return false;
}

export const intercepted = (b,shell) => shell.kind === 'blast' && defend(b,'interceptor',shell);
export const decoy = (b,shell) => !!(shell.smart || shell.magnet) && defend(b,'decoy',shell);
export const swept = (b,mine) => defend(b,'sweeper',mine);

export function resistMotion(b,e) {
  if (e.gear !== 'tracks') return false;
  activate(b,e);
  return true;
}

// Resolve ordinary plating before gear so that 32 heat shield points
// always protect 32 HP. Corrosive hits can strip the plating beforehand.
export function mitigate(b,e,amount,kind) {
  if (amount <= 0) return 0;
  let hit = Math.ceil(amount);
  if (e.armour) {
    if (kind === 'ap') count(b,'ap');
    else if (kind === 'plasma') count(b,'plasma');
    else if (kind !== 'acid' && kind !== 'electric') {
      hit = kind === 'bullet' ? Math.max(1,hit-e.armour) : Math.ceil(hit/2);
      event(b,'armour',e,e,'#','#a7b4ca');
    }
  }
  switch (e.gear) {
    case 'mask':
      if (kind === 'gas') {
        activate(b,e);
        return 0;
      }
      break;
    case 'heat':
      if (e.guard > 0 && kind === 'fire') {
        const absorbed = Math.min(e.guard,hit);
        e.guard -= absorbed;
        activate(b,e);
        return hit - absorbed;
      }
      if (!e.armour && e.guard > 0 && kind === 'plasma') count(b,'plasma');
      break;
    case 'insulation':
      if (kind === 'electric') {
        activate(b,e);
        return Math.ceil(hit/2);
      }
      break;
    case 'reactive':
      if (e.guard > 0 && (kind === 'ap' || kind === 'blast')) {
        --e.guard;
        activate(b,e);
        return Math.ceil(hit/2);
      }
      break;
  }
  return hit;
}
