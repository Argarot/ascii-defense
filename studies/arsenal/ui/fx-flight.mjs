// The launch event fixes the tip in world space. Firing again, turning or
// changing zoom cannot drag an older round along with the mount.
import { place } from '../../../packages/view/src/crossing/arc/works/render.js';
import { aircraftModel } from './tower-models.mjs';
import { droneHeight } from './enemy-models.mjs';

const { PI, max, min, sin, cos } = Math;
const white = 0xfff9d5, dark = 0x142438, amber = 0xffb04e;
export const cell = (x,y,z=.16) => [x+.5,y+.5,z];
export const target = e => cell(e.tx,e.ty,e.air ? droneHeight : .16);
export const origin = e => cell(e.x,e.y,e.fromAir ? droneHeight : .16);

function round(fx,e,from,to,t,ink,drop=false) {
  const arc = e.type === 'arc';
  const lift = drop ? 0 : e.family === 'artillery' ? 1.65 : arc ? .83 : 0;
  const tail = e.family === 'sniper' ? .6 : arc ? .15 : .29;
  const trace = e.magnet ? 0x95d9ff : e.smart ? 0x9bf2d1 : e.ap ? 0x75ffed : ink;
  const point = f => {
    const p = fx.lerp(from,to,f);
    const k = f*(1-f);
    if (drop) p[2] += k*(from[2]-to[2]);
    else if (e.magnet || e.smart) {
      // Guidance banks from the initial firing axis to predicted contact.
      p[0] += k*(e.aimX-e.tx);
      p[1] += k*(e.aimY-e.ty);
    }
    p[2] += 4*k*lift;
    return p;
  };
  const head = point(t), neck = point(max(0,t-tail*.35));
  if (e.family === 'harpoon') {
    fx.line(from,head,ink,dark,'=');
    fx.line(neck,head,white,ink);
    fx.mark(head,'◆',white,dark,fx.d);
  } else {
    fx.line(point(max(0,t-tail)),neck,trace,undefined,e.ghost ? '·' : undefined);
    fx.line(neck,head,white,trace);
    if (arc) fx.under([head[0],head[1],.025],'_',dark,dark,fx.d);
    fx.mark(head,arc ? 'o' : e.ap ? '◆' : e.ghost ? '◇' : '•',white,arc ? dark : trace,fx.d);
  }
  if (t < .4 && !drop) fx.point(from,'*',white,amber,fx.d);
}

export function flight(fx,e,from,age,ink) {
  if (e.family === 'rail') fx.point(from,'✧',white,ink,fx.d);
  else round(fx,e,from,target(e),age/e.ticks,ink);
}

function aircraft(fx,e,p,angle,ink,outside) {
  const [u,v] = fx.screen(p);
  if (outside(u,v)) return;
  const wing = e.type === 'flyover' ? .25 : .12;
  for (const sign of [-1,1]) {
    const x = p[0]+sign*sin(angle)*wing, y = p[1]-sign*cos(angle)*wing;
    fx.under([x,y,.025],'_',dark,dark,fx.d);
    fx.line([x,y,p[2]],[x-cos(angle)*.45,y-sin(angle)*.45,p[2]],ink,undefined,'·');
  }
  place(fx.back,aircraftModel(e.family,angle,fx.d),u,v,fx.d,fx.depth(...p),true);
}

// Drones fan out even when the whole volley focuses on a single enemy.
// Each starts its own two-tick tracer at its own firing position.
function swarm(fx,e,start,shots,age,ink,outside) {
  for (const [i,s] of shots.entries()) {
    if (age < i || age >= s.ticks) continue;
    const launch = s.ticks-2;
    const to = target(s), angle = Math.atan2(to[1]-start[1],to[0]-start[0]);
    const side = (i%2 ? -1 : 1)*Math.ceil(i/2)*.55;
    const station = fx.lerp(start,to,.58-Math.abs(side)*.14);
    station[0] += sin(angle)*side;
    station[1] -= cos(angle)*side;
    station[2] = 1+.15*sin(PI*launch/e.ticks);
    const f = min(1,(age-i)/(launch-i));
    const p = fx.lerp(start,station,f);
    if (age >= launch) round(fx,s,station,to,(age-launch)/2,ink);
    aircraft(fx,e,p,angle,ink,outside);
  }
}

const runs = new WeakMap();

// Group by battery and volley, including overlapping burst-fire sorties.
// The airframe tracks the road while guided bombs can leave that path.
export function sortie(fx,e,muzzle,events,age,ink,outside) {
  if (!runs.has(e)) {
    runs.set(e,events.filter(s => s.site === e.site && s.group === e.group &&
      (s.type === 'arc' || s.type === 'shot')));
  }
  const start = muzzle(e), shots = runs.get(e);
  if (e.type === 'sortie') return swarm(fx,e,start,shots,age,ink,outside);
  const path = [{p:start,tick:0}];
  for (const s of shots) {
    const tick = s.ticks-3;
    const p = cell(s.aimX,s.aimY,1.6);
    path.push({p,tick});
    if (age >= tick && age < s.ticks) round(fx,s,p,target(s),(age-tick)/3,ink,true);
  }
  const end = path.at(-1).p, prev = path.at(-2)?.p ?? start;
  path.push({p:[2*end[0]-prev[0],2*end[1]-prev[1],end[2]+.42],tick:e.ticks});
  const i = path.findIndex(step => step.tick > age);
  const a = path[i-1], b = path[i];
  const p = fx.lerp(a.p,b.p,(age-a.tick)/(b.tick-a.tick));
  const angle = Math.atan2(b.p[1]-a.p[1],b.p[0]-a.p[0]);
  aircraft(fx,e,p,angle,ink,outside);
}

export function reel(fx,e,muzzle,t,ink) {
  // The target already moved this tick. A fading cable and retreating
  // barb connect the positions either side of the pull.
  const start = origin(e), to = target(e);
  const hook = fx.lerp(start,to,min(1,t*2));
  fx.line(hook,to,ink,undefined,'·');
  fx.line(fx.lerp(muzzle(e),to,t),hook,t<.6 ? white : ink,undefined,'=');
  const [x,y] = fx.screen(start), [u,v] = fx.screen(to);
  const ch = Math.abs(u-x)>Math.abs(v-y) ? u<x ? '<' : '>' : v<y ? '^' : 'v';
  fx.mark(hook,ch,white,ink,fx.d);
}
