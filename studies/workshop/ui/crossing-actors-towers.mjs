// Workshop machines use the same projected solids, metal lighting, glyphs,
// packed stencils and moving muzzle coordinates as The Crossing.
import { foundry } from '../../../packages/view/src/crossing/arc/works/metal.js';
import { family } from '../catalog.mjs';
import { retort, dynamo, yoke, fold, wager } from './crossing-actors-towers-2.mjs';

const { sin, cos, PI, round, floor } = Math;
const scale = 0.735;
const sides = [-1, 1];
const materials = {
  wheel: 0x22889c, toss: 0xc26830, kiln: 0xbe4125, escapement: 0x3e74a7,
  morel: 0x659b36, retort: 0xc07220, dynamo: 0x1979bd, yoke: 0xb0427b,
  fold: 0x7543b6, wager: 0xaa7527,
};
const shapes = { wheel, toss, kiln, escapement, morel, retort, dynamo, yoke, fold, wager };
const fixed = new Set(['escapement', 'morel', 'dynamo', 'fold', 'wager']);
const cache = new Map();

export function towerModel(id, angle, kick, time, density, parts = []) {
  const spec = family(id);
  const slots = spec.parts.map(p => parts.includes(p.id));
  const bearing = fixed.has(id) ? 0 : round(angle * 128 / PI);
  const pulse = round(kick * 10);
  const frame = floor(time * 6) % 12;
  const key = [id, bearing, pulse, frame, density, ...slots].join('/');
  if (cache.has(key)) return cache.get(key);
  const palette = { body: materials[id], energy: Number.parseInt(spec.color.slice(1), 16) };
  const p = foundry(id, 'arc', density, 0, scale, palette);
  const model = {
    ...p, slots, detail: density > 2, close: density === 6,
    phase: frame * PI / 6, kick: pulse / 10,
  };
  pedestal(model);
  p.rotate(bearing * PI / 128);
  const tip = p.orient(shapes[id](model)).map(n => n * scale);
  const image = p.finish(.2 * scale, tip);
  if (cache.size >= 120) cache.delete(cache.keys().next().value);
  cache.set(key, image);
  return image;
}

// Four fixed clamps carry a light for each fitted part. Clamps stay
// stationary as the head traverses the island.
function pedestal({ tube, box, mark, detail, close, slots }) {
  tube([0,0,-.2], [0,0,-.1], .49, 'dark', .46, 8);
  tube([0,0,-.1], [0,0,-.03], .44, 'steel', .42, 8);
  tube([0,0,-.03], [0,0,0], .4, 'trim', .4, 8);
  if (detail) tube([0,0,0], [0,0,.015], .34, 'dark', .34, 12);
  for (let i = 0; i < 4; i++) {
    const a = PI * (.25 + .5 * i);
    const x = .42 * cos(a), y = .42 * sin(a);
    box([x,y,-.11], [.18,.21,.18], 'dark', 0, a);
    box([x,y,-.013], [.15,.18,.064], slots[i] ? 'energy' : 'steel', 0, a);
    if (detail) mark([x,y,.025], slots[i] ? '+' : 'o', slots[i] ? 'hot' : 'trim');
  }
  if (close) for (let i = 0; i < 24; i++) {
    const a = i * PI / 12;
    mark([.36*cos(a),.36*sin(a),.02], '·', 'silver');
  }
}

// The paired rails let the whole wheel slide on recoil. The spokes
// turn with the rim while the fork and hub stay fixed to their axle.
function wheel({ rod, tube, box, mark, detail, slots, kick, phase }) {
  const x = .035 - .13 * kick;
  const point = (a,r,y) => [x+r*cos(a), y, .51+r*sin(a)];
  box([0,0,.09], [.67,.52,.17], 'body');
  tube([x,-.11,.51], [x,.11,.51], .394, 'silver', .394, 12);
  tube([x,-.117,.51], [x,.117,.51], .331, 'body', .331, 12);
  tube([x,-.126,.51], [x,.126,.51], .269, 'dark');
  for (const s of sides) {
    box([.16,s*.19,.147], [.86,.089,.104], 'trim');
    const y = s*.143;
    for (let i=0; i<5; i++) {
      const a = phase + i*2*PI/5;
      rod(point(a,.04,y), point(a,.318,y), .044, i ? 'trim' : 'energy');
      if (slots[1]) rod(point(a,.35,0), point(a,.45,0), .063, 'trim');
      if (detail) mark(point(a,.305,y), '+', 'ceramic');
    }
    rod([x-.22,s*.214,.13], [x,s*.214,.51], .065, 'steel');
  }
  tube([x,-.28,.51], [x,.28,.51], .112, 'copper');
  tube([x,-.3,.51], [x,.3,.51], .068, kick ? 'hot' : 'energy');
  return [x+.394,0,.51];
}

function toss({ box, rod, tube, kick, phase, detail, slots }) {
  // The hook is cradled between two sprung arms, travelling along
  // their centreline. The bands run all the way to the moving hook.
  const rise = slots[0] ? 1.12 : .91;
  const tip = [-.28 + .56*kick + .03*sin(phase),0,rise-.12];
  tube([0,0,0], [0,0,.245], .254, 'steel', .173, 8);
  box([0,0,.29], [.294,.36,.132], 'copper');
  for (const s of sides) {
    const pivot = [0,.12*s,.3];
    const end = [.105-.098*kick,s*.46,rise];
    tube(pivot,end,.127,'body',.082,8);
    rod(end,tip,.031,'amber');
    tube([end[0]-.082,end[1],rise],[end[0]+.085,end[1],rise],.099,'trim');
    if (detail) rod([-.175,s*.12,.14],[-.019,s*.31,.65],.037,'silver');
  }
  box(tip,[.235,.18,.157],kick ? 'hot' : 'energy');
  rod([tip[0],0,tip[2]],[tip[0]+.15,0,tip[2]-.17],.052,'dark');
  return tip;
}

function kiln({ rod, tube, box, mark, phase, detail, kick, slots }) {
  const tip = [.474-.06*kick,0,.355];
  const fire = kick || sin(phase) > .4 ? 'hot' : 'energy';
  box([-.03,0,.32],[.674,.718,.64],'body');
  box([-.03,0,.614],[.749,.78,.107],'dark');
  for (const s of sides) {
    box([.105,s*.356,.31],[.32,.044,.225],'bore');
    for (let i=0; i<3; i++) box([i*.1,s*.388,.31],[.046,.024,.171],i===1 ? fire : 'amber');
    if (detail) rod([-.29,s*.34,.07],[-.29,s*.34,.561],.047,'copper');
  }
  tube([-.123,0,.64],[-.123,0,1.003],.245,'steel',.156,8);
  tube([-.123,0,.94],[-.123,0,1.042],.204,'trim',.204,8);
  tube([-.123,0,1.04],[-.123,0,1.069],.136,fire,.136,8);
  if (slots[0]) box([-.43,0,.313],[.2,.46,.383],'copper');
  if (detail) mark([-.123,0,1.08], '*', 'amber');
  tube([.23,0,.355],tip,.236,'dark',.202,8);
  tube([tip[0]-.01,0,.355],[tip[0]+.015,0,.355],.136,fire,.136,8);
  return tip;
}

function escapement({ rod, tube, box, mark, phase, kick, detail }) {
  // The fixed dial faces the player. The pin beneath it swings
  // independently of the dial and recoils on the next strike.
  for (const s of sides) {
    box([.28*s,0,.44],[.115,.24,.88],'body');
    box([.28*s,0,.145],[.198,.316,.185],'steel');
  }
  const pin = [.22*sin(phase), .114, .209+.12*kick];
  rod([0,.103,.8],pin,.034,'copper');
  tube(pin,[pin[0],.201,pin[2]],.103,'amber');
  const z = .868;
  tube([0,-.16,z],[0,.155,z],.388,'body',.388,12);
  tube([0,.15,z],[0,.198,z],.346,'trim',.346,12);
  tube([0,.196,z],[0,.213,z],.284,'bore',.284,12);
  if (detail) for (let i=0; i<12; i++) {
    const a = PI*i/6;
    mark([.246*cos(a),.22,z+.246*sin(a)], '·', 'ceramic');
  }
  const tip = [0,.244,z];
  rod(tip,[.214*sin(phase),.244,z+.214*cos(phase)],.039,'energy');
  rod(tip,[-.129,.244,z+.066],.033,'silver');
  tube(tip,[0,.311,z],.072,kick ? 'hot' : 'amber');
  return tip;
}

function morel({ rod, tube, mark, phase, kick, slots, detail }) {
  const z = .658 + .031*sin(phase) - .145*kick;
  tube([0,0,0],[0,0,z],.223,'ceramic',.127,8);
  tube([0,0,z-.158],[0,0,z-.076],.162,'copper',.312,8);
  tube([0,0,z-.063],[0,0,z+.031],.352,'energy',.49,10);
  tube([0,0,z],[0,0,z+.29],.515,'body',.31,10);
  tube([0,0,z+.29],[0,0,z+.377],.31,'body',.135,8);
  for (let i=0; i<8; i++) {
    const a = i*PI/4;
    const x = cos(a), y = sin(a);
    if (i%2===0) tube([x*.319,y*.319,z+.168],[x*.378,y*.378,z+.235],.054,'ceramic',.035,6);
    else if (detail) mark([x*.388,y*.388,z+.194], 'o', 'ceramic');
    if (detail) rod([x*.135,y*.135,z-.19],[x*.448,y*.448,z-.023],.027,'trim');
  }
  if (slots[0]) for (const s of sides) {
    rod([0,0,.087],[s*.339,.11,.324],.058,'silver');
    tube([s*.339,.11,.324],[s*.339,.11,.427],.136,'body',.071,8);
  }
  const tip = [0,0,z+.406];
  tube([0,0,z+.367],tip,.13,kick ? 'hot' : 'energy',.094,8);
  return tip;
}
