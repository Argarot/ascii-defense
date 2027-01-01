// Forecasts and traffic share the same projected fittings and glyphs.
import { GW, GH, Sheet } from '../../../packages/view/src/crossing/glyphs.ts';
import { sheetImage } from '../../../packages/view/src/crossing/lettering.ts';
import { rise } from '../../../packages/view/src/crossing/projection.ts';
import { poses } from '../../../packages/view/src/crossing/traffic.ts';
import { enemyPortrait as plain, model, roadBody } from '../../field/ui/enemy-models.mjs';
import { equipment, foe } from '../enemies.mjs';
import { droneHeight, hardware, ink } from './enemy-hardware.mjs';

export { droneHeight };
const colour = spec => Number.parseInt(spec.color.slice(1),16);
const portraits = new Map();

function layers(kind,id,dx,dy,frame,density,portrait=false) {
  const parts = [];
  if (kind !== 'drone') parts.push(model(kind,dx,dy,frame,density,portrait));
  if (id || kind === 'drone') parts.push(hardware(kind,id,dx,dy,frame,density,portrait));
  return parts;
}

export function enemyPortrait(kind,scale=1,gear=null) {
  if (!gear && kind !== 'drone') return plain(kind,scale);
  const dense = scale === 2 || scale === true;
  const key = [kind,dense,gear].join('/');
  if (portraits.has(key)) return portraits.get(key);
  const sheet = new Sheet(dense ? 18 : 9,dense ? 12 : 6);
  const item = equipment(gear);
  for (let d=dense ? 3 : 1.75;d>=.75;d-=.125) {
    const body = layers(kind,gear,1,0,2,d,true).flatMap(image => image.body);
    const xs = body.map(c => c.x), ys = body.map(c => c.y);
    const width = Math.max(...xs)-Math.min(...xs)+1;
    const height = Math.max(...ys)-Math.min(...ys)+1;
    if (width > sheet.cols || height > sheet.rows) continue;
    const left = Math.floor((sheet.cols-width)/2)-Math.min(...xs);
    const top = Math.floor((sheet.rows-height)/2)-Math.min(...ys);
    for (const c of body) sheet.put(left+c.x,top+c.y,c.ch,c.fg,c.bg);
    if (item) sheet.put(0,0,item.glyph,ink,colour(item));
    break;
  }
  const portrait = sheetImage(sheet);
  portraits.set(key,portrait);
  return portrait;
}

function badges(cells,d,x,roof,e,item,tick) {
  // A status spark can be smaller than a forecast symbol. Keep the
  // latter readable at Fit even on the larger three-road islands.
  const large = d/2+3, small = d/2+1;
  let left = x-Math.floor((item ? large : small)/2);
  function mark(span,ch,fg,bg) {
    const top = roof-span-1;
    for (let a=0;a<span;a++) for (let b=0;b<span;b++) {
      const x = left+a, y = top+b;
      cells.set(x+16384*y,{x,y,owner:e.id,ch,fg,bg,a,b,span});
    }
    left += span;
  }
  // Lit paper means ready. A spent launcher shows only its outline
  // while reloading. EMP replaces the symbol until electronics recover.
  if (item) {
    const c = colour(item);
    if (e.disabledUntil > tick) mark(large,'!',0x8de2dd,ink);
    else if (e.gearReady > tick) mark(large,item.glyph,c,ink);
    else mark(large,item.glyph,ink,c);
  }
  if (e.burnUntil > tick) mark(small,'^',0xffed93,0xba3718);
  if (e.acidUntil > tick) mark(small,'v',0xd4ff80,0x216554);
  if (e.traceUntil > tick) mark(small,'+',0xffce74,ink);
  if (e.slowUntil > tick) mark(small,'=',0xefffff,0x357497);
}

export function enemyRelief(view,b,opts,world,map,shadows) {
  if (!b.enemies.length) return null;
  const now = opts.now ?? b.tick;
  const fraction = opts.reduced ? 0 : 1-(now-Math.floor(now));
  const bodies = b.enemies.map(e => {
    const travel = fraction*((e.velocity ?? e.speed)/e.speed);
    return {...roadBody(b,e,travel),enemy:e};
  });
  const column = [];
  const margin = 8*GH*view.scale;
  for (const pose of poses(world,map,bodies).values()) {
    const x = view.left + pose.i*GW*view.scale, y = view.top + pose.j*GH*view.scale;
    if (x >= -margin && y >= -margin && x < view.width+margin && y < view.height+margin) column.push(pose);
  }
  if (!column.length) return null;
  column.sort((a,b) => a.v-b.v);
  const density = view.density*2, cells = new Map(), centres = [];
  const contact = (i,u) => i*density + Math.floor((u-Math.floor(u))*density);
  for (const {i,j,u,v,body} of column) {
    const {id,model:kind,dx,dy,enemy:e} = body;
    const left = contact(i,u), top = contact(j,v);
    const air = kind === 'drone';
    const frame = opts.reduced ? 0 : air ? (Math.floor(now)+id)%8 : body.frame;
    // Once expended, ablative plates and smoke canisters disappear.
    const item = e.guard === 0 || e.smoked ? null : equipment(e.gear);
    let roof = top;
    for (const image of layers(kind,item?.id,dx,dy,frame,density)) {
      for (const c of image.shadow) shadows.push({...c,x:left+c.x,y:top+c.y});
      for (const c of image.body) {
        const x = left+c.x, y = top+c.y;
        cells.set(x+16384*y,{...c,x,y,owner:id});
        roof = Math.min(roof,y);
      }
    }
    badges(cells,density,left,roof,e,item,b.tick);
    const lift = air ? Math.round(density*(droneHeight-.048)*rise/GH) : density/2;
    centres.push({x:left,y:top-lift,owner:id,kind});
  }
  // Preserve Field's contact light for units hidden in a convoy.
  const visible = new Set();
  for (const cell of cells.values()) visible.add(cell.owner);
  for (const {x,y,owner,kind} of centres) {
    if (!visible.has(owner)) cells.set(x+16384*y,{x,y,owner,ch:'o',fg:0xfff8ea,bg:colour(foe(kind))});
  }
  return {density,cells,centres};
}
