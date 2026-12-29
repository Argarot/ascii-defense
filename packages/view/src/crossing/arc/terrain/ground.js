import { GH, mix } from '../../glyphs';
import { depth, rise, World } from '../../projection';
import { grove } from './flora';
import { dress } from './props';
import { finish } from './surfaces';

const { floor, sin, cos, min, max, abs } = Math;
const lift = rise / GH;
const clamp = (v) => min(1, max(0, v));
const smooth = (f) => f * f * (3 - 2 * f);
const isTrack = (p) => p.road || p.terrain === 'core';

function elevate(site, style) {
  if (isTrack(site)) return 0;
  if (site.terrain === 'water') return -0.04;
  const { x, y, light, terrain } = site;
  const h = clamp(
    0.24 +
      light * 0.45 +
      sin(x * 0.87 - y * 0.39) * 0.23 +
      cos(x * 0.42 + y * 1.06) * 0.19 +
      (terrain === 'mountain' ? 0.28 : 0),
  );
  const peak = terrain === 'mountain',
    wood = terrain === 'forest';
  if (style === 'terrace') return 0.315 * (peak ? 3 : Math.round(h * 2.45 + (wood ? 0.28 : 0)));
  if (peak) return style === 'meadow' ? 0.58 : 0.68;
  return style === 'meadow'
    ? 0.05 + 0.25 * h + (wood ? 0.18 : 0)
    : 0.16 + 0.2 * Math.round(1.6 * h) + (wood ? 0.14 : 0);
}

// A rise towards the viewer can swallow the road behind it. Keep
// approach slopes gentle and reserve the steep drops for the lit faces.
function relief(base, style) {
  const sites = base.sites.map((p) => ({ ...p, z: elevate(p, style) }));
  const width = base.map.width;
  for (const p of sites) {
    if (p.terrain === 'void') continue;
    for (const id of [p.id - width - 1, p.id - width, p.id - width + 1, p.id - 1]) {
      const q = sites[id];
      if (!q || q.terrain === 'void' || abs(p.x - q.x) > 1) continue;
      const step = p.y === q.y ? 0.32 : q.x > p.x ? 0.4 : 0.2;
      p.z = min(p.z, q.z + (isTrack(q) ? 0.16 : step));
    }
  }
  return sites;
}

// Each scan samples four neighbours. Warping the material boundaries
// never changes the logical address under a tower or the route centreline.
function field(land, style) {
  const { map, sites } = land;
  const lookup = (x, y) =>
    x < 0 || y < 0 || x >= map.width || y >= map.height ? undefined : sites[y * map.width + x];
  return (x, y) => {
    if (x < -0.5 || y < -0.5 || x >= map.width + 0.5 || y >= map.height + 0.5) return;
    const X = floor(x - 0.5),
      Y = floor(y - 0.5),
      a = x - X - 0.5,
      b = y - Y - 0.5;
    if (land.density) {
      const present = (x, y) => {
        const q = lookup(x, y);
        return q && q.terrain !== 'void';
      };
      if (!present(X, Y) && !present(X + 1, Y) && !present(X, Y + 1) && !present(X + 1, Y + 1)) return;
    }
    const u = clamp(a + 0.15 * sin(3 * y + x) + 0.08 * cos(7 * x - 6 * y) + 0.036 * sin(y * 21)),
      v = clamp(b + 0.13 * cos(4 * x - y) + 0.07 * sin(7 * y + 8 * x) + 0.043 * sin(x * 20));
    const l = smooth(a),
      m = smooth(b);
    let p = lookup(floor(x), floor(y)),
      top = 0,
      drop = 0,
      mass = 0,
      weight = 0,
      rock = 0,
      tree = 0,
      water = 0,
      bare = 0,
      light = 0,
      closest = 0;
    for (let k = 0; k < 4; k++) {
      const right = k & 1,
        up = k >> 1,
        q = lookup(X + right, Y + up);
      if (!q || q.terrain === 'void') continue;
      const f = (right ? u : 1 - u) * (up ? v : 1 - v),
        g = (right ? l : 1 - l) * (up ? m : 1 - m);
      if (f > closest && (!p || p.terrain === 'void' || floor(x) !== floor(p.x) || floor(y) !== floor(p.y))) {
        closest = f;
        p = q;
      }
      mass += f;
      weight += g;
      light += f * q.light;
      top += g * q.z;
      drop += (right ? l : 1 - l) * (up ? -1 : 1) * q.z;
      if (q.terrain === 'water') water += f;
      if (q.terrain === 'rough') bare += f;
      if (q.terrain === 'mountain') rock += f;
      if (q.terrain === 'forest') tree += f;
    }
    if (!p || mass < 0.43 || !weight) return;
    let z = top / weight;
    // Expose vertical faces above valleys while keeping ascent slopes.
    const cliff = clamp((drop - 0.13) * 6) * smooth(clamp(1 - abs(b - 0.5) * 2));
    const level = style === 'terrace' ? 0.315 : 0.22;
    if (!land.density && (style !== 'meadow' || rock + tree > 0.25))
      z += (level * Math.round(z / level) - z) * cliff;
    const dx = x - p.x,
      dy = y - p.y,
      ports = map.ports[p.id];
    const horizontal = ports & (dx > 0 ? 2 : 8),
      vertical = ports & (dy > 0 ? 4 : 1);
    let distance = isTrack(p)
      ? Math.sqrt(
          (horizontal ? 0 : dx * dx) +
            (vertical ? 0 : dy * dy) +
            (horizontal && vertical ? min(dx * dx, dy * dy) : 0),
        )
      : 10;
    if ([3, 6, 9, 12].includes(ports)) {
      const r = 0.32;
      const ax = ports & 2 ? dx : -dx,
        ay = ports & 4 ? dy : -dy;
      if (ax < r && ay < r) distance = abs(Math.hypot(r - ax, r - ay) - r);
    }
    if (distance < 0.6) z *= smooth(clamp((distance - 0.39) / 0.21));
    if (water / mass > 0.52) z = -0.04;
    return {
      x,
      y,
      p,
      z,
      light: light / mass,
      mass,
      rock,
      tree,
      water: water / mass,
      bare: bare / mass,
      distance,
      along: ports === 10 || (ports !== 5 && abs(dy) < abs(dx)) ? x : y,
    };
  };
}

// Follow a column from the back of the island to the front. A raised
// contour hides its own back slope. Its front drop exposes a rock face.
export function surface(land, style, paint = finish, shape) {
  const d = land.density ?? 1;
  const { world: w } = land;
  const [ox, oy] = w.screen([0, 0, 0]),
    [ax, ay] = w.screen([1, 0, 0]),
    [bx, by] = w.screen([0, 1, 0]);
  const det = (ax - ox) * (by - oy) - (bx - ox) * (ay - oy);
  const at = field(land, style);
  // A lighting derivative only needs three columns either side. Keep a
  // seven-column window instead of retaining a terrain sample object for
  // every glyph of a close-up map until the end of the pass.
  const columns = Array.from({ length: 7 }, () => new Array(w.rows));
  const step = d === 1 ? 0.2 : d === 2 ? 1 / 3 : 0.5;
  function scan(i, column) {
    column.fill(undefined);
    let back;
    for (let row = oy - 4 * d; row < w.rows - oy + 5 * d; row += step) {
      const x = ((i + 0.5 - ox) * (by - oy) - (row - oy) * (bx - ox)) / det;
      const y = ((row - oy) * (ax - ox) - (i + 0.5 - ox) * (ay - oy)) / det;
      const s = at(x, y);
      if (!s && !back) continue;
      if (shape && s) shape(s);
      const j = floor(row - (s ? s.z : -0.88) * lift * d);
      if (back) {
        const start = back.j + 1;
        for (let r = start; r < j; r++)
          column[r] = { s: back.s, wall: r - start + 1, size: j - start, shore: !s };
      }
      if (s) column[j] = { s };
      back = s ? { s, j } : undefined;
    }
  }
  for (let x = 0; x < w.cols + 3; x++) {
    if (x < w.cols) scan(x, columns[x % 7]);
    const i = x - 3;
    if (i < 0) continue;
    const column = columns[i % 7];
    const left = i < 3 ? undefined : columns[(i - 3) % 7];
    const right = x < w.cols ? columns[x % 7] : undefined;
    for (let j = 0; j < w.rows; j++) {
      const sample = column[j];
      if (!sample) continue;
      const { s, wall } = sample;
      const slope =
        (right?.[j]?.s.z ?? s.z) -
        (left?.[j]?.s.z ?? s.z) +
        0.68 * ((column[j + 1]?.s.z ?? s.z) - (column[j - 1]?.s.z ?? s.z));
      w.ground[i + j * w.cols] = wall ? -1 : s.p.id;
      paint(land, style, i, j, sample, slope * d);
    }
  }
}

export function landscape(base, style, raised = true) {
  const { map } = base;
  const land = Object.assign(Object.create(Object.getPrototypeOf(base)), {
    map,
    world: new World(map.width, map.height),
    falls: [],
    ripples: [],
    spray: [],
    sites: raised
      ? relief(base, style)
      : base.sites.map((p) => ({ ...p, z: isTrack(p) ? 0 : p.terrain === 'water' ? -0.04 : 0.04 })),
    cells: base.sites.map(() => []),
  });
  const { world: w } = land;
  const ordered = land.sites
    .filter((p) => p.terrain !== 'void')
    .sort((a, b) => depth(a.x, a.y) - depth(b.x, b.y));
  land.sea(ordered);
  surface(land, style);
  for (let k = 0; k < w.ground.length; k++) if (w.ground[k] >= 0) land.cells[w.ground[k]].push(k);
  const bare = w.words.slice();
  // Keep both versions to isolate the contribution of small props.
  for (const details of [false, true]) {
    if (details) w.words.set(bare);
    for (const p of ordered) {
      if (p.terrain === 'forest') grove(land, p, style);
      else if (p.terrain === 'mountain') land.peak(p);
      else if (details && (p.terrain === 'ready' || p.terrain === 'rough')) dress(land, p, style);
    }
    for (const p of ordered) {
      if (isTrack(p)) for (const k of land.cells[p.id]) w.words.set(bare.subarray(k * 3, k * 3 + 3), k * 3);
    }
    if (!details) land.simple = w.words.slice();
  }
  w.cache();
  return land;
}

export function placement(land, frame, focus) {
  const { world: w } = land,
    busy = new Set([...frame.guns.map((g) => g.cell), ...Object.values(frame.relics)]);
  for (const p of land.sites) {
    if (busy.has(p.id) || !['rough', 'ready'].includes(p.terrain)) continue;
    const ready = p.terrain === 'ready' || frame.foundations.includes(p.id);
    const ink = focus === p.id ? 0xffffff : ready ? 0x87ffdb : 0xffc776;
    for (const k of land.cells[p.id]) {
      const i = k % w.cols,
        j = floor(k / w.cols);
      w.tint(i, j, focus === p.id ? ink : ready ? 0x105f54 : 0x784226, focus === p.id ? 0.52 : 0.55);
      const side = w.ground[k - 1] !== p.id || w.ground[k + 1] !== p.id;
      if (side || w.ground[k - w.cols] !== p.id || w.ground[k + w.cols] !== p.id)
        w.put(i, j, side ? '/' : '─', focus === p.id ? ink : mix(0x13212d, ink, 0.58));
    }
    w.token([p.x, p.y, p.z], ready ? '+' : '#', ink, 0x13212d);
  }
}
