// A shot follows geometry, a throw follows road order. Keep both independent of
// renderer timing. Delayed effects aim at remembered board coordinates.
const STEEL = '#71e3ec';
const COPPER = '#ffab69';
const HOT = '#ffdf82';
const at = ({ x, y }) => ({ x, y });
const closest = (c, p, targets) => targets.sort((a, b) =>
  c.dist(p, a) - c.dist(p, b) || a.id - b.id)[0];

// Only the rim of the wheel has to touch. The signed projection keeps foes
// behind the target from counting as a straight skip.
function onRay(a, b, p, length) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const norm = Math.hypot(dx, dy);
  if (!norm) return false;
  const u = ((p.x - a.x) * dx + (p.y - a.y) * dy) / norm;
  const lateral = Math.abs((p.x - a.x) * dy - (p.y - a.y) * dx) / norm;
  return u >= 0 && u <= length && lateral <= 0.73;
}

function strike(c, enemy, damage) {
  if (enemy.hp <= 0) return;
  const burr = c.has('wheel-burr');
  const split = burr && (enemy.tags.wheelRivet ?? -1) >= c.tick;
  if (burr) enemy.tags.wheelRivet = split ? -1 : c.tick + 32;
  const p = at(enemy);
  c.hit(enemy, damage);
  if (split) {
    c.mark('wheel-burr');
    c.fx('ring', p, p, '*', HOT);
    // Fragments are ordinary damage. They cannot arm another wheel charge.
    for (const other of c.near(p, 1.6).slice(0, 6)) if (other.hp > 0) c.hit(other, 9);
  }
}

function wheel(c, t, lead) {
  const start = at(lead);
  c.fx('shot', t, start, 'O', STEEL);
  strike(c, lead, 13);
  const next = c.near(start, 3.75).filter(e => e.id !== lead.id);
  const through = { x: 2 * start.x - t.x, y: 2 * start.y - t.y };
  let skip = closest(c, start, next.filter(e => onRay(start, through, e, 3.75)));
  if (!skip && c.has('wheel-bank')) {
    skip = closest(c, start, next);
    if (skip) c.mark('wheel-bank');
  }
  const end = skip ? at(skip) : start;
  if (skip) {
    c.fx('arc', start, end, 'o', STEEL);
    strike(c, skip, 8);
    if (c.has('wheel-rack')) {
      const followers = c.enemies.filter(e => e.hp > 0 && e.lane === skip.lane &&
        e.id !== lead.id && e.p < skip.p && e.p >= skip.p - 3.5)
        .sort((a, b) => b.p - a.p || a.id - b.id).slice(0, 2);
      if (followers.length) c.mark('wheel-rack');
      let last = end;
      for (const e of followers) {
        if (e.hp <= 0) continue;
        c.fx('trail', last, e, '+', STEEL);
        last = at(e);
        strike(c, e, 8);
      }
    }
  }
  if (c.has('wheel-return')) {
    c.later(5, now => {
      now.fx('shot', end, t, 'O', HOT);
      const distance = now.dist(end, t);
      const line = now.near(end, distance + 0.75)
        .filter(e => onRay(end, t, e, distance)).slice(0, 4);
      if (line.length) now.mark('wheel-return');
      for (const e of line) strike(now, e, 8);
    });
  }
}

// The grapnel can take each enemy once across the whole defence. Catching a
// surviving target again with another Tumbler must not hold it indefinitely.
function toss(c, t, lead) {
  const start = at(lead);
  c.fx('link', t, start, 'J', COPPER);
  if (lead.tags.tumbled) {
    c.hit(lead, 18);
    return;
  }
  lead.tags.tumbled = true;
  const long = c.has('toss-sling');
  const behind = c.enemies.filter(e => e.hp > 0 && e.lane === lead.lane &&
    e.p < lead.p && e.p >= lead.p - (long ? 6 : 3))
    .sort((a, b) => b.p - a.p || a.id - b.id);
  const into = long ? behind.at(-1) : behind[0];
  if (!into) {
    c.push(lead, 0.8);
    c.fx('arc', start, lead, '@', COPPER);
    c.hit(lead, 18);
    return;
  }
  const end = at(into);
  if (long && (into !== behind[0] || lead.p - into.p > 3)) c.mark('toss-sling');
  // A keg death can move the whole column. Take the route before that cascade.
  const scrape = c.has('toss-skid')
    ? behind.filter(e => e !== into && e.p >= into.p - 1).slice(0, 4)
    : [];
  c.move(lead, into.lane, into.p);
  c.fx('arc', start, end, '@', COPPER);
  c.hit(lead, 18);
  if (into.hp > 0) c.hit(into, 10);
  c.fx('burst', end, end, '#', COPPER);

  if (scrape.some(e => e.hp > 0)) {
    c.mark('toss-skid');
    for (const e of scrape) {
      if (e.hp <= 0) continue;
      c.fx('trail', start, e, '=', HOT);
      c.hit(e, 11);
    }
  }
  if (c.has('toss-net')) {
    const caught = c.near(end, 1.5);
    if (caught.length) {
      c.mark('toss-net');
      c.fx('ring', end, end, '%', STEEL);
      for (const e of caught) c.slow(e, 24);
    }
  }
  if (c.has('toss-fuse')) {
    c.fx('ring', end, end, '!', HOT);
    c.later(10, now => now.fx('burst', end, end, '!', HOT));
    c.later(20, now => {
      now.fx('ring', end, end, '*', HOT);
      const victims = now.near(end, 1.45).slice(0, 6);
      if (victims.length) now.mark('toss-fuse');
      for (const e of victims) if (e.hp > 0) now.hit(e, 14);
    });
  }
}

export const families = [
  {
    id: 'wheel', name: 'Skipper', glyph: 'Q', color: STEEL, range: 5.25, period: 19,
    description: 'A steel wheel hits the leader and skips straight through to a second raider.',
    parts: [
      { id: 'wheel-bank', name: 'Bank pin', description: 'No straight skip? Bank into the nearest other raider within 3.75 tiles.' },
      { id: 'wheel-rack', name: 'Rack teeth', description: 'After a skip, roll down the road through up to two close followers.' },
      { id: 'wheel-return', name: 'Backspin', description: 'After ¼ second, reel the wheel home through up to four raiders.' },
      { id: 'wheel-burr', name: 'Split rivet', description: 'A second riveted hit within 1.6 seconds bursts shrapnel into the pack.' },
    ],
    builds: [
      { name: 'Round the bend', tip: 'Cover a bend. Bank into a column from the side and run down its tail.' },
      { name: 'Saw return', tip: 'Face down a straight road. Catch the same target on both passes.' },
    ],
    fire: wheel,
  },
  {
    id: 'toss', name: 'Tumbler', glyph: 'J', color: COPPER, range: 4.5, period: 26,
    description: 'Throw a raider into its closest follower or shove it back. One throw each.',
    parts: [
      { id: 'toss-sling', name: 'Long sling', description: 'Throw to the last follower within six tiles instead of the first within three.' },
      { id: 'toss-skid', name: 'Skid plate', description: 'Scrape up to four others along the throw and one tile beyond it.' },
      { id: 'toss-net', name: 'Snag net', description: 'Collisions halve the speed of nearby raiders for 1.2 seconds.' },
      { id: 'toss-fuse', name: 'Drop charge', description: 'A collision leaves a charge. One second later it blasts the landing spot.' },
    ],
    builds: [
      { name: 'Sweep the deck', tip: 'Let a long column form before throwing its leader through the ranks.' },
      { name: 'Wrecking ball', tip: 'Throw near a junction. A net holds the pack where the charge will burst.' },
    ],
    fire: toss,
  },
];
