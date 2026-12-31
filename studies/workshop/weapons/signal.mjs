// Only an actual bolt can charge a Dynamo. Relays and delayed ground strikes
// never call fire, even if every tower in the network carries both parts.
const blue = '#70dffc';
const white = '#fff2aa';
const pink = '#fc96c9';
const red = '#ff795e';

function neighbour(c, t, radius, reloadingOnly, mixed = false) {
  let best;
  let distance = radius;
  for (const other of c.towers) {
    if (other === t || (reloadingOnly && other.ready <= c.tick) || (mixed && other.family === t.family)) continue;
    const d = c.dist(t, other);
    if (d < distance || (d === distance && (!best || other.site < best.site))) {
      best = other;
      distance = d;
    }
  }
  return best;
}

function discharge(c, source, target, avoid = []) {
  // Capture impact coordinates before hostile reactions move or remove a victim.
  const spot = { x: target.x, y: target.y };
  c.fx('beam', source, spot, '#', white);
  c.fx('ring', spot, spot, '*', blue);
  const struck = c.near(spot, 1.65);
  for (const victim of struck) {
    if (victim.hp > 0 && !avoid.includes(victim)) c.hit(victim, 8);
  }
  if (c.has('dynamo-echo')) {
    c.later(12, next => {
      const caught = next.near(spot, 1.65);
      next.fx('ring', spot, spot, '*', white);
      if (caught.length) next.mark('dynamo-echo');
      for (const victim of caught) {
        if (victim.hp > 0) next.hit(victim, 8);
      }
    });
  }
  return struck;
}

function bolt(c, t, e) {
  let charge = (t.memory.charge ?? 0) + 1;
  // Generation two splits charge input from output. Adjacent Dynamos can
  // wind one another up but a different weapon must supply the extra charge.
  const mixed = c.b.version >= 2;
  const donor = c.has('dynamo-brush') && neighbour(c, t, 6, true, mixed);
  const partner = c.has('dynamo-starter') && neighbour(c, t, 6, true);
  if (donor) {
    c.fx('link', donor, t, '+', blue);
    c.mark('dynamo-brush');
    charge++;
  }
  t.memory.charge = charge % 3;
  const spot = { x: e.x, y: e.y };
  c.fx('shot', t, spot, charge === 1 ? '.' : '+', blue);
  c.hit(e, 6);
  if (charge < 3) return;
  const struck = discharge(c, t, spot);
  if (partner && partner.ready > c.tick + 1) {
    partner.ready = Math.max(c.tick + 1, partner.ready - 8);
    c.mark('dynamo-starter');
    c.fx('link', t, partner, '>', white);
  }
  if (c.has('dynamo-relay')) {
    const relay = neighbour(c, t, 10, false);
    const avoid = mixed ? struck : [];
    const victim = relay && c.near(relay, 4).find(v => !avoid.includes(v));
    if (victim) {
      c.mark('dynamo-relay');
      c.fx('link', t, relay, '+', white);
      discharge(c, relay, victim, avoid);
    }
  }
}

const dynamo = {
  id: 'dynamo', name: 'Dynamo', glyph: 'D', color: blue, range: 5, period: 12,
  description: 'Every third bolt overloads. A shock ring strikes everyone near the impact.',
  parts: [
    { id: 'dynamo-brush', name: 'Carbon brush',
      legacyDescription: 'A reloading ally within 6 tiles gives each bolt an extra charge.',
      description: 'Gain an extra charge when a different weapon family reloads within 6 tiles.' },
    { id: 'dynamo-starter', name: 'Jump leads', description: 'Overload cuts up to 0.4s off the closest ally reloading within 6 tiles.' },
    { id: 'dynamo-relay', name: 'Relay',
      legacyDescription: 'The closest ally within 10 tiles copies overload onto a foe within 4 tiles of it.',
      description: 'On overload the nearest ally within 10 tiles shocks fresh targets within 4 tiles of it.' },
    { id: 'dynamo-echo', name: 'Ground loop', description: 'Each shock ring repeats on the same patch of road after 0.6s.' },
  ],
  builds: [
    { name: 'Mutual drive', tip: 'Place a slow weapon of another kind within 6 tiles. It feeds charge and gets a faster reload.' },
    { name: 'Twin storms', tip: 'Put your nearest ally on the busy road. It copies every shock ring, including the second strike.' },
  ],
  fire: bolt,
};

// Yokes measure HP actually lost, including damage dealt by other towers.
// One snapshot precedes every settlement, so a transfer cannot pay itself.
function bind(c, t, e) {
  const local = c.near(t, 6).filter(enemy => enemy !== e);
  const across = local.find(enemy => enemy.lane !== e.lane);
  let mate = across;
  if (c.has('yoke-scent')) {
    let most = 0;
    for (const other of c.near(t, 9)) {
      const wounds = other.maxHp - other.hp;
      if (other !== e && wounds > most) {
        mate = other;
        most = wounds;
      }
    }
    if (mate !== across) c.mark('yoke-scent');
  }
  const victims = mate ? [e, mate] : [e];
  if (c.has('yoke-fork')) {
    const rear = local.findLast(other => other.lane === e.lane && other !== mate);
    if (rear) {
      victims.push(rear);
      c.mark('yoke-fork');
    }
  }
  // Early versions let this very bolt pay for its own effect. In generation
  // three only the lead inherits existing wounds from its linked partners.
  // Bloodhound can seek such partners before the bolt or any collateral hit.
  const old = c.has('yoke-ledger');
  const inherit = old && c.b.version >= 3;
  const debts = inherit && victims.map(v => Math.max(0, v.maxHp - v.hp));
  c.fx('arc', t, e, '=', pink);
  c.hit(e, 11);
  if (victims.length < 2) return;
  const snap = c.has('yoke-snap');
  const before = victims.map(v => Math.max(0, v.hp));
  for (const partner of victims.slice(1)) c.fx('link', e, partner, '~', pink);

  c.later(12, next => {
    const wounds = victims.map((v, i) => {
      const hp = Math.max(0, v.hp);
      const recent = Math.max(0, before[i] - hp);
      return { recent, total: old && !inherit ? Math.max(0, v.maxHp - hp) : recent };
    });
    const torn = snap && victims.some(v => !v.leaked && v.hp <= 0);
    let paidOld = false;
    let pulled = false;
    for (const victim of victims) {
      if (victim.hp <= 0 || !next.enemies.includes(victim)) continue;
      let due = 0;
      let recent = 0;
      for (let i = 0; i < victims.length; ++i) {
        if (victims[i] === victim || victims[i].leaked) continue;
        due += wounds[i].total;
        if (debts && victim === e) due += debts[i];
        recent += wounds[i].recent;
      }
      if (torn) {
        next.fx('arc', victim, t, '<', red);
        next.push(victim, 2);
        pulled = true;
      }
      if (due > 0) {
        if (old && Math.min(18, due) > Math.min(18, recent)) paidOld = true;
        next.fx('burst', victim, victim, 'x', pink);
        next.hit(victim, Math.min(18, due));
      }
    }
    if (paidOld) next.mark('yoke-ledger');
    if (pulled) next.mark('yoke-snap');
  });
}

const yoke = {
  id: 'yoke', name: 'Yoke', glyph: 'Y', color: pink, range: 5.5, period: 16,
  description: 'After a hit, bind roads for 0.6s. Each foe takes up to 18 of the other’s new wounds.',
  parts: [
    { id: 'yoke-fork', name: 'Extra knot', description: 'Also bind the rear on the struck road within 6 tiles, even on a single road.' },
    { id: 'yoke-snap', name: 'Recoil cord', description: 'If a bound foe dies before the link settles, pull survivors back 2 tiles.' },
    { id: 'yoke-scent', name: 'Bloodhound', description: 'Prefer the most wounded partner within 9 tiles on either road.' },
    { id: 'yoke-ledger', name: 'Old debts',
      description: 'Copy existing wounds too, including the opening hit. The cap stays at 18.',
      description3: 'The target inherits its partners’ wounds from before the shot. Bloodhound seeks them.' },
  ],
  builds: [
    { name: 'Knot trap', tip: 'Cover a crossing with another attacker. A quick kill throws both remaining enemies back.' },
    { name: 'Blood price', tip: 'Build downstream of a busy fight. Even an injured straggler can deliver a fatal wound.' },
  ],
  fire: bind,
};

export const families = [dynamo, yoke];
