import { cell, origin, target } from './fx-flight.mjs';

const { PI, cos, sin, min, max } = Math;
const white = 0xfff9d5, dark = 0x142438;
const radial = ([x,y,z],angle,r,h=0) => [x+cos(angle)*r,y+sin(angle)*r,z+h];

export function terrain(fx,b,time) {
  for (const m of b.mines) {
    const p = cell(m.x,m.y,.055);
    for (const s of [-1,1]) {
      fx.under(radial(p,0,s*.12),s === 1 ? ')' : '(',0xd77d37,dark,fx.d);
    }
    fx.under(p,'X',time%16<5 ? white : 0xffbd60,0x88341e,fx.d);
  }
  // Smoke has a cold grey, broken rim, with gaps around the moving column.
  for (const s of b.smokes) {
    const centre = cell(s.x,s.y,.03);
    for (let i=0; i<32; i++) {
      const angle = 2*PI*i/32;
      fx.under(radial(centre,angle,s.radius),'·',0xc1d4eb,undefined,fx.d);
      const t = (fx.random(13*i+s.x)+time/28)%1;
      const p = radial(centre,angle,s.radius*(.14+.68*fx.random(i)),.51*t);
      for (let j=0; j<3; j++) {
        const q = radial(p,2*PI*j/3,.13*sin(PI*t),.06*j);
        fx.point(q,j%2 ? '~' : ',',t>.45 ? 0xd6e2ee : 0xa2b2c1,
          t>.78 || j>1 ? undefined : 0x596876,fx.d);
      }
    }
  }
}

export function sector(fx,e,from,t,ink) {
  const centre = cell(e.x,e.y,.08);
  const angle = Math.atan2(e.ty-e.y,e.tx-e.x);
  const at = (k,r) => radial(centre,angle+e.halfAngle*k,r);
  if (e.family === 'microwave') {
    fx.point(from,'✧',white,ink,fx.d);
    // An outward train of hot wavefronts follows the full sector.
    for (let i=0; i<3; i++) {
      const r = (i+3*t)/3;
      if (r > 1) continue;
      const p = k => fx.lerp(from,at(k,e.radius),r);
      const n = 6+Math.round(r*10);
      for (let j=0; j<n; j++) {
        const hot = e.capacitor || j%2 === 0;
        fx.line(p(2*j/n-1),p(2*(j+.85)/n-1),hot ? white : ink,
          hot ? ink : undefined,j%2 ? '·' : undefined);
      }
    }
    return;
  }
  if (e.family === 'shotgun') {
    // Only the short muzzle flare fans out here. Pellets are individual
    // projectiles with their own contacts, including guidance and misses.
    for (let i=-2; i<=2; i++) {
      fx.line(from,fx.lerp(from,at(i/2,1.4),1-t),white,t<.45 ? ink : undefined);
    }
    return;
  }
  const foam = e.family === 'foam', shade = foam ? 0x357497 : 0x427425;
  const spread = 2+Math.round(4*e.halfAngle);
  for (let i=-spread; i<=spread; i++) {
    const end = at(i/spread,e.radius);
    const offset = fx.random(e.tick+e.site+i);
    for (let j=0; j<7; j++) {
      const u = (j+(offset+3*t)%1)/7;
      if (u > 3*t+.48 || u < (t-.6)*2.5) continue;
      const p = fx.lerp(from,end,u);
      p[2] += .6*u*(1-u);
      const big = (i+j)%2 === 0;
      if (big && (!foam || u<.45)) fx.line(fx.lerp(from,end,max(0,u-.14)),p,ink,shade);
      if (big && foam) {
        fx.point(radial(p,angle+1.5,.09,.075),'o',ink,shade,fx.d/2);
        fx.point(radial(p,angle-1.5,.14,.03),'o',white,ink,fx.d/2);
      }
      const ch = foam ? big ? 'O' : 'o' : u>.76 ? ',' : '•';
      fx.point(p,ch,big ? white : ink,u<.8 ? shade : undefined,big ? fx.d : fx.d/2);
    }
  }
}

export function discharge(fx,e,from,t,ink) {
  const to = target(e), direct = e.site != null;
  const n = 4+Math.ceil(2*Math.hypot(to[0]-from[0],to[1]-from[1]));
  let prev = from;
  for (let i=1; i<=n; i++) {
    const p = fx.lerp(from,to,i/n);
    if (i!==n) {
      const seed = e.tick*17+i;
      p[0] += .2*sin(19*t+seed);
      p[1] += .16*cos(16*t+seed);
      p[2] += .2*fx.random(seed);
    }
    fx.line(prev,p,t<.5 ? white : ink,direct && t<.5 ? ink : undefined);
    if (e.capacitor && i%2 === 1) fx.line(p,radial(p,i*13,.28,.14),ink);
    prev = p;
  }
  fx.mark(to,'✧',white,ink,fx.d/2);
}

export function rail(fx,e,from,t,ink) {
  const to = target(e);
  const angle = Math.atan2(e.ty-e.y,e.tx-e.x);
  fx.line(from,to,t<.45 ? white : ink,t<.45 ? ink : undefined,t>.75 ? '·' : undefined);
  for (const side of [-1,1]) {
    for (let i=0; i<18; i++) {
      const u = (i+t)/18;
      const p = fx.lerp(from,to,u);
      const r = e.width*min(1,t*2)*side;
      const q = radial(p,angle+PI/2,r);
      fx.point(q,e.ghost ? '◇' : '·',ink,undefined,fx.d/2);
    }
  }
}

export function shock(fx,e,t,ink) {
  const centre = cell(e.tx,e.ty,.05);
  const r = e.radius*(1-(1-t)**3);
  const n = 10+Math.round(e.radius*3);
  for (let i=0; i<n; i++) {
    const edge = k => radial(centre,2*PI*k/n,r);
    fx.line(edge(i),edge(i+.7),ink,t<.24 ? 0x387b9c : undefined,t>.75 ? '·' : undefined);
  }
}

export function gear(fx,e,t,ink) {
  const from = origin(e), to = target(e);
  if (e.gear === 'interceptor' || e.gear === 'sweeper' || e.gear === 'decoy') {
    fx.line(from,to,ink,t<.34 ? dark : undefined,e.gear === 'interceptor' ? undefined : '·');
    fx.mark(to,e.glyph,white,ink,fx.d);
  } else {
    // A depleted shield splits outward. An intact one flashes in place.
    for (const side of [-1,1]) {
      const p = radial(to,0,side*(.24+(e.broken ? .42*t : 0)),.25*sin(PI*t));
      fx.mark(p,side>0 ? '>' : '<',ink,dark,fx.d/2);
    }
    if (t<.55) fx.mark(to,e.glyph,dark,ink,fx.d);
  }
}
