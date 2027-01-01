// Forecast and lane traffic share the same projected parts, materials and
// road contact. Heading and gait are purely visual and never alter targeting.
import { GW, GH, Sheet, mix } from '../../../packages/view/src/crossing/glyphs.ts';
import { sheetImage } from '../../../packages/view/src/crossing/lettering.ts';
import { depth, World } from '../../../packages/view/src/crossing/projection.ts';
import { poses } from '../../../packages/view/src/crossing/traffic.ts';
import { iron } from '../../../packages/view/src/crossing/arc/characters/machine.js';
import { foes } from '../enemies.mjs';
import { point } from '../islands.mjs';

const ink = 0x0b192a, ivory = 0xfff8ea, brass = 0xffc569;
const coats = new Map(foes.map(({ id, color }) => {
  const top = Number.parseInt(color.slice(1), 16);
  return [id, [top, mix(top,ink,.38), mix(top,ink,.7), mix(top,ivory,.52), mix(top,ink,.16)]];
}));

// Forward, sideways, up. The far wheel or foot goes down before the
// undercarriage, the near one after. The light stays fixed through turns.
function draw(w,kind,dx,dy,phase,density) {
  const angle = Math.atan2(dy,dx);
  const near = depth(-dy,dx) > 0 ? 1 : -1;
  const forward = depth(dx,dy) > 0;
  const p = (f,s,z) => [dx*f-dy*s, dy*f+dx*s, z];
  const coat = coats.get(kind), [colour,side,,rim] = coat;
  const detail = density >= 4;
  function block(f,s,z,length,width,h,paint=coat,taper=1,n=4) {
    w.prism(...p(f,s,z),length,h,paint,n,angle,length*taper,width);
  }
  function limb(f,s,z,end,h,r,paint) {
    w.poly([p(f-r,s,z),p(f+r,s,z),p(end+r,s,h),p(end-r,s,h)],paint[1]);
    w.line(p(f+r,s,z),p(end+r,s,h),paint[0]);
  }
  function helmet(f,z) {
    block(f,0,z,.068,.071,.05,iron,1,8);
    block(f,0,z+.05,.094,.09,.071,coat,.73,8);
    if (forward) {
      w.poly([p(f+.07,-.04,z+.01),p(f+.07,.04,z+.01),p(f+.07,.04,z+.05),p(f+.07,-.04,z+.05)],brass);
      w.line(p(f+.082,-.055,z+.05),p(f+.082,.055,z+.05),rim);
    }
  }
  // Tyres are vertical, with hubs and spokes turning about the axle.
  function wheel(f,s,r) {
    const centre = p(f,s,r);
    const spoke = a => p(f+Math.cos(a)*r,s,r+Math.sin(a)*r);
    const tyre = Array.from({length:10},(_,i) => spoke(i*Math.PI/5));
    w.poly(tyre,ink);
    w.trace(tyre,iron[0]);
    if (detail) w.line(spoke(-phase),spoke(Math.PI-phase),iron[4]);
    w.mark(centre,'o',iron[3],ink);
  }

  if (kind === 'infantry' || kind === 'medic') {
    const medic = kind === 'medic';
    const stride = Math.sin(phase), bob = .012*Math.abs(stride);
    for (const sign of [-near,near]) {
      const reach = .089*sign*stride;
      const lift = .038*Math.max(0,sign*Math.cos(phase));
      const knee = reach*.48+.023, s = sign*.049;
      limb(0,s,.146+bob,knee,.075+lift,.027,coat);
      limb(knee,s,.075+lift,reach,.012+lift,.019,iron);
      block(reach+.012,s,lift,.036,.028,.031,iron);
    }
    block(0,0,.128+bob,.067,.075,.127,coat,.88);
    block(-.076,0,.16+bob,.042,.065,.09,medic ? coat : iron);
    if (medic) {
      limb(0,near*.084,.229+bob,-stride*.052,.141+bob,.023,coat);
      block(-stride*.052,near*.092,.087+bob,.053,.038,.067,coat);
    } else {
      limb(0,near*.077,.238+bob,.092,.183+bob,.038,coat);
      block(.129,near*.063,.186+bob,.107,.018,.035,iron);
      w.token(p(.24,near*.048,.225+bob),'=',iron[3],ink);
    }
    helmet(.012,.25+bob);
    if (medic) w.mark(p(.012,0,.352+bob),'+',0x087858,ivory);
    return;
  }
  if (kind === 'bike') {
    for (const end of [-1,1]) {
      wheel(end*.142,near*.024,.084);
      w.line(p(end*.142,0,.084),p(end*.071,0,.177),rim);
    }
    block(-.026,0,.121,.126,.052,.051,coat,.8);
    limb(-.056,0,.17,.012,.28,.053,iron);
    limb(.012,near*.044,.266,.113,.204,.032,coat);
    limb(.118,near*.024,.215,.142,.084,.016,iron);
    limb(-.05,near*.058,.187,.045,.133,.035,iron);
    w.token(p(.15,0,.171),'*',ivory,brass);
    helmet(.032,.263);
    return;
  }
  if (kind === 'tank') {
    function track(sign) {
      const s = sign*.138;
      block(0,s,.012,.221,.05,.094,iron,.93);
      for (let i=-2;i<=2;i++) {
        if (sign === near) w.mark(p(i*.081,sign*.186,.051),'o',iron[3],ink);
        if (detail) {
          const f = (i+phase/(Math.PI*2)-.5)*.078;
          w.line(p(f,s-.04,.107),p(f,s+.04,.107),iron[3]);
        }
      }
    }
    track(-near);
    block(0,0,.06,.224,.136,.104,coat,.77);
    track(near);
    function barrel() {
      block(.207,0,.196,.167,.021,.041,coat);
      block(.35,0,.184,.038,.031,.064,iron);
      w.token(p(.381,0,.223),'O',colour,ink);
    }
    if (!forward) barrel();
    block(-.035,0,.164,.132,.111,.095,coat,.76,8);
    block(-.073,0,.259,.046,.045,.02,iron,1,8);
    if (forward) barrel();
    return;
  }

  const truck = kind === 'truck';
  function tyres(sign) {
    for (const f of truck ? [-.176,.173] : [-.159,0,.159]) {
      wheel(f,sign*(truck ? .123 : .151),.068);
    }
  }
  tyres(-near);
  block(0,0,.06,truck ? .255 : .239,truck ? .123 : .142,.073,iron);
  tyres(near);
  if (truck) {
    // Split cab and ribbed canvas bed. The cab covers the front of the
    // bed on approach, the cargo covers the cab when driving away.
    const cab = () => {
      block(.177,0,.13,.083,.122,.136,coat,.91);
      if (forward) {
        w.poly([p(.254,-.095,.236),p(.254,.095,.236),p(.254,.095,.186),p(.254,-.095,.186)],ink);
        w.line(p(.254,0,.236),p(.254,0,.186),colour);
      }
      const s = near*.119;
      w.poly([p(.14,s,.236),p(.237,s,.236),p(.237,s,.186),p(.14,s,.186)],ink);
    };
    const cargo = () => {
      block(-.089,0,.13,.157,.125,.124,coat,.95);
      for (const f of [-.18,-.09,0]) {
        w.line(p(f,-.12,.255),p(f,.12,.255),side);
        if (detail) w.line(p(f,near*.12,.255),p(f,near*.12,.14),iron[1]);
      }
    };
    if (forward) { cargo(); cab(); } else { cab(); cargo(); }
  } else {
    // Six tyres, a raked glacis and two flush passenger hatches.
    block(0,0,.116,.245,.16,.121,coat,.71);
    for (const f of [-.096,.023]) block(f,0,.237,.044,.069,.014,iron);
    if (detail) {
      for (const f of [-.133,-.055,.023,.101]) w.token(p(f,near*.137,.181),'=',rim,ink);
    }
  }
  if (forward) for (const sign of [-1,1]) w.token(p(.236,.084*sign,.152),'*',ivory,brass);
}

// Project once per heading, zoom and step of the gait. Only the common
// road contact moves between frames. No seeds or screen positions in keys.
const camera = new World(1,1);
const [u0,v0] = camera.screen([0,0,.048]);
const models = new Map(), portraits = new Map();
export function model(kind,dx,dy,frame,density,portrait=false) {
  const key = [kind,dx,dy,frame,density].join('/');
  if (!portrait && models.has(key)) return models.get(key);
  const w = Object.create(camera), cells = new Map();
  const centre = 48;
  w.cols = w.rows = 96;
  w.screen = p => {
    const [u,v] = camera.screen(p);
    return [centre+.5+(u-u0)*density,centre+.5+(v-v0)*density];
  };
  w.put = (x,y,ch,fg,bg,mark) => {
    const id = x + y*w.cols;
    cells.set(id,{ x:x-centre, y:y-centre, ch, fg, bg:bg ?? cells.get(id)?.bg, ...mark });
  };
  w.mark = (q,ch,fg,bg) => {
    const [x,y] = w.screen(q).map(Math.floor);
    // The HUD uses whole glyphs. On the finer road grid a medic's patch
    // must still read as a plus on the smallest helmet.
    const span = portrait ? 1 : density/2 + Number(ch === '+');
    for (let a=0;a<span;a++) for (let b=0;b<span;b++) {
      w.put(x+a-Math.floor(span/2),y+b-Math.floor(span/2),ch,fg,bg,{a,b,span});
    }
  };
  const foot = kind === 'infantry' || kind === 'medic', narrow = kind === 'bike' || foot;
  w.plate(.02,.024,0,foot ? .121 : .242,0x382f32,undefined,8,narrow ? .093 : .169,Math.atan2(dy,dx));
  const shadow = [...cells.values()];
  cells.clear();
  draw(w,kind,dx,dy,frame*Math.PI/4,density);
  // At Fit the infantry's orange coat meets ochre road. Keep the Workshop
  // one-glyph silhouette in the shadow pass, behind every moving actor.
  if (density === 2 && !portrait) {
    const edge = new Set();
    for (const [id,c] of cells) {
      for (const delta of [-1,1,-w.cols,w.cols]) {
        if (cells.has(id+delta) || edge.has(id+delta)) continue;
        edge.add(id+delta);
        const x = c.x + delta%w.cols, y = c.y + Math.trunc(delta/w.cols);
        shadow.push({x,y,ch:'·',fg:0x384151,bg:ink});
      }
    }
  }
  const image = { body:[...cells.values()], shadow };
  if (!portrait) models.set(key,image);
  return image;
}

export function roadBody(b,e,fraction) {
  const distance = Math.max(0,e.p-fraction*e.speed);
  const {x,y} = point(b.map,e.lane,distance);
  const road = b.map.roads[e.lane];
  const i = Math.min(road.length-2,Math.floor(distance));
  const cycle = e.kind === 'tank' ? .078 : .46;
  const frame = Math.floor(distance*8/cycle+e.id*3)%8;
  return {
    id:e.id, kind:e.armour ? 'heavy' : e.kind, model:e.kind, x:x+.5, y:y+.5, frame,
    dx:road[i+1].x-road[i].x, dy:road[i+1].y-road[i].y,
  };
}

export function enemyRelief(view,b,opts,world,map,shadows) {
  if (!b.enemies.length) return null;
  const now = opts.now ?? b.tick;
  const fraction = opts.reduced ? 0 : 1-(now-Math.floor(now));
  const bodies = b.enemies.map(e => roadBody(b,e,fraction));
  // Use the shared traffic pass across all lanes in one call. Even a
  // three-way merge gets a separate contact glyph for each arrival.
  const column = [];
  for (const pose of poses(world,map,bodies).values()) {
    const x = view.left + pose.i*GW*view.scale, y = view.top + pose.j*GH*view.scale;
    const margin = 8*GH*view.scale;
    if (x >= -margin && y >= -margin && x < view.width+margin && y < view.height+margin) column.push(pose);
  }
  if (!column.length) return null;
  column.sort((a,b) => a.v-b.v);
  const density = view.density*2, cells = new Map(), centres = [];
  const contact = (i,u) => i*density + Math.floor((u-Math.floor(u))*density);
  for (const {i,j,u,v,body} of column) {
    const {id,model:kind,dx,dy,frame} = body;
    const left = contact(i,u), top = contact(j,v);
    const image = model(kind,dx,dy,opts.reduced ? 0 : frame,density);
    for (const c of image.shadow) shadows.push({...c,x:left+c.x,y:top+c.y});
    for (const c of image.body) {
      const x = left+c.x, y = top+c.y;
      cells.set(x+16384*y,{...c,x,y,owner:id});
    }
    centres.push({x:left,y:top-density/2,owner:id,kind});
  }
  // Preserve the existing one-light fallback for a wholly hidden unit.
  const visible = new Set();
  for (const cell of cells.values()) visible.add(cell.owner);
  for (const {x,y,owner,kind} of centres) {
    if (!visible.has(owner)) cells.set(x+16384*y,{x,y,owner,ch:'o',fg:ivory,bg:coats.get(kind)[0]});
  }
  return {density,cells,centres};
}

export function enemyPortrait(kind,scale=1) {
  const dense = scale === 2 || scale === true;
  const key = kind + (dense ? 2 : 1);
  if (portraits.has(key)) return portraits.get(key);
  const sheet = new Sheet(dense ? 18 : 9,dense ? 12 : 6);
  // Reproject to fit the existing forecast tile without clipping barrels.
  for (let d=dense ? 3 : 1.75;d>=.75;d-=.125) {
    const {body} = model(kind,1,0,2,d,true);
    const xs = body.map(c => c.x), ys = body.map(c => c.y);
    const width = Math.max(...xs)-Math.min(...xs)+1;
    const height = Math.max(...ys)-Math.min(...ys)+1;
    if (width > sheet.cols || height > sheet.rows) continue;
    const left = Math.floor((sheet.cols-width)/2)-Math.min(...xs);
    const top = Math.floor((sheet.rows-height)/2)-Math.min(...ys);
    for (const c of body) sheet.put(left+c.x,top+c.y,c.ch,c.fg,c.bg);
    break;
  }
  const portrait = sheetImage(sheet);
  portraits.set(key,portrait);
  return portrait;
}
