// All timing follows the 20 Hz battle. Effects consume the event history
// and visible hazards without mutating the replay or the occupants of a cell.
import { paintEvents as field } from '../../field/ui/effects.mjs';
import { droneHeight } from './enemy-models.mjs';
import { flight, origin, reel, sortie, target } from './fx-flight.mjs';
import { discharge, gear, rail, sector, shock, terrain } from './fx-areas.mjs';

const white = 0xfff9d5, dark = 0x142438;
const plasma = [0x632f8b,0xae53ca,0xe3a1fe,0xffdaff,white];
const shared = new Set(['death','leak','heal','split','armour','hit','blast','ignite','gas']);
const duration = {
  hit:2, armour:4, split:3,
  gear:6, mine:4, hook:5, rail:6, flame:5, fence:4, conductor:3, ricochet:3, ghost:3, retarget:3,
  emp:5, shock:7, tracer:3, corrosive:4, residue:3,
};
const still = {
  mine:'X', hook:'<', fence:'✧', conductor:'✧', ricochet:'*', ghost:'◇', retarget:'>',
  emp:'!', shock:'O', tracer:'+', corrosive:'-', residue:'~',
};

// One volley can trigger hundreds of simultaneous hits, plate flashes and
// fragments. Draw coincident strokes once, retaining each distinct path.
const contacts = new Set(['hit','armour','split','gear','shock','ghost','tracer','emp','residue','corrosive']);
function repeated(seen,e) {
  const key = [e.type,e.tick,e.x,e.y,e.tx,e.ty,e.air,e.fromAir,e.gear,e.broken,e.radius].join('/');
  if (seen.has(key)) return true;
  seen.add(key);
  return false;
}

function secondary(fx,e,to,t,ink) {
  const from = origin(e);
  if (e.type === 'ghost') fx.line(from,to,ink,undefined,'·');
  else {
    fx.line(from,to,t<.5 ? white : ink,t<.3 ? ink : undefined);
    fx.point(from,'✧',white,ink,fx.d);
  }
  fx.mark(to,still[e.type],white,ink,fx.d/2);
}

function pulse(fx,e,to,t,ink) {
  if (e.type === 'emp') {
    for (const s of [-1,1]) {
      fx.mark([to[0]+s*.38*t,to[1],to[2]+.18],s<0 ? '(' : ')',ink,undefined,fx.d);
    }
  }
  fx.mark([to[0],to[1],to[2]+t*.37],still[e.type],ink,dark,fx.d/2);
}

export function paintEvents(fx,b,{events,now,reduced,muzzle,outside,bySite}) {
  const common = [], extra = [], seen = new Set(), cones = new Map();
  const plasmaOn = e => bySite?.get(e.site)?.parts.includes('plasma');
  for (const e of events) {
    const age = Math.max(0,now-e.tick-1);
    if (age >= (reduced ? 3 : (duration[e.type] ?? e.ticks ?? 12))) continue;
    if (contacts.has(e.type) && repeated(seen,e)) continue;
    // The second charge shares a contact point. Its pressure
    // ring follows the first flash without duplicating all the debris.
    if (e.tandem) {
      if (!reduced && age > 1 && age < 6 && !repeated(seen,e)) {
        shock(fx,e,(age-1)/5,Number.parseInt(e.color.slice(1),16));
      }
      continue;
    }
    if (shared.has(e.type) || (e.type === 'flame' && e.family === 'flame')) {
      common.push(e);
      continue;
    }
    if (!duration[e.type] && !e.ticks) continue;
    if (e.type === 'flame' && e.family === 'shotgun') cones.set(e.site+'/'+e.tick,e);
    extra.push(e);
  }

  terrain(fx,b,reduced ? 0 : now);
  // The common pass preserves Field's fire, gas, explosion and wreck art.
  // Arsenal attaches burn marks directly to bodies alongside other statuses.
  field(fx,b,{
    events:common,now,reduced,muzzle,outside,airHeight:droneHeight,
    flamePalette:e => plasmaOn(e) ? plasma : undefined,
  });
  for (const e of extra) {
    const age = Math.max(0,now-e.tick-1);
    const t = age/(duration[e.type] ?? e.ticks);
    const ink = Number.parseInt(e.color.slice(1),16), to = target(e);
    if (reduced) {
      const ch = e.type === 'gear' ? e.broken ? '╳' : e.glyph : still[e.type];
      if (ch) fx.mark(to,ch,ink,dark,fx.d/2);
      continue;
    }
    switch (e.type) {
      case 'shot': case 'arc': {
        if (e.family === 'bomber' || e.family === 'swarm') break;
        // Pellets share their shotgun's orientation, even when the
        // individual shot events have distinct bearings.
        const first = e.family === 'shotgun' ? cones.get(e.site+'/'+e.tick) : e;
        flight(fx,e,muzzle(first ?? e),age,ink);
        break;
      }
      case 'mine':
        fx.line(muzzle(e),to,ink,undefined,'·');
        break;
      case 'flyover': case 'sortie':
        sortie(fx,e,muzzle,events,age,ink,outside);
        break;
      case 'hook':
        reel(fx,e,muzzle,t,ink);
        break;
      case 'rail':
        rail(fx,e,muzzle(e),t,ink);
        break;
      case 'flame':
        sector(fx,e,muzzle(e),t,plasmaOn(e) ? plasma[2] : ink);
        break;
      case 'fence': case 'conductor':
        discharge(fx,e,e.site == null ? origin(e) : muzzle(e),t,ink);
        break;
      case 'ghost': case 'ricochet': case 'retarget':
        secondary(fx,e,to,t,ink);
        break;
      case 'shock':
        shock(fx,e,t,ink);
        break;
      case 'gear':
        gear(fx,e,t,ink);
        break;
      case 'tracer': case 'corrosive': case 'emp': case 'residue':
        pulse(fx,e,to,t,ink);
        break;
    }
  }
}
