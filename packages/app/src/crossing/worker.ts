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
  timer = self.setTimeout(advance, Math.max(1, Math.ceil(due - performance.now())));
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
    if (request.type === 'speed') {
      // Messages cross a runtime boundary. A bad divisor can stall stepDue.
      if (request.speed !== 1 && request.speed !== 2) {
        send({ type: 'reject', message: 'Invalid speed' });
        return;
      }
      if (speed === request.speed) return;
    }
    const now = performance.now();
    // Pause and speed changes can beat a scheduled callback to the message loop.
    // Settle elapsed ticks and keep the fraction left in game milliseconds.
    if (timer !== undefined && (request.type === 'speed' || request.type === 'pause')) {
      stepDue(battle, now);
      remaining = (due - now) * speed;
      stop();
      if (request.type === 'pause') {
        const current = battle.snapshot();
        if (current.phase !== 'running') {
          send({ type: 'tick', frame: current });
          return;
        }
      }
    }
    if (request.type === 'speed') {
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
      stop();
    } else if (timer === undefined) {
      due = now + remaining / speed;
      schedule();
    }
  } catch (e) {
    report(e);
  }
};
