// Keep the same road contact, gait, shadow, occlusion and glyph scale as
// The Crossing. The chassis is a drawing choice only. Every attack and
// change of state still comes from the Workshop encounter.
import { GW, GH, mix, Sheet } from '../../../packages/view/src/crossing/glyphs.ts';
import { sheetImage } from '../../../packages/view/src/crossing/lettering.ts';
import { World, ring, depth } from '../../../packages/view/src/crossing/projection.ts';
import { poses } from '../../../packages/view/src/crossing/traffic.ts';
import { relief } from '../../../packages/view/src/crossing/arc/characters/relief.js';
import { cast } from '../../../packages/view/src/crossing/arc/characters/cast.js';
import { iron, paint } from '../../../packages/view/src/crossing/arc/characters/machine.js';
import { foes } from '../enemies.mjs';
import { point } from '../islands.mjs';

const chassis = {
  spool: 'scout', dye: 'scout', link: 'guard', tug: 'heavy',
  keg: 'scout', rook: 'heavy', shuttle: 'courser', clasp: 'guard',
  nacre: 'guard', gasket: 'guard', glint: 'courser', lantern: 'guard',
  leech: 'courser', cell: 'scout', anvil: 'heavy', winch: 'guard',
};
const black = 0x0b192a, white = 0xfff8ea, brass = 0xffc569;
const finishes = new Map(foes.map(({id, color}) => {
  const top = Number.parseInt(color.slice(1), 16);
  const metal = [top, mix(top,black,.38), mix(top,black,.7), mix(top,white,.63), mix(top,black,.17)];
  const kind = chassis[id];
  const coat = new Map(paint[kind].map((c,i) => [c,metal[i]]));
  cast[kind].slice(0,3).forEach((c,i) => coat.set(c,[metal[3],top,metal[1]][i]));
  return [id, { metal, coat }];
}));

function vehicle(e, x, y, dx, dy, distance, tick) {
  const kind = chassis[e.kind];
  const shield = e.kind === 'nacre' ? Number(!e.tags.cracked)
    : e.kind === 'lantern' ? (e.tags.charged || 0) : 0;
  return {
    id: e.id, kind, x, y, dx, dy, distance, shield,
    maxShield: e.kind === 'lantern' ? Math.ceil(e.maxHp/2) : 1,
    sprinting: kind === 'courser' && !e.tags.spent, chilled: e.slowUntil > tick,
    foe: e,
  };
}

// The local axes follow the current road segment. The working end of each
// mechanism remains visible when the machine turns to face the other lane.
function mechanism(w, body, tick, close) {
  const { foe: e, dx, dy, distance } = body;
  const { tags } = e;
  const { metal } = finishes.get(e.kind);
  const [top, side, shade, rim] = metal;
  const a = Math.atan2(dy,dx), near = depth(-dy,dx) > 0 ? 1 : -1;
  const p = (f,s,z) => [f*dx-s*dy, f*dy+s*dx, z];
  const spin = distance * 7 + e.id;
  const drum = (z,r,h,n=8) => w.prism(0,0,z,r,h,metal,n,a);
  const stud = (z, ch='o', fg=white, bg=shade) => w.token(p(0,0,z),ch,fg,bg);

  switch (e.kind) {
    case 'spool': {
      const wound = tags.spent ? .04 : .072 + (tags.turns ?? 0) * .01;
      w.plate(0,0,.085,.117,shade,brass,10);
      drum(.086,wound,.065);
      w.plate(0,0,.154,.117,side,rim,10);
      const end = p(.094*Math.cos(spin),.094*Math.sin(spin),.157);
      w.line(p(0,0,.157),end,brass);
      if (close) w.token(end,'o',white,side);
      stud(.16,'O');
      break;
    }
    case 'dye':
      w.prism(0,0,.062,.087,.084,metal,8,a,.104);
      w.prism(0,0,.146,.104,.034,metal,8,a,.045);
      w.prism(0,0,.18,.045,.046,iron,6,a);
      w.token(p(-.048,near*.068,.145),'/',white,top);
      stud(.23,'=',brass,black);
      break;
    case 'link':
      for (const s of [-near,near]) {
        const eye = p(0,.069*s,.126);
        w.plate(...eye,.089,shade,rim,8,.055,a);
        if (close) w.token(eye,'O',top,black);
      }
      w.line(p(0,-.096,.139),p(0,.096,.139),white);
      stud(.144,'=');
      break;
    case 'tug': {
      const lift = tags.spent ? .127 : .232;
      const boom = p(-.163,0,lift);
      for (const s of [-1,1]) w.line(p(-.022,.09*s,.142),boom,brass);
      w.line(boom,p(-.214,0,.081),rim);
      w.token(boom,'O',white,shade);
      w.token(p(-.214,0,.081),'└',brass,black);
      break;
    }
    case 'keg':
      drum(.041,.105,.137);
      for (const z of [.079,.15]) w.trace(ring(0,0,z,.11,8,a),iron[2]);
      w.line(p(0,0,.179),p(.066,0,.241),brass);
      w.token(p(.066,0,.241),'*',white,0xfc4424);
      break;
    case 'rook': {
      const height = .102 - .019*(tags.jumps || 0);
      drum(.111,.101,height,4);
      w.plate(0,0,.114+height,.062,shade);
      for (const f of [-1,1]) for (const s of [-1,1])
        w.token(p(.081*f,.081*s,.141+height),'#',rim,side);
      break;
    }
    case 'shuttle':
      // The base outriggers fold in as soon as it crosses roads.
      if (!tags.spent) for (const s of [-1,1])
        w.line(p(.04,0,.12),p(-.18,s*.131,.14),top);
      w.token(p(.142,0,.101),'◆',white,side);
      break;
    case 'clasp':
      for (const s of [-near,near]) {
        const hinge = p(.027,s*.139,.129);
        const jaw = p(.187,s*(tags.spent ? .023 : .116),.132);
        w.line(p(-.079,0,.094),hinge,top);
        w.line(hinge,jaw,rim);
        w.token(hinge,'O',white,shade);
        w.token(jaw,s === near ? ']' : '[',top,side);
      }
      break;
    case 'nacre':
      if (!tags.cracked) {
        w.prism(0,0,.18,.096,.045,metal,10,a,.067);
        stud(.231,'O',shade,white);
      } else stud(.132,'x',top);
      break;
    case 'gasket': {
      const sealed = tags.sealedUntil > tick;
      drum(.085,.128,sealed ? .097 : .052,6);
      w.plate(0,0,sealed ? .184 : .14,sealed ? .041 : .076,black,sealed ? white : side,6);
      if (sealed) stud(.193,'#',white,top);
      break;
    }
    case 'glint':
      for (const s of [-near,near]) {
        const wing = [p(-.098,0,.17),p(.097,0,.124),p(0,s*.084,.141),p(-.02,0,.242)];
        w.poly(wing,s === near ? top : side);
        w.trace(wing,rim);
      }
      stud(.234,'✧',white,top);
      break;
    case 'lantern': {
      const lit = !!tags.charged;
      const z = lit ? .233 : .164;
      w.prism(0,0,.097,.064,z-.097,metal,6,a,.087);
      w.plate(0,0,z,.106,lit ? white : shade,lit ? brass : rim,6);
      if (lit) for (const s of [-1,1]) w.line(p(0,.085*s,z),p(0,.156*s,z+.067),0xffef6a);
      stud(z+.02,lit ? '*' : 'o',white,lit ? 0xffbd20 : side);
      break;
    }
    case 'leech':
      for (const s of [-near,near]) {
        const tip = p(tags.spent ? .106 : .205,s*.047,.098);
        w.line(p(.01,s*.093,.075),tip,top);
        w.token(tip,'v',tags.spent ? iron[3] : white,shade);
      }
      break;
    case 'cell':
      for (const s of [-near,near]) {
        w.prism(...p(0,s*.064,.056),.059,.111,metal,6,a);
        w.token(p(0,s*.063,.175),'o',white,side);
      }
      w.line(p(0,-.088,.189),p(0,.088,.189),rim);
      stud(.198,'+',shade,top);
      break;
    case 'anvil':
      w.prism(0,0,.137,.075,.081,iron,4,a,.109);
      w.prism(0,0,.218,.136,.035,metal,4,a,.145,.089);
      w.line(p(.086,0,.232),p(.237,0,.226),rim);
      stud(.257,tags.spent ? 'x' : '=',shade,top);
      break;
    case 'winch':
      for (const s of [-near,near]) {
        const axle = p(0,.108*s,.156);
        w.line(p(-.075,.069*s,.054),axle,brass);
        w.line(axle,p(.064,.069*s,.057),rim);
        w.token(axle,'O',white,side);
      }
      w.line(p(0,-.11,.156),p(0,.11,.156),top);
      w.line(p(0,0,.146),p(-.199,0,.036),brass);
      w.token(p(-.199,0,.036),'x',rim,shade);
      break;
  }
  if (tags.dyed) w.token(p(0,-near*.157,.168),'*',white,0xc52d84);
}

function assemble(column, world, d, tick, ms, shadows) {
  const detail = d >= 6 ? 2 : d >= 3;
  const result = relief(column,ms,detail,'machine',shadows,d);
  const {cells} = result;
  const vehicles = new Map(column.map(p => [p.body.id,p]));
  for (const c of cells.values()) {
    const {coat} = finishes.get(vehicles.get(c.owner).body.foe.kind);
    c.fg = coat.get(c.fg) ?? c.fg;
    c.bg = coat.get(c.bg) ?? c.bg;
  }

  // The model painter snaps every foot to a traffic slot. Project the new
  // mechanisms relative to that same slot, including the sub-glyph offset.
  const w = Object.create(world);
  const [cx,cy] = world.screen([0,0,.048]);
  let u,v,actor;
  w.cols = w.rows = 16384;
  w.screen = q => {
    const [x,y] = world.screen(q);
    return [u + (x-cx)*d, v + (y-cy)*d];
  };
  w.put = (x,y,ch,fg,bg) => {
    const key = x + y*w.cols;
    const old = cells.get(key);
    if (old && vehicles.get(old.owner).v > actor.v) return;
    cells.set(key,{x,y,ch,fg,bg:bg ?? old?.bg,owner:actor.body.id});
  };
  for (actor of column) {
    u = actor.i*d + Math.floor((actor.u-Math.floor(actor.u))*d) + .5;
    v = actor.j*d + Math.floor((actor.v-Math.floor(actor.v))*d) + .5;
    mechanism(w,actor.body,tick,detail);
  }
  return result;
}

export function enemyRelief(view,b,opts,world,map,shadows) {
  if (!b.enemies.length) return null;
  const now = opts.now ?? b.tick;
  const fraction = opts.reduced ? 0 : 1 - (now - Math.floor(now));
  const bodies = b.enemies.map(e => {
    // Interpolate only the normal step on the current road. A throw,
    // exchange or lane change has its own event and must never cut inland.
    const distance = Math.max(0,e.p-fraction*e.speed*(e.slowUntil>b.tick ? .5 : 1));
    const {x,y} = point(b.map,e.lane,distance);
    const road = b.map.roads[e.lane];
    const i = Math.min(road.length-2,Math.floor(distance));
    return vehicle(e,x+.5,y+.5,road[i+1].x-road[i].x,road[i+1].y-road[i].y,opts.reduced ? 0 : distance,b.tick);
  });
  const column = [];
  for (const pose of poses(world,map,bodies).values()) {
    const x = view.left + pose.i*GW*view.scale;
    const y = view.top + pose.j*GH*view.scale;
    const margin = 8*GH*view.scale;
    if (x >= -margin && y >= -margin && x < view.width+margin && y < view.height+margin) column.push(pose);
  }
  if (!column.length) return null;
  column.sort((a,b) => a.v-b.v);
  const bodiesOnRoad = assemble(column,world,view.density*2,b.tick,opts.reduced ? 0 : opts.time,shadows);
  // Keep a dark, one-glyph edge where the small raiders meet a road of
  // the same colour. Use the existing shadow pass, behind every actor.
  if (view.density === 1) {
    const { cells } = bodiesOnRoad;
    const edge = new Set();
    for (const [key, cell] of cells) {
      for (const delta of [-1,1,-16384,16384]) {
        const next = key + delta;
        if (cells.has(next) || edge.has(next)) continue;
        edge.add(next);
        shadows.push({x:cell.x + delta%16384, y:cell.y + Math.trunc(delta/16384), ch:'·', fg:0x384151, bg:black});
      }
    }
  }
  return bodiesOnRoad;
}

// The small portraits use the same machines as the road, centred within
// the standard 36 × 30 forecast tile. Cache the generated glyph image once.
const portraits = new Map();
const camera = new World(1,1);
export function enemyPortrait(kind, scale=1) {
  const dense = scale === 2 || scale === true;
  const key = kind + (dense ? 2 : 1);
  if (!portraits.has(key)) {
    const body = vehicle({kind,id:1,tags:{}},0,0,1,0,0,0);
    const pose = {i:40,j:40,u:40.5,v:40.5,body};
    const sheet = new Sheet(dense ? 18 : 9,dense ? 12 : 6);
    // A raised hook or a wide tread may exceed the badge at native size.
    // Reproject the whole model so legs and signal lamps survive together.
    for (let d = dense ? 3 : 2; d >= 1; d -= .25) {
      const {cells} = assemble([pose],camera,d,0,0,[]);
      const pixels = Array.from(cells.values());
      const xs = pixels.map(c => c.x), ys = pixels.map(c => c.y);
      const width = Math.max(...xs) - Math.min(...xs) + 1;
      const height = Math.max(...ys) - Math.min(...ys) + 1;
      if (d > 1 && (width > sheet.cols || height > sheet.rows)) continue;
      const left = Math.floor((sheet.cols-width)/2) - Math.min(...xs);
      const top = Math.floor((sheet.rows-height)/2) - Math.min(...ys);
      for (const c of pixels) sheet.put(left+c.x, top+c.y, c.ch, c.fg, c.bg);
      break;
    }
    portraits.set(key,sheetImage(sheet));
  }
  return portraits.get(key);
}
