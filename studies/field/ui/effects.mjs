// Visual time follows the 20 Hz battle clock. All hits, flight times and
// areas of effect come from the simulation, including misses and ignition.
import { impact } from '../../../packages/view/src/crossing/arc/works/impact.js';

const { PI, cos, sin, max, min, round } = Math;
const white = 0xfff9d5, dark = 0x142438, amber = 0xffb04e, ember = 0xe45322;
const lime = 0xdfff81, olive = 0x506530, moss = 0x9acb48;
const cell = (x, y, z = .16) => [x + .5, y + .5, z];
const radial = ([x,y,z], angle, r, h = 0) => [x + cos(angle)*r, y + sin(angle)*r, z + h];

function flight(fx, e, from, to, t, ink) {
  const arc = e.type === 'arc';
  const lift = arc ? e.family === 'artillery' ? 1.65 : .83 : 0;
  const tail = e.family === 'sniper' ? .6 : arc ? .135 : .29;
  const trace = e.magnet ? 0x95d9ff : e.ap ? 0x75ffed : ink;
  const point = f => {
    const p = fx.lerp(from, to, f);
    const k = f * (1 - f);
    if (e.magnet) {
      // Start along the sampled unguided bearing. The correction grows
      // quadratically and lands at the recorded contact at exactly t=1.
      p[0] += k * (e.aimX - e.tx);
      p[1] += k * (e.aimY - e.ty);
    }
    p[2] += 4 * k * lift;
    return p;
  };
  const head = point(t), neck = point(max(0, t - tail * .35));
  fx.line(point(max(0, t - tail)), neck, trace);
  fx.line(neck, head, white, trace);
  if (arc) fx.under([head[0],head[1],.025], '_', dark, dark, fx.d);
  fx.mark(head, arc ? 'o' : e.ap ? '◆' : '•', white, arc ? dark : trace, fx.d);
  if (t < .4) fx.point(from, '*', white, amber, fx.d);
}

const smoke = [0x283f31,olive,moss,lime,0xf6ffd5];
const firelight = [0x922d26,ember,amber,0xffdc65,white];

// A rolling, broken contour on the same glyph sheet as the actors. The
// light comes from above for gas, from the burning centre for fire.
function puff(fx, p, size, phase, fire, colors = fire ? firelight : smoke) {
  const [cx,cy] = fx.screen(p);
  const z = fx.depth(...p);
  const w = fx.d * size, h = w * (fire ? 1.33 : .67);
  for (let v=Math.floor(cy-h); v<=cy+h; v++) {
    const y = (v+.5-cy)/h;
    const roll = .36*sin(phase + y*5);
    for (let u=Math.floor(cx-w); u<=cx+w; u++) {
      const x = (u+.5-cx)/w;
      const grain = fx.random((u-round(cx))*37 + (v-round(cy))*131);
      const r = x*x*(fire ? 1.4-y : 1) + y*y + x*roll + .25*sin(phase+x*6);
      if (r > .68 + .35*grain || (!fire && grain < .22)) continue;
      const tone = (fire ? 2.7-3*r+y : 1.5-1.25*y-.6*r) + grain-.5;
      const k = min(3,max(0,round(tone)));
      const ch = r>.61 ? x*y>0 ? '/' : '\\' : fire ? '*' : grain>.58 ? '~' : ',';
      fx.put(u,v,ch,colors[k+1],r>.6 || grain<(fx.d===2 ? .32 : .5) ? undefined : colors[k],z);
    }
  }
}

// The nozzle sits forward of the mount. Send the stream from there to
// the edge of the actual sector measured from the centre of the tile.
function flame(fx, e, from, t, palette = firelight) {
  const [,ember,amber,,white] = palette;
  const origin = cell(e.x,e.y,.08);
  const angle = Math.atan2(e.ty-e.y,e.tx-e.x);
  const seed = e.tick + e.site;
  for (let i=0; i<9; i++) {
    const edge = radial(origin, angle + (i-4) * (e.halfAngle ?? PI/6)/4, e.radius);
    const phase = fx.random(seed+i);
    const reach = min(1,t*3+.44) * (.88 + .12 * sin(7*t+phase*6));
    for (let j=0; j<9; j++) {
      const u = (j+(phase+t*3)%1)/9;
      if (u > reach || u < (t-.57)*2.3) continue;
      const p = fx.lerp(from,edge,u);
      p[2] += (.1 + .1*sin(19*u-9*t+phase*6))*u;
      if (i%2===0 && j%2===0) {
        fx.line(fx.lerp(from,edge,max(0,u-.115)),p,amber,u<.5 ? ember : undefined);
        puff(fx,p,.55+u*.92,phase+t*6,true,palette);
      }
      else fx.point(p, u>.75 ? '^' : '~', u<.5 ? white : amber, u>.75 ? undefined : ember, fx.d/2);
    }
  }
}

// Live terrain hazards and the short-lived initial puff are separate.
// A cloud can be consumed immediately, or burn after the launch is long gone.
function pool(fx, hazard, fire, now, drawn, outside) {
  const { x,y,radius } = hazard;
  const centre = cell(x,y,.035);
  const seed = 17*x + 31*y;
  const count = round(12*radius);
  for (let i=0; i<count; i++) {
    const a = seed + 2*PI*i/count;
    const edge = radial(centre,a,radius);
    fx.under(edge, i%3 ? '·' : '-', fire ? amber : lime);
    const r = radius * (.08 + .73*fx.random(seed+i));
    const t = (fx.random(seed+3*i) + now/(fire ? 9 : 25))%1;
    const p = radial(centre,a,r,t*(fire ? .24 : .37));
    // A rapid gun can put dozens of overlapping clouds on one corner.
    // Keep each exact rim, but share the billows covering the same ground.
    const big = i%3 === 0;
    const spacing = big ? .7 : .4;
    const key = round(p[0]/spacing) + 1024*round(p[1]/spacing) + (big ? 1e6 : 0);
    if (drawn.has(key) || outside(...fx.screen(p))) continue;
    drawn.add(key);
    if (fire) {
      if (big) puff(fx,p,.75+.5*sin(t*PI),t*5,true);
      else fx.point(p, t<.45 ? '*' : '^', t<.3 ? white : amber, t<.65 ? ember : undefined, fx.d/2);
    } else {
      if (big) puff(fx,p,1.55+1.65*sin(t*PI),5*t+i,false);
      else fx.point(p, i%4 ? '~' : 'o', t<.4 ? moss : lime, t<.7 ? olive : undefined, fx.d);
    }
  }
}

function burst(fx, e, to, t, seed) {
  const gas = e.type === 'gas', lit = e.type === 'ignite';
  const flash = gas ? lime : white, base = gas ? olive : ember;
  const reach = e.radius * (1 - max(0,1-2*t)**2);
  const n = 10 + round(4*e.radius);
  // Broken pressure front, then debris that falls inside the hit area.
  for (let i=0; i<n; i++) {
    const a = 2*PI*i/n + seed;
    const grain = fx.random(seed+i);
    if (t < .44 + .25*grain) {
      const rim = angle => radial(to, angle, reach, -.12);
      const ink = gas || (lit && t < .26) ? lime : t<.2 ? white : amber;
      fx.line(rim(a),rim(a+3/n),ink,t<.38 ? base : undefined);
    }
    const u = min(1,t/(.48+.52*grain));
    if (u >= 1) continue;
    const h = (lit ? 3.9 : gas ? 1.6 : 2.1) * u*(1-u);
    const p = radial(to,a,reach*(.12+.82*grain),h-.1*u);
    const ch = gas ? '~' : lit ? '^' : i%2 ? '/' : '\\';
    fx.point(p,u>.75 ? ',' : ch,u<.38 ? flash : gas ? moss : amber,u<.58 ? base : undefined,fx.d/2);
    if (!gas && i%4===0) puff(fx,p,(lit ? 2.6 : 2)*(1-u),a+u*6,true);
  }
  if (t<.43) fx.mark(to,gas ? '~' : '*',flash,base,fx.d);
}

function contact(fx, e, to, age, ink, seed, airHeight) {
  if (e.type === 'death') {
    const victim = e.kind === 'tank' || e.kind === 'armoured' ? 'heavy' : 'scout';
    impact(fx,{ to, hit:'kill', victim },age/20,seed);
  } else if (e.type === 'armour') {
    impact(fx,{ to, hit:'shield' },age/20,seed);
    const p = radial(to,seed,.17*age,.15+age*.14);
    fx.mark(p,'✧',0xb2ebff,undefined,fx.d/2);
  } else if (e.type === 'heal' || e.type === 'split') {
    const from = cell(e.x,e.y,e.fromAir ? airHeight : undefined);
    if (e.type === 'split') fx.line(from,to,age<1 ? white : amber,age<1 ? ink : undefined);
    else for (let i=0; i<9; i++) fx.point(fx.lerp(from,to,i/9),'·',ink,undefined,fx.d/2);
    fx.mark(to,e.type==='heal' ? '+' : '*',white,ink,fx.d);
  } else if (e.type === 'leak') {
    fx.mark(to,'!',white,ink,fx.d);
  } else if (e.type === 'hit') {
    fx.mark(to,'*',white,ink,fx.d/2);
  }
}

const duration = { flame:5, death:7, blast:10, ignite:12, gas:5, armour:4, hit:2, split:3, heal:6, leak:7 };
const still = { death:'╳', blast:'*', ignite:'*', gas:'~', armour:'◇', hit:'*', split:'*', heal:'+', leak:'!' };

// Traffic separates tightly spaced enemies on screen. Attach the flame
// to the displaced model, so the mark follows the right vehicle at a merge.
function burning(fx, centres, b, now) {
  const lit = new Set(b.enemies.filter(e => e.burnUntil>b.tick).map(e => e.id));
  if (!lit.size) return;
  const span = fx.d;
  for (const {x,y,owner} of centres) {
    if (!lit.has(owner)) continue;
    const lift = round(span*(2.6+.2*sin(.8*now+owner)));
    for (let i=0; i<span; i++) for (let j=0; j<span; j++) {
      fx.front.push({x:x+i-span/2,y:y+j-lift,ch:'^',fg:amber,bg:ember,span,a:i,b:j});
    }
  }
}

export function paintEvents(fx, b, {events, now, reduced, muzzle, centres = [], outside, airHeight, flamePalette}) {
  const clock = reduced ? 0 : now;
  const drawn = new Set();
  for (const c of b.clouds) pool(fx,c,false,clock,drawn,outside);
  drawn.clear();
  for (const f of b.fires) pool(fx,f,true,clock,drawn,outside);
  drawn.clear();
  if (centres.length) burning(fx,centres,b,clock);
  for (const e of events) {
    const age = max(0,now-e.tick-1);
    const limit = reduced ? 3 : duration[e.type] ?? e.ticks;
    if (!limit || age>=limit) continue;
    const to = cell(e.tx,e.ty,e.air ? airHeight : undefined);
    const ink = Number.parseInt(e.color.slice(1),16);
    if (reduced) {
      if (still[e.type]) fx.mark(to,still[e.type],white,ink,fx.d/2);
      continue;
    }
    const seed = e.tick + e.tx*3 + e.ty*23;
    if (e.type === 'shot' || e.type === 'arc') flight(fx,e,muzzle(e),to,age/limit,ink);
    else if (e.type === 'flame') flame(fx,e,muzzle(e),age/limit,flamePalette?.(e));
    else if (e.type === 'gas' || e.type === 'blast' || e.type === 'ignite') {
      // One flame can ignite every layer at once. Share coincident flashes,
      // retaining each separate hit on the enemies beneath them.
      const key = [e.type,e.tick,e.radius,round(e.tx*2),round(e.ty*2)].join('/');
      if (drawn.has(key)) continue;
      drawn.add(key);
      burst(fx,e,to,age/limit,seed);
    } else contact(fx,e,to,age,ink,seed,airHeight);
  }
}
