// A spore travels with its host. Only the first bloom can shed new spores.
// Lifetime bounds matter when two Morels cover the same dense formation.
const lime = '#b9ed70';
const sky = '#77eaff';
const amber = '#ffab48';

function bloom(c, t, host, first) {
  if (host.leaked) return;
  const corpse = host.hp <= 0;
  if (corpse && !c.has('morel-husk')) return;
  const spot = { x: host.x, y: host.y };
  c.fx('burst', spot, spot, '*', lime);
  if (corpse) {
    c.mark('morel-husk');
    const heir = c.near(spot, 3)[0];
    if (heir) {
      c.fx('arc', spot, heir, ':', lime);
      c.hit(heir, 6);
    }
  } else c.hit(host, 6);

  if (c.has('morel-twine')) {
    const last = t.memory.bloom;
    if (last && last.id !== host.id && c.tick - last.at <= 9 && c.dist(spot, last) <= 3) {
      // Spend both buds. No neighbouring blast can consume either of them again.
      t.memory.bloom = null;
      c.mark('morel-twine');
      c.fx('link', last, spot, '=', lime);
      c.fx('ring', spot, spot, '+', lime);
      for (const e of c.near(spot, 2.3)) if (e.hp > 0) c.hit(e, 9);
    } else t.memory.bloom = { ...spot, id: host.id, at: c.tick };
  }
  if (c.has('morel-root')) {
    c.fx('trail', spot, spot, 'v', lime);
    c.later(16, next => {
      const prey = next.near(spot, 1.6).find(e => e.id !== host.id);
      if (!prey) return;
      next.mark('morel-root');
      next.fx('link', spot, prey, 'Y', lime);
      next.slow(prey, 22);
      next.hit(prey, 9);
    });
  }
  if (!first) return;
  const hosts = c.near(spot, 3.2).filter(e => e.id !== host.id);
  const count = c.has('morel-fork') ? 2 : 1;
  for (const [i, e] of hosts.slice(0, count).entries()) {
    if (i === 1) c.mark('morel-fork');
    c.fx('arc', spot, e, 'o', lime);
    seed(c, t, e, false);
  }
}

function seed(c, t, host, first) {
  c.later(6, next => {
    if (!host.leaked && (host.hp > 0 || next.has('morel-husk'))) {
      next.fx('trail', host, host, 'o', lime);
    }
  });
  c.later(12, next => bloom(next, t, host, first));
}

const morel = {
  id: 'morel', name: 'Morel', glyph: 'm', color: lime, range: 4.7, period: 20,
  description: 'A spore blooms on its host after 0.6s and jumps once to a neighbour.',
  parts: [
    { id: 'morel-fork', name: 'Split gills', description: 'A first bloom infects two neighbours if both are in reach.' },
    { id: 'morel-twine', name: 'Twine', description: 'Two nearby blooms on different hosts within 0.45s set off a blast.' },
    { id: 'morel-husk', name: 'Husk', description: 'Spores on dead hosts still bloom and strike a nearby survivor.' },
    { id: 'morel-root', name: 'Taproot', description: 'After 0.8s each bloom catches and hurts a follower crossing that spot.' },
  ],
  builds: [
    { name: 'Fairy ring', tip: 'Find a packed bend. Two spores landing together can blow the whole cluster apart.' },
    { name: 'Grave garden', tip: 'Plant beside a finisher. Killed hosts leave snares for the next rank.' },
  ],
  fire(c, t, e) {
    c.fx('shot', t, e, 'o', lime);
    c.hit(e, 8);
    seed(c, t, e, true);
  },
};

// Solvent coats the road. A later catalyst must land close enough to ignite it.
// A single dose is spent once, even if a death and two sparks coincide.
// V3 can replay that blast on the spent trail without rearming it.
function ignite(c, pool) {
  pool.spent = true;
  c.fx('ring', pool, pool, '*', amber);
  const victims = new Set(c.near(pool, 2.4));
  for (const spot of pool.trail ?? []) {
    c.fx('burst', spot, spot, 'x', amber);
    for (const e of c.near(spot, 2.4)) victims.add(e);
  }
  for (const e of victims) if (e.hp > 0) c.hit(e, 10);
}

function carry(c, pool, host) {
  if (host.leaked) {
    pool.spent = true;
    return;
  }
  if (!pool.moved && (pool.x !== host.x || pool.y !== host.y)) {
    pool.moved = true;
    c.mark('retort-glue');
  }
  pool.x = host.x;
  pool.y = host.y;
  // V1 lost the entire original pool when a fast carrier left the column.
  // V2 keeps the actual spots visited, never filling in a lane-switch jump.
  if (pool.trail && c.dist(pool.trail.at(-1), pool) >= 1) {
    pool.trail.push({ x: pool.x, y: pool.y });
    c.fx('trail', pool, pool, '~', amber);
  }
}

function watch(c, pool, host) {
  if (pool.spent || c.tick >= pool.until) return;
  if (c.has('retort-glue')) carry(c, pool, host);
  if (pool.spent) return;
  if (host.hp <= 0 && c.has('retort-vent')) {
    c.mark('retort-vent');
    ignite(c, pool);
    if (pool.trail && c.b.version >= 3) c.later(10, next => ignite(next, pool));
    return;
  }
  if ((pool.until - c.tick) % 8 === 4) c.fx('trail', pool, pool, '~', amber);
  const delay = c.has('retort-glue') || c.has('retort-vent') ? 1 : 8;
  if (c.tick + delay < pool.until) c.later(delay, next => watch(next, pool, host));
}

function dose(c, t, target, catalyst) {
  c.fx('arc', t, target, catalyst ? '+' : '~', catalyst ? sky : amber);
  if (catalyst) {
    const impact = { x: target.x, y: target.y };
    c.hit(target, 9);
    for (const pool of t.memory.pools) {
      if (pool.spent) continue;
      // The clock processes delayed effects before enemies move and towers shoot.
      if (pool.carrier !== undefined) {
        const carrier = c.enemies.find(e => e.id === pool.carrier);
        if (carrier) carry(c, pool, carrier);
      }
      if (!pool.spent && (c.dist(pool, impact) <= 2.4 ||
          pool.trail?.some(p => c.dist(p, impact) <= 2.4))) ignite(c, pool);
    }
  } else {
    const pool = { x: target.x, y: target.y, until: c.tick + 60 };
    if (c.has('retort-glue')) {
      pool.carrier = target.id;
      if (c.b.version >= 2) pool.trail = [{ x: target.x, y: target.y }];
    }
    t.memory.pools.push(pool);
    c.hit(target, 9);
    watch(c, pool, target);
  }
}

const retort = {
  id: 'retort', name: 'Retort', glyph: 'r', color: amber, range: 5, period: 20,
  description: 'Amber pools last 3s. Every other shot sparks, igniting pools within 2.4 tiles.',
  parts: [
    { id: 'retort-fork', name: 'Twin spout', description: 'Coat the leader on the other approach in range with solvent too.' },
    { id: 'retort-arc', name: 'Pilot light', description: 'Sparks also fire at the leader on the other approach in range.' },
    { id: 'retort-glue', name: 'Mordant',
      legacyDescription: 'Solvent rides its victim instead of staying on the road.',
      description: 'Solvent rides its victim and leaves a flammable trail.' },
    { id: 'retort-vent', name: 'Rupture seal',
      description: 'A coated enemy dying ignites its unspent pool even without a spark.',
      description3: 'Death ignites unspent solvent. With Mordant, the trail flares again 0.5s later.' },
  ],
  builds: [
    { name: 'Double boiler', tip: 'Cover both roads. Ignite two stains at the merge to catch both fronts twice.' },
    { name: 'Walking bomb', tip: 'Coat the leader before a kill zone. The blast follows it to its grave.' },
  ],
  fire(c, t, e) {
    const catalyst = !!t.memory.catalyst;
    t.memory.catalyst = !catalyst;
    t.memory.pools = (t.memory.pools ?? []).filter(p => !p.spent && c.tick < p.until);
    dose(c, t, e, catalyst);
    const part = catalyst ? 'retort-arc' : 'retort-fork';
    if (!c.has(part)) return;
    const other = c.near(t, retort.range).find(v => v.lane !== e.lane);
    if (other) {
      c.mark(part);
      dose(c, t, other, catalyst);
    }
  },
};

export const families = [morel, retort];
