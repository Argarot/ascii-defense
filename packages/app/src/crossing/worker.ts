import { Battle, generateCellIsland, generateIsland, TileLibrary, TICK_HZ } from '@ascii-defense/engine';
import tiles from '@ascii-defense/content/assets/tiles/library.json';
import type { Request, Update } from './protocol';

let library: TileLibrary | undefined;
let battle: Battle | undefined;
let speed = 1;
let timer: number | undefined;
let due = 0;
const send = (update: Update) => self.postMessage(update);
const period = () => 1000 / (speed * TICK_HZ);

function stop() {
  clearTimeout(timer);
  timer = undefined;
}
function report(error: unknown) {
  stop();
  send({ type: 'error', message: error instanceof Error ? error.message : String(error) });
}

// Correct timer drift with whole simulation ticks. A suspended tab must
// never run through an entire battle when the browser wakes up.
function advance() {
  timer = undefined;
  if (!battle) return;
  try {
    const now = performance.now();
    if (now - due > 250) due = now;
    while (now >= due) {
      battle.step();
      due += period();
    }
    const frame = battle.snapshot();
    send({ type: 'tick', frame });
    if (frame.phase === 'running') schedule();
  } catch (e) {
    report(e);
  }
}
function schedule() {
  timer = self.setTimeout(advance, Math.max(1, due - performance.now()));
}

self.onmessage = ({ data: request }: MessageEvent<Request>) => {
  try {
    if (request.type === 'new') {
      stop();
      const island = request.generator === 'cells'
        ? generateCellIsland(request.seed)
        : generateIsland(request.seed, library ??= new TileLibrary(tiles.tiles));
      battle = new Battle(island);
      send({ type: 'ready', island, frame: battle.snapshot() });
      return;
    }
    if (!battle) return;
    if (request.type === 'speed') {
      speed = request.speed;
      stop();
    } else {
      const message = battle.command(request);
      if (message) {
        send({ type: 'reject', message });
        return;
      }
    }
    const frame = battle.snapshot();
    send({ type: 'tick', frame });
    if (frame.phase !== 'running') stop();
    else if (timer === undefined) {
      due = performance.now() + period();
      schedule();
    }
  } catch (e) {
    report(e);
  }
};
