import { grove } from '../terrain/flora';

const { floor, min, round } = Math;
const bark = 0x593e34,
  grain = 0x885237,
  heart = 0xc28d56;

// Small sprays at the ends of boughs and a wider fan at the crown.
// Open tips let needles, twigs and the branches behind show through.
const spray = ['  ^~ ^', ' /ox~ox^', '(xv~ovo,)', ' vo,~vvx)', ' v,ovv,', '  , v ,'];
const fan = [
  '    ^ ~^',
  '  ^xo~xvo^',
  ' /o~xv,~oo~^',
  '(xvov~ox,vov',
  ' vo,xovv~v,x)',
  ' (v,vov,ovv)',
  '  v,ovo,vv',
  '   , v  v ,',
];
const flip = { '(': ')', ')': '(', '/': '\\' };
function leaves(w, i, j, c, s, wide = false) {
  const rows = wide ? fan : spray;
  const r = wide ? 6 : 4;
  const dir = s > 0.45 ? 1 : -1;
  for (const [y, row] of rows.entries()) {
    for (let k = 0; k < row.length; k++) {
      const ch = row[k];
      if (ch === ' ') continue;
      const x = dir * (k - r);
      const open = !y || y === rows.length - 1 || ch === ')' || ch === '(' || ch === '^';
      const bright = x < 0 || (x < 2 && ch === 'o');
      const band = floor(((y - 1) * 2) / 3) + (bright ? 0 : 1) + (ch === ',' ? 1 : 0);
      const light = band <= 0 ? 4 : 4 - min(3, band);
      const mark = dir === 1 ? ch : (flip[ch] ?? ch);
      const glint = bright && (ch === 'x' || (ch === 'o' && y === 3));
      w.put(i + x, j + y, mark, c[glint ? 4 : light], open ? undefined : c[light - 1]);
    }
  }
}

function ivy(w, i, j, c, side, length) {
  for (let n = 0; n < length; n++) {
    w.put(i, j + n, n % 3 === 2 ? 'v' : '|', c[3], c[1]);
    w.put(i + (n % 2 ? side : -side), j + n, n % 2 ? 'v' : ',', c[n % 2 ? 3 : 2]);
  }
  w.put(i, j + length, 'v', c[4]);
}

function crown(w, { i, j, h, s }, c, hanging) {
  const dir = s < 0.5 ? -1 : 1;
  const d = w.density;
  const fork = j - d * floor(h * 0.37);
  const top = j - d * h;
  const far = i - 3 * d * dir;
  const near = i + (hanging ? 4 : 2) * d * dir;
  const lower = top + (s > 0.75 ? 3 : 5);
  // Light catches the upper edge of the fork and the flared roots.
  for (let row = fork; row <= j; row++) {
    w.put(i - 1, row, row === j ? '/' : '|', heart, grain);
    w.put(i, row, row === fork + 2 ? 'o' : '|', row === fork + 2 ? heart : grain, bark);
    w.put(i + 1, row, row === j ? '\\' : '|', bark, c[0]);
  }
  for (const side of [-1, 1]) {
    const limb = side < 0 ? '\\' : '/';
    w.put(i + 2 * side, j, side < 0 ? '/' : '\\', side < 0 ? heart : grain, bark);
    w.put(i + 3 * side, j, '_', side < 0 ? grain : bark);
    const reach = min(3 * d + 1, fork - (side === dir ? top + 5 : lower + 2));
    for (let k = 1; k <= reach; k++) {
      const row = fork - k;
      w.put(i + k * side, row, limb, heart, bark);
      w.put(i + (k + 1) * side, row, limb, grain, k < 3 ? bark : undefined);
      if (k === 3) {
        w.put(i + k * side, row - 1, '|', grain, bark);
        w.put(i + k * side, row - 2, limb, grain);
      }
    }
  }
  if (hanging) {
    for (let row = fork - 3; row > top + 5; row--) w.put(i + 2 * dir, row, '|', grain, bark);
    ivy(w, far - 2 * dir, lower + 3, c, dir, min(j - lower - 3, 3 + floor(3 * s)));
    ivy(w, near + 3 * dir, top + 7, c, -dir, min(j - top - 7, 6 - floor(3 * s)));
    ivy(w, near - dir, top + 7, c, dir, 3);
  }
  if (d === 3) {
    // Two extra layers of leaves expose the fork and tuck a few bright
    // berries below the ridge of the crown. Keep the same tree height.
    leaves(w, i - dir * 4, top + 3, c, s, true);
    leaves(w, i, top + 9, c, 1 - s, true);
    w.put(i - 2, j - 2, '/', grain, bark);
    w.put(i - 3, j - 1, '/', heart, grain);
    w.put(i + 2, j - 1, '\\', grain, bark);
    if (s > 0.49) {
      w.put(i - 1, top + 14, 'o', 0xf5c875, c[1]);
      w.put(i + 1, top + 13, '*', 0xffde88, c[2]);
    }
  }
  leaves(w, far, lower, c, s, d === 3);
  leaves(w, near, top + 2, c, 1 - s, h >= 8);
  if (!hanging) leaves(w, i + 2 * dir, top + 5, c, 1 - s);
  leaves(w, i + (hanging ? 2 * dir : 0), top, c, s, true);
}

function fir(w, { i, j, h, s }, c) {
  const tip = j - w.density * h;
  for (let y = j; y > j - 4; y--) {
    w.put(i, y, '|', y > j - 3 ? heart : grain, bark);
    w.put(i + 1, y, '|', bark, c[0]);
  }
  // Build overlapping fans of needles from the foot upwards. Shorter
  // shadowed rows underneath leave a gap between the tips of each tier.
  for (let y = j - 4; y >= tip + 4; y -= 4) {
    const r = round((y - tip) * 0.28) + 2;
    for (const side of [-1, 1]) {
      const end = side > 0 && y === j - 4 && s > 0.6 ? Math.max(2, r - 2) : r;
      const slant = side < 0 ? '/' : '\\';
      for (let k = 1; k <= end; k++) {
        const x = i + side * k;
        const row = y - round(3 * (1 - k / end));
        const sun = side < 0;
        w.put(x, row, k % 3 ? slant : '~', c[sun ? 4 : 3], k === end ? undefined : c[sun ? 3 : 1]);
        w.put(x, row + 1, k % 2 ? 'v' : slant, c[sun ? 3 : 2], k === end ? undefined : c[sun ? 2 : 0]);
        if (k < end) w.put(x, row + 2, k % 3 ? ',' : 'v', c[sun ? 2 : 1], k < end - 1 ? c[0] : undefined);
      }
    }
    for (let n = 0; n < 4; n++) w.put(i, y - n, n % 2 ? 'v' : '|', c[3], c[1]);
  }
  w.put(i, tip, '^', c[4]);
  for (let k = 1; k <= (h % 2 ? 3 : 1); k++) {
    w.put(i, tip + k, 'v', c[3], c[1]);
    w.put(i - k, tip + k, '/', c[4]);
    w.put(i + k, tip + k, '\\', c[3]);
    if (h % 2) {
      w.put(i - k, tip + k + 1, 'v', c[3], k === 3 ? undefined : c[2]);
      w.put(i + k, tip + k + 1, 'v', c[2], k === 3 ? undefined : c[0]);
    }
  }
}

function tree(w, tile, c, style) {
  const { i, j, h, pine, s } = tile;
  if (h <= 1) {
    w.put(i, j, '|', grain, bark);
    w.put(i + 1, j, '\\', bark, c[0]);
    w.put(i, j - 1, 'o', heart, bark);
    w.put(i + 1, j - 1, '/', c[3]);
    w.put(i + 2, j - 2, 'v', c[4]);
  } else if (pine && h >= 4) fir(w, tile, c);
  else if (h >= 6) crown(w, tile, c, style === 'ruins');
  else {
    leaves(w, i, j - 2 * w.density, c, s, w.density === 3);
    if (style === 'meadow') {
      w.put(i - 4, j, 'v', c[4]);
      w.put(i - 4, j - 2, 'x', 0xf1cf86);
      w.put(i, j - 3, '*', 0xffecb0, c[3]);
      w.put(i + 2, j - 2, 'o', 0xf1cf86);
    }
  }
}

export function canopy(land, p, style) {
  grove(land, p, style, tree);
}
