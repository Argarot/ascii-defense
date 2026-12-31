import { CANNON_RECHARGE_SECONDS, TICK_HZ as HZ } from '@ascii-defense/engine';
import { stance } from '../traffic';
import { sweep } from './works/models';

const { min, max, atan2, sin, cos, floor, ceil } = Math;
const burst = (kind, cell, tick) => kind + '/' + cell + '/' + tick;
const shell = (kind) => kind === 'missile' || kind === 'mortar';

// A shell outlives the snapshot that launched it. Keep one sample per
// flight tick, including both endpoints. Interpolate missing worker updates
// and leave earlier exhaust in place as the missile rounds a bend.
function follow(record, step, to) {
  const points = record.event.positions;
  const last = record.step;
  if (last >= 0) {
    const start = points[last];
    for (let i = last + 1; i < step; i++) {
      const t = (i - last) / (step - last);
      points[i] = start.map((x, k) => x + (to[k] - x) * t);
    }
  }
  points.fill(to, last < 0 ? 0 : step);
  record.step = step;
}

function poseAt(gun, mount, tick, seconds = tick / HZ) {
  let angle = gun.angle;
  let shot = mount?.shot ?? -Infinity;
  const tracking = gun.kind === 'gun' || gun.kind === 'missile' || gun.kind === 'cannon';
  // Motion interpolates the road during the tick before the shot. Only
  // tracking mounts slew. Player-facing changes always apply instantly.
  let ready = gun.charged;
  if (tick < shot) {
    ready = mount.chargedShot;
    if (tracking) {
      const t = max(0, 1 + tick - shot);
      const delta = angle - mount.before;
      angle = mount.before + atan2(sin(delta), cos(delta)) * t * t * (3 - 2 * t);
    }
    shot = mount.previous;
  } else if (tracking) {
    const quiet = min(1, max(0, ((tick - shot) / HZ - 0.45) * 2));
    angle += quiet * sweep(gun.kind, seconds);
  }
  const span = gun.kind === 'gun' ? 0.19 : mount?.chargedShot ? 0.51 : 0.36;
  const pose = { angle, kick: max(0, 1 - (tick - shot) / (HZ * span)) ** 2 };
  // Only the simulation may light the final lamp. Fill three intermediate
  // notches on the actual shot clock, also when worker samples are skipped.
  if (gun.kind === 'cannon') {
    const elapsed = Number.isFinite(shot) ? (tick - shot) / HZ : 0;
    pose.charge = ready ? 1 : min(3, floor(4 * elapsed / CANNON_RECHARGE_SECONDS)) / 4;
  }
  return pose;
}

// One instance per island. Never hold a recording or a simulation object.
// A snapshot repeats recent shots for six ticks. IDs are unique across
// projectile launches and direct hits, and each cell fires at most once
// per tick. Keep the event itself stable for the cached muzzle in volley().
export function liveFire(island) {
  const active = new Map();
  let mounts = new Map();
  let walkers = new Map();
  let lastTick = -Infinity;

  function sample(frame, tick = frame.tick) {
    // Speed changes can move the fractional display time back within a tick.
    if (tick < lastTick - 1 || (tick === 0 && lastTick > 0)) {
      active.clear();
      mounts.clear();
      walkers.clear();
      lastTick = -Infinity;
    }
    const next = new Map();
    for (const gun of frame.guns) {
      const old = mounts.get(gun.cell);
      const same =
        old && old.kind === gun.kind &&
        (!old.branch || gun.branch === old.branch) &&
        (gun.kills ?? 0) >= (old.kills ?? 0);
      next.set(gun.cell, {
        ...(same ? old : { shot: -Infinity, since: lastTick }),
        kind: gun.kind, branch: gun.branch, angle: gun.angle, kills: gun.kills, range: gun.range,
      });
    }

    // The incoming coordinates are already the centreline position on
    // the hit tick. Reuse only the victim's lateral offset, including on
    // a killing blow where the walker has just left the live roster.
    const bodies = new Map(frame.enemies.map((e) => [e.id, e]));
    function target({ x, y, target: id }) {
      const body = bodies.get(id) ?? walkers.get(id);
      if (!body) return [x, y, 0.17];
      const [u, v] = stance(island, { ...body, x, y });
      return [u, v, 0.17];
    }
    // A killing blow has already removed its victim from the snapshot.
    // Keep just the family for the broken plating, never the body itself.
    function contact(shot, to = target(shot)) {
      const victim = bodies.get(shot.target) ?? walkers.get(shot.target);
      return { to, hit: shot.hit, victim: victim?.kind };
    }

    function launch(s) {
      const { kind, cell, id, tick: fired, duration = 0 } = s;
      const mount = next.get(cell);
      const current = mount?.kind === kind && fired > mount.since;
      const old = mounts.get(cell);
      const source = current ? mount : old?.kind === kind ? old : null;
      const x = cell % island.width + 0.5, y = floor(cell / island.width) + 0.5;
      // A manual rotation can arrive with a retained shot. Recover its
      // original direction from the fixed destination, even after sale.
      const aim = atan2((s.endY ?? s.y) - y, (s.endX ?? s.x) - x);
      const turned = (kind === 'laser' || kind === 'mortar' || kind === 'pump') &&
        source && cos(aim - source.angle) < 0.99;
      const angle = !current || turned ? aim : source.angle;
      // The zero-splash projectile is still identifiable as a Warhead
      // even if the rack was sold before the first visible flight frame.
      let branch = source?.branch ?? null;
      if (kind === 'missile') {
        if (s.radius === 0) branch = 'warhead';
        else if (branch === 'warhead') branch = null;
      }
      const event = {
        id, kind, cell, tick: fired, branch, charged: s.charged,
        angle, axis: [cos(angle), sin(angle), 0], flight: duration / HZ,
        hits: [], positions: new Array(duration + 1), radius: s.radius ?? source?.range ?? 0,
      };
      if (current && fired > mount.shot) {
        mount.previous = mount.shot;
        mount.before = old?.since === mount.since ? poseAt(old, old, fired - 1).angle : angle;
        mount.shot = fired;
        mount.chargedShot = s.charged;
      }
      const record = { event, step: -1, impact: fired + duration };
      active.set(id, record);
      return record;
    }

    // The newest positions belong to the completed worker tick, although
    // the incoming frame.tick can still be fractional during interpolation.
    const groups = new Map();
    let now = ceil(frame.tick);
    for (const s of frame.shots) {
      const key = burst(s.kind, s.cell, s.tick);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(s);
      now = max(now, s.tick);
    }
    for (const q of frame.projectiles) {
      const record = active.get(q.id) ?? launch(q);
      const step = min(q.duration, max(0, now - q.tick));
      if (step <= record.step) continue;
      // The missile meets the visible hull, but its pressure wave is
      // centred on the engine's unshifted ground position at impact.
      if (step === q.duration) record.event.blast = [q.x, q.y];
      let to;
      if (q.kind === 'mortar') to = [q.x, q.y, 0.04];
      else if (bodies.has(q.target) || walkers.has(q.target)) {
        to = target(q);
        record.lateral = [to[0] - q.x, to[1] - q.y];
      } else {
        // The last known lateral offset survives a kill. The destination
        // itself always comes from the committed payload.
        const [dx, dy] = record.lateral ?? [0, 0];
        to = [q.x + dx, q.y + dy, 0.17];
      }
      follow(record, step, to);
    }
    for (const hits of groups.values()) {
      const first = hits.find((h) => h.radius !== undefined || h.endX !== undefined) ?? hits[0];
      if (shell(first.kind) || active.has(first.id)) continue;
      const { event } = launch(first);
      if (first.kind === 'laser') event.primary = hits.indexOf(first);
      const points = new Map(hits.map((s) => [s.target, target(s)]));
      for (const h of hits)
        event.hits.push({ ...contact(h, points.get(h.target)), start: points.get(h.from) });
      event.positions[0] = first.kind === 'laser' || first.kind === 'pump'
        ? [first.endX, first.endY, 0.19]
        : points.get(first.target);
    }

    const events = [];
    for (const [id, { event, impact }] of active) {
      if (tick > impact + 0.65 * HZ) {
        active.delete(id);
        continue;
      }
      if (shell(event.kind) && !event.hits.length) {
        const hits = groups.get(burst(event.kind, event.cell, impact));
        if (hits) event.hits = hits.map((h) => contact(h));
      }
      events.push(event);
    }
    walkers = bodies;
    mounts = next;
    lastTick = tick;
    return { events, pose: (gun, seconds) => poseAt(gun, next.get(gun.cell), tick, seconds) };
  }

  return { sample };
}
