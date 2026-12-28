/* global document, location, addEventListener, matchMedia, requestAnimationFrame */
import { generateCellIsland } from '@ascii-defense/engine';
import { World, ring } from '../../packages/view/src/crossing/projection';
import { Sheet, GW, GH, mix } from '../../packages/view/src/crossing/glyphs';
import { Landscape } from '../../packages/view/src/crossing/landscape';
import { poses } from '../../packages/view/src/crossing/traffic';
import { Traffic } from '../../packages/view/src/crossing/study/Traffic';
import { turret } from '../../packages/view/src/crossing/study/turrets';

const $ = (q) => document.querySelector(q);
const map = generateCellIsland(1);
const land = new Landscape(map);
const formations = new Traffic();
const { floor, abs, min, sin } = Math;
// Pick a true bend with two straight approaches so the weak point opens in frame.
const road = map.routes[0];
const track = road.map((id) => land.sites[id]);
const corner = track.findIndex(
  (p, i) =>
    i >= 3 &&
    i + 3 < track.length &&
    (track[i + 1].x - track[i - 1].x) * (track[i + 1].y - track[i - 1].y) !== 0 &&
    abs(track[i - 2].id - p.id) === 2 * abs(track[i - 1].id - p.id),
);
const bend = track[corner];
const centre = (world, p) => world.screen([p.x, p.y, p.z]);
let wide = false;
const studies = {
  enemies: {
    title: 'Read the opening',
    intro:
      'Follow the Hinge into the bend. Its plates open for one cell of travel. The Guard behind it keeps its shield.',
    a: 'Live · moving plates',
    b: 'Study · bright split plates',
    legend:
      'Staged column on C000001. Compare the same moment up close and in the wider view, which approaches play scale on a landscape tablet.',
    watch: 'Can you spot the vulnerable moment without following the Hinge from the start?',
    next: 'terrain',
    link: 'Terrain',
    draw: enemies,
  },
  terrain: {
    title: 'Soften the seams',
    intro:
      'Let grass and gravel meet along irregular edges. Keep a clean road and a reliable patch of colour at every build site.',
    a: 'Live · outlined ground',
    b: 'Study · broken edges',
    legend:
      'One patch of island C000001. The terrain types, elevation and clickable areas are identical. Green is ready. Brown needs a foundation.',
    watch: 'Can you still count the usable cells next to the bend?',
    next: 'towers',
    link: 'Towers',
    draw: terrain,
  },
  towers: {
    title: 'Give zoom a job',
    intro:
      'Compare a Siege Mortar, a Relay Tesla and a Cluster Missile. With more glyphs in the same space, the barrel, fork and launch tubes can separate.',
    a: 'Live method · magnified',
    b: 'Study · 3× denser grid',
    legend:
      'Same camera and footprint on a test platform. B redraws the entire scene with smaller glyphs and adds close-up parts. Game performance at this density is untested.',
    watch: 'Which details help identify a specialisation, and which turn into visual noise?',
    next: 'enemies',
    link: 'Enemies',
    draw: towers,
  },
};
// Capture a rectangle of the same global sheet for both treatments.
function crop(w, [x, y], cols, rows) {
  const sheet = new Sheet(cols, rows);
  const left = floor(x - cols / 2),
    top = floor(y - rows / 2);
  for (let j = 0; j < rows; j++) {
    const k = ((top + j) * w.cols + left) * 3;
    sheet.words.set(w.words.subarray(k, k + cols * 3), j * cols * 3);
  }
  return sheet;
}
function walker(kind, id, d) {
  const i = floor(d),
    a = track[i],
    b = track[i + 1];
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const turning =
    (track[i - 1].x !== b.x && track[i - 1].y !== b.y && d - i < 0.5) ||
    (a.x !== track[i + 2].x && a.y !== track[i + 2].y && d - i >= 0.5);
  return {
    kind,
    id,
    x: a.x + (d - i) * dx,
    y: a.y + (d - i) * dy,
    dx,
    dy,
    open: kind === 'hinge' && turning,
    shield: kind === 'guard' ? 1 : 0,
    maxShield: 1,
    hp: 1,
    maxHp: 1,
  };
}
function enemies(study, t) {
  const world = land.world;
  world.begin();
  const group = [];
  for (let k = -5; k <= 5; k++) {
    const d = corner + (t / 1100 + k * 2.19);
    if (d < 1 || d >= track.length - 2 || abs(d - corner) > 4.5) continue;
    group.push(walker('hinge', 20 + k * 2, d));
    if (d > 2) group.push(walker('guard', 19 + k * 2, d - 0.92));
  }
  formations.draw(world, map, group, [], new Map(), t, floor(t / 50), false);
  if (study) {
    for (const { body, i, j } of poses(world, map, group).values()) {
      if (body.kind !== 'hinge') continue;
      for (const side of [-1, 1]) {
        const plate = i + side * (body.open ? 2 : 1);
        world.put(plate, j - 1, side < 0 ? '/' : '\\', 0xffb58e, 0x28152c);
        world.put(plate, j + 1, side < 0 ? '\\' : '/', 0xffb58e, 0x28152c);
        world.put(plate, j, side < 0 ? '[' : ']', 0xffb58e, 0x28152c);
      }
      if (!body.open) continue;
      for (const side of [-1, 1]) {
        world.put(i + side * 2, j, side < 0 ? '<' : '>', 0xfff3bb, 0x582439);
        world.put(i + side, j, '-', 0xffc358, 0x35182c);
        world.put(i, j + side, side < 0 ? '^' : 'v', 0xffffda, 0xe64b11);
      }
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          world.put(i + a, j + b, a === b ? '\\' : '/', 0x642817, 0xffb746);
          world.put(i + 2 * a, j + b, a === b ? '\\' : '/', 0xffd77c, 0x531e35);
        }
      world.put(i, j, '◆', 0x391025, 0xffffb9);
    }
  }
  return crop(world, centre(world, bend), wide ? 135 : 63, wide ? 60 : 28);
}

function terrain(study) {
  const w = land.world;
  w.begin();
  const grass = (p) => p && ['ready', 'rough'].includes(p.terrain);
  if (study) {
    const source = w.words.slice();
    for (const site of land.sites) {
      if (!grass(site)) continue;
      const [cx, cy] = centre(w, site);
      for (const k of land.cells[site.id]) {
        const x = k % w.cols,
          y = floor(k / w.cols);
        if (abs(cx - x - 0.5) < 2.6 && abs(cy - y - 0.5) < 1.15) continue;
        const hash = abs(sin(x * 73.9 + y * 53.7) * 417.8) % 1;
        const distances = [1, -1, w.cols, -w.cols, w.cols + 1, -w.cols - 1, 2, -2, 2 * w.cols, -2 * w.cols];
        const step = distances.find((d) => w.ground[k + d] !== site.id && grass(land.sites[w.ground[k + d]]));
        if (!step) continue;
        const other = w.ground[k + step],
          end = land.sites[other];
        const b = source[3 * k + 2],
          ink = source[(k + step) * 3 + 2];
        const edge = abs(step) === 1 || abs(step) === w.cols;
        const amount = (edge ? 0.54 : 0.35) * hash;
        const c = mix(b, ink, amount);
        const contrast = site.terrain !== end.terrain;
        if (!contrast && !edge) continue;
        const mark = hash > 0.81 ? (site.terrain === 'rough' ? 'o' : '/') : hash > 0.57 ? '.' : ' ';
        w.put(x, y, mark, mix(ink, 0xcbe789, contrast ? 0.33 : 0.18), c);
      }
    }
  }
  return crop(w, centre(w, bend), 117, 52);
}

class DenseWorld extends World {
  constructor(density) {
    super(5 * density, 5 * density);
    this.density = density;
  }
  screen(p) {
    return super.screen(p.map((n) => n * this.density));
  }
}
function towers(study, t) {
  const d = study ? 3 : 1;
  const w = new DenseWorld(d);
  for (let i = 0; i < w.words.length; i += 3) w.words[i + 2] = 0x091e2c;
  const x = 2.5,
    y = 2.5;
  for (let j = 0; j < 3; j++) {
    const tx = x + (j - 1) * 1.45;
    const site = { id: j + 1, x: tx, y, z: 0 };
    w.prism(tx, y, -0.24, 0.62, 0.24, [0x204248, 0x193139, 0x112630, 0x4c7375, 0x244a4a], 4);
    w.trace(ring(tx, y, 0.01, 0.54), 0x406361);
    const kind = ['mortar', 'tesla', 'missile'][j];
    const tip = turret(
      w,
      site,
      { kind, branch: ['siege', 'relay', 'cluster'][j], angle: 0, relics: [] },
      50,
      t,
    );
    if (!study) continue;
    const metal = 0x90c4d5,
      dark = 0x0a182a,
      gold = 0xffcb71;
    // At this density the barrel lining, insulators and individual tubes get geometry.
    if (j === 0) {
      w.trace(ring(...tip, 0.21, 12), gold);
      w.trace(ring(...tip, 0.125, 12), 0xb76934);
      for (const side of [-1, 1]) {
        const base = [tx, y + side * 0.23, 0.32],
          top = [tx + 0.21, y + side * 0.23, 0.83];
        w.line(base, top, 0xf09442);
        w.plate(...base, 0.058, dark, gold, 6);
      }
      for (let a = 0; a < 7; a++) {
        const px = tx + 0.235 * Math.cos(a * 0.46),
          py = y + 0.235 * Math.sin(a * 0.46);
        w.line([px, py, 0.25], [px, py, 0.41], a % 2 ? 0x532a24 : gold);
      }
    } else if (j === 1) {
      for (const side of [-1, 1]) {
        const pole = [tx + side * 0.24, y, tip[2] + 0.11];
        w.line([tx, y, tip[2] - 0.13], pole, 0xe6bcff);
        w.prism(...pole, 0.087, 0.09, [0xb16beb, 0x7844b7, 0x52407f, 0xffdbff, 0xdcaaff], 8);
        w.token([pole[0], pole[1], pole[2] + 0.1], '*', 0xffffff, 0xaa58de);
      }
      for (let p = 0; p < 3; p++)
        w.trace(ring(tx, y, 0.29 + p * 0.119, 0.242 - p * 0.027, 12), p % 2 ? 0x945ad0 : 0xedbbff);
    } else {
      for (const dx of [-0.125, 0.125])
        for (const dy of [-0.245, 0, 0.245]) {
          const tube = [tx + dx, y + dy, 0.695];
          w.plate(...tube, 0.105, dark, 0xffb38d, 8);
          w.token(tube, '^', 0xffefcf, 0xb43b2f);
        }
      for (let r = 0; r < 3; r++)
        w.line([tx - 0.125, y + 0.39, 0.43 + 0.055 * r], [tx + 0.125, y + 0.39, 0.43 + 0.055 * r], dark);
    }
    for (const n of [-0.15, 0, 0.15]) w.token([tx + n, y + 0.315, 0.1], '|', metal, dark);
    for (const side of [-1, 1]) {
      w.token([tx + side * 0.47, y + 0.45, 0.01], '+', metal);
    }
  }
  return crop(w, w.screen([x, y, 0.41]), 63 * d, 28 * d);
}
function paint(canvas, sheet) {
  const width = sheet.cols * GW,
    height = sheet.rows * GH;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(width, height);
  sheet.raster(new Uint32Array(image.data.buffer));
  ctx.putImageData(image, 0, 0);
}
let study,
  paused = matchMedia('(prefers-reduced-motion: reduce)').matches,
  t = 0,
  previous = 0;
function show() {
  const key = location.hash.slice(1);
  study = Object.hasOwn(studies, key) ? studies[key] : studies.enemies;
  $('h1').textContent = study.title;
  for (const id of ['intro', 'legend', 'watch']) $('#' + id).textContent = study[id];
  $('#before').textContent = study.a;
  $('#after').textContent = study.b;
  $('#advance').textContent = study.link + ' >';
  $('#advance').href = '#' + study.next;
  for (const a of document.querySelectorAll('nav a')) {
    if (studies[a.hash.slice(1)] === study) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  $('.controls').hidden = study !== studies.enemies;
  $('#scale').hidden = $('#motion').hidden = study !== studies.enemies;
  $('#scale').textContent = wide ? 'Close up' : 'Wider view';
  $('#motion').textContent = paused ? 'Play' : 'Pause';
  draw();
}
function draw() {
  document.querySelectorAll('canvas').forEach((canvas, i) => paint(canvas, study.draw(i === 1, t)));
}
function step(now) {
  if (now - previous >= 1000 / 30) {
    if (!paused && study === studies.enemies) {
      t = (t + min(80, now - previous)) % 2409;
      draw();
    }
    previous = now;
  }
  requestAnimationFrame(step);
}
$('#scale').onclick = () => {
  wide = !wide;
  show();
};
$('#motion').onclick = () => {
  paused = !paused;
  show();
};
addEventListener('hashchange', show);
show();
requestAnimationFrame(step);
