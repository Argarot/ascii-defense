/* global document,matchMedia,innerWidth,innerHeight,requestAnimationFrame,performance,location,URLSearchParams,addEventListener */
import { TICK_HZ, ENEMY } from '@ascii-defense/engine';
import { sample, duration, first, last } from './reel';
import { stage, portrait } from './render';
import { cast, example, hex } from './cast';

const $ = (s) => document.querySelector(s);
const studyInk = new URLSearchParams(location.search).has('ink');
if (studyInk) {
  document.body.classList.add('ink-study');
  document.title = 'ASCII Defence · Enemy silhouettes';
  $('h1').textContent = 'Enemy silhouettes';
  $('.meta span:last-child').textContent = '03';
  $('[role="group"]').innerHTML = `
   <button data-mode="shape">Colour + shape</button>
   <button data-mode="ink">No fill</button>
   <button data-mode="compact">Compact</button>
   <button data-mode="tiny">Tiny</button>`;
  $('.fit').outerHTML = `<div class="lens">
     <div role="group" aria-label="Camera">
       <button data-lens="fit">Fit</button>
       <button data-lens="scale">2× Scale</button>
       <button data-lens="detail">2× LOD</button>
     </div>
     <button id="face" aria-pressed="false">Original font</button>
   </div>`;
  $('.moments [data-tick="402"]').insertAdjacentHTML(
    'beforebegin',
    '<button data-tick="401">Shield up</button>',
  );
}
const field = stage($('#field'));
const guide = Object.keys(cast).map((kind) => {
  const node = document.createElement('div');
  node.className = 'portrait';
  const [, ink, , caption] = cast[kind];
  node.innerHTML =
    '<canvas aria-hidden="true"></canvas><div><b>' +
    ENEMY[kind].name +
    '</b><small>' +
    caption +
    '</small></div>';
  $('aside').append(node);
  return { kind, node, ink, paint: portrait(node.querySelector('canvas')) };
});
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let mode = studyInk ? 'compact' : 'shape',
  lens = 'fit',
  bitmap = false,
  speed = 1,
  time = (338 - first) / TICK_HZ;
const markers = [...document.querySelectorAll('[data-tick]')];
function draw() {
  const tick = Math.min(first + time * TICK_HZ, last - 0.001);
  const frame = sample(tick);
  const ms = (tick * 1000) / TICK_HZ;
  const detail = lens === 'detail';
  field.draw(frame, ms, mode, bitmap, detail);
  for (const { kind, paint } of guide) paint(example(kind, frame.enemies), ms, mode, bitmap, detail);
  $('#scrub').value = time;
  $('#time').textContent = time.toFixed(1) + 's';
}
function fit() {
  const width = Math.max(740, Math.min(884, innerWidth >= 981 ? innerWidth - 296 : innerWidth));
  const height =
    innerHeight > innerWidth
      ? Math.min(755, Math.max(620, innerHeight - 425))
      : Math.max(658, Math.min(705, innerHeight - 115));
  field.fit(width, height);
  field.camera(lens !== 'fit');
  draw();
}
function refresh() {
  if (studyInk) {
    const original = mode === 'shape';
    const canDetail = mode === 'compact' || mode === 'tiny';
    if (!canDetail && lens === 'detail') lens = 'scale';
    for (const b of document.querySelectorAll('[data-lens]')) {
      b.disabled = b.dataset.lens === 'detail' && !canDetail;
      b.setAttribute('aria-pressed', String(b.dataset.lens === lens));
    }
    $('#face').disabled = original;
    $('#face').setAttribute('aria-pressed', String(original || bitmap));
    const status = {
      shape: 'Earlier Colour + shape with cell backgrounds.',
      ink: 'Same glyphs and spacing, with transparent gaps.',
      compact: 'Open shapes up to five glyphs across.',
      tiny: 'Up to three glyphs across. Watch the shield break.',
    };
    const view =
      lens === 'detail'
        ? '2× LOD · Finer glyphs reveal more detail.'
        : lens === 'scale'
          ? '2× Scale · Enlarged original glyphs.'
          : 'Fit · ' + status[mode];
    $('footer span').textContent =
      'Island 43 · ' + view + (canDetail ? '' : ' LOD available on Compact and Tiny.');
  }
  for (const b of document.querySelectorAll('[data-mode]'))
    b.setAttribute('aria-pressed', String(mode === b.dataset.mode));
  for (const { node, ink } of guide) node.style.setProperty('--ink', mode === 'live' ? '#dbebf2' : hex(ink));
  $('#run').textContent = playing ? 'Pause' : 'Play';
  $('#speed').textContent = speed + '×';
  draw();
}
function seek(seconds) {
  playing = false;
  time = seconds;
  refresh();
}
$('#scrub').max = duration;
$('#scrub').oninput = (e) => seek(Number(e.target.value));
for (const btn of markers) btn.onclick = () => seek((Number(btn.dataset.tick) - first) / TICK_HZ);
$('#run').onclick = () => {
  playing = !playing;
  refresh();
};
$('#speed').onclick = () => {
  speed = speed === 1 ? 0.5 : speed === 0.5 ? 2 : 1;
  refresh();
};
for (const b of document.querySelectorAll('[data-mode]'))
  b.onclick = () => {
    mode = b.dataset.mode;
    refresh();
  };
for (const b of document.querySelectorAll('[data-lens]'))
  b.onclick = () => {
    lens = b.dataset.lens;
    field.camera(lens !== 'fit');
    refresh();
  };
if (studyInk)
  $('#face').onclick = () => {
    bitmap = !bitmap;
    refresh();
  };
addEventListener('resize', fit);
fit();
refresh();
let then = performance.now();
function animate(now) {
  if (playing && !document.hidden) {
    time = (time + (Math.min(100, now - then) * speed) / 1000) % duration;
    draw();
  }
  then = now;
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
