/* global document, addEventListener, requestAnimationFrame, performance */
import { Battle, generateIsland, TileLibrary } from '@ascii-defense/engine';
import tiles from '@ascii-defense/content/assets/tiles/library.json';
import { CrossingView } from '../../packages/view/src/crossing/CrossingView';
import { Sheet, atlas, mix } from '../../packages/view/src/crossing/glyphs';
const $ = (id) => document.getElementById(id);
// Build 1, Island 1. Replay the same fourth wave for every UI and speed.
// Simulate the lead-in once, retaining just the snapshots we display.
const map = generateIsland(1, new TileLibrary(tiles.tiles)),
  battle = new Battle(map);
const act = (a) => {
  const e = battle.command(a);
  if (e) throw Error(e);
};
const build = (cell) => act({ type: 'build', cell });
const spec = (cell, branch) => act({ type: 'specialise', cell, branch });
build(98);
build(77);
[97, 76, 118].forEach((cell, i) => act({ type: 'relic', cell, relic: ['power', 'haste', 'range'][i] }));
spec(98, 'pierce');
act({ type: 'start' });
const queue = [
  [40, () => spec(77, 'shatter')],
  [60, () => build(141)],
  [40, () => spec(141, 'pierce')],
  [60, () => build(103)],
  [40, () => spec(103, 'shatter')],
];
const waveStart = 1800,
  film = [];
for (let tick = 0; tick < 2400; tick++) {
  battle.step();
  let f = battle.snapshot();
  if (queue.length && f.scrap >= queue[0][0]) {
    queue.shift()[1]();
    f = battle.snapshot();
  }
  if (tick >= waveStart) film.push(f);
}
// Take the composed characters before the normal camera scales them. Only this
// private study instance paints into the comparison grid instead of a screen.
const view = new CrossingView(document.createElement('canvas'), map),
  world = view.land.world;
view.present = () => {
  /* render() copies the composed sheet below */
};
const { x, w } = view.bounds;
const C = 396,
  R = 164,
  side = 311;
const ox = Math.round((x + w / 2) / 4 - side / 2),
  oy = 0;

const screen = new Sheet(C, R);
const cv = document.querySelector('canvas');
const ctx = cv.getContext('2d', { alpha: false });
const im = ctx.createImageData(C * 4, R * 5);
const pixels = new Uint32Array(im.data.buffer);
const line = 0x34556c,
  pale = 0x9dbbca,
  ice = 0xdef3fb,
  teal = 0x68f2ce,
  amber = 0xffcf75,
  lilac = 0xb59dff,
  flame = 0xff8856,
  red = 0xff7681,
  aqua = 0x82ddff;
const navy = 0x0b1d2d,
  dark = 0x081622,
  card = 0x102639;
// The study has its own page and atlas. These faces never enter the game.
const stepChar = {
  '\u2500': '00f00',
  '\u2502': '22222',
  '\u250c': '00322',
  '\u2510': '00e22',
  '\u2514': '22300',
  '\u2518': '22e00',
  '\u251c': '22322',
  '\u2524': '22e22',
  '\u252c': '00f22',
  '\u2534': '22f00',
  '\u253c': '22f22',
  '\u2574': '00e00',
  '\u2576': '00300',
  '\u2575': '22200',
  '\u2577': '00222',
  '\u00b7': '00200',
  '\u2022': '06660',
  '\u25c6': '26f62',
  '\u25c7': '26962',
  '\u25b6': '46f64',
  '\u25b7': '46964',
  '\u2572': '84421',
  '\u2571': '12248',
  '\u2573': '95669',
  '\u256d': '03766',
  '\u256e': '0ce66',
  '\u256f': '6ec00',
  '\u2570': '67300',
  '\u2219': '00600',
  '\u2727': '02920',
  '\u2501': '0ff00',
  '\u2503': '66666',
  '\u250f': '07766',
  '\u2513': '0ee66',
  '\u2517': '66770',
  '\u251b': '66ee0',
  '\u2523': '67766',
  '\u252b': '6ee66',
  '\u2533': '0ff66',
  '\u253b': '66ff0',
  '\u254b': '6ff66',
  '\u2578': '0ee00',
  '\u257a': '07700',
  '\u2579': '66600',
  '\u257b': '00666',
  '\u254d': '06600',
  '\u2505': '0dd00',
  '\u254e': '22022',
  '\u25c0': '26f62',
  '\u25b9': '04640',
};
for (const [s, k] of Object.entries(stepChar)) atlas[s.charCodeAt(0)] = parseInt(k, 16);
// A has no glyphs larger than one 4x5 tile, including the lettering.
const letters = {
  A: '\u250f\u2501\u2513\u2523\u2501\u252b\u2503 \u2503',
  B: '\u250f\u2501\u256e\u2523\u2501\u252b\u2517\u2501\u256f',
  C: '\u250f\u2501\u2578\u2503  \u2517\u2501\u2578',
  D: '\u250f\u2501\u256e\u2503 \u2503\u2517\u2501\u256f',
  E: '\u250f\u2501\u2578\u2523\u2501\u2578\u2517\u2501\u2578',
  F: '\u250f\u2501\u2578\u2523\u2501\u2578\u2503  ',
  G: '\u250f\u2501\u2578\u2503\u257a\u2513\u2517\u2501\u251b',
  H: '\u2503 \u2503\u2523\u2501\u252b\u2503 \u2503',
  I: '\u257a\u2533\u2578 \u2503 \u257a\u253b\u2578',
  J: '\u257a\u2501\u2513  \u2503\u2517\u2501\u251b',
  K: '\u2503 \u2503\u2523\u2501\u256f\u2503 \u2513',
  L: '\u2503  \u2503  \u2517\u2501\u2578',
  M: '\u250f\u2533\u2513\u2503\u2579\u2503\u2503 \u2503',
  N: '\u250f\u2513\u2503\u2503\u2503\u2503\u2503\u2517\u251b',
  O: '\u250f\u2501\u2513\u2503 \u2503\u2517\u2501\u251b',
  P: '\u250f\u2501\u2513\u2523\u2501\u251b\u2503  ',
  Q: '\u250f\u2501\u2513\u2503 \u2503\u2517\u253b\u2513',
  R: '\u250f\u2501\u256e\u2523\u2533\u256f\u2503\u2517\u2578',
  S: '\u250f\u2501\u2578\u2517\u2501\u2513\u257a\u2501\u251b',
  T: '\u257a\u2533\u2578 \u2503  \u2503 ',
  U: '\u2503 \u2503\u2503 \u2503\u2517\u2501\u251b',
  V: '\u2503 \u2503\u2503 \u2503\u2570\u2533\u256f',
  W: '\u2503 \u2503\u2503\u257b\u2503\u2517\u253b\u251b',
  X: '\u2572 \u2571 \u2573 \u2571 \u2572',
  Y: '\u2503 \u2503\u2517\u2533\u251b \u2503 ',
  Z: '\u257a\u2501\u2513\u250f\u2501\u251b\u2517\u2501\u2578',
  0: '\u250f\u2501\u2513\u2503\u00b7\u2503\u2517\u2501\u251b',
  1: '\u257a\u2513  \u2503 \u257a\u253b\u2578',
  2: '\u257a\u2501\u2513\u250f\u2501\u251b\u2517\u2501\u2578',
  3: '\u257a\u2501\u2513 \u257a\u252b\u257a\u2501\u251b',
  4: '\u2503 \u2503\u2517\u2501\u252b  \u2503',
  5: '\u250f\u2501\u2578\u2517\u2501\u2513\u257a\u2501\u251b',
  6: '\u250f\u2501\u2578\u2523\u2501\u2513\u2517\u2501\u251b',
  7: '\u257a\u2501\u2513  \u2503  \u2503',
  8: '\u250f\u2501\u2513\u2523\u2501\u252b\u2517\u2501\u251b',
  9: '\u250f\u2501\u2513\u2517\u2501\u252b\u257a\u2501\u251b',
  '/': '  \u2571 \u2571 \u2571  ',
  '.': '       \u2022 ',
  '+': ' \u257b \u257a\u254b\u2578 \u2579 ',
  '-': '   \u257a\u2501\u2578   ',
  ':': ' \u2022     \u2022 ',
  '%': '\u2022 \u2571 \u2571 \u2571 \u2022',
  '>': '\u2572   \u25b6 \u2571  ',
  '<': '  \u2571 \u25c0   \u2572',
  '*': '   \u257a\u254b\u2578   ',
  '!': ' \u2503  \u2579  \u2022 ',
  ' ': '         ',
  x: '\u2572 \u2571 \u2573 \u2571 \u2572',
  '=': '\u257a\u2501\u2578   \u257a\u2501\u2578',
};
for (const [key, v] of Object.entries(letters)) if (v.length !== 9) throw Error('letter size ' + key);
const ink = (i, j, s, col, bg) => screen.put(i, j, s, col, bg);
function run(i, j, s, col) {
  for (let k = 0; k < s.length; k++) ink(i + k, j, s[k], col);
}
function fill(i, j, w, h, c) {
  for (let b = j; b < j + h; b++) for (let a = i; a < i + w; a++) ink(a, b, ' ', c, c);
}
function box(i, j, w, h, c, bg) {
  if (bg != null) fill(i, j, w, h, bg);
  run(i, j, '\u250c' + '\u2500'.repeat(w - 2) + '\u2510', c);
  run(i, j + h - 1, '\u2514' + '\u2500'.repeat(w - 2) + '\u2518', c);
  for (let a = 1; a < h - 1; a++) {
    ink(i, j + a, '\u2502', c);
    ink(i + w - 1, j + a, '\u2502', c);
  }
}
function art(i, j, str, col, high, low) {
  str.split(';').forEach((row, y) => {
    for (let x = 0; x < row.length; x++)
      if (row[x] !== ' ')
        ink(
          i + x,
          j + y,
          row[x],
          high && '+*\u2501\u2571~\u2500\u25c7'.includes(row[x])
            ? high
            : low && '._\u2502/'.includes(row[x])
              ? low
              : col,
        );
  });
}
let singleGrid = true,
  paused = false,
  menu = false,
  speed = 1.5,
  hover = '',
  time = 135,
  areas = [],
  labels = [];
const css = (c) => '#' + c.toString(16).padStart(6, '0');
function label(i, j, s, c = ice, align = 'start', weight = true) {
  s = String(s);
  const z = align === 'end' ? 1 : align === 'mid' ? 0.5 : 0;
  // B keeps headings in the atlas but fits body text into two columns by three rows.
  if (
    !singleGrid &&
    !['ASCII DEFENCE', 'BUILD', 'RELICS', 'NEXT WAVE', 'BATTLE PAUSED', 'FIELD MANUAL'].includes(s)
  ) {
    labels.push([i - Math.round(2 * z * s.length), j, s, c, weight]);
    return;
  }
  let x = i - Math.round(3 * z * s.length);
  for (let k = 0; k < s.length; k++, x += 3) {
    const parts = letters[s[k]] || letters[s[k].toUpperCase()];
    if (!parts) throw Error('letter missing ' + s[k]);
    for (let t = 0; t < 9; t++) if (parts[t] !== ' ') ink(x + (t % 3), j + Math.floor(t / 3), parts[t], c);
  }
}
function control(id, x, y, w, h, title, lit = false) {
  const focus = hover === id;
  box(x, y, w, h, focus ? ice : lit ? teal : line, lit ? 0x174643 : focus ? 0x1b354b : navy);
  label(x + (w >> 1), y + Math.floor((h - 3) / 2), title, lit ? teal : ice, 'mid');
  areas.push({ x, y, w, h, id });
}
function sections(y, title) {
  label(side + 5, y, title, teal);
  const i = side + 7 + title.length * 3;
  run(i, y + 1, '\u2500'.repeat(C - i - 6) + '\u2524', line);
}
function pad(n) {
  return String(n).padStart(2, '0');
}
function render() {
  areas = [];
  labels = [];
  const index = Math.floor(time),
    frame = film[index],
    next = film[index + 1],
    t = time - index;
  const moves = new Map(next.enemies.map((e) => [e.id, e])),
    enemies = frame.enemies.map((e) => {
      const n = moves.get(e.id);
      return !n ? e : { ...e, x: e.x + (n.x - e.x) * t, y: e.y + (n.y - e.y) * t };
    });
  view.render({ ...frame, enemies }, (time + waveStart) * 50, -1, -1, 0);
  for (let r = 0; r < R; r++) {
    const start = ((oy + r) * world.cols + ox) * 3;
    screen.words.set(world.words.subarray(start, start + C * 3), r * C * 3);
  }
  fill(0, 0, C, 14, dark);
  run(0, 13, '\u2500'.repeat(C), line);
  art(
    5,
    3,
    '     /\u2572;    /\u2502 \u2572;   / \u2502  \u2572;  /  \u25c6   \u2572; /\u250f\u2501\u2501\u2501\u2501\u2501\u2501\u2513\u2572;/ \u2503      \u2503 \u2572;  \u2503 \u2571\u2572\u2571\u2572 \u2503;  \u2517\u2501\u251b  \u2517\u2501\u251b',
    teal,
    ice,
    0x30b3aa,
  );
  label(22, 5, 'ASCII DEFENCE');
  for (const [i, title, val, c] of [
    [82, 'CORE', frame.hp + ' / ' + frame.maxHp, red],
    [140, 'SCRAP', frame.scrap, amber],
    [190, 'WAVE', pad(frame.wave) + ' / 05', aqua],
  ]) {
    label(i, 5, title, pale);
    label(i + title.length * 3 + 4, 5, val, c);
  }
  control('pause', 249, 2, 23, 9, paused || menu ? 'PLAY' : 'PAUSE', paused || menu);
  for (const [id, i, w] of [
    [1, 274, 17],
    [1.5, 292, 21],
    [2, 314, 17],
  ])
    control(id, i, 2, w, 9, id + 'x', speed === id);
  control('menu', 357, 2, 33, 9, 'MENU', menu);
  fill(side, 14, C - side, R - 14, navy);
  for (let j = 14; j < R; j++) ink(side, j, '\u2502', line);
  ink(side, 13, '\u252c', line);
  box(side - 56, 18, 51, 9, line, dark);
  label(side - 51, 21, 'ISLAND  000001', pale);
  sections(20, 'BUILD');
  const row = (j, title, note, cost, col, sprite) => {
    const i = side + 5;
    box(i, j, 75, 15, line, card);
    art(i + 4, j + 3, sprite, col, mix(col, ice, 0.27), mix(navy, col, 0.75));
    label(i + 20, j + 3, title, ice);
    label(i + 20, j + 9, note, col, 'start', false);
    if (cost) label(i + 71, j + 3, cost, amber, 'end');
  };
  row(
    26,
    'GUNNER',
    'Ranged fire',
    60,
    teal,
    '    \u250c\u2500\u2510;  \u250f\u2501\u2534\u2501\u2513; \u250c\u252b * \u2523\u2501\u2501\u2501\u2513; \u2514\u252b   \u2523\u2501\u2501\u2501\u251b;  \u2517\u2533\u2501\u2533\u251b; \u250c\u2500\u2518 \u2514\u2500\u2500\u2510;\u2571   \u2500    \u2572;\u2514\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2518',
  );
  row(
    43,
    'FOUNDATION',
    'Open rough land',
    20,
    amber,
    ';    \u2571\u2500\u2572;  \u2571\u2500   \u2500\u2572;\u2571\u2500   \u25c7   \u2500\u2572;\u2572\u2500       \u2500\u2571;\u2502 \u2572\u2500   \u2500\u2571 \u2502;\u2572\u2500  \u2572\u2500\u2571  \u2500\u2571;  \u2572\u2500   \u2500\u2571;    \u2572\u2500\u2571',
  );
  sections(63, 'RELICS');
  row(
    69,
    'OVERCLOCK',
    '+25% fire rate',
    0,
    teal,
    '      \u2571\u2571;     \u2571\u2571;    \u2571\u2571;   \u2571\u2571;  \u2571\u2501\u2501\u2501\u2501\u2501\u2571;      \u2571\u2571;     \u2571\u2571;    \u2571\u2571;   \u2571\u2571',
  );
  row(
    86,
    'EMBER',
    '+50% damage',
    0,
    flame,
    '     \u2571\u2572;     \u2502 \u2572;  \u2571\u2572\u2571   \u2572; \u2571       \u2572; \u2502  \u2571\u2572   \u2502; \u2502 \u2571 *\u2572  \u2502; \u2572 \u2572  \u2571  \u2571;  \u2572 \u2572\u2571  \u2571;   \u2500\u2500\u2500\u2500\u2500',
  );
  row(
    103,
    'PRISM',
    '+25% range',
    0,
    lilac,
    '     *;   \u2571\u2500 \u2500\u2572;  \u2571 \u2571\u2500\u2572 \u2572; \u2571 \u2571   \u2572 \u2572;\u25c6 \u2502  *  \u2502 \u25c6; \u2572 \u2572   \u2571 \u2571;  \u2572 \u2572\u2500\u2571 \u2571;   \u2572\u2500 \u2500\u2571;     *',
  );
  sections(125, 'NEXT WAVE');
  label(side + 80, 125, '05', aqua, 'end');
  label(side + 5, 132, '4 heavies + 18 guards', ice, 'start', false);
  label(side + 5, 138, '20 scouts', ice, 'start', false);
  box(side + 5, 146, 75, 12, 0x336e7d, 0x123242);
  label(side + 11, 150, frame.remaining + ' LEFT', ice);
  label(side + 73, 150, 'IN ' + Math.ceil(frame.nextIn / 20) + ' S', aqua, 'end');
  box(5, R - 14, 67, 10, line, dark);
  label(10, R - 11, 'WAVE 04  /  REPLAY', aqua);
  if (menu) drawMenu();
  screen.raster(pixels);
  ctx.putImageData(im, 0, 0);
  if (!singleGrid)
    for (const [i, j, s, c, bold] of labels) {
      ctx.font = (bold ? 'bold ' : '') + '15px monospace';
      ctx.fillStyle = css(c);
      ctx.textBaseline = 'alphabetic';
      for (let k = 0; k < s.length; k++) ctx.fillText(s[k], i * 4 + k * 8, j * 5 + 13, 8);
    }
}

function drawMenu() {
  for (let k = 1; k < screen.words.length; k += 3) {
    screen.words[k] = mix(screen.words[k], dark, 0.65);
    screen.words[k + 1] = mix(screen.words[k + 1], dark, 0.65);
  }
  labels = labels.map(([i, j, s, c, w]) => [i, j, s, mix(c, dark, 0.65), w]);
  areas = areas.filter((item) => item.id === 'menu');
  const x = (side / 2 - 78) | 0,
    y = 34;
  box(x, y, 156, 98, teal, navy);
  run(x + 6, y, '\u2500\u2524', teal);
  fill(x + 8, y - 1, singleGrid ? 31 : 22, 3, navy);
  label(x + 10, y - 1, 'ISLAND 01', teal);
  run(x + (singleGrid ? 39 : 30), y, '\u251c\u2500', teal);
  label(x + 10, y + 11, 'BATTLE PAUSED', ice);
  label(x + 146, y + 11, '04 / 05', aqua, 'end');
  run(x + 10, y + 18, '\u2500'.repeat(136), line);
  label(x + 10, y + 25, 'FIELD MANUAL', teal);
  for (const [off, s] of [
    [34, 'Hold the blue Core for five waves.'],
    [40, 'Attackers enter at the orange flags.'],
    [51, 'Place a relic beside a Gunner to boost it.'],
    [57, 'Diagonal neighbours count.'],
    [68, 'Reposition relics freely during combat.'],
  ]) {
    label(x + 10, y + off, s, pale, 'start', false);
  }
  control('back', x + 10, y + 79, 64, 12, 'RESUME', true);
  control('reset', x + 80, y + 79, 66, 12, 'REPLAY WAVE');
}
function change(id) {
  if (id === 'pause') {
    paused = menu ? false : !paused;
    menu = false;
  }
  if (id === 'menu') menu = !menu;
  if (id === 'back') {
    menu = false;
    paused = false;
  }
  if (id === 'reset') {
    time = 1;
    paused = menu = false;
  }
  if (typeof id === 'number') speed = id;
  if (id === 'a' || id === 'b') singleGrid = id === 'a';
  $('a').setAttribute('aria-pressed', singleGrid);
  $('b').setAttribute('aria-pressed', !singleGrid);
  $('m').textContent = menu ? 'Close menu' : 'Menu';
  $('p').textContent = paused || menu ? 'Play' : 'Pause';
  for (const btn of document.querySelectorAll('[data-rate]'))
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.rate) === speed));
  if (id === 'menu' || id === 'back' || id === 'reset' || id === 'pause') focusScene();
  $('meta').textContent =
    (singleGrid ? 'A   4\u00d75 shared grid' : 'B   4\u00d75 art + 8\u00d715 type') +
    '   /   ' +
    speed +
    '\u00d7';
  render();
}
for (const k of ['a', 'b', 'm', 'p', 'reset']) $(k).onclick = () => change({ m: 'menu', p: 'pause' }[k] || k);
addEventListener('keydown', (e) => {
  const id = {
    a: 'a',
    b: 'b',
    ' ': 'pause',
    m: 'menu',
    escape: menu ? 'menu' : null,
    1: 1,
    2: 1.5,
    3: 2,
    r: 'reset',
  }[e.key.toLowerCase()];
  if (id != null) {
    e.preventDefault();
    if (!e.repeat) change(id);
  }
});
function hit(e) {
  const x = (e.offsetX * C) / cv.clientWidth,
    y = (e.offsetY * R) / cv.clientHeight;
  return areas.find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)?.id;
}
cv.onpointermove = (e) => {
  const q = hit(e);
  if (q !== hover) {
    hover = q;
    cv.style.cursor = q ? 'pointer' : 'auto';
    render();
  }
};
cv.onclick = (e) => {
  const q = hit(e);
  if (q) change(q);
};
let last = performance.now();
function tick(now) {
  if (!paused && !menu) {
    time += (Math.min(100, now - last) * speed) / 50;
    if (time >= film.length - 2) time = 1;
    render();
  }
  last = now;
  requestAnimationFrame(tick);
}
const holder = $('viewport');
function focusScene() {
  if (!holder.classList.contains('large')) return;
  holder.scrollLeft = (menu ? 622 : 792) - holder.clientWidth / 2;
  holder.scrollTop = 410 - holder.clientHeight / 2;
}
$('native').onclick = () => {
  const large = holder.classList.toggle('large');
  $('native').textContent = large ? 'Fit' : 'Full size';
  $('tip').textContent = large
    ? 'Drag the scene to inspect the lettering.'
    : 'Wave 4 replay \u00b7 Switch A and B during combat or in the menu.';
  focusScene();
};
for (const button of document.querySelectorAll('[data-rate]')) {
  button.onclick = () => change(Number(button.dataset.rate));
}
addEventListener('resize', focusScene);

change('a');
requestAnimationFrame(tick);
