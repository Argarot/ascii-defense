// Model space matches the Field convoy. Gear mounts use the same facing
// and road contact as the hull. Only the drone floats above that contact.
import { mix } from '../../../packages/view/src/crossing/glyphs.ts';
import { depth, World } from '../../../packages/view/src/crossing/projection.ts';
import { iron } from '../../../packages/view/src/crossing/arc/characters/machine.js';
import { foe, gear } from '../enemies.mjs';

export const droneHeight = .47;
export const ink = 0x0b192a;
const ivory = 0xfff8ea;
const paints = new Map([...gear,foe('drone')].map(({id,color}) => {
  const top = Number.parseInt(color.slice(1),16);
  return [id,[top,mix(top,ink,.38),mix(top,ink,.7),mix(top,ivory,.52),mix(top,ink,.16)]];
}));

function drone(w,p,angle,frame) {
  const coat = paints.get('drone');
  const z = droneHeight, rotor = z+.072;
  // Blades counter-rotate in diagonal pairs, without turning the fuselage.
  for (const f of [-1,1]) for (const s of [-1,1]) {
    const x = .14*f, y = .14*s;
    w.line(p(0,0,z),p(x,y,z),iron[1]);
    w.line(p(0,0,z+.018),p(x,y,z+.018),coat[0]);
    w.prism(...p(x,y,z),.036,.049,iron,8);
    const a = f*s*frame*Math.PI/8;
    const dx = .102*Math.cos(a), dy = .102*Math.sin(a);
    w.line(p(x-dx,y-dy,rotor-.015),p(x+dx,y+dy,rotor-.015),coat[1]);
    w.line(p(x-dx,y-dy,rotor),p(x+dx,y+dy,rotor),coat[3]);
    w.token(p(x,y,rotor),'o',coat[0],ink);
  }
  w.prism(...p(0,0,z-.067),.102,.052,iron,8,angle,.122,.075);
  w.prism(...p(0,0,z-.015),.128,.074,coat,8,angle,.086,.087);
  w.token(p(.094,0,z+.034),'*',ivory,0xd44d77);
}

// Bright fittings stay on the visible side of a moving carrier. A mask
// covers the mouth, a second jacket covers the shoulders, an extra belt
// encases the wheels. Support gear occupies the bed behind the truck cab.
function fit(w,p,angle,near,front,id) {
  const coat = paints.get(id);
  const box = (f,s,z,r,width,h,paint=coat) => w.prism(...p(f,s,z),r,h,paint,4,angle,r,width);
  switch (id) {
    case 'mask':
      if (front) box(.08,0,.243,.038,.062,.061,iron);
      else w.line(p(-.063,-.058,.273),p(-.063,.058,.273),coat[0]);
      w.prism(...p(.066,near*.067,.247),.037,.052,coat,8);
      w.token(p(.067,near*.093,.266),'O',coat[0],ink);
      break;
    case 'heat':
    case 'insulation':
      w.prism(...p(0,0,.204),.119,.06,coat,8,angle,.094,.124);
      w.line(p(-.08,near*.096,.226),p(.08,near*.096,.226),ink);
      break;
    case 'reactive':
      for (const f of [-.144,-.048,.048,.144]) {
        box(f,near*.134,.109,.041,.045,.055);
      }
      break;
    case 'tracks':
      box(0,near*.176,.014,.225,.039,.081,iron);
      for (let i=-2;i<=2;i++) {
        const sprocket = Array.from({length:8},(_,j) =>
          p(i*.082+.033*Math.cos(j*Math.PI/4),near*.215,.057+.033*Math.sin(j*Math.PI/4)));
        w.poly(sprocket,ink);
        w.trace(sprocket,coat[0]);
      }
      w.line(p(-.217,near*.214,.096),p(.217,near*.214,.096),coat[3]);
      break;
    case 'smoke':
      for (const s of [-.068,.068]) w.prism(...p(-.116,s,.25),.045,.089,coat,8);
      break;
    case 'repair':
      box(-.093,0,.251,.108,.092,.066);
      w.token(p(-.093,0,.32),'+',ink,coat[0]);
      break;
    case 'interceptor':
      box(-.088,0,.25,.071,.055,.077,iron);
      for (const s of [-.056,.056]) box(-.056,s,.315,.111,.026,.045);
      break;
    case 'decoy':
      w.line(p(-.109,0,.255),p(-.109,0,.422),iron[3]);
      w.prism(...p(-.109,0,.356),.047,.061,coat,8);
      w.token(p(-.109,0,.422),'*',ink,coat[0]);
      w.line(p(-.055,0,.31),p(-.164,0,.31),coat[0]);
      break;
    case 'sweeper':
      if (!front) {
        w.line(p(.149,near*.141,.107),p(.255,near*.188,.061),coat[0]);
        break;
      }
      for (const sign of [-1,1]) {
        w.line(p(.237,0,.119),p(.291,.161*sign,.047),iron[3]);
        w.poly([p(.342,0,.019),p(.291,.161*sign,.019),p(.291,.161*sign,.092),p(.342,0,.092)],coat[1]);
        w.line(p(.342,0,.092),p(.291,.161*sign,.092),coat[0]);
      }
      break;
  }
}

const camera = new World(1,1);
const [u0,v0] = camera.screen([0,0,.048]);
const cache = new Map();
export function hardware(kind,id,dx,dy,frame,density,portrait) {
  const air = kind === 'drone';
  const key = [kind,id,dx,dy,air ? frame : 0,density].join('/');
  if (!portrait && cache.has(key)) return cache.get(key);
  const w = Object.create(camera), cells = new Map(), mid = 48;
  w.cols = w.rows = 96;
  w.screen = q => {
    const [u,v] = camera.screen(q);
    return [mid+.5+(u-u0)*density,mid+.5+(v-v0)*density];
  };
  w.put = (x,y,ch,fg,bg) => {
    const at = x + w.cols*y;
    cells.set(at,{ x:x-mid, y:y-mid, ch, fg, bg:bg ?? cells.get(at)?.bg });
  };
  const p = (f,s,z) => [dx*f-dy*s,dy*f+dx*s,z];
  const angle = Math.atan2(dy,dx);
  if (air) w.plate(.02,.024,0,.185,0x382f32,undefined,8,.151,angle);
  const shadow = [...cells.values()];
  cells.clear();
  if (air) drone(w,p,angle,frame);
  if (id) fit(w,p,angle,depth(-dy,dx) > 0 ? 1 : -1,depth(dx,dy) > 0,id);
  // At Fit the rotor tips can cross the edge of a pale cliff. Leave
  // their single-glyph rim in the same pass as Field's ground units.
  if (air && density === 2 && !portrait) {
    const outline = new Set();
    for (const at of cells.keys()) {
      for (const edge of [at-1,at+1,at-w.cols,at+w.cols]) {
        if (cells.has(edge) || outline.has(edge)) continue;
        outline.add(edge);
        shadow.push({x:edge%w.cols-mid,y:Math.floor(edge/w.cols)-mid,ch:'·',fg:0x384151,bg:ink});
      }
    }
  }
  const image = { body:[...cells.values()], shadow };
  if (!portrait) cache.set(key,image);
  return image;
}
