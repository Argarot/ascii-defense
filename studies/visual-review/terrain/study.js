/* global document, addEventListener, requestAnimationFrame, location, URLSearchParams, matchMedia, performance */
import { TICK_HZ } from '@ascii-defense/engine';
import { stage } from '../characters/render';
import { sample, first, duration } from '../characters/reel';
import { landscape, placement } from './ground';

const $ = (q) => document.querySelector(q);
const canvas = $('canvas');
const player = stage(canvas),
  { view } = player;
// Reserve the same headroom in all treatments for the tallest grove.
view.bounds.y -= 26;
view.bounds.h += 34;
const params = new URLSearchParams(location.search);
const captions = {
  current: 'Current · Outlined sites and individual pads',
  meadow: 'Meadow · Grass verges, worn tracks and pools',
  terrace: 'Terraces · Rock shelves, cuts and retaining walls',
  ruins: 'Ruins · Broken paving and overgrown masonry',
};
const crops = { fit: null, grove: [6, 6, 2.7], bend: [11, 13, 2.2], shore: [12, 22, 2.7] };
const cache = new Map();
let time = 6000,
  last = performance.now(),
  paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
let look,
  camera = 'fit',
  battle = params.has('combat'),
  grid = false,
  props = true,
  raised = true,
  focus = -1,
  frame;
const play = $('#play'),
  scrub = $('input');
scrub.max = duration * 1000 - 1;
function addLayers(land) {
  const water = land.animate.bind(land);
  land.animate = (ms) => {
    if (!props && land.simple) land.world.words.set(land.simple);
    water(ms);
    if (grid) placement(land, frame, focus);
    // Tapping a site keeps just its footprint visible outside build mode.
    if (focus >= 0) {
      const { world: w } = land;
      for (const k of land.cells[focus]) {
        const i = k % w.cols,
          j = Math.floor(k / w.cols);
        const side = w.ground[k - 1] !== focus || w.ground[k + 1] !== focus;
        if (side || w.ground[k - w.cols] !== focus || w.ground[k + w.cols] !== focus)
          w.put(i, j, side ? '/' : '─', 0xffedb1);
        else w.tint(i, j, 0xffdb7b, 0.24);
      }
    }
  };
  return land;
}
cache.set('current', addLayers(view.land));
function draw() {
  const tick = first + (time * TICK_HZ) / 1000;
  frame = sample(tick);
  if (!battle)
    frame = { ...frame, guns: [], enemies: [], shots: [], projectiles: [], foundations: [], relics: {} };
  player.draw(frame, (tick * 1000) / TICK_HZ, 'machine', false, view.scale / view.fit >= 2);
  $('output').textContent = (time / 1000).toFixed(1) + 's';
  scrub.value = time;
}
const press = (button, on) => button.setAttribute('aria-pressed', String(on));
function update() {
  for (const [key, item] of Object.entries({ look, camera, scene: battle ? 'battle' : 'quiet' })) {
    for (const b of document.querySelectorAll('[data-' + key + ']')) press(b, b.dataset[key] === item);
  }
  press($('#build'), grid);
  press($('#props'), props && look !== 'current');
  $('#props').disabled = $('#relief').disabled = look === 'current';
  press($('#relief'), raised && look !== 'current');
  play.textContent = paused ? 'Play' : 'Pause';
  $('#caption').textContent = grid ? '+ Ready    # Needs a foundation' : captions[look];
  draw();
  const p = view.land.sites[focus];
  const occupied =
    p && (Object.values(frame.relics).includes(p.id) || frame.guns.some((g) => g.cell === p.id));
  $('#tip').textContent = p
    ? `${Math.floor(p.x)}, ${Math.floor(p.y)} · ${occupied ? 'occupied' : p.terrain === 'rough' ? 'needs foundation' : p.terrain}`
    : 'Drag to pan · Tap to inspect';
}
function select(key) {
  look = key;
  const id = key === 'current' || raised ? key : key + '-low';
  if (!cache.has(id)) cache.set(id, addLayers(landscape(cache.get('current'), key, raised)));
  view.land = cache.get(id);
  // All landscapes share one raster buffer. Invalidate on every switch.
  view.land.world.previous.fill(0xffffffff);
  update();
}
function aim(lens) {
  camera = lens;
  view.reset();
  const crop = crops[lens];
  if (crop) {
    const [x, y, z] = crop;
    view.zoom(z, 0, 0);
    const [u, v] = view.land.world.screen([x + 0.5, y + 0.5, 0]);
    const point = { x: view.left + u * 4 * view.scale, y: view.top + v * 5 * view.scale };
    view.pan(view.width / 2 - point.x, view.height / 2 - point.y);
  }
  update();
}
function fit() {
  player.fit(canvas.parentNode.clientWidth, canvas.parentNode.clientHeight);
  aim(camera || 'fit');
}
for (const b of document.querySelectorAll('[data-look]')) b.onclick = () => select(b.dataset.look);
for (const b of document.querySelectorAll('[data-camera]')) b.onclick = () => aim(b.dataset.camera);
for (const b of document.querySelectorAll('[data-scene]'))
  b.onclick = () => {
    battle = b.dataset.scene === 'battle';
    update();
  };
$('#relief').onclick = () => {
  raised = !raised;
  select(look);
};
$('#props').onclick = () => {
  props = !props;
  update();
};
$('#build').onclick = () => {
  grid = !grid;
  focus = -1;
  update();
};
play.onclick = () => {
  paused = !paused;
  last = performance.now();
  update();
};
scrub.oninput = () => {
  paused = true;
  time = Number(scrub.value);
  update();
};
let pointer;
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  pointer = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
};
canvas.onpointermove = (e) => {
  if (pointer?.id !== e.pointerId) return;
  const dx = e.clientX - pointer.x,
    dy = e.clientY - pointer.y;
  if (!pointer.moved && Math.hypot(dx, dy) < 5) return;
  view.pan(dx, dy);
  camera = '';
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.moved = true;
  update();
};
canvas.onpointerup = (e) => {
  if (pointer?.id !== e.pointerId) return;
  if (!pointer.moved) {
    const rect = canvas.getBoundingClientRect();
    const id = view.pick(e.clientX - rect.left, e.clientY - rect.top);
    focus = id === focus ? -1 : id;
    update();
  }
  pointer = null;
};
canvas.onpointercancel = () => {
  pointer = null;
};
function loop(now) {
  const dt = now - last;
  if (!paused && dt >= 1000 / 60 - 1) {
    time = (time + Math.min(100, dt)) % (duration * 1000);
    draw();
    last = now;
  }
  requestAnimationFrame(loop);
}
select(Object.hasOwn(captions, params.get('look')) ? params.get('look') : 'meadow');
fit();
if (Object.hasOwn(crops, params.get('camera'))) aim(params.get('camera'));
addEventListener('resize', fit);
requestAnimationFrame(loop);
