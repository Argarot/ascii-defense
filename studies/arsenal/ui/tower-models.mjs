// Field mounts keep their authored silhouettes and recoil. New mounts use
// the same scale, traverse, three sockets and depth-tested Arc metalwork.
import { foundry } from '../../../packages/view/src/crossing/arc/works/metal.js';
import { axis, makeTowerModel, size } from '../../field/ui/tower-models.mjs';
import { family, parts } from '../catalog.mjs';
import { fit } from './tower-fittings.mjs';

const sides = [-1, 1];
const heads = {
  mine: [0xad5a2b, mine],
  acid: [0x669a30, acid],
  foam: [0x3288aa, foam],
  harpoon: [0xa45f35, harpoon],
  microwave: [0xbf5e38, microwave],
  fence: [0x7e51ae, fence],
  shotgun: [0xae3f34, shotgun],
  rail: [0x2266ac, rail],
  bomber: [0x5866ad, bomber],
  swarm: [0x219787, swarm],
};
export const towerModel = makeTowerModel(family, parts, heads, fit);

function shotgun({ box, tube }, kick) {
  const bore = axis(.49, 0, .17 * kick, .76, .25);
  const { at } = bore;
  box([0,0,.19], [.38,.51,.29], 'steel');
  box(at(-.17), [.49,.58,.39], 'body');
  box(at(-.41), [.11,.54,.32], 'dark');
  // Break-action hinge, twin bores and the raised bead sight between them.
  tube(at(.01,-.33,-.14), at(.01,.33,-.14), .108, 'copper');
  for (const s of sides) {
    const y = s*.145;
    tube(at(.02,y), at(.71,y), .147, 'steel');
    tube(at(.42,y), at(.54,y), .157, 'body');
    tube(at(.66,y), at(.75,y), .152, 'trim');
    tube(at(.75,y), at(.76,y), .113, 'bore');
    box(at(-.2,y,.211), [.28,.093,.046], 'energy');
  }
  box(at(.59,0,.11), [.13,.065,.11], 'amber');
  return bore;
}

function mine({ box, tube, rod }, kick) {
  const bore = axis(.25, .16, 0, .73, .22);
  box([-.1,0,.18], [.58,.58,.24], 'steel');
  for (const s of sides) {
    box(bore.at(.42,s*.22), [.69,.09,.13], 'trim', .16);
    box(bore.at(.55,s*.22,.08), [.35,.084,.047], 'body', .16);
    rod([-.38,s*.18,.18], [-.38,s*.18,.8], .061, 'dark');
  }
  // Stack of pressure plates feeds the bottom round out onto the rails.
  const plate = (x,z) => {
    const at = h => [x,0,z+h];
    tube(at(0), at(.12), .29, 'body', .31);
    tube(at(.09), at(.15), .31, 'dark', .25);
    tube(at(.15), at(.2), .18, 'energy', .165);
    for (const s of sides) rod([x,.23*s,z+.14], [x,.23*s,z+.217], .043, 'copper');
  };
  plate(-.1,.42);
  plate(-.1,.641);
  if (kick < 1) plate(.23 + kick*.41,.27 + kick*.075);
  return { ...bore, deck: true };
}

function acid({ rod, tube }, kick) {
  const bore = axis(.47, .06, .055 * kick, .8, .104);
  const { at } = bore;
  const flask = z => [-.12,0,z];
  tube(flask(.04), flask(.2), .34, 'steel', .38);
  tube(flask(.2), flask(.49), .38, 'body', .305);
  tube(flask(.49), flask(.66), .307, 'energy', .235);
  tube(flask(.66), flask(.89), .241, 'ceramic', .106);
  tube(flask(.88), flask(1.06), .111, 'body');
  tube(flask(1.01), flask(1.09), .141, 'dark');
  rod(flask(1.09), [.26,0,1.09], .055, 'copper');
  rod([.26,0,1.09], at(.39), .055, 'copper');
  tube(at(.14), at(.46), .134, 'steel', .11);
  tube(at(.38), at(.72), .084, 'trim');
  tube(at(.65), at(.8), .085, 'body', .115);
  tube(at(.79), at(.8), .089, 'energy');
  return bore;
}

function foam({ box, tube, rod }, kick) {
  const bore = axis(.48, 0, .064 * kick, .79, .22);
  const { at } = bore;
  box([-.05,0,.17], [.48,.51,.24], 'steel');
  tube(at(-.55), at(-.32), .14, 'body', .332);
  tube(at(-.32), at(.21), .332, 'ceramic');
  tube(at(.21), at(.36), .332, 'body', .13);
  for (const x of [-.26,.14]) tube(at(x), at(x+.07), .343, 'body');
  rod(at(0,0,.285), at(0,0,.42), .054, 'copper');
  tube(at(0,.04,.47), at(0,.136,.47), .13, 'dark');
  tube(at(0,.136,.47), at(0,.148,.47), .097, 'energy');
  rod(at(0,.15,.47), at(.065,.15,.54), .022, 'body');
  tube(at(.34), at(.61), .107, 'steel');
  for (const s of sides) box(at(.65,s*.106), [.31,.163,.15], 'body', 0, s*.39);
  box(at(.778), [.071,.48,.163], 'trim');
  box(at(.817), [.016,.426,.077], 'energy');
  return bore;
}

function harpoon({ box, tube, rod }, kick) {
  const bore = axis(.74, .034, .13 * kick, 1.02, .108);
  const { at } = bore;
  // The brass cable runs over a horizontal drum beneath the sliding bolt.
  tube([0,-.37,.31], [0,.37,.31], .219, 'copper');
  for (let i = -2; i <= 2; i++) {
    const y = .09 * i;
    tube([0,y,.31], [0,y+.045,.31], .233, 'silver');
  }
  for (const s of sides) {
    const y = .292 * s;
    tube([0,y,.31], [0,y+.083*s,.31], .26, 'body');
    tube([0,y,.31], [0,y+.102*s,.31], .128, 'trim');
    rod([0,y,.31], at(.12,0,-.12), .089, 'steel');
  }
  box(at(.025,0,-.132), [.98,.18,.162], 'body', .034);
  rod(at(-.53), at(.78), .071, 'silver');
  tube(at(.635), at(1.02), .146, 'energy', .009, 4);
  for (const s of sides) {
    tube(at(.86), at(.57,s*.245), .084, 'ceramic', .018, 4);
    box(at(-.45,s*.09), [.154,.102,.2], 'body', .22, -.42*s);
  }
  return bore;
}

function microwave({ tube, rod }, kick) {
  const bore = axis(.64, .36, 0, .67, .114);
  const { at } = bore;
  tube([0,0,.04], [0,0,.57], .25, 'steel', .137);
  tube(at(-.39), at(.03), .162, 'body', .311);
  // A flared reflector, bright rim and the tripod holding the feed.
  tube(at(-.106), at(.062), .327, 'body', .478, 16);
  tube(at(.062), at(.125), .483, 'trim', .503, 16);
  tube(at(.125), at(.13), .451, 'energy', .447, 16);
  tube(at(.13), at(.14), .388, 'body', .38, 16);
  tube(at(.14), at(.147), .264, 'steel');
  for (const s of sides) rod(at(.123,s*.389,-.12), at(.53), .038, 'ceramic');
  rod(at(.123,0,.397), at(.53), .038, 'ceramic');
  tube(at(.46), at(.62), .078, 'dark', .124);
  tube(at(.62), at(.67), .124, kick ? 'hot' : 'energy', .077);
  return { ...bore, deck: true };
}

function fence({ box, tube, rod }, kick) {
  const bore = axis(1.02, 0, 0, .07, .08);
  // Stagger the two posts so neither hides the other at rest.
  box([0,0,.189], [.381,.767,.263], 'body', 0, .647);
  for (const s of sides) {
    const post = z => [-s*.173,s*.229,z];
    tube(post(.29), post(1.02), .093, 'copper');
    for (let i = 0; i < 4; i++) {
      const z = .3 + i*.149;
      tube(post(z), post(z+.074), .149, i%2 ? 'body' : 'ceramic', .101);
    }
    tube(post(.91), post(1.03), .089, 'body', .16);
    tube(post(1.03), post(1.15), .16, kick ? 'hot' : 'energy', .079);
    rod(post(1.03), bore.at(.045,0,.082*s), .031, kick ? 'hot' : 'energy');
  }
  rod(bore.at(.045,0,.082), bore.at(.045,0,-.082), .031, kick ? 'hot' : 'energy');
  return { ...bore, deck: true };
}

function rail({ box, tube, rod }, kick) {
  const bore = axis(.632, 0, .203 * kick, 1.1, .186);
  const { at } = bore;
  tube([0,0,.05], [0,0,.45], .33, 'steel', .226);
  box(at(-.166), [.573,.55,.434], 'body');
  for (const s of sides) {
    const y = .134 * s;
    // Exposed coils feed two flat conductors. Leave the channel open.
    rod(at(-.368,2*y), at(.16,2*y), .126, 'copper');
    for (const x of [-.34,-.194,-.048,.09]) rod(at(x,2*y), at(x+.059,2*y), .135, 'trim');
    box(at(.561,y), [1.046,.123,.226], 'steel');
    box(at(.582,y,.116), [.988,.104,.06], kick ? 'hot' : 'energy');
    box(at(.569,y*1.54), [.677,.049,.129], 'body');
    box(at(1.027,y), [.161,.166,.217], 'trim');
  }
  return bore;
}

// Use the parked airframes in flight too. The origin is their centre of
// mass rather than the head of a barrel. Show the empty deck at launch.
function jet({ tube, panel, box }, { at }) {
  for (const s of sides) {
    panel([at(.42), at(-.413,s*.756), at(-.54,s*.75), at(-.32)], 'body');
    panel([at(.413,0,.008), at(-.418,s*.751,.008), at(-.414,s*.52,.008), at(.093,0,.008)], 'trim');
    panel([at(-.242,s*.12), at(-.54,s*.12,.326), at(-.61,s*.12,.326), at(-.54,s*.12)], 'body');
    tube(at(-.507,s*.179), at(-.036,s*.179), .092, 'steel', .102);
    tube(at(-.517,s*.179), at(-.47,s*.179), .071, 'amber');
    box(at(-.425,s*.642,.029), [.118,.119,.046], 'energy');
  }
  tube(at(-.493), at(.316), .089, 'ceramic', .123);
  tube(at(.316), at(.708), .123, 'ceramic', .016);
  tube(at(.067,0,.088), at(.378,0,.105), .087, 'body', .037);
}

function quad({ rod, box, tube }, { at }) {
  box(at(0), [.393,.243,.168], 'body');
  box(at(.173), [.096,.173,.089], 'energy');
  for (const x of [-.188,.188]) for (const y of [-.21,.21]) {
    rod(at(0), at(x,y), .054, 'trim');
    rod(at(x,y), at(x,y,.113), .056, 'body');
    tube(at(x,y,.097), at(x,y,.124), .161, 'dark');
    tube(at(x,y,.124), at(x,y,.14), .108, 'trim');
    tube(at(x,y,.14), at(x,y,.171), .064, 'energy');
  }
}

function bomber(p, kick) {
  const bore = axis(.584, .163, 0, .02, .05);
  p.box([0,0,.184], [.681,.623,.302], 'steel');
  p.box([0,0,.326], [1.115,.749,.14], 'body', .163);
  for (const s of sides) {
    p.box(bore.at(0,s*.274,-.172), [1.117,.062,.07], 'energy', .163);
    p.box(bore.at(0,s*.071,-.135), [1.113,.065,.137], 'steel', .163);
  }
  if (!kick) jet(p,bore);
  return { ...bore, deck: true };
}

function swarm(p, kick) {
  const bore = axis(.794, 0, 0, .02, .05);
  p.box([0,0,.287], [.692,.719,.461], 'body');
  p.box([.33,0,.277], [.08,.563,.319], 'dark');
  for (const z of [.211,.282,.356]) p.box([.37,0,z], [.051,.451,.04], 'steel');
  for (const s of sides) {
    p.box([0,s*.358,.343], [.546,.043,.134], 'dark');
    for (const x of [-.191,0,.191]) p.box([x,s*.373,.35], [.15,.028,.081], 'energy');
  }
  p.box([0,0,.537], [.793,.796,.117], 'trim');
  p.tube([0,0,.588], [0,0,.619], .374, 'steel');
  for (const s of sides) p.box([0,s*.116,.627], [.356,.071,.017], 'energy');
  p.box([0,0,.627], [.07,.232,.021], 'energy');
  if (!kick) quad(p,bore);
  return { ...bore, deck: true };
}

const airframes = new Map();
export function aircraftModel(id, angle, density) {
  const bearing = Math.round(angle * 32 / Math.PI);
  const key = [id,bearing,density].join('/');
  if (airframes.has(key)) return airframes.get(key);
  const energy = Number.parseInt(family(id).color.slice(1), 16);
  const p = foundry(id, 'arc', density, bearing * Math.PI / 32, size, { body: heads[id][0], energy });
  const draw = id === 'swarm' ? quad : jet;
  draw(p, axis(0, 0, 0, 0, 0));
  const frame = p.finish();
  if (airframes.size >= 40) airframes.delete(airframes.keys().next().value);
  airframes.set(key,frame);
  return frame;
}
