// Unusual delivery patterns. Each projectile still uses the common launcher
// and each hit still carries the tower's fitted payload.
import { point } from '../field/islands.mjs';
import { canTarget, compareArrival, count, distance2, event, push, recordOptic } from './battle.mjs';
import { swept } from './defences.mjs';
import { impact } from './payloads.mjs';

function plant(b,t) {
  // Exclude the Core and reserve each road cell once, even on shared roads.
  t.mineSites ??= b.map.roads.flatMap(road => road.slice(0,-1))
    .filter(p => distance2(t,p) <= t.spec.range**2)
    .sort((a,c) => distance2(t,a) - distance2(t,c));
  if (b.mines.filter(m => m.t === t).length >= 3) return;
  const p = t.mineSites.find(cell => !b.mines.some(m => m.x === cell.x && m.y === cell.y));
  if (!p) return;
  b.mines.push({t,x:p.x,y:p.y,radius:1.6,power:t.spec.damage});
  event(b,'mine',t,p,'*',t.spec.color,{family:t.family,site:t.site});
  t.shots++;
}

export function mines(b) {
  for (const t of b.towers) {
    if (t.family !== 'mine' || t.ready > b.tick) continue;
    t.ready = b.tick + t.spec.period;
    plant(b,t);
  }
  let armed = 0;
  for (const m of b.mines) {
    if (swept(b,m)) continue;
    if (b.enemies.some(e => !e.air && e.hp > 0 && distance2(m,e) <= 0.65**2)) {
      impact(b,m.t,m,null,m.power,'blast',m.radius);
    } else b.mines[armed++] = m;
  }
  b.mines.length = armed;
}

// Centre on the convoy's leader so one drop catches the column behind it.
// Slide the whole pattern at the road ends to keep the impacts separate.
function carpet(b,aim) {
  const last = b.map.roads[aim.lane].length - 2;
  const start = Math.max(0,Math.min(aim.p-2,last-4));
  return [0,2,4].map(step => ({...point(b.map,aim.lane,start + step),step,radius:1.6}));
}

export function heavy(b,t,aim,power,launch) {
  const {family,site,shots:group} = t;
  switch (family) {
    case 'rail':
      return launch(b,t,aim,power,'bullet',1);
    case 'harpoon':
      return launch(b,t,aim,power,'impact',4);
    case 'bomber': {
      const drops = carpet(b,aim);
      event(b,'flyover',drops[0],drops[2],t.spec.glyph,t.spec.color,{family,site,group,ticks:18});
      for (const drop of drops) launch(b,t,aim,power,'blast',10 + 2*drop.step,drop);
      break;
    }
    case 'swarm': {
      const order = t.parts.includes('smart') ? compareArrival : (a,c) => a.remaining - c.remaining;
      const others = b.enemies.filter(e => e !== aim && canTarget(b,t,e))
        .sort(order).slice(0,4);
      for (const e of others) recordOptic(b,t,e);
      const targets = [aim,...others];
      event(b,'sortie',t,aim,t.spec.glyph,t.spec.color,{family,site,group,ticks:12});
      for (let i = 0; i < 5; ++i) {
        launch(b,t,targets[i % targets.length],power,'bullet',4 + 2*i);
      }
      break;
    }
    default:
      throw new Error('Unknown delivery for ' + family);
  }
}

function rail(b,shell,hit) {
  const {t} = shell;
  const length = Math.sqrt(distance2(t,shell));
  if (!length) return;
  const dx = (shell.x - t.x) / length, dy = (shell.y - t.y) / length;
  const range = t.spec.range;
  const baseWidth = 0.45, limit = 6;
  const ghost = t.parts.includes('ghost'), width = ghost ? 2 * baseWidth : baseWidth;
  const line = [];
  for (const e of b.enemies) {
    if (e.hp <= 0 || distance2(t,e) > range**2) continue;
    const x = e.x - t.x, y = e.y - t.y;
    const along = dx*x + dy*y, across = dx*y - dy*x;
    if (along > 0 && Math.abs(across) <= width) line.push({e,along,across});
  }
  // Resolve from the muzzle outwards, even if we aimed past the first victim.
  line.sort((a,c) => a.along - c.along);
  if (ghost) shell.power = Math.ceil(shell.power * 0.6);
  let hits = 0, standard = 0, reach = range;
  for (const {e,across,along} of line) {
    if (e.hp <= 0) continue;
    // Only count victims gained from the wider or longer piercing pass.
    if (Math.abs(across) <= baseWidth && standard < limit) ++standard;
    else count(b,'ghost');
    hit(b,shell,e);
    if (++hits === limit && !ghost) {
      reach = along;
      break;
    }
  }
  event(b,'rail',t,{x:t.x + reach*dx,y:t.y + reach*dy},'=',t.spec.color,
    {family:t.family,site:t.site,width,ghost,hits});
}

export function heavyLand(b,shell,hit) {
  const {t,target,power} = shell;
  if (t.family === 'rail') return rail(b,shell,hit);
  if (target.hp <= 0) return;
  impact(b,t,shell,target,power,'impact');
  const tiles = push(b,target,2);
  if (tiles) event(b,'hook',shell,target,'<',t.spec.color,{family:t.family,site:t.site,tiles});
}
