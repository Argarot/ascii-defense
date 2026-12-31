// The same tiny letterpress as The Crossing. One site spans ten columns by
// eight rows, making a square at native resolution and preserving hit geometry.
import { Sheet, atlas, mix, GH, GW } from '../../../packages/view/src/crossing/glyphs.ts';
import { headingRows } from '../../../packages/view/src/crossing/lettering.ts';
import { family } from '../catalog.mjs';
import { terrain, point } from '../islands.mjs';
import { foes } from '../enemies.mjs';

const W = 10, H = 8;
const X = x => Math.floor((x + .5) * W);
const Y = y => Math.floor((y + .5) * H);
const ink = 0x081621, brass = 0xffce78, ice = 0xe3fffa, mint = 0x62ffe0;
const color = value => Number.parseInt(value.slice(1), 16);
const terrainInk = new Map(terrain.map(t => [t.id, color(t.color)]));
const enemyInk = new Map(foes.map(e => [e.id, color(e.color)]));
const landscapes = new WeakMap();

export function siteAt(canvas, map, clientX, clientY) {
  const box = canvas.getBoundingClientRect();
  const x = Math.floor((clientX - box.left) * map.width / box.width);
  const y = Math.floor((clientY - box.top) * map.height / box.height);
  return map.sites.findIndex(p => p.x === x && p.y === y);
}

function row(sheet, x, y, text, fg, bg) {
  for (let col = 0; col < text.length; col++) {
    const letter = text[col];
    if (letter !== ' ' || bg != null) sheet.put(x + col, y, letter, fg, bg);
  }
}

// A location's hatching stays fixed across all waves, frames and camera sizes.
function grain(x, y) {
  let v = Math.imul(x, 26367643) ^ Math.imul(y, 6955769);
  v = Math.imul(v ^ (v >>> 15), 0x85ebca6b);
  return ((v ^ (v >>> 13)) >>> 0) / 4294967296;
}

function seaAndShore(sheet, map) {
  // Round off the square coastline in glyph space, then extrude its southern
  // cliffs and leave a narrow band of surf. The roads have their own surface.
  const { cols, rows } = sheet;
  const land = new Uint8Array(cols * rows);
  const ripples = [];
  const solid = (x, y) => {
    const tile = map.tiles[y]?.[x];
    return tile && tile !== '~' ? 1 : 0;
  };
  for (let y = 0; y < rows; ++y) {
    for (let x = 0; x < cols; ++x) {
      const u = x / W - .5, v = y / H - .5;
      const i = Math.floor(u), j = Math.floor(v);
      const a = u - i, b = v - j;
      const top = solid(i, j) * (1 - a) + solid(i + 1, j) * a;
      const bottom = solid(i, j + 1) * (1 - a) + solid(i + 1, j + 1) * a;
      const wave = .07 * Math.sin(.58 * x + .85 * y) + .09 * grain(x, y);
      land[y * cols + x] = top * (1 - b) + bottom * b > .48 + wave;
    }
  }
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const p = y * cols + x;
      const n = grain(x, y);
      if (land[p]) {
        const g = Math.sin(x * .21 + y * .13) + .75 * Math.cos(x * .23 - y * .36);
        const meadow = mix(0x133d36, 0x53713e, .4 + .15 * g + .17 * n);
        const edge = !land[p - 1] || !land[p + 1] || !land[p - cols] || !land[p + cols];
        const reach = Math.round(4 + g + n);
        const sand = !land[p - reach] || !land[p + reach] || !land[p - reach * cols] || !land[p + reach * cols];
        const base = edge ? 0xa18453 : sand ? mix(meadow, 0xb48d57, .43 + n * .26) : meadow;
        const tufts = sand ? ' .  : ' : '     , . ^ .     .   ,   ';
        const fg = edge ? 0xf7d686 : sand ? 0xb99e61 : 0x588853;
        sheet.put(x, y, edge ? (n > .4 ? '_' : '.') : tufts[Math.floor(n * tufts.length)], fg, base);
        if (n > .989 && !sand) sprig(sheet, x, y);
      } else {
        const ledge = land[p - cols] || land[p - 2 * cols];
        const surf = land[p - 1] || land[p + 1] || land[p + cols] || land[p - 3 * cols];
        if (ledge) {
          sheet.put(x, y, n > .65 ? '/' : '|', 0x70614e, land[p - cols] ? 0x544c41 : 0x342f33);
        } else if (surf) {
          sheet.put(x, y, n > .6 ? '~' : '_', n > .4 ? 0x72dbc6 : 0x4bb4a9, 0x13606c);
        } else {
          const shoal = land[p + 3] || land[p - 3] || land[p + 3 * cols] || land[p - 5 * cols];
          const swell = .08 * Math.sin(x / 12 + y / 3) + .05 * Math.cos(y / 2.5);
          const water = mix(0x061a2a, 0x178998, (shoal ? .46 : .17) + swell);
          const ripple = n > .965 ? '~' : n > .93 ? '-' : ' ';
          sheet.put(x, y, ripple, 0x216676, water);
          if (n > .991) ripples.push({ x, y });
        }
      }
    }
  }
  return ripples;
}

function sprig(s, x, y) {
  const flower = grain(y, x);
  row(s, x - 1, y, flower > .55 ? '\\|/' : ',,', 0x83a959);
  if (flower > .67) s.put(x, y - 1, '*', flower > .85 ? 0xef9868 : 0xe6d982);
}

function peak(s, x, y, height) {
  const summit = x + Math.floor(grain(x, y) * 5) - 2;
  const ridge = Math.round(height * .78);
  for (let j = 0; j <= height; ++j) {
    const p = j / height;
    const left = Math.round(summit + (x - ridge - summit) * p);
    const right = Math.round(summit + (x + ridge - summit) * p);
    const mid = Math.round(summit + (x - summit) * p * .6);
    const light = j === 0 ? 0xd2ceac : j === 1 ? 0x99a898 : 0x70877b;
    const north = j === 0 ? 0xe4debd : j < 3 ? 0xbac0a1 : 0x7e948a;
    const v = y - height + j;
    for (let i = left; i <= right; ++i) {
      const lit = i <= mid;
      const n = grain(i, v);
      const ground = lit ? mix(light, 0x2c443e, .42 * p + n * .15) : mix(0x344f57, 0x192d36, .67 * p);
      const g = i === left ? '/' : i === right ? '\\' : n < .2 ? '.' : n < .54 ? '/' : ' ';
      s.put(i, v, g, lit ? north : 0x486069, ground);
    }
  }
}

function scenery(s, map) {
  map.tiles.forEach((line, j) => {
    for (let i = 0; i < line.length; ++i) {
      const x = X(i), y = Y(j);
      if (line[i] === '*') {
        for (const [dx, dy] of [[0,-2], [-3,0], [2,1], [-1,3]]) {
          const n = grain(x + dx, y + dy);
          const u = x + dx + Math.floor(n * 3) - 1, v = y + dy;
          const high = n >= .43 ? 1 : 0;
          row(s, u - 1, v, ' |_', 0x8e7752, 0x132e2d);
          row(s, u - 2, v - 1, '/X#X\\', 0x216448, 0x102b2a);
          if (high) row(s, u - 2, v - 2, '/X#X\\', 0x247654, 0x144134);
          row(s, u - 1, v - 2 - high, '/X\\', 0x45a460, 0x13543e);
          s.put(u, v - 3 - high, '^', n > .5 ? 0xb1c96b : 0x83a868, 0x22664b);
        }
      }
      if (line[i] === '^') {
        peak(s, x - 1, y + 1, 4 + Math.floor(grain(i, j) * 4));
        peak(s, x + (grain(x, y) > .5 ? -3 : 2), y + 3, 2 + Math.floor(grain(j, i) * 3));
      }
    }
  });
}

function tracks(s, roads) {
  // Distance from the centre line of the nearest rail. Paint the union once
  // so the two paths untangle cleanly at corners and merge points.
  const width = s.cols;
  const mask = new Uint8Array(s.rows * width);
  for (const road of roads) {
    for (let i = 1; i < road.length; i++) {
      const a = road[i - 1], b = road[i];
      const x0 = X(Math.min(a.x, b.x)), x1 = X(Math.max(a.x, b.x));
      const y0 = Y(Math.min(a.y, b.y)), y1 = Y(Math.max(a.y, b.y));
      for (let y = y0 - 3; y <= y1 + 3; y++) {
        for (let x = x0 - 4; x <= x1 + 4; x++) {
          const d = Math.max(x0 - x, x - x1, 0) / W + Math.max(y0 - y, y - y1, 0) / H;
          const index = y * width + x;
          mask[index] = Math.max(mask[index], d < .17 ? 3 : d < .3 ? 2 : d < .4 ? 1 : 0);
        }
      }
    }
  }
  for (let p = 0; p < mask.length; p++) {
    if (!mask[p]) continue;
    const x = p % width, y = Math.floor(p / width);
    const n = grain(x, y);
    const flank = !mask[p - 1] || !mask[p + 1];
    if (mask[p] === 1) {
      const top = !mask[p - width] || !mask[p - 1];
      s.put(x, y, flank ? '|' : '_', top ? 0xc29568 : 0x877157, top ? 0x80614b : 0x3c3840);
    } else {
      const dirt = mix(0x4c3a36, 0x906954, .18 + n * .22);
      s.put(x, y, n > .79 ? '.' : n < .12 ? '-' : ' ', 0x9c755d, mask[p] === 3 ? dirt : 0x715242);
    }
  }
  for (const road of roads) {
    for (let i = 2; i < road.length - 1; i += 3) {
      const a = road[i], b = road[i + 1];
      const dir = b.x > a.x ? '>' : b.x < a.x ? '<' : b.y > a.y ? 'v' : '^';
      row(s, X(a.x) - 1, Y(a.y), dir.repeat(2), 0xe5bd83);
    }
  }
  return mask;
}

function landscape(canvas, map) {
  const sheet = new Sheet(map.width * W, map.height * H);
  // Keep the browser's backing store at native glyph resolution. Upload only
  // cells that change and let the compositor scale the finished board once.
  canvas.width = sheet.cols * GW;
  canvas.height = sheet.rows * GH;
  const ctx = canvas.getContext('2d', { alpha: false });
  const image = ctx.createImageData(canvas.width, canvas.height);
  const pixels = new Uint32Array(image.data.buffer);
  const ripples = seaAndShore(sheet, map);
  scenery(sheet, map);
  const mask = tracks(sheet, map.roads);
  sheet.cache();
  const view = { map, sheet, ctx, image, pixels, ripples, mask };
  landscapes.set(canvas, view);
  return view;
}

const digits = ['75557', '26227', '71747', '71717', '55711', '74717', '74757', '71111', '75757', '75717'];

function title(s, x, y, label, fg, compact = false) {
  // At phone width a native stroke shrinks to a fraction of a pixel. Give
  // every stroke of the digit a full glyph background at this scale.
  if (compact && /^\d+$/.test(label)) {
    let u = x - label.length * 2;
    for (const digit of label) {
      for (let j = 0; j < 5; ++j) {
        for (let i = 0; i < 3; ++i) {
          if (digits[digit][j] & (4 >> i)) s.put(u + i, y - 2 + j, '·', ice, fg);
        }
      }
      u += 4;
    }
    return;
  }
  const lines = headingRows(label);
  for (let j = 0; j < 3; ++j) {
    const line = lines[j];
    for (let i = 0; i < line.length; ++i) {
      if (line[i] === ' ') continue;
      const u = x - Math.ceil(line.length / 2) + i;
      if (compact) s.tint(u, y - 1 + j, fg, .28);
      s.put(u, y - 1 + j, line[i], fg);
    }
  }
}

function port(s, map, hp, now) {
  for (let lane = 0; lane < 2; ++lane) {
    const origin = map.roads[lane][0], x = X(origin.x) - 9, y = Y(origin.y);
    const red = 0xff8565;
    row(s, x - 4, y + 3, '\\_____/ ', 0x976345, 0x292938);
    for (let j = -3; j <= 2; ++j) {
      row(s, x - 4, y + j, '|     ', 0xc67455, 0x88362f);
      s.put(x + 2, y + j, j < 0 ? '\\' : '/', red, 0x561f27);
    }
    row(s, x - 4, y - 3, '+-----', 0xffb475);
    row(s, x + 3, y, '>>>', red);
    title(s, x, y, lane ? 'B' : 'A', 0xfff1d9, true);
  }
  const core = map.roads[0].at(-1);
  const x = X(core.x), y = Y(core.y);
  const cyan = hp > 3 ? 0x53dbfd : 0xff6552;
  const glint = mix(cyan, ice, .6 + .35 * Math.sin(now * .25));
  const frame = mix(ink, cyan, .31);
  row(s, x - 5, y + 4, '\\###===###/', 0x406579, ink);
  row(s, x - 6, y + 3, '[==o===o==]', brass, 0x183247);
  for (const side of [-1, 1]) {
    const u = x + side * 4;
    for (let j = -3; j <= 2; ++j) row(s, u - 1, y + j, '|#|', 0x608496, 0x1d3548);
    row(s, u - 1, y - 4, '/^\\', cyan, 0x234054);
    s.put(u, y - 5, '*', brass);
  }
  for (let j = -4; j <= 2; ++j) {
    const w = Math.min(3, 4 - Math.abs(j + 1));
    row(s, x - w, y + j, '/'.repeat(w) + '|' + '\\'.repeat(w), cyan, frame);
  }
  row(s, x - 1, y - 2, '/^\\', glint, cyan);
  row(s, x - 1, y - 1, '<O>', ice, glint);
  row(s, x - 1, y, '\\v/', glint, frame);
  row(s, x - 2, y + 2, '_===_', cyan, 0x214864);
  s.put(x, y - 6, '*', cyan);
}

function dial(s, x, y, accent) {
  const dark = mix(ink, accent, .12);
  const low = mix(ink, accent, .5);
  for (let j = -2; j <= 2; j++) {
    row(s, x - 5, y + j, '|        |', low, dark);
    s.tint(x - 5, y + j, accent, .2);
    s.tint(x + 4, y + j, accent, .18);
  }
  row(s, x - 4, y - 3, '/======\\', accent, ink);
  row(s, x - 4, y + 3, '\\======/', low, ink);
  for (const i of [-4, 3]) {
    s.put(x + i, y - 2, 'o', accent);
    s.put(x + i, y + 2, 'o', accent);
  }
}

function brackets(s, x, y) {
  for (const j of [-1, 1]) {
    row(s, x - 6, y + j * 4, j === -1 ? '┏━━' : '┗━━', mint, ink);
    row(s, x + 3, y + j * 4, j === -1 ? '━━┓' : '━━┛', mint, ink);
    for (const i of [-6, 5]) s.put(x + i, y + j * 3, '┃', mint, ink);
  }
}

function coverage({ sheet: s, mask }, site, range) {
  const x = X(site.x), y = Y(site.y);
  const dx = Math.ceil(range * W), dy = Math.ceil(range * H);
  for (let j = Math.max(y - dy, 0); j <= Math.min(y + dy, s.rows - 1); ++j) {
    for (let i = Math.max(x - dx, 0); i <= Math.min(x + dx, s.cols - 1); ++i) {
      const radius2 = ((i - x) / W) ** 2 + ((j - y) / H) ** 2;
      if (radius2 > range ** 2) continue;
      const road = mask[j * s.cols + i];
      s.tint(i, j, mint, road ? .23 : .075);
      if (road === 1) {
        const index = j * s.cols + i;
        s.put(i, j, mask[index - 1] && mask[index + 1] ? '─' : '│', mint);
      }
    }
  }
  for (let i = 0; i < range * 28; i++) {
    const a = i * Math.PI / (14 * range);
    const u = Math.round(x + range * W * Math.cos(a));
    const v = Math.round(y + range * H * Math.sin(a));
    s.put(u, v, i % 7 ? '•' : '+', mint);
  }
}

const foldColor = color(family('fold').color);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// An isolated, surviving Chain link illustrates the geometry. Select a span
// with room for both endpoints, avoiding sites and the shared final approach.
function foldExample(map, index) {
  const site = map.sites[index];
  if (!site) return;
  let best, cost = Infinity;
  for (const [lane, road] of map.roads.entries()) {
    const other = 1 - lane;
    for (const [p, from] of road.entries()) {
      const range = distance(site, from);
      if (range > family('fold').range) continue;
      // Same remaining-distance mapping as Foldgate's outward crossing.
      const left = road.length - 1 - p;
      const q = Math.max(0, map.roads[other].length - 1 - left);
      const to = point(map, other, q);
      const span = distance(from, to);
      if (span === 0) continue;
      // Ticket resolves before movement on tick 30. A Reed bed can slow
      // the first ten intervening steps. No other towers act in this example.
      const steps = site.terrain === 'bog' && range <= 3 ? 24 : 29;
      const end = q + steps * foes.find(f => f.id === 'link').speed;
      const back = end < map.roads[other].length - 1 ? point(map, other, end) : null;
      let score = Math.abs(range - 2.5) + Math.abs(span - 5);
      if (!back || distance(back, to) < 1.5) score += 12;
      for (const target of [to, back]) {
        if (!target) continue;
        const dx = target.x - from.x, dy = target.y - from.y;
        const blocked = map.sites.some(s => {
          const u = ((s.x - from.x) * dx + (s.y - from.y) * dy) / (dx * dx + dy * dy);
          return u > 0 && u < 1 && Math.hypot(s.x - from.x - u * dx, s.y - from.y - u * dy) < .85;
        });
        if (blocked) score += 9;
      }
      if (score < cost) {
        cost = score;
        best = { from, to, back };
      }
    }
  }
  return best;
}

export function foldHint(map, siteIndex, parts = []) {
  if (!map.sites[siteIndex]) return '';
  const pass = foldExample(map, siteIndex);
  if (!pass) return 'The roads have already joined here. A crossing makes no sideways jump.';
  const cut = parts.includes('fold-seam') ? ' The solid line cuts bystanders.' : '';
  const ticket = parts.includes('fold-ticket') && pass.back ? ' Gold dashes show a survivor returning after 1.5 s.' : '';
  return 'Example IN → OUT keeps the same distance to the Core.' + cut + ticket;
}

function foldPath(s, from, to, hue, solid) {
  const x = X(from.x), y = Y(from.y);
  const dx = X(to.x) - x, dy = Y(to.y) - y;
  const length = Math.max(Math.abs(dx), Math.abs(dy));
  for (let i = 1; i < length; i++) {
    if (!solid && i % 5 > 1) continue;
    s.put(x + Math.round(dx * i / length), y + Math.round(dy * i / length), '·', ice, hue);
  }
  // A chevron follows the actual crossing direction, including diagonal cuts.
  if (length < 10) return;
  const angle = Math.atan2(dy, dx);
  for (const a of [angle - .7, angle + .7]) {
    for (let k = 0; k <= 3; k++) {
      const u = x + Math.round(dx * .65 - k * Math.cos(a));
      const v = y + Math.round(dy * .65 - k * Math.sin(a));
      s.put(u, v, '•', ice, hue);
    }
  }
}

function foldPreview(s, map, index, parts = []) {
  const pass = foldExample(map, index);
  if (!pass) return;
  const { from, to, back } = pass;
  if (parts.includes('fold-ticket') && back) {
    foldPath(s, back, from, brass, false);
    row(s, X(back.x) - 1, Y(back.y), '◇◆◇', brass, ink);
  }
  foldPath(s, from, to, foldColor, parts.includes('fold-seam'));
  for (const [p, label] of [[from, 'IN'], [to, 'OUT']]) {
    const x = X(p.x), y = Y(p.y);
    const width = label.length * 4 + 1;
    for (let j = -2; j <= 2; j++) {
      row(s, x - Math.ceil(width / 2), y + j, ' '.repeat(width), ink,
        Math.abs(j) === 2 ? foldColor : 0x351758);
    }
    title(s, x, y, label, ice, true);
  }
}

// Each machine is cut from a separate matrix. Brass bearings, enamel struts,
// and negative spaces keep the silhouette readable without a text label.
export const turrets = {
  wheel: ['   _   ', ' /-^-\\ ', '/ //  \\', '|( O )|', '\\  // /', ' \\_v_/ '],
  toss: ['    \\_/', '    /  ', '   /   ', '  / /| ', ' O==o| ', '/|___|\\'],
  kiln: [' ^   ^ ', '[=] [=]', '|#|_|#|', '|/---\\|', '|( * )|', '[==+==]'],
  escapement: ['|     |', 'o=====o', ' \\ + / ', '  \\|/  ', '  (O)  ', ' /_|_\\ '],
  morel: ['  ___  ', ' /o *\\ ', '/ *  o\\', '(_=|=_)', ' /^| /^', '/~_|_~\\'],
  retort: ['   _   ', '  [=]  ', '  | |  ', ' /o ~\\ ', '(~ + ~)', ' \\___/ '],
  dynamo: ['  _+_  ', ' / _ \\ ', '| / \\ |', 'O( * )O', '| \\_/ |', ' \\_-_/ '],
  yoke: ['O     O', '|~~~~~|', '|     |', '\\_   _/', '  |O|  ', ' _|_|_ '],
  fold: ['   *   ', ' /===\\ ', '//   \\\\', '|| o ||', '||   ||', '==   =='],
  wager: ['[=====]', ' \\ o / ', '  \\o/  ', '  / \\  ', ' /_o_\\ ', '[=====]'],
};

function machine(s, x, y, body, hue) {
  const rim = mix(hue, ice, .59), face = mix(hue, ink, .36), side = mix(hue, ink, .65);
  const top = y - Math.floor(body.length / 2);
  for (let j = 0; j < body.length; j++) {
    const line = body[j];
    const left = x - Math.floor(line.length / 2);
    for (let i = 0; i < line.length; i++) {
      const g = line[i];
      if (g === ' ') continue;
      const light = g === 'O' || g === 'o' || g === '*';
      const upper = j < 2 || i < 2;
      s.put(left + i, top + j, g, light ? ice : upper ? rim : hue, light ? hue : upper ? face : side);
    }
  }
}

function sites(s, b, selected, ghost, now, small) {
  b.map.sites.forEach((site, i) => {
    const x = X(site.x), y = Y(site.y);
    const tower = b.towers.find(t => t.site === i);
    const preview = selected === i && !tower && ghost;
    const accent = i === selected ? mint : terrainInk.get(site.terrain);
    const base = tower || preview ? mix(accent, ink, .58) : accent;
    dial(s, x, y, base);
    if (tower || preview) {
      const id = tower?.family ?? preview;
      const hue = preview ? mint : color(family(id).color);
      const firing = tower && tower.ready > now + family(id).period - 2;
      const top = y - 1 + (firing ? 1 : 0);
      machine(s, x, top, turrets[id], hue);
      row(s, x - 3, y + 2, '/=====\\', 0x7092a2, 0x2e3847);
      for (let k = 0; k < (tower?.parts.length ?? 0); k++) s.put(x - 2 + k * 2, y + 2, '◆', brass, ink);
      if (id === 'dynamo') {
        const charge = tower?.memory?.charge ?? 0;
        for (let k = 0; k < Math.min(2, charge); k++) s.put(x - 3 + 6 * k, top, '*', ice, hue);
      }
      if (preview) {
        for (let v = y - 4; v <= y + 3; ++v) {
          for (let u = x - 4; u < x + 4; ++u) s.tint(u, v, mint, .16);
        }
      }
    } else {
      title(s, x, y, String(i + 1), i === selected ? ice : brass, small);
    }
    if (selected === i) brackets(s, x, y);
  });
}

const hulls = {
  spool: [' _^_ ', '(o=o)', ' o-o '],
  dye: [' [=] ', ' /!\\ ', '(~~~)'],
  link: [' ___ ', 'o===o', 'O===O'],
  tug: ['   _ ', ' /|_\\', '(o=#)'],
  keg: ['  *  ', '/===\\', '| X |', '\\===/'],
  rook: ['|v|v|', ' \\#/ ', ' /o\\ '],
  shuttle: ['\\~   ', '=>O>>', '/~   '],
  clasp: ['/o\\_ ', '  X  ', ' _\\o/'],
  nacre: [' _^_ ', '( O )', '(===)'],
  gasket: [' _=_ ', '[###]', '(=+=)'],
  glint: ['  ^  ', '</*\\>', ' \\v/ '],
  lantern: ['  o  ', '/=+=\\', '| * |', '\\___/'],
  leech: ['\\   /', ' \\o/ ', '  v  '],
  cell: ['  +  ', '[|+|]', ' |=| '],
  anvil: ['[###]', ' \\#/ ', '_/#\\_'],
  winch: ['o===o', '(\\*/)', ' >v< '],
  broken: ['\\   /', ' -o- ', '(___)'],
};

function traffic(s, b, now, reduced) {
  for (const foe of b.enemies) {
    const hue = enemyInk.get(foe.kind);
    const slowed = foe.slowUntil > b.tick;
    // Interpolate only the last normal step. A portal or a charge has its
    // own trace and must never interpolate straight through both lanes.
    const fraction = reduced ? 0 : 1 - (now - Math.floor(now));
    const p = Math.max(0, foe.p - fraction * foe.speed * (slowed ? .5 : 1));
    const { x, y } = point(b.map, foe.lane, p);
    const u = X(x), v = Y(y);
    const phase = !reduced && (Math.floor(4 * p) + foe.id) % 2;
    const hull = foe.kind === 'nacre' && foe.tags.cracked ? hulls.broken : hulls[foe.kind];
    row(s, u - 2, v + 1, '_____', 0x1e1219, 0x281d28);
    row(s, u - 2, v + 1, phase ? '/  / ' : ' \\  \\', hue);
    machine(s, u, v - 1, hull, hue);
    if (foe.kind === 'lantern' && foe.tags.charged) {
      row(s, u - 2, v - 4, '\\ | /', 0xfff386);
      row(s, u - 1, v - 1, '*O*', ice, 0xfff386);
    }
    if (foe.tags.dyed || slowed) row(s, u - 1, v + 2, foe.tags.dyed ? '***' : '~~~', foe.tags.dyed ? 0xff82d9 : mint, ink);
    if (foe.hp < foe.maxHp) {
      const amount = Math.ceil(foe.hp * 5 / foe.maxHp);
      row(s, u - 2, v - 4, '─────', 0x664654, ink);
      row(s, u - 2, v - 4, '━'.repeat(amount), amount > 2 ? brass : 0xff6969);
    }
  }
}

function impact(s, x, y, size, hue, age, shock) {
  const rays = shock ? 32 : 9;
  for (let i = 0; i < rays; i++) {
    const angle = Math.PI * 2 * i / rays;
    const length = size * (shock ? 1 : .54 + grain(x, i) * .61);
    const dx = Math.round(Math.cos(angle) * length * W);
    const dy = Math.round(Math.sin(angle) * length * H + (shock ? 0 : 3 * age * age));
    const g = shock ? (i % 4 ? '•' : '+') : age > .54 ? '.' : i % 2 ? '/' : '\\';
    s.put(x + dx, y + dy, g, hue);
    s.tint(x + dx, y + dy, hue, .15);
  }
}

function effect(s, event, now, reduced) {
  const { type, tick, glyph } = event;
  const elapsed = Math.max(0, now - tick - 1);
  const life = reduced ? 3 : ({ shot: 4, beam: 5, arc: 6, link: 8, trail: 9, burst: 9, ring: 10 })[type];
  if (elapsed >= life) return;
  const a = elapsed / life;
  const start = color(event.color), hue = mix(start, ink, a * a * .84);
  const tx = X(event.tx), ty = Y(event.ty);
  const mark = atlas[glyph.charCodeAt(0)] ? glyph : '*';
  if (reduced) {
    row(s, tx - 1, ty, '<' + mark + '>', hue);
    return;
  }
  // The portal link carries its two actual mouths, including the changed
  // origin of a return. Keep the directional cue from the placement example.
  if (type === 'link' && glyph === ':' && start === foldColor) {
    foldPath(s, event, { x: event.tx, y: event.ty }, hue, false);
    return;
  }
  if (type === 'burst' || type === 'ring') {
    const wave = type === 'ring';
    const radius = wave ? 1.4 * Math.sqrt(a) : .9 * a;
    impact(s, tx, ty, radius, hue, a, wave);
    if (a < .35) s.put(tx, ty, mark, ice, hue);
    return;
  }
  const x = X(event.x), y = Y(event.y);
  const dx = tx - x, dy = ty - y;
  const length = Math.max(Math.abs(dx), Math.abs(dy), 1);
  const arc = type === 'arc', projectile = type === 'shot' || arc;
  // A shot leaves a fading streak over the exact line of fire. Sights don't
  // hold up simulation damage, so a hit is visible from the very first frame.
  const peak = arc ? Math.min(length * .5, 11) : 0;
  const end = projectile ? Math.min(1, a * 1.4) : 1;
  const head = Math.round(end * length);
  const stroke = Math.abs(dx) > 2 * Math.abs(dy) ? '─'
    : Math.abs(dy) > 2 * Math.abs(dx) ? '│' : dx * dy > 0 ? '\\' : '/';
  for (let i = 1; i <= head; ++i) {
    const p = i / length;
    const u = x + Math.round(dx * p);
    const v = y + Math.round(dy * p - peak * p * (1 - p) * 4);
    if (type === 'link' && i % 3) continue;
    if (type === 'trail' && i % 4) continue;
    if (projectile && i === head) {
      s.put(u, v, mark, ice, hue);
      for (const j of [-1, 1]) {
        s.put(u + j, v, '─', hue);
        s.tint(u, v + j, hue, .42);
      }
    } else if (projectile) {
      const bright = head - i < 5;
      s.put(u, v, bright ? '•' : '·', bright ? start : hue);
      s.tint(u, v, hue, bright ? .42 : .12);
    } else if (type === 'beam') {
      s.put(u, v, stroke, mix(ice, hue, a));
      s.tint(u, v, hue, .68);
    } else {
      s.put(u, v, type === 'link' ? mark : '·', hue);
      s.tint(u, v, hue, .15);
    }
  }
  if (type === 'trail') {
    row(s, tx - 1, ty, '[' + mark + ']', hue);
    s.tint(tx, ty, hue, .34);
  } else if (a < .45 || projectile && end === 1) {
    s.put(tx, ty, '*', ice, hue);
  }
}

export function render(canvas, b, opts = {}) {
  const { selected = -1, range, reduced = false, ghost, now = b.tick, events = b.events } = opts;
  const cssWidth = canvas.clientWidth;
  if (!cssWidth) return;
  const previous = landscapes.get(canvas);
  const view = previous?.map === b.map ? previous : landscape(canvas, b.map);
  const { sheet: s, ripples, pixels, image, ctx } = view;
  const scaling = cssWidth * (globalThis.devicePixelRatio || 1) > canvas.width ? 'pixelated' : 'auto';
  if (canvas.style.imageRendering !== scaling) canvas.style.imageRendering = scaling;
  // Surf and the beacon move at four poses per second. Intervening frames
  // can then upload just the combat area rather than the full sheet.
  const tide = reduced ? 0 : Math.floor(now / 5) * 5;
  s.begin();
  if (!reduced) {
    for (const { x, y } of ripples) {
      const swell = Math.sin(x / 3 + y + tide * .14);
      if (swell > 0) row(s, x, y, '~', mix(0x216676, 0x50aca6, swell * .7));
    }
  }
  const site = b.map.sites[selected];
  if (site && range > 0) {
    coverage(view, site, range);
    const tower = b.towers.find(t => t.site === selected);
    if ((tower?.family ?? ghost) === 'fold') foldPreview(s, b.map, selected, tower?.parts);
  }
  port(s, b.map, b.hp, tide);
  sites(s, b, selected, ghost, reduced ? Infinity : now, cssWidth < 630);
  traffic(s, b, now, reduced);
  for (const ev of events) effect(s, ev, now, reduced);
  const bounds = {};
  const changed = s.raster(pixels, bounds);
  if (changed) ctx.putImageData(image, 0, 0, bounds.x, bounds.y, bounds.width, bounds.height);
}
