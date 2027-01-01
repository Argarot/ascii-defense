// Use the island's metalwork, including its depth test for a weapon hanging
// over the next cell. Each mount returns its moving bore for the shot origin.
import { foundry } from '../../../packages/view/src/crossing/arc/works/metal.js';
import { family, parts } from '../catalog.mjs';

const { PI, sin, cos, round, floor } = Math;
export const size = .735;
const sides = [-1, 1];
const heads = {
  gun: [0x287f87, rifle], mg: [0xb27527, machineGun], sniper: [0x2c6cb4, sniper],
  artillery: [0x884aa7, artillery], grenade: [0x659032, grenade], flame: [0xcb4826, flame],
};
const color = spec => Number.parseInt(spec.color.slice(1), 16);

// Keep each roster's colours, available parts and rendered poses independent.
export function makeTowerModel(lookup, fittings, extra = {}, fit = accessories) {
  const accents = Object.fromEntries(fittings.map(part => [part.id, color(part)]));
  const models = { ...heads, ...extra };
  const cache = new Map();
  return function towerModel(id, angle, kick, time, density, kit = []) {
    const bearing = round(angle * 128 / PI);
    const pulse = round(kick * 10);
    const pilot = id === 'flame' ? floor(time * 6) % 4 : 0;
    const key = [id, bearing, pulse, pilot, density, ...kit].join('/');
    if (cache.has(key)) return cache.get(key);
    const [body, model] = models[id];
    const p = foundry(id, 'arc', density, 0, size, { body, energy: color(lookup(id)), accents });
    pedestal(p, kit);
    p.rotate(bearing * PI / 128);
    const bore = model(p, pulse / 10, pilot);
    fit(p, bore, kit);
    const tip = p.orient(bore.at(bore.length)).map(n => n * size);
    const image = p.finish(.2 * size, tip);
    if (cache.size >= 120) cache.delete(cache.keys().next().value);
    cache.set(key, image);
    return image;
  };
}

export const towerModel = makeTowerModel(family, parts);

function pedestal({ tube, box, rotate, mark }, kit) {
  tube([0,0,-.2], [0,0,-.1], .49, 'dark', .48, 8);
  tube([0,0,-.1], [0,0,-.04], .46, 'steel', .44, 8);
  tube([0,0,-.04], [0,0,0], .43, 'trim', .42, 8);
  tube([0,0,0], [0,0,.06], .38, 'body', .32, 10);
  // Three stationary sockets face the camera even as the head traverses.
  rotate(-22 * PI / 180);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * .17;
    box([x,.4,-.1], [.16,.19,.18], 'dark');
    box([x,.41,-.02], [.125,.15,.09], kit[i] || 'steel');
    if (kit[i]) mark([x,.41,.032], '+', 'hot');
  }
}

// Distances for both the barrel and its fittings are measured along the
// recoiling axis. A raised howitzer carries the same kit as a level rifle.
export function axis(height, pitch, recoil, length, radius) {
  const at = (d, side = 0, up = 0) => [
    (d - recoil) * cos(pitch) - up * sin(pitch), side,
    height + (d - recoil) * sin(pitch) + up * cos(pitch),
  ];
  return { at, length, radius };
}

function rifle({ tube, box }, kick) {
  const bore = axis(.49, 0, kick * .12, .87, .095);
  const { at } = bore;
  tube([0,0,.04], [0,0,.37], .29, 'steel', .21);
  box(at(-.06), [.62,.39,.3], 'body');
  box(at(-.32), [.17,.42,.33], 'dark');
  box(at(-.11,0,.18), [.37,.17,.09], 'energy');
  box(at(.11,.21,-.12), [.15,.13,.32], 'silver', .22);
  tube(at(.22), at(.77), .1, 'steel', .075);
  tube(at(.7), at(.86), .11, 'trim');
  tube(at(.86), at(.87), .078, 'bore');
  return bore;
}

function machineGun({ box, tube, rod }, kick) {
  const bore = axis(.51, 0, kick * .08, .94, .215);
  const { at } = bore;
  box([0,0,.18], [.43,.51,.25], 'dark');
  tube(at(-.4), at(.22), .293, 'body');
  tube(at(-.36), at(-.28), .31, 'energy');
  tube(at(.14), at(.26), .286, 'steel');
  for (const a of [0, 2 * PI / 3, 4 * PI / 3]) {
    const y = sin(a) * .148, z = cos(a) * .148;
    rod(at(.25,y,z), at(.93,y,z), .085, 'silver');
    rod(at(.93,y,z), at(.94,y,z), .06, 'bore');
  }
  tube(at(.68), at(.78), .23, 'body');
  // Brass links curl out of the feed tray.
  for (let i = 0; i < 5; i++) {
    const a = i * .36;
    const y = .23 + .24 * sin(a), z = .24 * cos(a) - .07;
    rod(at(-.22,y,z), at(.03,y,z), .054, 'copper');
    rod(at(.03,y,z), at(.1,y,z), .05, 'amber');
  }
  return bore;
}

function sniper({ rod, tube, box }, kick) {
  const bore = axis(.76, 0, kick * .17, 1.15, .08);
  const { at } = bore;
  for (const a of [PI, PI / 3, -PI / 3]) {
    const x = cos(a), y = sin(a);
    rod([.43*x,.43*y,.02], [.045*x,.045*y,.67], .071, 'silver');
    rod([.43*x,.43*y,.02], [.35*x,.35*y,.15], .09, 'body');
  }
  box(at(-.08), [.75,.24,.22], 'body');
  box(at(-.45), [.16,.25,.32], 'dark');
  tube(at(.24), at(1.14), .078, 'steel', .062);
  tube(at(1), at(1.13), .093, 'trim');
  tube(at(1.13), at(1.15), .064, 'bore');
  box(at(-.06,0,.145), [.28,.12,.12], 'dark');
  tube(at(-.38,0,.25), at(.26,0,.25), .096, 'dark');
  tube(at(.13,0,.25), at(.32,0,.25), .115, 'body', .157);
  tube(at(.32,0,.25), at(.33,0,.25), .126, 'energy');
  tube(at(-.4,0,.25), at(-.32,0,.25), .119, 'energy');
  return bore;
}

function artillery({ tube, box }, kick) {
  const bore = axis(.56, .73, kick * .22, 1.2, .23);
  const { at } = bore;
  for (const s of sides) {
    box([-.08,s*.28,.21], [.64,.14,.34], 'body', .19);
    tube([0,s*.2,.42], [0,s*.4,.42], .24, 'dark');
    tube([0,s*.4,.42], [0,s*.425,.42], .16, 'trim');
    tube([0,s*.425,.42], [0,s*.43,.42], .094, 'body');
  }
  tube(at(-.36), at(.32), .26, 'body', .23);
  tube(at(.23), at(.36), .247, 'energy');
  tube(at(.36), at(1.04), .21, 'steel', .163);
  tube(at(.94), at(1.18), .218, 'body', .244);
  tube(at(1.13), at(1.19), .246, 'trim');
  tube(at(1.19), at(1.2), .174, 'bore');
  return bore;
}

function grenade({ tube, rod, box }, kick) {
  const bore = axis(.5, .44, kick * .105, .73, .179);
  const { at } = bore;
  box([-.035,0,.12], [.43,.42,.19], 'steel');
  tube(at(-.32), at(.22), .29, 'dark');
  // Revolver drum with six distinct chambers.
  for (let i = 0; i < 6; i++) {
    const a = (i + kick) * PI / 3;
    const y = .258 * cos(a), z = .258 * sin(a);
    rod(at(-.27,y,z), at(.2,y,z), .117, 'body');
    rod(at(.2,y,z), at(.23,y,z), .081, 'energy');
  }
  tube(at(.2), at(.72), .18, 'steel');
  tube(at(.59), at(.7), .2, 'body');
  tube(at(.72), at(.73), .139, 'bore');
  return bore;
}

function flame({ tube, rod, box }, kick, pilot) {
  const bore = axis(.52, 0, kick * .04, .84, .18);
  const { at } = bore;
  box([0,0,.24], [.45,.36,.4], 'steel');
  for (const s of sides) {
    const y = .215 * s;
    tube([-.2,y,.12], [-.2,y,.79], .173, 'body');
    tube([-.2,y,.77], [-.2,y,.87], .174, 'energy', .1);
    tube([-.2,y,.87], [-.2,y,.95], .08, 'dark');
    tube([-.2,y,.42], [-.2,y,.54], .178, 'steel');
    rod([-.2,y,.94], at(.23,0,.04), .043, 'copper');
  }
  tube(at(0), at(.58), .105, 'steel');
  tube(at(.51), at(.82), .086, 'copper', .185);
  tube(at(.78), at(.84), .196, 'dark');
  tube(at(.84), at(.86), .143, 'amber');
  tube(at(.85), at(1.06,0,.11), .104, 'energy', .066, 6);
  tube(at(1.05,0,.1), at(1.08 + pilot * .018,0,.28), .075, 'amber', .012, 6);
  return bore;
}

export function accessories({ tube, rod }, { at, length: end, radius: r }, kit) {
  if (kit.includes('ap')) {
    tube(at(end-.26), at(end-.08), r+.06, 'ceramic', r+.04);
    tube(at(end-.12), at(end-.03), r+.05, 'ap', r+.02);
  }
  for (const s of sides) {
    if (kit.includes('magnet')) {
      const y = (r+.14) * s;
      rod(at(end-.48), at(end-.48,y), .088, 'magnet');
      rod(at(end-.48,y), at(end-.21,y), .095, 'magnet');
      rod(at(end-.21,y), at(end-.15,y), .094, 'ceramic');
    }
    if (kit.includes('split')) {
      rod(at(end-.19,r*s), at(end+.04,(r+.14)*s), .065, 'split');
    }
  }
  if (kit.includes('incendiary')) {
    rod(at(end-.28,0,-r), at(end,0,-r-.08), .076, 'copper');
    tube(at(end,0,-r-.08), at(end+.095,0,-r-.04), .086, 'incendiary', .02);
  }
  if (kit.includes('explosive')) {
    for (let i = 0; i < 3; i++) {
      const x = -.33 + .15 * i;
      rod(at(x,.32,-.04), at(x,.32,.26), .077, 'copper');
      tube(at(x,.32,.26), at(x,.32,.38), .079, 'explosive', .028, 6);
    }
  }
  for (const id of ['gas', 'napalm']) {
    if (!kit.includes(id)) continue;
    const y = id === 'gas' ? .04 : .37;
    const v = z => [-.618, y, z];
    rod(v(.38), at(-.16,y*.6), .08, 'steel');
    tube(v(.18), v(.86), .142, id);
    tube(v(.31), v(.41), .147, 'dark');
    tube(v(.86), v(.94), .143, 'trim', .071);
    rod(v(.94), v(1.02), .063, id);
  }
}
