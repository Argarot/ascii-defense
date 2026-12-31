const violet = '#c59bff';
const gold = '#ffcc6b';

const active = (c, e) => e.hp > 0 && c.enemies.includes(e);
const remaining = (c, e) => c.b.map.roads[e.lane].length - 1 - e.p;

// Test against the span between mouths. An enemy just outside either end is safe.
function inSeam(a, b, e) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length2 = dx * dx + dy * dy;
  if (!length2) return false;
  const u = ((e.x - a.x) * dx + (e.y - a.y) * dy) / length2;
  if (u < 0 || u > 1) return false;
  return Math.hypot(a.x + u * dx - e.x, a.y + u * dy - e.y) <= 0.9;
}

function transit(c, e, lane, p) {
  const start = { x: e.x, y: e.y, lane: e.lane, p: e.p };
  c.move(e, lane, p);
  // A Shuttle may have switched roads again before redeeming a return ticket.
  if (e.lane !== lane || (start.lane === lane && start.p === e.p)) return false;
  const exit = { x: e.x, y: e.y };
  c.fx('ring', start, start, '@', violet);
  c.fx('link', start, exit, ':', violet);
  c.fx('ring', exit, exit, '@', violet);
  if (c.has('fold-seam')) {
    const cut = c.enemies.filter(other =>
      other !== e && other.hp > 0 && inSeam(start, exit, other));
    if (cut.length) {
      c.mark('fold-seam');
      c.fx('beam', start, exit, '/', '#ffd1fb');
      for (const other of cut) if (other.hp > 0) c.hit(other, 12);
    }
  }
  if (c.has('fold-flare')) {
    const crowd = c.near(exit, 2.5).filter(other => other !== e);
    if (crowd.length) {
      c.mark('fold-flare');
      c.fx('burst', exit, exit, '*', '#ffa7ce');
      for (const other of crowd) if (other.hp > 0) c.hit(other, 10);
    }
  }
  return true;
}

function cross(c, e) {
  const lane = e.lane;
  const p = e.p;
  // Keep the same distance to the Core where possible, even on unequal roads.
  const exit = Math.max(0, c.b.map.roads[1 - lane].length - 1 - remaining(c, e));
  if (!transit(c, e, 1 - lane, exit)) return false;
  // One outward crossing per raider across all Foldgates. A return trip never
  // clears this stamp, even if two towers share the same end of the road.
  e.tags.folded = true;
  if (c.has('fold-ticket')) {
    c.later(30, next => {
      if (active(next, e) && transit(next, e, lane, p)) next.mark('fold-ticket');
    });
  }
  return true;
}

function fold(c, t, e) {
  c.fx('shot', t, e, '@', violet);
  if (!e.tags.folded) {
    const escort = c.has('fold-tandem') && c.near(e, 2.5).find(other =>
      other !== e && other.lane === e.lane && !other.tags.folded);
    if (cross(c, e) && escort && active(c, escort) && cross(c, escort)) {
      c.mark('fold-tandem');
    }
  }
  if (e.hp > 0) c.hit(e, 14);
}

const gate = {
  id: 'fold', name: 'Foldgate', glyph: '@', color: violet, range: 4.5, period: 20,
  description: 'Sends each raider across to the other road once. Cover the exit with another tower.',
  fire: fold,
  parts: [
    { id: 'fold-tandem', name: 'Tandem arch', description: 'A nearby unmarked escort on the same road crosses too.' },
    { id: 'fold-flare', name: 'Exit flare', description: 'Each arrival blasts the other raiders within 2.5 tiles for 10.' },
    { id: 'fold-ticket', name: 'Return ticket', description: 'Survivors warp back to the original entrance after 1.5 seconds.' },
    { id: 'fold-seam', name: 'Seam ripper', description: 'Each crossing cuts through bystanders between the portals for 12.' },
  ],
  builds: [
    { name: 'Group travel', tip: 'Intercept a tight convoy. The second arrival blasts the first through the arch.' },
    { name: 'Double stitch', tip: 'Try a bend where both roads double back across the seam. Cut again on the return.' },
  ],
};

// The window is measured along the road. A hairpin can be next to the Core
// on screen and still leave a long walk before the wager doubles.
const redZone = 4;
function wager(c, t, e) {
  c.fx('arc', t, e, '$', gold);
  if (c.has('wager-advance') && remaining(c, e) > redZone) {
    const p = e.p;
    const from = { x: e.x, y: e.y };
    c.move(e, e.lane, e.p + 2);
    if (e.p > p) {
      c.fx('trail', from, e, '>', '#ff8566');
      c.mark('wager-advance');
    }
  }

  const origin = { x: e.x, y: e.y };
  function collect(next, amount) {
    let target = e;
    if (!active(next, e)) {
      if (!next.has('wager-heir')) return;
      target = next.near(origin, 4)[0];
      if (!target) return;
      next.mark('wager-heir');
      next.fx('link', origin, target, '$', gold);
    }
    const double = remaining(next, target) <= redZone;
    next.fx(double ? 'burst' : 'ring', target, target, double ? '!' : '$', gold);
    next.hit(target, amount * (double ? 2 : 1));
  }

  if (c.has('wager-call') && remaining(c, e) <= redZone) {
    c.mark('wager-call');
    collect(c, 16);
  } else if (c.has('wager-bond')) {
    c.mark('wager-bond');
    c.later(34, next => collect(next, 32));
  } else {
    c.later(12, next => collect(next, 16));
  }
}

const bet = {
  id: 'wager', name: 'Last Wager', glyph: '$', color: gold, range: 4, period: 22,
  description: 'Hits after 0.6 s for 16, doubled in the last 4 road tiles. Escapes void the bet.',
  fire: wager,
  parts: [
    { id: 'wager-advance', name: 'Advance', description: 'Jump a distant target 2 tiles closer to the Core. Risk an early breach.' },
    { id: 'wager-call', name: 'Cash out', description: 'New bets inside the last 4 tiles pay immediately, overriding Long bond.' },
    { id: 'wager-bond', name: 'Long bond', description: 'Wait 1.7 s for twice the stake. A dead target wastes the hit.' },
    { id: 'wager-heir', name: 'Inheritance', description: 'Lost bets pass once to the leader within 4 tiles of the original mark.' },
  ],
  builds: [
    { name: 'Double or nothing', tip: 'Cover the last six tiles. Jump targets into the double payout zone and cash out.' },
    { name: 'Family fortune', tip: 'Mark early at a busy turn. A dead target can leave a double stake for its escort.' },
  ],
};

export const families = [gate, bet];
