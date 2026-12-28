import { Battle, generateCellIsland, TICK_HZ } from '@ascii-defense/engine';
import type { Request, Update } from './protocol';

let battle: Battle | undefined;
let speed = 1;
let timer: number | undefined;
let due = 0;
const tickMs = 1000 / TICK_HZ;
let remaining = tickMs;
const send = (update: Update) => self.postMessage(update);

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
function stepDue(current: Battle, now: number) {
  if (now - due > 250) due = now;
  while (now >= due) {
    current.step();
    due += tickMs / speed;
  }
}
function advance() {
  timer = undefined;
  if (!battle) return;
  try {
    stepDue(battle, performance.now());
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
      remaining = tickMs;
      const island = generateCellIsland(request.seed);
      battle = new Battle(island);
      send({ type: 'ready', island, frame: battle.snapshot() });
      return;
    }
    if (!battle) return;
    const now = performance.now();
    if (request.type === 'speed') {
      if (speed === request.speed) return;
      // A speed change can beat a scheduled callback to the message loop.
      // Settle elapsed ticks and keep the fraction left in game milliseconds.
      if (timer !== undefined) {
        stepDue(battle, now);
        remaining = (due - now) * speed;
        stop();
      }
      speed = request.speed;
    } else {
      const message = battle.command(request);
      if (message) {
        send({ type: 'reject', message });
        return;
      }
    }
    const frame = battle.snapshot();
    send({ type: 'tick', frame });
    if (frame.phase !== 'running') {
      if (timer !== undefined && frame.phase === 'paused') remaining = Math.max(0, (due - now) * speed);
      stop();
    } else if (timer === undefined) {
      due = now + remaining / speed;
      schedule();
    }
  } catch (e) {
    report(e);
  }
};
