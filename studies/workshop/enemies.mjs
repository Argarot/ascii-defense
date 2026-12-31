// Each column has a signature pair. The escort appears only after the player has
// seen the pair in isolation. Keep the waves independent of the draw and island.
import { rng } from './rng.mjs';

function foe(id, name, glyph, color, hp, speed, description) {
  return { id, name, glyph, color, hp, speed, description };
}

export const foes = [
  foe('spool', 'Spool', '@', '#ffad63', 17, .094, 'Winds forward two tiles if it survives three hits.'),
  foe('dye', 'Dye flask', '!', '#f68fce', 12, .094, 'Bursts on death. Each stained neighbour takes 50% more on its next hit.'),

  foe('link', 'Chain link', '=', '#99cef1', 22, .081, 'Two nearby allies brace it against a third of incoming damage.'),
  foe('tug', 'Tug', '&', '#ead4aa', 22, .098, 'When wounded, pulls a straggler up behind it. Catch both in the same shot.'),

  foe('keg', 'Powder keg', 'o', '#ff7954', 16, .089, 'Explodes on death. A full blast can set off nearby kegs.'),
  foe('rook', 'Scrap rook', 'R', '#ffc968', 26, .088, 'Leaps two tiles for each nearby wreck, up to twice.'),

  foe('shuttle', 'Shuttle', '>', '#61e2df', 17, .12, 'Switches roads eight tiles in. Check the far bank.'),
  foe('clasp', 'Clasp', '%', '#c9a2ff', 25, .104, 'When wounded, trades places with a follower on the same road.'),

  foe('nacre', 'Nacre', 'O', '#ffe4be', 22, .089, 'Its shell caps the first hit at a third of its health. Chip it early.'),
  foe('gasket', 'Gasket', '#', '#d6a6f9', 24, .081, 'Every hit halves further damage for a third of a second. Space out shots.'),

  foe('glint', 'Glint', '^', '#7beaf7', 17, .103, 'On death, strikes enemies at matching progress on the other road.'),
  foe('lantern', 'Lantern', '?', '#e5da72', 24, .103, 'Cuts damage to the opposite rank by a third while level with it.'),

  foe('leech', 'Leech', 'v', '#ff8c95', 22, .113, 'Saps one nearby tower, delaying its next shot by up to 0.4 s.'),
  foe('cell', 'Power cell', '+', '#80ffb6', 18, .105, 'On death, advances nearby tower clocks by 0.4 s.'),

  foe('anvil', 'Anvil', 'A', '#aac4e9', 30, .071, 'The first heavy knockback smashes nearby allies.'),
  foe('winch', 'Winch', 'W', '#ffc887', 19, .083, 'Its unwinding cable drags nearby enemies back a tile on death.'),
];
const byId = new Map(foes.map(f => [f.id, f]));
const live = e => e.hp > 0 && !e.leaked;

export function foeDescription(id, version = 1, wave = 6) {
  if (id === 'lantern' && version >= 3 && wave >= 3) {
    return 'Hit it before tile 14 or it gains armour and shields twice as far on the other road.';
  }
  if (id === 'lantern' && version >= 2 && wave >= 3) {
    return 'Shields the opposite rank from bursts. Push one side back to break the link.';
  }
  return byId.get(id).description;
}

const armies = [
  // [name, pair, later escorts, size of one marching group on each road]
  ['Ink runners', ['spool', 'dye'], ['shuttle', 'nacre'], 3],
  ['Tow train', ['link', 'tug'], ['rook', 'anvil'], 4],
  ['Powder crows', ['keg', 'rook'], ['gasket', 'spool'], 3],
  ['Switchyard', ['shuttle', 'clasp'], ['winch', 'link'], 3],
  ['Shell guard', ['nacre', 'gasket'], ['dye', 'cell'], 2],
  ['Twin lights', ['glint', 'lantern'], ['clasp', 'leech'], 2],
  ['Siphon fleet', ['leech', 'cell'], ['tug', 'lantern'], 2],
  ['Iron tide', ['anvil', 'winch'], ['glint', 'keg'], 4],
];
const counts = [10, 14, 18, 23, 29, 36];
const duration = [216, 230, 260, 288, 310, 335];
const scaling = [1, 1, 1.1, 1.25, 1.5, 1.8];

export function armyName(army) {
  return armies[(army >>> 0) % armies.length][0];
}

export function health(kind, wave) {
  return Math.round(byId.get(kind).hp * scaling[wave - 1]);
}

export function formation(army, wave, version = 1) {
  const index = (army >>> 0) % armies.length;
  const [, pair, escort, pack] = armies[index];
  const count = counts[wave - 1];
  if (wave === 1) {
    // A flask leads the first pair on each side. Reverse the order for the
    // second pair so the player can see the cost of killing a Spool first.
    return [0, 14, 44, 58, 94, 108, 138, 152, 192, 216].map((at, i) => ({
      at, lane: i < 8 ? Math.floor(i / 2) % 2 : i % 2,
      kind: [0, 2, 5, 7].includes(i) ? 'dye' : 'spool',
    }));
  }
  const random = rng(army, 'march-' + wave);
  // Let both roads see the signature. Keep opposing ranks aligned for Twin lights.
  const synchronous = index === 5;
  const size = synchronous ? pack * 2 : pack;
  const gap = synchronous ? 10 : 6;
  const groupCount = Math.ceil(count / size);
  const period = (duration[wave - 1] - (pack - 1) * gap) / (groupCount - 1);
  const firstRoad = random() < .5 ? 0 : 1;
  const orders = [];
  for (let i = 0; i < count; i++) {
    const group = Math.floor(i / size);
    const seat = i % size;
    const lane = (firstRoad + (synchronous ? seat : group)) % 2;
    const rank = synchronous ? Math.floor(seat / 2) : seat;
    const at = Math.round(group * period + rank * gap);
    const role = synchronous ? (seat + rank + group) % 2 : (seat + Math.floor(group / 2)) % 2;
    const bringEscort = wave >= 3 && (i + 1) % (wave === 3 ? 5 : 3) === 0;
    const kind = bringEscort ? escort[wave === 3 ? 0 : Math.floor(i / 3) % 2] : pair[role];
    orders.push({ at, lane, kind });
  }
  return version >= 2 && wave >= 3 ? pincer(orders, wave, firstRoad) : orders;
}

// The feint draws fire on one bank. Faster engines then set out late to meet
// their Lantern at tile 18, near the last bends. Pushing just one side or
// knocking out the Lantern upstream opens a gap in the screen.
function pincer(orders, wave, firstRoad) {
  const groups = [2, 3, 3, 4][wave - 3];
  const interval = [124, 72, 62, 62][wave - 3];
  const result = [];
  // Times are relative to the Lantern passing tile 18. One rank leads as
  // bait, then a screened column and an increasingly spread-out tail follow.
  const offsets = [-34, -11, 0, 11, 0, 23, 31, 44, 53, 65];
  for (let group = 0; group < groups; group++) {
    const a = Math.floor(orders.length * group / groups);
    const b = Math.floor(orders.length * (group + 1) / groups);
    const bank = (firstRoad + group) % 2;
    for (let seat = 0; seat < b - a; seat++) {
      const kind = seat === 4 ? 'lantern' : orders[a + seat].kind;
      const side = [0, 4, 5, 7, 9].includes(seat) ? 1 - bank : bank;
      const lane = kind === 'shuttle' ? 1 - side : side;
      const at = group * interval + offsets[seat] - Math.round(18 / byId.get(kind).speed);
      result.push({ at, lane, kind });
    }
  }
  result.sort((a, b) => a.at - b.at);
  const start = result[0].at;
  for (const order of result) order.at -= start;
  return result;
}

const screened = (c, generation = 2) => (c.b.threatVersion ?? c.b.version) >= generation && c.b.wave >= 3;
const across = (lamp, ally) => lamp.lane !== ally.lane &&
  Math.abs(lamp.p - ally.p) <= (lamp.tags.charged ? 2.8 : 1.4);
const chargeColor = '#fff386';

function cue(c, type, e, to = e) {
  const { glyph, color } = byId.get(e.kind);
  c.fx(type, e, to, glyph, color);
}

function surge(c, e) {
  // Let the simulation resolve a breach on its normal movement step.
  const end = c.b.map.roads[e.lane].length - 1;
  const from = { x: e.x, y: e.y };
  c.move(e, e.lane, Math.min(end, e.p + 2));
  c.fx('trail', from, e, '>', byId.get(e.kind).color);
}

function shock(c, e, damage) {
  cue(c, 'ring', e);
  for (const victim of c.near(e, 2.2)) {
    if (victim !== e && victim.hp > 0) c.hit(victim, damage);
  }
}

function trade(c, e) {
  let trailer;
  for (const other of c.enemies) {
    const gap = e.p - other.p;
    if (live(other) && other.lane === e.lane && gap > .5 && gap <= 5 &&
        (!trailer || other.p < trailer.p)) trailer = other;
  }
  if (!trailer) return;
  cue(c, 'link', e, trailer);
  const p = trailer.p;
  c.move(trailer, e.lane, e.kind === 'tug' ? e.p - .45 : e.p);
  if (e.kind === 'clasp') c.move(e, e.lane, p);
}

export function onTick(c, e) {
  const tags = e.tags;
  if (tags.spent) return;
  switch (e.kind) {
    case 'spool':
      if (tags.turns >= 3) {
        tags.spent = true;
        surge(c, e);
      }
      break;
    case 'tug':
    case 'clasp':
      if (e.hp < e.maxHp) {
        tags.spent = true;
        trade(c, e);
      }
      break;
    case 'shuttle':
      if (e.p >= 8) {
        tags.spent = true;
        const from = { x: e.x, y: e.y };
        c.move(e, 1 - e.lane, e.p);
        c.fx('arc', from, e, '>', byId.get(e.kind).color);
      }
      break;
    case 'leech': {
      const target = c.towers.find(t => t.ready < c.tick + 24 && c.dist(t, e) <= 2.4);
      if (target) {
        tags.spent = true;
        target.ready = Math.min(Math.max(c.tick, target.ready) + 8, c.tick + 24);
        cue(c, 'link', e, target);
      }
      break;
    }
    case 'lantern':
      if (screened(c, 3) && e.p >= 14 && !tags.primed) {
        tags.primed = true;
        if (e.hp === e.maxHp) {
          tags.charged = Math.ceil(e.maxHp / 2);
          c.fx('ring', e, e, '+', chargeColor);
        }
      }
      if (screened(c) && c.b.visual && c.tick % 20 === 0) {
        const partner = c.enemies.find(x => live(x) && across(e, x));
        if (partner) cue(c, 'link', e, partner);
      }
      break;
    case 'anvil':
      if (tags.lastP >= e.p + .5) {
        tags.spent = true;
        shock(c, e, Math.ceil(e.maxHp / 2));
      }
      tags.lastP = e.p;
      break;
  }
}

export function onHit(c, e, damage) {
  const tags = e.tags;
  if (tags.dyed) {
    tags.dyed = false;
    damage = Math.ceil(damage * 1.5);
    c.fx('burst', e, e, '!', byId.get('dye').color);
  }
  switch (e.kind) {
    case 'spool':
      tags.turns = (tags.turns ?? 0) + 1;
      break;
    case 'nacre':
      if (!tags.cracked) {
        tags.cracked = true;
        damage = Math.min(damage, Math.ceil(e.maxHp / 3));
        cue(c, 'burst', e);
      }
      break;
    case 'gasket':
      if (tags.sealedUntil > c.tick) {
        damage = Math.ceil(damage / 2);
        cue(c, 'ring', e);
      }
      tags.sealedUntil = c.tick + 7;
      break;
    case 'link':
      if (c.near(e, 2.1).filter(x => x !== e).length >= 2) {
        damage = Math.ceil(damage * 2 / 3);
        cue(c, 'ring', e);
      }
      break;
  }
  let guard;
  for (const other of c.enemies) {
    if (other.kind !== 'lantern' || !live(other) || !across(other, e)) continue;
    guard = other;
    if (other.tags.charged) break;
  }
  if (guard) {
    damage = Math.ceil(damage * 2 / 3);
    if (screened(c)) {
      const rapid = tags.guardedUntil > c.tick;
      const limit = Math.ceil(e.maxHp / (rapid ? 10 : 2));
      damage = Math.min(damage, guard.tags.charged ? Math.ceil(limit / 2) : limit);
      tags.guardedUntil = c.tick + 6;
      if (rapid) c.fx('ring', e, e, ']', byId.get('lantern').color);
    }
    cue(c, 'link', guard, e);
  }
  if (e.kind === 'lantern' && tags.charged) {
    const absorbed = Math.min(tags.charged, damage);
    tags.charged -= absorbed;
    damage -= absorbed;
    c.fx(tags.charged ? 'ring' : 'burst', e, e, ']', chargeColor);
  }
  return damage;
}

export function onDeath(c, e) {
  // Never resurrect, spawn or replace an actor here. Death cascades only consume
  // live bodies, so even a pile of kegs has a strict upper bound on recursion.
  for (const x of c.enemies) {
    if (!live(x) || x.kind !== 'rook' || c.dist(x, e) > 2.5) continue;
    const jumps = x.tags.jumps ?? 0;
    if (jumps < 2) {
      x.tags.jumps = jumps + 1;
      surge(c, x);
    }
  }
  switch (e.kind) {
    case 'dye':
      cue(c, 'ring', e);
      for (const x of c.near(e, 2.8)) x.tags.dyed = true;
      break;
    case 'keg':
      shock(c, e, e.maxHp);
      break;
    case 'cell':
      for (const t of c.towers) {
        if (c.dist(t, e) <= 3.5) {
          t.ready = Math.max(c.tick, t.ready - 8);
          cue(c, 'link', e, t);
        }
      }
      break;
    case 'glint':
      for (const x of c.enemies) {
        if (live(x) && x.lane !== e.lane && Math.abs(x.p - e.p) <= 1.4) {
          cue(c, 'beam', e, x);
          c.hit(x, Math.ceil(e.maxHp * .7));
        }
      }
      break;
    case 'winch':
      cue(c, 'ring', e);
      for (const x of c.near(e, 2.5)) c.push(x, 1);
      break;
  }
}
