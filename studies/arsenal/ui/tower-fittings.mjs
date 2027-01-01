import { accessories } from '../../field/ui/tower-models.mjs';

const sides = [-1, 1];
const barrelParts = ['ap', 'split', 'incendiary', 'magnet', 'explosive', 'gas', 'napalm', 'wide', 'jet'];
const brackets = [[0,.534], [0,-.534], [-.578,-.262]];

export function fit(p, bore, kit) {
  if (!kit.length) return;
  // A mine layer or airfield has no muzzle to carry a collar. Fit each
  // payload to its loader instead, leaving the take-off path clear.
  if (!bore.deck) {
    accessories(p, bore, kit);
    const { at, length: end, radius: r } = bore;
    if (kit.includes('wide')) {
      for (const s of sides) {
        p.rod(at(end-.22), at(end-.22,s*r), .065, 'steel');
        p.rod(at(end-.22,s*r), at(end,s*(r+.174)), .071, 'wide');
      }
    }
    if (kit.includes('jet')) {
      p.tube(at(end-.29), at(end-.17), r+.068, 'trim', r+.036);
      p.tube(at(end-.17), at(end-.01), r+.038, 'jet', r+.009);
    }
  }
  let slot = 0;
  for (const id of kit) {
    if (!bore.deck && barrelParts.includes(id)) continue;
    const [x,y] = brackets[slot++];
    p.rod([0,0,.237], [x,y,.237], .073, 'steel');
    p.box([x,y,.267], [.278,.248,.129], 'dark');
    pod(p, id, (z,dx=0,dy=0) => [x+dx,y+dy,z]);
  }
}

// Shared loader attachments have a distinct outline at inspection zoom.
// The three fixed sockets retain each part's colour as the head traverses.
function pod({ rod, tube, box }, id, at) {
  switch (id) {
    case 'optic':
    case 'smart':
    case 'tracer': {
      const lens = id === 'optic' ? .166 : id === 'smart' ? .132 : .079;
      rod(at(.33), at(.661), .079, 'silver');
      tube(at(.66,-.166), at(.66,.119), lens*.7, 'dark', lens);
      tube(at(.66,.119), at(.66,.171), lens, id);
      tube(at(.66,.171), at(.66,.181), lens*.56, 'hot');
      if (id === 'smart') rod(at(.66,-.12), at(.91,-.12), .036, id);
      if (id === 'tracer') rod(at(.66,.161), at(.66,.32), .043, id);
      break;
    }
    case 'capacitor':
    case 'emp':
    case 'conductor':
    case 'shock': {
      rod(at(.327), at(.837), .067, 'copper');
      const rings = id === 'emp' ? 3 : id === 'shock' ? 2 : 4;
      for (let i = 0; i < rings; i++) {
        const z = .361 + i*.42/rings;
        tube(at(z), at(z+.074), .153, id, .13);
      }
      tube(at(.789), at(.874), .113, 'ceramic', .071);
      if (id === 'conductor') rod(at(.853), at(1.019), .042, id);
      break;
    }
    case 'burst':
      // A box magazine with three feed windows. Explosive rounds have
      // the same brass colour, so keep their exposed shells distinct.
      box(at(.551), [.364,.192,.452], 'dark');
      for (const dx of [-.118,0,.118]) {
        box(at(.63,dx), [.069,.205,.354], id);
      }
      box(at(.4), [.383,.217,.076], 'trim');
      break;
    case 'tandem':
    case 'ap':
    case 'split':
    case 'incendiary':
    case 'explosive': {
      const paired = id === 'tandem' || id === 'split';
      for (const n of paired ? [-1,1] : [-1,0,1]) {
        const x = n*.13;
        const h = paired ? .762 : .667 - n*.065;
        const r = paired ? .106 : .067;
        rod(at(.339,x), at(h,x), r, 'copper');
        tube(at(h-.062,x), at(h+.111,x), r, id, .016, 6);
      }
      break;
    }
    case 'airburst':
    case 'ghost':
    case 'ricochet':
    case 'magnet': {
      rod(at(.326), at(.54), .073, 'silver');
      for (const s of sides) {
        const dx = id === 'ghost' ? 0 : s*.116;
        rod(at(.52), at(.54,dx), .073, id);
        const x = id === 'ricochet' ? dx*1.65 : dx;
        const y = id === 'ghost' ? s*.115 : 0;
        rod(at(.54,dx), at(.808,x,y), .071, id);
        tube(at(.808,x,y), at(.885,x,y), .071, 'ceramic');
      }
      if (id === 'airburst') tube(at(.876), at(.939), .09, id, .202);
      break;
    }
    case 'gas':
    case 'napalm':
    case 'corrosive':
    case 'plasma':
    case 'residue':
      tube(at(.328), at(.696), .125, id);
      tube(at(.43), at(.506), .13, 'steel');
      tube(at(.696), at(.826), .125, id, id === 'corrosive' ? .041 : .097);
      rod(at(.816), at(.922), .056, id === 'plasma' ? 'hot' : 'trim');
      break;
  }
}
