import { gunStats, GUN_COST, BRANCH_COST, TICK_HZ, type Island, type Frame } from '@ascii-defense/engine';
import { CrossingView } from '@ascii-defense/view';
import { $, shell, button, inspector, refresh, hint, gunAt, slotAt, tools, type Tool } from './hud';
import { icon } from './icons';
import { Motion } from './motion';
import type { Request, Update } from './protocol';
import './style.css';

$('app').innerHTML = shell();
const board = $('board') as HTMLCanvasElement;
const dialog = $('dialog') as HTMLDialogElement;
const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
const send = (data: Request) => worker.postMessage(data);
let frame: Frame, island: Island, view: CrossingView;
let motion = new Motion();
let tool: Tool | null = null;
let selected = -1,
  hover = -1,
  speed: 1 | 2 = 1;
let messageTimer = 0,
  busy = false;
let lastPanel = '',
  lastHud = '';
let time = 0;
let last = performance.now();
const fresh = () => crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
const mapId = () => String(island.seed).padStart(6, '0');
const done = () => frame?.phase === 'lost' || frame?.phase === 'won';

function notice(message: string) {
  $('message').textContent = message;
  $('message').hidden = false;
  clearTimeout(messageTimer);
  messageTimer = window.setTimeout(() => {
    $('message').hidden = true;
  }, 2200);
}
function close() {
  dialog.close();
  dialog.innerHTML = '';
}
function freeze() {
  if (frame?.phase === 'running') send({ type: 'pause' });
}
function showDialog(mode: 'menu' | 'new' | 'end' | 'error', error = '') {
  const end = mode === 'end',
    broken = mode === 'error';
  const title = broken
    ? 'Island unavailable'
    : end
      ? frame.phase === 'won'
        ? 'Core defended'
        : 'Core breached'
      : mode === 'new'
        ? 'Leave this island?'
        : frame.phase === 'planning'
          ? 'Field manual'
          : 'Paused';
  const body = broken
    ? '<p id="error"></p>'
    : end
      ? `<p>Wave ${frame.wave} of ${frame.waves} · ${frame.kills} defeated · ${frame.hp} Core HP</p>`
      : mode === 'new'
        ? '<p>This will end the current run and generate a new island.</p>'
        : `<div class="manual">
      <p>${icon('flag', 20)}<span>Defend the blue Core. Enemies enter at the two orange flags. Follow the lit roads.</span></p>
      <p>${icon('gun', 22)}<span>Build on green ground. Lay a foundation on rough earth. Select a Gunner to specialise or sell it.</span></p>
      <p>${icon('range', 21)}<span>Place each relic next to your Gunners. All eight neighbours count. Move relics for free.</span></p>
      <p>${icon('foe', 21)}<span>Waves follow automatically. Press Space to launch or pause, Esc to cancel and F to fit the island.</span></p>
    </div>`;
  dialog.innerHTML =
    `<small class="kicker">${broken ? 'ASCII DEFENCE' : 'ISLAND ' + mapId()}</small><h1 id="headline">${title}</h1>${body}` +
    (mode === 'menu'
      ? button(
          'resume',
          'Return to game',
          frame.phase === 'planning' ? 'Back to island' : 'Resume',
          'primary',
        )
      : '') +
    (mode === 'new' ? button('resume', 'Stay here', 'Stay here', 'secondary') : '') +
    (mode === 'menu' || end
      ? button('retry', 'Retry same island', 'Retry same island', end ? 'primary' : 'secondary')
      : '') +
    button('shuffle', 'Start a new island', 'New island', mode === 'new' || broken ? 'primary' : 'secondary');
  if (broken) $('error').textContent = error;
  if (!dialog.open) dialog.showModal();
}
function start(seed: number) {
  close();
  busy = true;
  $('island').textContent = 'SURVEYING';
  $('message').hidden = true;
  send({ type: 'new', seed });
}
function resume() {
  close();
  if (frame.phase === 'paused') send({ type: 'resume' });
}
function help() {
  const text = hint(frame, island, hover, selected, tool);
  if ($('tip').textContent !== text) $('tip').textContent = text;
}
function update() {
  if (!frame) return;
  const hud = [
    frame.phase,
    frame.hp,
    frame.scrap,
    frame.wave,
    frame.remaining,
    Math.ceil(frame.nextIn / TICK_HZ),
  ].join('/');
  if (hud !== lastHud) {
    lastHud = hud;
    refresh(frame);
    const pause = $('app').querySelector<HTMLButtonElement>('[data-act=pause]')!;
    pause.disabled = frame.phase === 'planning';
  }
  const detail = gunAt(frame, selected);
  const relic = slotAt(frame, selected);
  const key = [
    selected,
    tool,
    frame.scrap >= GUN_COST,
    frame.scrap >= BRANCH_COST,
    frame.scrap >= frame.foundationCost,
    frame.foundationCost,
    detail?.branch,
    detail?.kills,
    detail?.cell,
    ...Object.values(frame.relics),
    relic && frame.guns.length,
  ].join('/');
  if (lastPanel !== key) {
    const next = inspector(frame, island, selected, tool);
    if ($('tools').innerHTML !== next) $('tools').innerHTML = next;
    lastPanel = key;
  }
  board.classList.toggle('placing', tool !== null);
  help();
}
function resize() {
  if (!view) return;
  view?.resize(board.clientWidth, board.clientHeight);
  if (board.clientWidth < 600 && board.clientHeight > board.clientWidth) {
    view.zoom(1.45, board.clientWidth / 2, board.clientHeight / 2);
  }
}
new ResizeObserver(resize).observe(board);
function render(now: number) {
  const delta = Math.max(0, Math.min(100, now - last));
  last = now;
  if (view && !busy) {
    if (frame.phase === 'planning' || frame.phase === 'running') time += delta * speed;
    const sampled = motion.sample(frame, now, speed);
    const target = hover < 0 ? selected : hover;
    const range =
      tool === 'gun' && target >= 0
        ? gunStats(target, island.width, frame.relics).range
        : tool && tool !== 'base'
          ? -1
          : 0;
    view.render(
      sampled,
      time,
      hover,
      selected,
      range,
      tool && tool !== 'gun' && tool !== 'base' ? tool : undefined,
    );
  }
  requestAnimationFrame(render);
}
function fail(message: string) {
  busy = false;
  showDialog('error', message);
}
worker.onerror = () => fail('The battle engine could not start. Reload the page to retry.');
worker.onmessage = ({ data }: MessageEvent<Update>) => {
  if (data.type === 'reject') {
    notice(data.message);
    return;
  }
  if (data.type === 'error') {
    fail(data.message);
    return;
  }
  if (data.type === 'ready') {
    busy = false;
    island = data.island;
    motion = new Motion();
    time = 0;
    view?.destroy();
    view = new CrossingView(board, island);
    resize();
    hover = selected = -1;
    tool = null;
    lastPanel = lastHud = '';
    $('island').textContent = 'ISLAND ' + mapId();
    $('tools').scrollTop = 0;
    frame = data.frame;
  }
  if (data.type !== 'ready' && data.type !== 'tick') return;
  if (busy) return;
  const previous = frame;
  frame = data.frame;
  motion.accept(previous, frame, performance.now());
  if (frame.phase === 'paused' && !dialog.open) showDialog('menu');
  else if (done() && previous.phase !== frame.phase) showDialog('end');
  update();
};
function select(cell = -1, id: Tool | null = null) {
  selected = cell;
  tool = id;
  $('tools').scrollTop = 0;
  update();
}
function place(id: Tool, cell: number) {
  if (cell < 0) return;
  if (id === 'gun') send({ type: 'build', cell });
  else if (id === 'base') send({ type: 'foundation', cell });
  else send({ type: 'relic', relic: id, cell });
  // Keep a rejected tool armed for a second attempt on a legal site.
  const open = !gunAt(frame, cell) && !slotAt(frame, cell);
  const ready = island.cells[cell] === 'ready' || frame.foundations.includes(cell);
  if (open && (id === 'base' ? island.cells[cell] === 'rough' && !ready : ready)) {
    $('message').hidden = true;
    select();
  }
}
function choose(id: Tool) {
  if (tool === id) {
    select();
    return;
  }
  const land = island.cells[selected];
  if ((land === 'ready' || land === 'rough') && !gunAt(frame, selected) && !slotAt(frame, selected)) {
    place(id, selected);
  } else select(-1, id);
}
function command(action: string) {
  if (action === 'shuffle') return start(fresh());
  if (!frame || busy) return;
  if (action === 'retry') return start(island.seed);
  if (action === 'resume') return resume();
  if (dialog.open || done()) return;
  if (tools.includes(action as Tool)) return choose(action as Tool);
  const r = slotAt(frame, selected);
  switch (action) {
    case 'pause':
      freeze();
      break;
    case 'menu':
      freeze();
      showDialog('menu');
      break;
    case 'new':
      if (
        frame.phase === 'planning' &&
        !frame.guns.length &&
        !frame.foundations.length &&
        Object.values(frame.relics).every((cell) => cell < 0)
      )
        start(fresh());
      else {
        freeze();
        showDialog('new');
      }
      break;
    case 'launch':
      send({ type: 'start' });
      break;
    case 'one':
    case 'two':
      speed = action === 'one' ? 1 : 2;
      send({ type: 'speed', speed });
      document
        .querySelectorAll('.speed button')
        .forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-act') === action)));
      break;
    case 'fit':
      view.reset();
      hover = -1;
      help();
      break;
    case 'plus':
    case 'minus':
      view.zoom(action === 'plus' ? 1.2 : 1 / 1.2, board.clientWidth / 2, board.clientHeight / 2);
      hover = -1;
      help();
      break;
    case 'pierce':
    case 'shatter':
      send({ type: 'specialise', cell: selected, branch: action });
      break;
    case 'sell':
      send({ type: 'sell', cell: selected });
      select();
      break;
    case 'move':
      if (r) select(-1, r);
      break;
    case 'return':
      if (r) send({ type: 'relic', cell: -1, relic: r });
      select();
      break;
    case 'cancel':
      select();
      break;
  }
}
$('app').addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('button[data-act]');
  if (b && !b.disabled) {
    b.blur();
    command(b.dataset.act!);
  }
});
dialog.addEventListener('cancel', (e) => {
  e.preventDefault();
  if (frame && !done() && !$('error')) resume();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) freeze();
});
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !frame || busy) return;
  if (dialog.open) {
    if (e.key === ' ' && !done() && !$('error')) {
      e.preventDefault();
      resume();
    }
    return;
  }
  const k = e.key.toLowerCase();
  const short: Record<string, string> = {
    '1': 'gun',
    '2': 'base',
    q: 'haste',
    w: 'power',
    e: 'range',
    f: 'fit',
    escape: 'cancel',
    '+': 'plus',
    '=': 'plus',
    '-': 'minus',
    ' ': frame.phase === 'planning' ? 'launch' : 'pause',
  };
  if (short[k]) {
    e.preventDefault();
    command(short[k]);
  }
  if (k.startsWith('arrow')) {
    view.pan(
      k === 'arrowleft' ? 60 : k === 'arrowright' ? -60 : 0,
      k === 'arrowup' ? 60 : k === 'arrowdown' ? -60 : 0,
    );
    e.preventDefault();
  }
});

let drag: { id: number; x: number; y: number; moved: boolean } | undefined;
const fingers = new Map<number, { x: number; y: number }>();
function pointer(e: MouseEvent) {
  const rect = board.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}
board.oncontextmenu = (e) => {
  e.preventDefault();
  select();
};
board.onpointerdown = (e) => {
  if (e.button !== 0 || busy || !view) return;
  board.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, pointer(e));
  if (drag) {
    drag.moved = true;
    return;
  }
  drag = { id: e.pointerId, ...pointer(e), moved: false };
};
board.onpointermove = (e) => {
  if (!view || busy) return;
  const { x, y } = pointer(e);
  const prev = fingers.get(e.pointerId);
  if (prev) fingers.set(e.pointerId, { x, y });
  if (prev && fingers.size > 1) {
    const other = Array.from(fingers.entries()).find(([id]) => id !== e.pointerId)![1];
    const span = Math.hypot(prev.x - other.x, prev.y - other.y);
    if (span > 1)
      view.zoom(Math.hypot(x - other.x, y - other.y) / span, (x + other.x) / 2, (y + other.y) / 2);
    view.pan((x - prev.x) / 2, (y - prev.y) / 2);
    return;
  }
  if (drag && drag.id === e.pointerId) {
    const dx = x - drag.x,
      dy = y - drag.y;
    if (drag.moved || Math.hypot(dx, dy) >= 5) {
      drag = { id: e.pointerId, x, y, moved: true };
      view.pan(dx, dy);
      board.classList.add('moving');
      hover = -1;
    }
  } else hover = view.pick(x, y);
  help();
};
board.onpointerup = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const { x, y } = pointer(e);
  if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) < 5) {
    const cell = view.pick(x, y);
    if (tool && cell >= 0) place(tool, cell);
    else select(cell === selected ? -1 : cell);
  }
  drag = undefined;
  board.classList.remove('moving');
};
board.onlostpointercapture = (e) => {
  fingers.delete(e.pointerId);
  drag = undefined;
  for (const [id, point] of fingers) drag = { id, ...point, moved: true };
  if (!drag) board.classList.remove('moving');
};
board.onpointerleave = () => {
  hover = -1;
  if (frame) help();
};
board.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    if (!view) return;
    const { x, y } = pointer(e);
    view.zoom(Math.exp(-Math.sign(e.deltaY) * 0.12), x, y);
    hover = view.pick(x, y);
    help();
  },
  { passive: false },
);

// Only the development server exposes read-only coordinates to the browser checks.
if (import.meta.env.DEV)
  Object.defineProperty(window, '__crossing', {
    get: () => ({
      island,
      frame,
      center: (cell: number) => view.project(cell),
      pick: (x: number, y: number) => view.pick(x, y),
    }),
  });
const requested = new URLSearchParams(location.search).get('seed');
document.querySelector('[data-act=one]')!.setAttribute('aria-pressed', 'true');
start(requested && /^\d{1,6}$/.test(requested) ? Number(requested) : fresh());
requestAnimationFrame(render);
