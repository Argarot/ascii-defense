import {
  towerStats,
  TOWERS,
  BRANCH_COST,
  TICK_HZ,
  type Island,
  type Frame,
  type Facing,
  type Relic,
} from '@ascii-defense/engine';
import { CrossingView } from '@ascii-defense/view';
import {
  $,
  shell,
  inspector,
  refresh,
  hint,
  gunAt,
  slotAt,
  tools,
  toolKeys,
  isTower,
  weapons,
  type Tool,
} from './hud';
import { directional, initialFacing } from './aim';
import { briefing, type RoadPreview } from './forecast';
import { installFrames } from './icons';
import { preview, screen, type Screen } from './menus';
import { Motion } from './motion';
import type { Request, Update } from './protocol';
import './style.css';

installFrames();
$('app').innerHTML = shell();
const board = $('board') as HTMLCanvasElement;
const dialog = $('dialog') as HTMLDialogElement;
let worker: Worker | undefined;
const send = (data: Request) => worker?.postMessage(data);
// A player can open the menu or switch tabs before the worker responds
// to launch or resume. Queue clock commands in input order, independent
// of the last painted frame. The worker still owns all battle state.
let clock: 'planning' | 'running' | 'paused' = 'planning';
let frame: Frame, island: Island, view: CrossingView;
let motion = new Motion();
let tool: Tool | null = null;
let facing: Facing = 0;
let route: RoadPreview | undefined;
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
const query = new URLSearchParams(location.search);
const mapId = () => 'C' + String(island.seed).padStart(6, '0');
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
  if (busy || done() || clock !== 'running') return;
  clock = 'paused';
  send({ type: 'pause' });
}
let currentScreen: Screen = 'menu';
let bench = 0;
const linked = new Set<Relic>();

function showDialog(mode: Screen, error = '') {
  cancelGesture();
  currentScreen = mode;
  dialog.dataset.screen = mode;
  dialog.innerHTML = screen(mode, frame, island ? mapId() : '');
  if (mode === 'error') $('error').textContent = error;
  if (mode === 'forge') {
    linked.clear();
    bench = 0;
    $('blueprint').innerHTML = preview(linked, weapons[bench]);
  }
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector('button')?.focus({ preventScroll: true });
}

function back() {
  if (currentScreen === 'forge' || currentScreen === 'manual') showDialog(done() ? 'end' : 'menu');
  else if (frame && !done() && currentScreen !== 'error') resume();
}
function start(seed: number) {
  close();
  cancelGesture();
  clock = 'planning';
  busy = true;
  $('island').textContent = 'SURVEYING';
  $('message').hidden = true;
  if (!worker) {
    try {
      worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    } catch {
      return fail('The browser could not start the battle engine. Reload the page or try again.');
    }
    worker.onerror = () => fail('The battle engine stopped. Try a new island or reload the page.');
    worker.onmessageerror = () => fail('Battle update unavailable. Try a new island.');
    worker.onmessage = receive;
  }
  send({ type: 'new', seed });
  if (speed !== 1) send({ type: 'speed', speed });
}
function resume() {
  close();
  if (clock === 'paused') {
    clock = 'running';
    send({ type: 'resume' });
  }
}
function help() {
  const text = route
    ? 'Tap a group for details. Times from wave start.'
    : hint(frame, island, hover, selected, tool);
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
  const key = route
    ? ['road', route.wave, route.lane, route.group].join('/')
    : [
        selected,
        tool,
        ...weapons.map((kind) => frame.scrap >= TOWERS[kind].cost),
        frame.scrap >= BRANCH_COST,
        frame.scrap >= frame.foundationCost,
        frame.foundationCost,
        detail?.branch,
        detail?.facing,
        facing,
        detail?.kind,
        detail?.cell,
        ...Object.values(frame.relics),
        relic && frame.guns.length,
      ].join('/');
  if (lastPanel !== key) {
    const next = route ? briefing(frame, route) : inspector(frame, island, selected, tool, facing);
    const panel = $('tools');
    const focus = document.activeElement;
    const action = focus instanceof HTMLButtonElement && panel.contains(focus) ? focus.dataset.act : undefined;
    panel.innerHTML = next;
    if (action) {
      // Keep keyboard navigation on the same control when the inspector
      // refreshes, including while kill income changes affordability.
      panel.querySelector<HTMLButtonElement>(`[data-act="${action}"]:enabled`)?.focus({ preventScroll: true });
    }
    lastPanel = key;
  }
  if (detail && !tool && $('kills').textContent !== String(detail.kills))
    $('kills').textContent = String(detail.kills);
  board.classList.toggle('placing', tool !== null);
  help();
}
function resize() {
  if (!view) return;
  cancelGesture();
  view.resize(board.clientWidth, board.clientHeight);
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
    const pinned = selected >= 0 && (directional(tool) || directional(gunAt(frame, selected)?.kind));
    const target = pinned || hover < 0 ? selected : hover;
    const kind = tool && isTower(tool) ? tool : undefined;
    const carried = tool && !isTower(tool) && tool !== 'base' ? tool : undefined;
    const stats = kind && target >= 0 ? towerStats(kind, target, island.width, frame.relics) : undefined;
    const announce =
      frame.phase === 'planning' ||
      (frame.phase === 'running' && frame.wave < frame.waves && frame.nextIn <= 5 * TICK_HZ);
    view.render(
      sampled,
      time,
      pinned ? -1 : hover,
      selected,
      stats?.range ?? (carried ? -1 : 0),
      carried,
      kind,
      stats?.minRange,
      facing,
      stats?.radius,
      route ?? (announce && !tool && selected < 0 ? { wave: frame.wave } : undefined),
      tool !== null,
    );
  }
  requestAnimationFrame(render);
}
function fail(message: string) {
  busy = true;
  worker?.terminate();
  worker = undefined;
  showDialog('error', message);
}
function receive({ data }: MessageEvent<Update>) {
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
    view = new CrossingView(board, island, true);
    resize();
    hover = selected = -1;
    route = undefined;
    tool = null;
    facing = 0;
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
  if (frame.phase === 'paused' && clock === 'paused' && !dialog.open) showDialog('menu');
  else if (done() && previous.phase !== frame.phase) showDialog('end');
  else if (dialog.open && frame.wave !== previous.wave && (currentScreen === 'menu' || currentScreen === 'new'))
    showDialog(currentScreen);
  update();
}
function select(cell = -1, id: Tool | null = null) {
  selected = cell;
  tool = id;
  const routeWave = route?.wave;
  route = undefined;
  if (!tool && cell >= 0 && cell !== island.core) {
    const lane = island.routes.findIndex((path) => path.includes(cell));
    if (lane === 0 || lane === 1) {
      route = { wave: routeWave ?? Math.min(frame.wave, frame.waves - 1), lane };
      selected = -1;
    }
  }
  $('tools').scrollTop = 0;
  update();
}
function place(id: Tool, cell: number, confirm = false) {
  if (cell < 0) return;
  if (directional(id) && !confirm) {
    if (gunAt(frame, cell) || slotAt(frame, cell)) return notice('Site occupied');
    if (island.cells[cell] !== 'ready' && !frame.foundations.includes(cell))
      return notice(island.cells[cell] === 'rough' ? 'Build a foundation first' : 'Choose open ground');
    if (cell !== selected || tool !== id) facing = initialFacing(island, frame, cell, id);
    select(cell, id);
    return;
  }
  if (isTower(id)) send({ type: 'build', cell, kind: id, ...(directional(id) ? { facing } : {}) });
  else if (id === 'base') send({ type: 'foundation', cell });
  else send({ type: 'relic', relic: id, cell });
  // Keep a rejected tool armed for a second attempt on a legal site.
  const open = !gunAt(frame, cell) && !slotAt(frame, cell);
  const ready = island.cells[cell] === 'ready' || frame.foundations.includes(cell);
  const cost = isTower(id) ? TOWERS[id].cost : id === 'base' ? frame.foundationCost : 0;
  if (open && frame.scrap >= cost && (id === 'base' ? island.cells[cell] === 'rough' && !ready : ready)) {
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
  if (action === 'back') return back();
  if (action === 'manual' || action === 'forge') return showDialog(action);
  if (action === 'retry') return start(island.seed);
  if (action === 'resume') return resume();
  if (dialog.open && currentScreen === 'forge' && (action === 'forward' || action === 'previous')) {
    bench = (bench + (action === 'forward' ? 1 : -1) + weapons.length) % weapons.length;
    $('blueprint').innerHTML = preview(linked, weapons[bench]);
    return;
  }
  if (dialog.open || done()) return;
  if (action === 'forecast') {
    if (route) return select();
    selected = -1;
    tool = null;
    route = { wave: Math.min(frame.wave, frame.waves - 1), lane: 0 };
    $('tools').scrollTop = 0;
    return update();
  }
  if (route) {
    if (action === 'earlier' || action === 'later') {
      route.wave = Math.max(0, Math.min(frame.waves - 1, route.wave + (action === 'earlier' ? -1 : 1)));
      route.group = undefined;
    } else if (action === 'road-0' || action === 'road-1') {
      route.lane = action === 'road-0' ? 0 : 1;
      route.group = undefined;
    } else if (/^group-\d+$/.test(action)) {
      route.group = Number(action.slice(6));
    }
    update();
  }
  if (tools.includes(action as Tool)) return choose(action as Tool);
  const r = slotAt(frame, selected);
  const tower = gunAt(frame, selected);
  if (action === 'confirm' && directional(tool) && selected >= 0) return place(tool, selected, true);
  if (action === 'turn' || /^aim-[0-3]$/.test(action)) {
    const next = (
      action === 'turn' ? ((tower?.facing ?? facing) + 1) % 4 : Number(action.slice(-1))
    ) as Facing;
    if (tower?.facing !== undefined) send({ type: 'rotate', cell: selected, facing: next });
    else if (directional(tool)) {
      facing = next;
      update();
    }
    return;
  }
  const branch = tower && TOWERS[tower.kind].branches.find((b) => b.id === action);
  if (branch) return send({ type: 'specialise', cell: selected, branch: branch.id });
  switch (action) {
    case 'pause':
      if (clock === 'running') {
        freeze();
        showDialog('menu');
      }
      break;
    case 'menu':
      freeze();
      showDialog('menu');
      break;
    case 'new':
      if (
        clock === 'planning' &&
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
      if (clock !== 'planning') return;
      clock = 'running';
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
  const b = (e.target as Element).closest<HTMLButtonElement>('button');
  const r = b?.dataset.blueprint as Relic | undefined;
  if (b && r) {
    if (linked.has(r)) linked.delete(r);
    else linked.add(r);
    b.setAttribute('aria-pressed', String(linked.has(r)));
    $('blueprint').innerHTML = preview(linked, weapons[bench]);
    return;
  }
  if (b && !b.disabled) {
    if (e.detail) b.blur();
    command(b.dataset.act!);
  }
});
dialog.addEventListener('cancel', (e) => {
  e.preventDefault();
  back();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelGesture();
    freeze();
  }
});
window.addEventListener('blur', cancelGesture);
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !frame || busy) return;
  // The dialog gives focus to its first action. Native Space activates
  // that button, or a different action when the player tabs to it.
  if (dialog.open) return;
  if (e.key === ' ' && e.target instanceof HTMLButtonElement) return;
  const k = e.key.toLowerCase();
  const short: Record<string, string> = {
    ...toolKeys,
    f: 'fit',
    r: 'turn',
    ...(directional(tool) && selected >= 0 && !(e.target instanceof HTMLButtonElement)
      ? { enter: 'confirm' }
      : {}),
    escape: 'cancel',
    '+': 'plus',
    '=': 'plus',
    '-': 'minus',
    ' ': clock === 'planning' ? 'launch' : 'pause',
  };
  if (short[k]) {
    e.preventDefault();
    command(short[k]);
  }
  if (k.startsWith('arrow')) {
    hover = -1;
    help();
    view.pan(
      k === 'arrowleft' ? 60 : k === 'arrowright' ? -60 : 0,
      k === 'arrowup' ? 60 : k === 'arrowdown' ? -60 : 0,
    );
    e.preventDefault();
  }
});

let drag: { id: number; x: number; y: number; moved: boolean } | undefined;
const fingers = new Map<number, { x: number; y: number }>();
function cancelGesture() {
  drag = undefined;
  hover = -1;
  for (const id of fingers.keys()) {
    if (board.hasPointerCapture(id)) board.releasePointerCapture(id);
  }
  fingers.clear();
  board.classList.remove('moving');
}
function pointer(e: MouseEvent) {
  const rect = board.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}
board.oncontextmenu = (e) => {
  e.preventDefault();
  cancelGesture();
  select();
};
board.onpointerdown = (e) => {
  if (e.button !== 0 || busy || !view || dialog.open || done()) return;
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
      view.zoom(Math.hypot(x - other.x, y - other.y) / span, (prev.x + other.x) / 2, (prev.y + other.y) / 2);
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
  if (!fingers.delete(e.pointerId)) return;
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
const requested = query.get('seed');
document.querySelector('[data-act=one]')!.setAttribute('aria-pressed', 'true');
start(requested && /^\d{1,6}$/.test(requested) ? Number(requested) : fresh());
requestAnimationFrame(render);
