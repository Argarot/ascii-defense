// Wreck Kiln leaves hot metal on the road. A mould stays at the impact point
// even if the enemy that supplied it moves, changes lanes or dies.
const COPPER = '#ffab67';
const STEEL = '#9ce0ff';
const bronze = '#ffdc83';
const location = ({ x, y }) => ({ x, y });

function cast(c, plate, spent = []) {
  const expiry = c.tick + 70;
  c.fx('trail', plate, plate, '#', COPPER);

  function check(ctx) {
    ctx.fx('trail', plate, plate, '#', bronze);
    // Pull a leader back along its own road. Never snap a victim across a
    // switchback simply because two parts of the road lie side by side.
    if (ctx.has('kiln-winch')) {
      const runner = ctx.near(plate, 2.5).find(e =>
        !spent.includes(e.id) && e.lane === plate.lane &&
        e.p > plate.p + 0.3 && e.p <= plate.p + 2.5);
      if (runner) {
        const before = runner.p;
        const hook = location(runner);
        ctx.push(runner, before - plate.p);
        if (runner.p < before) {
          ctx.fx('link', hook, plate, '=', COPPER);
          ctx.mark('kiln-winch');
        }
      }
    }
    const first = ctx.near(plate, 0.8).find(e => !spent.includes(e.id));
    if (!first) {
      if (ctx.tick + 4 <= expiry) ctx.later(4, check);
      return;
    }

    // A trap cannot trip again on a previous victim. Extra
    // victims of a blast never cast extra plates. At most three activations.
    const next = { ...location(first), p: first.p, lane: first.lane };
    if (spent.length) ctx.mark('kiln-return');
    ctx.fx('burst', plate, first, '#', COPPER);
    ctx.hit(first, 14);
    if (ctx.has('kiln-bellows')) {
      ctx.fx('ring', plate, plate, '*', bronze);
      const others = ctx.near(plate, 1.7).filter(e => e.id !== first.id);
      if (others.length) ctx.mark('kiln-bellows');
      for (const other of others) {
        if (other.hp > 0) ctx.hit(other, 10);
      }
    }
    if (spent.length < 2 && ctx.has('kiln-return')) cast(ctx, next, [...spent, first.id]);
  }
  c.later(10, check);
}

function smelt(c, t, e) {
  const fresh = e.hp === e.maxHp;
  const plate = { ...location(e), lane: e.lane, p: e.p };
  c.fx('shot', t, e, '#', COPPER);
  if (c.hit(e, 15)) {
    cast(c, plate);
  } else if (fresh && c.has('kiln-peel') && e.hp < e.maxHp && !e.tags.peeled) {
    // One hull can feed only one kiln this way, even if it later heals.
    e.tags.peeled = true;
    c.mark('kiln-peel');
    cast(c, plate);
  }
}

// Escapement sets a fixed pin on the first beat. On the second beat
// the cutting edge is a *finite* wire, even if both ends coincide.
const cross = (a, b, p) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);

function touches(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length2 = dx * dx + dy * dy;
  const u = length2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / length2 : 0;
  const k = Math.max(0, Math.min(1, u));
  // Keep a point exactly on either rim in contact after projection.
  return (p.x - a.x - k * dx) ** 2 + (p.y - a.y - k * dy) ** 2 <= 0.65 ** 2 + 1e-9;
}

function inFan(p, a, b, t) {
  const area = cross(a, b, t);
  if (area === 0) return false;
  return cross(a, b, p) * area >= 0 && cross(b, t, p) * area >= 0 &&
    cross(t, a, p) * area >= 0;
}

function cut(c, t, a, b, echo = false) {
  const fan = c.has('escapement-fan');
  const color = echo ? bronze : STEEL;
  c.fx('beam', a, b, '/', color);
  if (fan) {
    c.fx('link', a, t, '\\', color);
    c.fx('link', b, t, '/', color);
  }
  let hits = 0;
  let caughtInFan = false;
  for (const e of c.enemies) {
    if (e.hp <= 0 || e.leaked) continue;
    if (!touches(e, a, b)) {
      if (!fan || !inFan(e, a, b, t)) continue;
      caughtInFan = true;
    }
    c.fx('burst', e, e, 'x', color);
    hits++;
    if (!c.hit(e, 14) && c.has('escapement-pawl')) {
      c.slow(e, 24);
      c.mark('escapement-pawl');
    }
  }
  if (caughtInFan) c.mark('escapement-fan');
  if (echo && hits) c.mark('escapement-echo');
}

function wind(c, t, e) {
  const pin = t.memory.pin;
  if (!pin) {
    const anchor = location(e);
    t.memory.pin = anchor;
    c.fx('shot', t, anchor, '+', STEEL);
    c.hit(e, 14);
    for (const delay of [6, 12, 18]) {
      c.later(delay, ctx => {
        if (t.memory.pin === anchor) ctx.fx('trail', anchor, anchor, '+', STEEL);
      });
    }
    return;
  }

  t.memory.pin = null;
  let end = e;
  if (c.has('escapement-throw')) {
    for (const candidate of c.near(t, escapement.range)) {
      if (c.dist(pin, candidate) > c.dist(pin, end)) end = candidate;
    }
    if (end !== e) c.mark('escapement-throw');
  }
  const latch = location(end);
  c.fx('arc', t, latch, '+', STEEL);
  cut(c, t, pin, latch);
  if (c.has('escapement-echo')) c.later(12, ctx => cut(ctx, t, pin, latch, true));
}

const kiln = {
  id: 'kiln', name: 'Wreck Kiln', glyph: 'K', color: COPPER,
  description: 'Fires molten bolts. Each kill leaves a hot plate that hits the next passer-by.',
  range: 4.5, period: 22, fire: smelt,
  parts: [
    { id: 'kiln-bellows', name: 'Bellows', description: 'Plates also scorch nearby enemies, even on the other road.' },
    { id: 'kiln-return', name: 'Return mould', description: 'A tripped plate recasts under its victim. Up to three trips on fresh targets.' },
    { id: 'kiln-peel', name: 'Peel die', description: 'The first dent in an untouched hull also drops a plate, even if it survives.' },
    { id: 'kiln-winch', name: 'Drag chain', description: 'A plate reels back a runner up to 2.5 tiles ahead on its road.' },
  ],
  builds: [
    { name: 'Rolling foundry', tip: 'Pick a busy bend downstream of another tower. Finish a wounded foe to ignite a convoy.' },
    { name: 'Brake drum', tip: 'Give the Kiln first contact. Let fresh hulls shed the plates that haul them back.' },
  ],
};

const escapement = {
  id: 'escapement', name: 'Escapement', glyph: 'E', color: STEEL,
  description: 'Pins a spot with one shot. The next cuts a wire from that spot to the leader.',
  range: 5.5, period: 20, fire: wind,
  parts: [
    { id: 'escapement-throw', name: 'Long throw', description: 'Snap to the foe farthest from the pin in range, even if the leader escapes.' },
    { id: 'escapement-fan', name: 'Fan belt', description: 'Also cut the triangle between the tower and both ends of the wire.' },
    { id: 'escapement-pawl', name: 'Stop teeth', description: 'Cut survivors crawl at half speed for 1.2 seconds.' },
    { id: 'escapement-echo', name: 'Backstroke', description: 'Repeat the cut in the same place after 0.6 seconds. Fresh arrivals count.' },
  ],
  builds: [
    { name: 'Scissor lift', tip: 'Stand off to one side of a hairpin. Stretch the triangle across both roads.' },
    { name: 'Double take', tip: 'Cover a straight run. Slowed enemies linger on the wire for the return stroke.' },
  ],
};

export const families = [kiln, escapement];
