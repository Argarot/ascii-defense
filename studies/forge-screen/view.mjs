/* global document, requestAnimationFrame, devicePixelRatio, ResizeObserver */
import { board, run, purchases, hands, core, reach, hz } from './model.mjs';

const get = (id) => document.getElementById(id);
const text = (id, s) => {
  get(id).textContent = s;
};
const canvas = get('field'),
  ctx = canvas.getContext('2d');
const offers = {
  skip: ['Skip', 'Both towers keep their base attacks. The earned Scrap still buys either tower.'],
  rivets: [
    'Rivets',
    'The first Press embeds up to three pins per target. When it dies, each pin shoots the next enemy up to 2½ cells behind it.',
  ],
  extractor: [
    'Extractor',
    'The new tower pulls pins from survivors on hit. With no Rivets fitted this part has nothing to pull.',
  ],
  both: [
    'Both',
    'The first Press embeds pins. The second tower rips them out on hit, shooting followers early. Any pins left fire on death.',
  ],
  imprint: [
    'Imprint',
    'A variation on Echo. Death leaves the same delayed burst if the first Press hit that enemy less than a second ago. Any attack can finish it.',
  ],
  echo: [
    'Echo',
    'Each kill by the first Press leaves a gold mark. After 0.75 seconds it hits everything within 1¼ cells. Watch who gets the kill.',
  ],
};
let map,
  replay,
  hand = 'skip',
  buy = null,
  cursor = 0,
  playing = false,
  threat;
const makeButton = (where, label, fn) => {
  const b = document.createElement('button');
  b.textContent = label;
  b.onclick = fn;
  where.append(b);
  return b;
};
const options = hands.map((h) =>
  makeButton(get('hands'), offers[h][0], () => {
    hand = h;
    choose();
  }),
);
function scenario() {
  map = board(+get('seed').value);
  threat = get('threat').value;
  text('difficulty', map.seed < 43 ? 'WIDE GAPS · 44 HP ESCORTS' : 'TIGHT GAPS · 60 HP ESCORTS');
  text(
    'forecast',
    'Four groups of one Shell [■] and three escorts. ' +
      (threat === 'mender'
        ? 'Menders [+] repair a wounded ally ahead every 0.75 seconds.'
        : 'Bolters [»] sprint on their first nonlethal hit.'),
  );
  get('matrix').replaceChildren();
  for (const h of hands) {
    const tr = get('matrix').insertRow();
    const th = document.createElement('th');
    th.textContent = offers[h][0];
    tr.append(th);
    for (const p of purchases) {
      const r = run(map, threat, p, h).result;
      const b = makeButton(tr.insertCell(), r.breaches + (r.held ? ' · held' : ' · lost'), () => {
        hand = h;
        choose(p);
      });
      b.setAttribute('aria-label', offers[h][0] + ' + ' + p + ' · ' + b.textContent);
      b.dataset.key = h + p;
    }
  }
  choose();
}
function choose(p = null, early = false) {
  buy = p;
  replay = run(map, threat, p || 'press', hand, true);
  if (!p) {
    replay.frames.length = replay.decision;
    replay.events = replay.events.filter((e) => e.tick < replay.decision);
  }
  text('description', offers[hand][1]);
  options.forEach((b, i) => b.setAttribute('aria-pressed', hands[i] === hand));
  for (const name of purchases) get(name).setAttribute('aria-pressed', name === p);
  for (const b of get('matrix').querySelectorAll('button'))
    b.setAttribute('aria-pressed', b.dataset.key === hand + p);
  text(
    'trace',
    replay.events
      .map(
        (e) =>
          e.tick +
          '  ' +
          e.action +
          '  ' +
          Object.entries(e)
            .slice(2)
            .map(([k, v]) => k + '=' + v)
            .join(' '),
      )
      .join('\n'),
  );
  get('seek').max = replay.frames.length - 1;
  cursor = early ? 0 : p ? replay.decision : replay.decision - 1;
  playing = early || !!p;
  paint();
}

const teal = '#73f0c9',
  gold = '#ffd68d',
  red = '#ff907a',
  ice = '#a6cdff';
function draw(frame) {
  const box = canvas.getBoundingClientRect(),
    ratio = devicePixelRatio || 1;
  const W = Math.round(box.width * ratio),
    H = Math.round(box.height * ratio);
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const route = map.route.map(map.xy);
  const xs = route.map((p) => p.x),
    ys = route.map((p) => p.y);
  const x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    y0 = Math.min(...ys),
    y1 = Math.max(...ys);
  const scale = Math.min(W / (x1 - x0 + 4), H / (y1 - y0 + 4));
  ctx.translate(W / 2 - (scale * (x0 + x1)) / 2, H / 2 - (scale * (y0 + y1)) / 2);
  ctx.scale(scale, scale);
  function circle(a, r, c, fill = false) {
    ctx.strokeStyle = ctx.fillStyle = c;
    ctx.lineWidth = 0.08;
    ctx.beginPath();
    ctx.arc(a.x, a.y, r, 0, Math.PI * 2);
    if (fill) ctx.fill();
    else ctx.stroke();
  }
  function line(a, b, c, w = 0.1) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  function glyph(a, s, c, size = 0.92) {
    ctx.font = 'bold ' + size + 'px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c;
    ctx.fillText(s, a.x, a.y + 0.05);
  }
  for (const [i, type] of map.cells.entries()) {
    if (type === 'void') continue;
    const a = map.xy(i);
    ctx.fillStyle = type === 'water' ? '#123541' : '#162c2c';
    ctx.fillRect(a.x - 0.49, a.y - 0.49, 0.98, 0.98);
    glyph(a, { forest: '♠', mountain: '^', water: '~', rough: ':' }[type] || '·', '#396060', 0.76);
  }
  for (let i = 1; i < route.length; i++) line(route[i - 1], route[i], '#476266', 0.88);
  for (const a of route) glyph(a, '·', '#8aa29d');
  glyph(route[0], '▼', red);
  glyph(route.at(-1), '◆', gold, 1.35);
  const built = frame.wave === 2 && buy;
  for (const [i, a] of map.pads.entries()) {
    const c = i ? ice : teal;
    circle(a, reach, i ? '#a6cdff15' : '#73f0c912', true);
    circle(a, reach, i ? '#a6cdff55' : '#73f0c955');
    ctx.fillStyle = c;
    ctx.fillRect(a.x - 0.53, a.y - 0.53, 1.06, 1.06);
    glyph(a, !i ? 'P' : built ? buy[0].toUpperCase() : '+', '#092124', 1.04);
  }
  for (const e of frame.echoes) {
    circle(e, 1.25, gold);
    glyph(e, '*', gold);
  }
  for (const r of frame.rings) circle(map.pads[1], r, ice);
  for (const u of frame.units) {
    circle(u, 0.46, '#301a18', true);
    glyph(u, { shell: '■', mender: '+', bolter: '»' }[u.kind], u.rush > frame.tick ? gold : red, 1.1);
    ctx.fillStyle = red;
    ctx.fillRect(u.x - 0.44, u.y - 0.58, (0.88 * u.hp) / u.max, 0.09);
    ctx.fillStyle = gold;
    for (let k = 0; k < u.pins; k++) ctx.fillRect(u.x - 0.37 + 0.29 * k, u.y + 0.4, 0.15, 0.2);
  }
  for (const s of frame.shots) line(s.a, s.b, { pin: gold, press: teal, heal: '#ff75aa' }[s.kind], 0.13);
}
function paint() {
  const i = Math.floor(cursor),
    f = replay.frames[i],
    end = i === replay.frames.length - 1;
  if (end) {
    playing = false;
  }
  get('seek').value = i;
  text('core', Math.max(0, core - f.breaches) + ' / ' + core);
  text('leaks', f.breaches);
  text('scrap', f.scrap);
  text('phase', f.wave + ' / 2');
  text('clock', (f.tick / hz).toFixed(2) + ' s');
  text(
    'status',
    end
      ? buy
        ? f.breaches >= core
          ? 'Core lost'
          : 'Core held'
        : 'Drop earned'
      : f.wave === 1
        ? 'Earning the drop'
        : offers[hand][0] + ' + ' + buy[0].toUpperCase() + buy.slice(1),
  );
  text('play', playing ? 'Pause' : end ? 'Replay' : 'Play');
  get('burst').hidden = !replay.events.some((e) => e.action === 'echo');
  const count = (action) => replay.events.filter((e) => e.tick <= i && e.action === action).length;
  text(
    'readout',
    f.wave === 1
      ? count('kill') + ' / 3 opening kills'
      : count('embed') + ' pins · ' + count('pull') + ' pulled · ' + count('echo') + ' echoes',
  );
  draw(f);
}
for (const id of ['threat', 'seed']) get(id).onchange = scenario;
for (const p of purchases) get(p).onclick = () => choose(p);
get('opening').onclick = () => choose(null, true);
get('reset').onclick = () => choose();
get('play').onclick = () => {
  if (cursor >= replay.frames.length - 1) cursor = buy ? replay.decision : 0;
  playing = !playing;
  paint();
};
const seek = (i) => {
  cursor = i;
  playing = false;
  paint();
};
get('end').onclick = () => seek(replay.frames.length - 1);
get('contact').onclick = () =>
  seek(replay.events.find((e) => e.action === 'hit' && e.tick >= (buy ? replay.decision : 0)).tick);
get('burst').onclick = () => seek(replay.events.find((e) => e.action === 'echo').tick);
get('seek').oninput = () => seek(+get('seek').value);
let last = 0;
function loop(now) {
  if (playing) {
    cursor = Math.min(
      replay.frames.length - 1,
      cursor + (Math.min(100, now - last) / 1000) * hz * Number(get('speed').value),
    );
    paint();
  }
  last = now;
  requestAnimationFrame(loop);
}
scenario();
new ResizeObserver(() => draw(replay.frames[Math.floor(cursor)])).observe(canvas);
requestAnimationFrame(loop);
