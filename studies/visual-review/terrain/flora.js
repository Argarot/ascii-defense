import { mix } from '../../../packages/view/src/crossing/glyphs';
import { depth } from '../../../packages/view/src/crossing/projection';

const { floor, sin, cos, min, max, round } = Math;
const bark = 0x593e34,
  heart = 0xc28d56,
  dark = 0x142e34;

// Light falls across several trees together. Inside each, keep the undersides
// blue even in the sun so the little pools of light read from a distance.
function foliage(style, t) {
  const alpine = style === 'terrace';
  const leaf = alpine
    ? mix(0x226268, 0x418e76, t)
    : style === 'ruins'
      ? mix(0x316951, 0x99a149, t)
      : mix(0x347953, 0x91b751, t);
  return [
    dark,
    mix(dark, leaf, 0.32),
    mix(dark, leaf, 0.62),
    leaf,
    mix(leaf, alpine ? 0xade3c6 : 0xe1ed8b, 0.48),
  ];
}

// Each clump has an overhanging lip, a shaded skirt and a few loose ends.
// Leave the outer glyphs transparent to retain the fork or bough behind.
function leaves(w, i, j, r, c, s, hanging) {
  const loose = s > 0.45 ? 1 : -1;
  if (hanging) {
    const x = i + loose * (r - 1);
    w.put(x, j + 2, '|', c[3], c[1]);
    w.put(x, j + 3, 'v', c[4]);
    w.put(x - loose, j + 2, ',', c[4]);
  }
  for (let x = -r; x <= r; x++) {
    const l = x + r;
    if (x !== -r && x !== r) {
      const rim = Math.abs(x) === r - 1;
      w.put(i + x, j + 1, x === loose ? ',' : 'v', c[x < 0 ? 2 : 1], rim && !hanging ? undefined : c[0]);
      if (!rim || x * loose < 0) w.put(i + x, j - 1, l % 2 ? '~' : '^', c[4], rim ? undefined : c[3]);
    }
    if (x === -r) w.put(i + x, j, '(', c[4]);
    else if (x === r) w.put(i + x, j, ')', c[2]);
    else {
      const sun = x <= 0;
      w.put(i + x, j, 'ovx~'[floor(s * 11 + l) % 4], c[sun ? 3 : 2], c[sun ? 2 : 1]);
    }
  }
  w.put(i - r + 1, j, s < 0.23 ? 'o' : '/', c[4], c[3]);
  w.put(i - r + 2, j, s < 0.5 ? 'x' : 'o', c[4], c[2]);
  if (r === 3 && !hanging) w.put(i + loose, j - 2, '^', c[4]);
}

function crown(w, i, j, h, c, s, hanging) {
  const dir = s < 0.5 ? -1 : 1;
  const bend = dir * (hanging ? 2 : 1);
  const joint = j - floor(h * 0.37);
  const top = j - h + 2;
  for (let row = j; row >= joint; row--) {
    w.put(i, row, '|', heart, bark);
    w.put(i + 1, row, '|', bark, dark);
  }
  w.put(i - 1, j, '/', heart);
  w.put(i + 2, j, '\\', bark);
  for (const side of [-1, 1])
    for (let k = 1; k <= min(3, joint - top - 1); k++)
      w.put(i + side * k, joint - k, side < 0 ? '\\' : '/', heart, bark);
  leaves(w, i - 3 * dir, top + (s > 0.75 ? 1 : 2), 2, c, s, hanging);
  leaves(w, i + 2 * bend, top + 1, h >= 8 ? 3 : 2, c, 1 - s, hanging);
  if (!hanging) leaves(w, i + dir, top + 2, 2, c, 1 - s, false);
  else w.put(i, joint - 1, dir < 0 ? '/' : '\\', heart, bark);
  leaves(w, i + bend - dir, top, 3, c, s, false);
}

function fir(w, i, j, h, c, s) {
  w.put(i, j, '|', heart, bark);
  w.put(i, j - 1, '|', bark, dark);
  // Alternate long and short tiers. Open needles reveal the next tree.
  for (let n = 2; n < h; n++) {
    const r = min(h - n, round((h - n) * 0.28) + (n % 2 ? 0 : 1));
    const end = n === 2 && s > 0.6 ? r - 1 : r;
    for (let x = -r; x <= end; x++) {
      if (!x) w.put(i, j - n, n % 3 ? 'v' : '|', c[3], c[1]);
      else {
        const open = x === -r || x === end;
        w.put(i + x, j - n, x < 0 ? '/' : '\\', c[x < 0 ? 4 : 2], open ? undefined : c[x < 0 ? 2 : 0]);
      }
    }
  }
  w.put(i, j - h, '^', c[4]);
}

export function grove(land, p, style, drawTree) {
  const { world: w, sites, map, density = 1 } = land;
  const { salt, z } = p;
  const alpine = style === 'terrace',
    hanging = style === 'ruins';
  const trees = [];
  const connected = [1, -1, -map.width, map.width].some((d) => {
    const q = sites[p.id + d];
    return q?.terrain === 'forest' && Math.abs(q.x - p.x) <= 1;
  });
  const open = !connected || salt < 0.31;
  const phase = salt * 43;
  const count = open ? 2 : 3;
  for (let k = 0; k < count; k++) {
    const s = (salt + k * 0.417) % 1;
    const a = phase + (k * Math.PI * 2) / count;
    const r = k ? 0.33 : open ? 0.08 : 0.19;
    const x = p.x + r * cos(a),
      y = p.y + r * sin(a);
    const [i, j] = w.screen([x, y, z]).map(floor);
    const pine = alpine || (!hanging && s < 0.22);
    let h = k ? 3 + floor(4 * s) : 8 + floor(3 * s);
    if (k && (open || !pine)) h = s < 0.18 ? 1 : 2;
    // Grow scrub beneath the road silhouette instead of shearing off tall crowns.
    for (let up = 1; up <= h; up++) {
      const id = w.ground[(j - up * density) * w.cols + i];
      if (sites[id]?.road || sites[id]?.terrain === 'core') h = max(1, up - 1);
    }
    // Retain the ground's own marks and contours beneath the shadow.
    const radius = (h > 4 ? 5 : 3) * density;
    for (let v = -density; v <= density; v++)
      for (let u = -radius; u <= radius; u++) {
        const shade = 0.82 - (u / radius) ** 2 - 0.44 * (v / density) ** 2;
        if (shade > 0) w.tint(i + density + u, j + v, dark, shade);
      }
    trees.push({ i, j, h, s, pine, d: depth(x, y) });
  }
  for (const tree of trees.sort((a, b) => a.d - b.d)) {
    const { i, j, h, s, pine } = tree;
    const c = foliage(style, p.light * 0.57 + s * 0.43);
    if (drawTree) drawTree(w, tree, c, style);
    else if (h <= 1) {
      w.put(i, j, '|', bark, dark);
      w.put(i, j - 1, 'o', heart, bark);
      w.put(i + 1, j, '/', c[4]);
    } else if (pine && h >= 4) fir(w, i, j, h, c, s);
    else if (h >= 6) crown(w, i, j, h, c, s, hanging);
    else {
      leaves(w, i, j - 1, 2, c, s, false);
      if (style === 'meadow') {
        w.put(i - 2, j, 'v', c[4]);
        w.put(i - 2, j - 1, 'x', 0xf1cf86);
        w.put(i, j - 2, 'o', 0xffecb0, c[3]);
      }
    }
  }
}
