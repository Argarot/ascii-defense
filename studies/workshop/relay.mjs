// Switchboard wires discoveries. A wire needs a real activation at one site
// and its receiving part installed on a different tower.
import { family, part } from './catalog.mjs';

const glow = '#ffe979';
const outputs = {
  wind: 'advance reload by up to 0.5s',
  push: 'hit the leader for 9 and shove it back 2 tiles',
  split: 'hit the leader on each road for 14',
  burst: 'blast for 11 within 1.8 tiles of the leader',
};
const output = {
  dynamo: 'wind', escapement: 'wind',
  toss: 'push', fold: 'push',
  wheel: 'split', yoke: 'split', wager: 'split',
  kiln: 'burst', retort: 'burst', morel: 'burst',
};

export function linkText({ source, receiver }) {
  const p = part(receiver);
  return part(source).name + ' → ' + p.name + ' · ' + outputs[output[p.family]];
}

// On the last draft, branch the newest wire instead of leaving a dangling
// source. With no previous picks a final part can still work on its own.
function sourceFor(s) {
  return s.pending ?? (s.wave === 6 ? s.links?.at(-1)?.source : undefined);
}

export function pendingText(s) {
  if (s.pending) return part(s.pending).name + ' needs a receiver on another tower.';
  if (s.wave < 6) return 'Choose a source. Its activations power your next pick on another tower.';
  return '';
}

export function decorate(s, cards) {
  const source = sourceFor(s);
  return cards.map(card => {
    const id = card.parts[0];
    const hint = source ? linkText({ source, receiver: id }) + '.'
      : s.wave < 6 ? part(id).name + ' will power the next pick.' : '';
    return { ...card, description: hint ? hint + ' ' + card.description : card.description };
  });
}

export function connect(s, card) {
  if (!card) return s;
  const id = card.parts[0];
  const source = sourceFor(s);
  if (!source) return s.wave < 6 ? { ...s, pending: id } : s;
  return { ...s, pending: null, links: [...(s.links ?? []), { source, receiver: id }] };
}

function discharge(c, t, effect) {
  if (effect === 'wind') {
    if (t.ready <= c.tick) return false;
    t.ready = Math.max(c.tick, t.ready - 10);
    c.fx('ring', t, t, '+', glow);
    return true;
  }
  const targets = c.near(t, family(t.family).range);
  const lead = targets[0];
  if (!lead) return false;
  c.fx('beam', t, lead, '*', glow);
  if (effect === 'push') {
    const from = { x: lead.x, y: lead.y };
    c.push(lead, 2);
    c.fx('arc', from, lead, '<', glow);
    c.hit(lead, 9);
  } else if (effect === 'split') {
    const other = targets.find(e => e.lane !== lead.lane);
    c.hit(lead, 14);
    if (other && other.hp > 0) {
      c.fx('beam', t, other, '*', glow);
      c.hit(other, 14);
    }
  } else {
    c.fx('ring', lead, lead, '*', glow);
    for (const e of c.near(lead, 1.8)) if (e.hp > 0) c.hit(e, 11);
  }
  return true;
}

export function transmit(c, t, id) {
  if (!t?.parts.includes(id)) return;
  for (const link of c.b.links ?? []) {
    if (link.source !== id) continue;
    // Every copy shares the same wire. Keep the clock on the battle so a
    // retry or an ablation never reads state from the previous attempt.
    const ready = c.b.relayReady ??= {};
    if (ready[link.receiver] > c.tick) continue;
    let receiver;
    for (const other of c.towers) {
      if (t === other || !other.parts.includes(link.receiver)) continue;
      if (!receiver || c.dist(t,other) < c.dist(t,receiver) ||
        (c.dist(t,other) === c.dist(t,receiver) && other.site < receiver.site)) receiver = other;
    }
    if (!receiver) continue;
    ready[link.receiver] = c.tick + 12;
    c.fx('link', t, receiver, '=', glow);
    // Finish the originating hit before resolving a pulse. Do not call fire
    // or mark a part here. A pulse cannot create another pulse.
    c.later(1, next => {
      if (!discharge(next, receiver, output[receiver.family])) return;
      const stats = next.b.stats;
      stats.relay = (stats.relay ?? 0) + 1;
      const key = 'relay-' + link.receiver;
      stats[key] = (stats[key] ?? 0) + 1;
    });
  }
}
