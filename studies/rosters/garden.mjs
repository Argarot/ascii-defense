// A brackish orchard. Simulation coordinates are the positions along the two roads.
// Pots and combs sit on the outer verge of their socket, clear of the travellers.
import { rng } from './random.mjs';

const N = 13,
  SEA = 24,
  ROOT = 608,
  MID = 199;
const x = (i) => 80 + 40 * i;
const column = (p) => Math.max(0, Math.min(N - 1, Math.floor((p - 60) / 40)));
const start = [
  {
    id: 'reef',
    name: 'Outer reef',
    desc: 'Set two Nurse Pots on each road at the outer reef and home, sockets 4 and 12.',
    pots: [3, 11],
  },
  {
    id: 'haven',
    name: 'Inner haven',
    desc: 'Set two Nurse Pots on each road by the inner haven and home, sockets 9 and 12.',
    pots: [8, 11],
  },
];
const parts = [
  {
    id: 'pips',
    name: 'Fire pips',
    desc: 'A bite bursts the comb for 3 damage to the eater and all others within 60 pixels.',
  },
  {
    id: 'gum',
    name: 'Tar gum',
    desc: 'Each bite glues the eater to that socket for 0.4 s. Other travellers keep moving.',
  },
  {
    id: 'puff',
    name: 'Pollen sneeze',
    desc: 'Each new comb deals 2 damage to everyone within 70 pixels as it opens. Kills can chain.',
  },
  {
    id: 'stilts',
    name: 'Salt stilts',
    desc: 'Extend every comb’s reach by 38 pixels. A socket is 40 pixels wide.',
  },
  {
    id: 'lamp',
    name: 'Flash bulb',
    desc: 'The first dart from each new comb deals 3 extra damage.',
  },
  {
    id: 'fork',
    name: 'Forked tongue',
    desc: 'When a comb shoots across the channel it also shoots one more traveller in reach on either road.',
  },
  {
    id: 'lime',
    name: 'Shell lime',
    desc: 'Sow from sand Musslers and Drayshells too, instead of leaving shells. Repeat to add one more seed for these.',
  },
  {
    id: 'runner',
    name: 'Strawberry runner',
    desc: 'Every kill that can sow grows one extra comb in the next free socket toward the sea.',
  },
  {
    id: 'peat',
    name: 'Bog memory',
    desc: 'Eaten combs on mud try to regrow after 1 s. Repeats halve the wait, rounded up to 0.05 s.',
  },
  {
    id: 'flush',
    name: 'High tide',
    desc: 'Shorten the wait between all tides by 0.3 s. Pots try to plant every 2 s at first.',
  },
];
const plain = {
  id: 'plain',
  name: 'Preplant',
  desc: 'Each of your four pots starts every wave with one extra comb already in place.',
};
const roster = {
  towers: ['Nurse Pot', 'Snap Comb'],
  enemies: ['Mussler', 'Glass Sprat', 'Drayshell'],
  parts: parts.map((p) => p.name),
};

function island(seed) {
  const roll = rng(seed, 'garden.geography');
  const narrow = 3 + roll(2) * 6,
    mud = 3 + roll(2) * 6;
  const sockets = [];
  for (let lane = 0; lane < 2; lane++) {
    for (let i = 0; i < N; i++) {
      const d = Math.abs(narrow - i);
      const fertile = Math.abs(i - mud) <= 2 || roll(6) === 0;
      const half = d <= 2 ? 33 : d === 3 ? 56 : 76 + roll(10);
      sockets.push({ x: x(i), y: MID + (lane ? half : -half), lane, i, fertile });
    }
  }
  return { sockets, narrow, mud };
}
function roadY(board, lane, p) {
  const here = lane * N,
    q = (p - 80) / 40;
  const src = board.sockets;
  if (q < 0) return src[here].y;
  if (q >= N - 1) return MID + ((src[here + N - 1].y - MID) * (ROOT - p)) / (ROOT - x(N - 1));
  const n = Math.floor(q),
    a = src[here + n].y,
    b = src[here + n + 1].y;
  return Math.round(a + (b - a) * (q - n));
}
function armies(seed) {
  const roll = rng(seed, 'garden.army');
  const pressure = roll(2),
    heavy = roll(2);
  return [10, 13, 16, 18, 21, 24].map((n, w) => {
    const enemies = [];
    const drays = w < 1 ? 0 : Math.round(n * (heavy ? 0.27 : 0.14));
    const sprats = Math.round(n * (heavy ? 0.17 : 0.34));
    const north = Math.round(n * (pressure ? 0.42 : 0.58));
    let d = drays,
      s = sprats,
      top = north;
    for (let i = 0; i < n; i++) {
      const ticket = roll(n - i),
        kind = ticket < d ? 2 : ticket < d + s ? 1 : 0;
      const lane = roll(n - i) < top ? 0 : 1;
      if (kind === 2) d--;
      if (kind === 1) s--;
      if (lane === 0) top--;
      const hp = (kind === 2 ? 10 : kind === 1 ? 4 : 6) + 3 * w;
      enemies.push({ id: i, lane, kind, max: hp, at: Math.round((i * 154) / (n - 1)) });
    }
    return { enemies, drays, sprats, north };
  });
}
function create(seed, deal = seed) {
  return makeRun(seed, deal, false);
}
function makeRun(seed, deal, rematch) {
  const board = island(seed),
    waves = armies(seed);
  const weather = board.mud === board.narrow ? 'Spray' : 'Dust';
  const roll = rng(deal, 'garden.parts');
  const drafts = [start.map(({ id, name, desc }) => ({ id, name, desc }))];
  for (let w = 1; w < 6; w++) {
    const pool = [...parts],
      choices = [];
    while (choices.length < 3) choices.push(pool.splice(roll(pool.length), 1)[0]);
    drafts.push([...choices, plain]);
  }
  function offer(path) {
    const w = path.length,
      { enemies, drays, sprats, north } = waves[w];
    const zone = (n) => (n === 3 ? 'outer' : 'inner');
    const army = `${enemies.length - sprats - drays} Musslers, ${sprats} Sprats, ${drays} Drayshells. North ${north} / south ${enemies.length - north}.`;
    const roads = `Roads have ${zone(board.narrow)} narrows and ${zone(board.mud)} mud.`;
    const range = weather === 'Spray' ? 'at 40 px or closer' : 'beyond 40 px';
    const forecast = rematch
      ? `${army} ${roads} ${weather} from wave 2 halves hits ${range}.`
      : `${army} ${roads}`;
    return { forecast, choices: drafts[w].map((c) => ({ ...c })) };
  }
  return {
    offer,
    battle: (path, capture = false) =>
      fight(
        board,
        waves[path.length - 1].enemies,
        path,
        capture,
        rematch && path.length > 1 ? weather : null,
      ),
  };
}

function fight(board, army, path, capture, weather) {
  const sockets = board.sockets;
  const pots = start.find((s) => s.id === path[0]).pots.flatMap((i) => [i, i + N]);
  const rank = Object.fromEntries([...parts, plain].map((p) => [p.id, 0]));
  for (let i = 1; i < path.length; i++) rank[path[i]]++;
  const reach = (79 + 38 * rank.stilts) ** 2,
    tide = 40 - 6 * rank.flush;
  const crop = Array(2 * N).fill(null),
    cellCount = 2 * N;
  const shells = new Uint8Array(cellCount),
    buds = new Int32Array(cellCount);
  const stats = { planted: 0, reseeded: 0, eaten: 0, crossfire: 0, bursts: 0 };
  const frames = [];
  const alive = [];
  let fx = [],
    kills = 0,
    damage = 0,
    tick = 0,
    spawned = 0;
  function effect(type, a, b, life) {
    if (capture) fx.push({ type, x: a.x, y: a.y, u: b.x, v: b.y, at: tick, life });
  }
  function near(a, b, r2) {
    const dx = a.x - b.x,
      dy = a.y - b.y;
    return dx * dx + dy * dy <= r2;
  }
  function plant(k, reason) {
    if (crop[k] || shells[k]) return;
    const bed = sockets[k];
    crop[k] = { born: tick, ready: tick, fresh: true };
    buds[k] = 0;
    stats.planted++;
    if (reason === 'seed') stats.reseeded++;
    if (reason === 'peat') effect('seed', bed, bed, 11);
    if (rank.puff) burst(bed, 2 * rank.puff, 70, 'puff');
  }
  function sow(k, count, reason, origin = sockets[k]) {
    const min = k - Math.min(sockets[k].i, reason === 'pot' ? 3 : N);
    for (let j = k; j >= min && count > 0; j--) {
      if (crop[j] || shells[j]) continue;
      count--;
      effect(reason, origin, sockets[j], 10);
      plant(j, reason);
    }
  }
  // Resolve a kill before germination. Any pollen chain sees its parent
  // victim already dead and every new comb sitting in its occupied socket.
  function hit(e, amount, origin) {
    if (e.hp <= 0) return;
    // Weather compares the real impact distance for every source, including
    // a burst at the eater's feet. Hits across the channel include its width.
    if (weather && near(origin, e, 40 ** 2) === (weather === 'Spray')) {
      amount = Math.floor(amount / 2);
      effect('guard', e, e, 6);
    }
    e.hp -= amount;
    e.hit = tick;
    if (e.hp > 0) return;
    kills++;
    const k = e.lane * N + column(e.x);
    const bed = sockets[k];
    effect('kill', e, bed, 12);
    const sterile = e.kind === 2 || (e.kind !== 1 && !bed.fertile);
    if (e.kind === 2 && !rank.lime) {
      shells[k] = 1;
      crop[k] = null;
      buds[k] = 0;
    }
    if (!sterile || rank.lime) sow(k, (sterile ? rank.lime : 1) + rank.runner, 'seed', e);
  }
  function burst(center, amount, radius, type) {
    effect(type, center, center, 9);
    stats.bursts++;
    for (const e of alive) if (e.hp > 0 && near(center, e, radius ** 2)) hit(e, amount, center);
  }
  function shoot(k) {
    const s = sockets[k],
      comb = crop[k];
    let count = 1;
    for (const e of alive) {
      if (e.hp <= 0 || !near(s, e, reach)) continue;
      if (e.lane !== s.lane) {
        if (count === 1 && comb.ready <= tick) count += rank.fork;
        stats.crossfire++;
      }
      effect(comb.fresh && rank.lamp ? 'flash' : 'dart', s, e, 5);
      hit(e, 2 + (comb.fresh ? 3 * rank.lamp : 0), s);
      comb.ready = tick + 10;
      comb.fresh = false;
      if (--count < 1 || crop[k] !== comb) break;
    }
  }
  function bite(e, k) {
    if (!crop[k]) return;
    crop[k] = null;
    stats.eaten++;
    e.pause = 8 * rank.gum;
    if (e.kind === 2) e.hp = Math.min(e.max, e.hp + 2);
    if (sockets[k].fertile && rank.peat) buds[k] = tick + Math.ceil(20 / 2 ** (rank.peat - 1));
    effect('bite', e, e, 8);
    if (rank.pips) burst(e, 3 * rank.pips, 60, 'pips');
  }
  function record() {
    fx = fx.filter((f) => f.at + f.life > tick);
    frames.push({
      tick,
      board,
      ...(weather ? { weather } : {}),
      pots,
      tide,
      wave: path.length,
      damage,
      kills,
      spawned,
      total: army.length,
      shells: shells.slice(),
      buds: buds.slice(),
      crop: crop.map((c) => c && { ...c }),
      alive: alive.map((e) => ({ ...e })),
      fx: [...fx],
    });
  }
  // Preplant spreads to both sides at dawn so even a fifth purchase fits.
  for (const k of pots) plant(k, 'pot');
  for (let n = 0; n < rank.plain; n++)
    for (const k of pots) {
      const first = k - sockets[k].i;
      for (let d = 1; d < N; d++) {
        if (k - d >= first && !crop[k - d]) {
          plant(k - d, 'pot');
          break;
        }
        if (k + d < first + N && !crop[k + d]) {
          plant(k + d, 'pot');
          break;
        }
      }
    }
  while (spawned < army.length || alive.length) {
    while (spawned < army.length && army[spawned].at === tick) {
      const e = army[spawned++];
      alive.push({
        id: e.id,
        kind: e.kind,
        max: e.max,
        lane: e.lane,
        x: SEA,
        y: roadY(board, e.lane, SEA),
        hp: e.max,
        hit: -20,
        pause: 0,
      });
    }
    for (const e of alive) {
      if (e.hp <= 0) continue;
      if (e.pause > 0) {
        e.pause--;
        continue;
      }
      const step = e.kind === 1 ? 5 : 4;
      e.x += step;
      e.y = roadY(board, e.lane, e.x);
      if (e.x >= ROOT) {
        damage += e.kind === 2 ? 2 : 1;
        e.hp = 0;
        effect('leak', e, e, 12);
        continue;
      }
      const i = column(e.x);
      if (e.x >= x(i) && e.x - step < x(i)) bite(e, e.lane * N + i);
    }
    // Usually already ordered. Keep the most advanced live target first.
    let kept = 0;
    for (let i = 0; i < alive.length; i++) {
      const e = alive[i];
      if (e.hp <= 0) continue;
      let j = kept++;
      while (
        j > 0 &&
        (alive[j - 1].x < e.x || (alive[j - 1].x === e.x && alive[j - 1].id > e.id))
      ) {
        alive[j] = alive[j - 1];
        j--;
      }
      alive[j] = e;
    }
    alive.length = kept;
    if (tick && tick % tide === 0) for (const k of pots) sow(k, 1, 'pot');
    if (rank.peat)
      for (let k = 0; k < cellCount; k++) if (buds[k] === tick && tick) plant(k, 'peat');
    for (let k = 0; k < cellCount; k++) if (crop[k] && tick >= crop[k].ready) shoot(k);
    kept = 0;
    for (const e of alive) if (e.hp > 0) alive[kept++] = e;
    alive.length = kept;
    if (capture) record();
    tick++;
  }
  // Let the last hit land before the replay freezes.
  if (capture) for (let hold = 0; hold < 10; hold++, tick++) record();
  else tick += 10;
  return { damage, kills, spawned, ticks: tick, stats, frames };
}

function pick(path, { forecast, choices }) {
  const outer = forecast.includes('outer narrows');
  if (!path.length) return outer ? 'reef' : 'haven';
  const has = (id) => path.includes(id);
  const [, sprats, drays] = forecast.match(/\d+/g).map(Number);
  const rich = forecast.includes(outer ? 'outer mud' : 'inner mud');
  const score = {
    plain: 4,
    lime: drays > sprats ? 9 : 3,
    lamp: 6,
    runner: 5,
    peat: rich ? 8 : 3,
    flush: 5,
    stilts: has('fork') ? 10 : 6,
    fork: has('stilts') ? 9 : 3,
    gum: has('pips') ? 7 : 4,
    pips: has('gum') || has('peat') ? 10 : 5,
    puff: has('runner') || has('lime') ? 9 : 4,
  };
  return choices.reduce((a, b) => (score[a.id] >= score[b.id] ? a : b)).id;
}
function pickRematch(path, { forecast, choices }) {
  if (!path.length) return forecast.includes('outer mud') ? 'reef' : 'haven';
  const has = (id) => path.includes(id);
  const [, sprats, drays] = forecast.match(/\d+/g).map(Number);
  const score = forecast.includes('Spray')
    ? {
        stilts: 11,
        lamp: 10,
        fork: has('stilts') ? 12 : 5,
        lime: drays > sprats ? 9 : 7,
        runner: has('lime') ? 8 : 5,
        peat: has('lamp') ? 8 : 7,
        gum: has('stilts') ? 7 : 3,
        pips: has('peat') ? 8 : 5,
        puff: has('lime') ? 8 : 6,
        flush: 4,
        plain: 4,
      }
    : {
        pips: 11,
        puff: 10,
        peat: 8,
        lime: drays > sprats || has('puff') ? 9 : 6,
        runner: has('puff') ? 9 : 5,
        gum: has('pips') ? 8 : 4,
        lamp: 6,
        stilts: 3,
        fork: 3,
        flush: 5,
        plain: 4,
      };
  return choices.reduce((a, b) => (score[a.id] >= score[b.id] ? a : b)).id;
}
// The whole map is a character field. The two road centrelines are the same
// functions used for movement, bites, germination and range checks.
const ink = '#08161d',
  sea = '#082432',
  jade = '#a8ef80',
  honey = '#ffd077';
const cream = '#fff1cb',
  sky = '#80e7f4',
  coral = '#ff7b64';
const font = (size, bold = true) =>
  (bold ? 'bold ' : '') + size + 'px "DejaVu Sans Mono",monospace';
function terrain(ctx, board, tick) {
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, 640, 400);
  ctx.font = font(12, false);
  for (let px = 4; px < 640; px += 8) {
    const north = roadY(board, 0, Math.min(px, ROOT)),
      south = roadY(board, 1, Math.min(px, ROOT));
    for (let py = 44; py < 360; py += 10) {
      const outer = py < MID ? north - py : py - south;
      const dist = Math.abs(outer),
        n = Math.abs(Math.floor(Math.sin(9 * px + py) * 12213));
      const end = Math.max(0, 38 - px, px - 579);
      const margin = (outer > 0 ? 69 : 23) - dist - end * 1.5 + (n % 7) - 3;
      let bg, fg, char;
      if (dist <= 13 && px <= ROOT) {
        const wet = px >= 60 && px < 580 && board.sockets[(py < MID ? 0 : N) + column(px)].fertile;
        bg = wet ? '#365443' : '#574132';
        fg = wet ? '#627f59' : '#836348';
        char = n % 5 === 0 ? ':' : n % 3 === 0 ? '' : '.';
        if (dist < 5 && px % 40 === 20 && px > 40) {
          char = '>';
          fg = wet ? '#96ae71' : '#b38a60';
        }
        if (dist > 9) {
          fg = wet ? '#92a058' : '#ab815d';
          char = '-';
        }
      } else if (margin >= 0) {
        if (margin < 7) {
          bg = '#295757';
          fg = '#7da979';
          char = '~';
        } else if (margin < 14 && outer > 0) {
          bg = '#244f41';
          fg = '#478456';
          char = 'v^.'[n % 3];
        } else {
          bg = n % 3 === 0 ? '#153932' : '#173d35';
          fg = n % 13 < 2 ? '#457653' : '#275947';
          char = "'.:v:`.,'"[n % 8];
        }
      } else if (margin >= -9) {
        bg = '#15515b';
        fg = '#478e86';
        char = '~';
      } else {
        const ripple = (n + Math.floor((tick + px) / 9)) % 33;
        bg = n % 9 ? sea : '#0a2c3a';
        fg = ripple < 3 ? '#326070' : '#174453';
        char = ripple < 3 ? '~' : ripple < 10 ? '.' : '';
      }
      if (bg !== sea) {
        ctx.fillStyle = bg;
        ctx.fillRect(px - 4, py - 5, 8, 10);
      }
      if (char) {
        ctx.fillStyle = fg;
        ctx.fillText(char, px, py);
      }
    }
  }
}
function draw(ctx, f) {
  const { board, pots, crop, tick } = f;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  terrain(ctx, board, tick);
  function glyph(text, x, y, color, size = 13, shadow = true) {
    ctx.font = font(size);
    if (shadow) {
      ctx.fillStyle = ink;
      ctx.fillText(text, x + 1, y + 2);
      ctx.fillText(text, x - 1, y - 1);
    }
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  const bank = (y) => (y < MID ? -1 : 1);
  const edge = (y) => y + bank(y) * 28;
  for (let k = 0; k < board.sockets.length; k++) {
    const s = board.sockets[k],
      x = s.x,
      y = s.y,
      side = bank(y),
      rim = edge(y);
    const comb = crop[k];
    const fertile = s.fertile;
    glyph('|', x, y + side * 16, comb ? '#79ad49' : '#476651', 10, false);
    glyph(fertile ? '+' : '.', x, y - side * 9, fertile ? '#c0ed79' : '#ba9872', 12, false);
    if (f.shells[k]) {
      glyph('( )', x, rim, '#beb8ad', 14);
      glyph('X', x, rim, '#fb9871', 15);
    } else if (!comb) {
      glyph('(_)', x, rim, fertile ? '#70ae70' : '#7e8e73', 12);
      if (f.buds[k] > tick) glyph(tick % 10 < 5 ? 'i' : '!', x, rim - 3, honey, 13);
    } else {
      const age = tick - comb.born,
        fresh = comb.born > 0 && age < 5;
      const fired = comb.ready - tick >= 8;
      const sway = Math.round(Math.sin((tick + k * 9) / 9));
      glyph('W', x, rim, fired ? cream : jade, fresh ? 14 : 19);
      glyph('\\', x - 9, rim - 3, '#66bb5e', 12);
      glyph('/', x + 10, rim - 3, '#66bb5e', 12);
      glyph(fired ? '*' : "'", x + sway, rim - 7, fired ? honey : '#d8f499', 12);
      glyph('v', x, rim + 6, '#61b151', 10, false);
    }
  }
  for (const k of pots) {
    const s = board.sockets[k],
      x = s.x,
      y = s.y + bank(s.y) * 53;
    const soon = tick % f.tide >= f.tide - 5;
    glyph('( )', x, y, '#e58859', 15);
    glyph('U', x, y, soon ? cream : honey, 17);
    glyph('~', x, y - 4, soon ? cream : sky, 12, false);
    glyph('---', x, y + 7, '#e58859', 9, false);
  }
  // A fishing skiff sits in open water on the wide side of the causeway.
  const bow = board.narrow === 3 ? 448 : 177;
  const deck = MID + 3 + Math.round(2 * Math.sin(tick / 12));
  glyph("'", bow + 2, deck - 19, '#79a498', 11, false);
  glyph('|\\\\', bow + 5, deck - 13, '#558887', 11, false);
  glyph('|_\\\\', bow + 8, deck - 7, '#75a59a', 11, false);
  glyph('\\\\___/', bow, deck, '#568483', 12, false);
  glyph('~    ~', bow + Math.round(3 * Math.cos(tick / 10)), deck + 5, '#21606b', 11, false);
  if (f.weather) {
    const spray = f.weather === 'Spray';
    glyph(f.weather.toUpperCase(), bow, MID + 19, spray ? sky : honey, 12);
    glyph(spray ? '1/2 <=40px' : '1/2 >40px', bow, MID + 33, cream, 11);
  }
  const gateHot = f.fx.some((a) => a.type === 'leak');
  for (const lane of [0, 1]) {
    const y = roadY(board, lane, SEA);
    glyph(lane ? 'S' : 'N', 13, y, cream, 14);
    if (!f.alive.some((e) => e.lane === lane && e.x < 42)) glyph('>', 28, y, honey, 11);
  }
  // Harbour lantern at the meeting of the roads.
  glyph('^', ROOT, MID - 24, honey, 16);
  glyph('/_\\', ROOT, MID - 17, honey, 16);
  glyph('| |', ROOT, MID - 5, '#e0ad69', 18);
  glyph('/_\\', ROOT, MID + 9, '#b78858', 19);
  glyph('=====', ROOT, MID + 16, '#977355', 11);
  glyph(gateHot ? '!' : '*', ROOT, MID - 4, gateHot ? coral : cream, 19);
  for (const a of f.fx) {
    const t = (tick - a.at) / a.life,
      u = a.u,
      v = a.v;
    if (a.type === 'dart' || a.type === 'flash') {
      const fx = a.x,
        fy = edge(a.y),
        bright = a.type === 'flash';
      const steps = Math.max(2, Math.floor(Math.hypot(fx - u, fy - v) / 10));
      for (let i = 1; i < steps; i++) {
        const p = i / steps;
        if (p < t * 0.85) continue;
        glyph('.', fx + (u - fx) * p, fy + (v - fy) * p, bright ? honey : jade, 14, false);
      }
      glyph('*', u, v - 7, bright ? honey : cream, bright ? 15 : 11);
    } else if (a.type === 'seed' || a.type === 'pot') {
      const fy = a.type === 'pot' ? a.y + bank(a.y) * 53 : a.y;
      glyph(
        a.type === 'seed' ? '*' : 'o',
        a.x + (u - a.x) * t,
        fy + (edge(v) - fy) * t - 14 * Math.sin(Math.PI * t),
        a.type === 'seed' ? honey : sky,
        12,
      );
    } else if (a.type === 'guard') {
      const spray = f.weather === 'Spray';
      glyph(spray ? '~ ~' : ': :', a.x, a.y - bank(a.y) * (12 + 8 * t), spray ? sky : honey, 11);
    } else if (a.type === 'bite') {
      glyph('><', a.x, a.y - bank(a.y) * (13 + 10 * t), honey, 11);
    } else if (a.type === 'kill') {
      const d = 3 + t * 13;
      glyph('+', a.x - d, a.y - d, cream, 12);
      glyph('.', a.x + d, a.y + d, honey, 15);
      glyph("'", a.x + d, a.y - d, cream, 13);
    } else {
      const boom = a.type === 'pips',
        color = a.type === 'puff' ? honey : coral;
      const radius = (boom ? 60 : 70) * t;
      for (let i = 0; i < 12; i++) {
        const angle = (i * Math.PI) / 6;
        glyph(
          t < 0.35 ? '*' : '.',
          a.x + radius * Math.cos(angle),
          a.y + radius * Math.sin(angle),
          color,
          13,
          false,
        );
      }
    }
  }
  // Offset overlapping sprites only, so a passing Sprat doesn't hide a shell.
  const previous = [Infinity, Infinity],
    offset = [0, 0];
  for (const e of f.alive) {
    const lane = e.lane;
    const crowded = previous[lane] - e.x < 18;
    offset[lane] = crowded ? (offset[lane] >= 0 ? -1 : 1) : 0;
    previous[lane] = e.x;
    const x = e.x + (crowded ? offset[lane] * 7 : 0),
      y = e.y + offset[lane] * 7,
      flash = tick - e.hit < 3;
    const color = e.kind === 2 ? '#ffa35f' : e.kind === 1 ? sky : '#ff8984';
    const step = (tick + e.id) % 6 < 3;
    if (e.pause) glyph('~', x, y + 8, '#d29df0', 14);
    else if (e.kind !== 1) glyph(step ? '/ /' : '\\ \\', x, y + 6, color, 10);
    if (e.kind === 1) {
      glyph(step ? '<' : '=', x - 8, y, '#4dc1db', 11);
      glyph('>', x + 2, y, flash ? cream : color, 19);
    } else if (e.kind === 2) {
      glyph('(_)', x, y - 1, '#c36945', 14);
      glyph('D', x, y - 1, flash ? cream : color, 18);
    } else {
      glyph('m', x, y, flash ? cream : color, 19);
    }
    rect(x - 9, y - 14, 18, 4, ink);
    rect(x - 8, y - 13, Math.ceil((16 * e.hp) / e.max), 2, color);
  }
  const muted = '#87aeb0';
  rect(0, 0, 640, 38, ink);
  rect(0, 37, 640, 1, '#2d5757');
  rect(0, 360, 640, 40, ink);
  rect(0, 360, 640, 1, '#2d5757');
  glyph('WAVE ' + f.wave + '/6', 55, 20, cream, 14, false);
  glyph('FALLEN ' + f.kills + '/' + f.total, 173, 20, muted, 13, false);
  glyph('COMBS ' + crop.filter(Boolean).length, 297, 20, jade, 13, false);
  glyph('TIDE', 388, 20, sky, 13, false);
  const bars = 1 + Math.floor((8 * (tick % f.tide)) / f.tide);
  for (let i = 0; i < 8; i++) glyph('|', 419 + i * 8, 20, i < bars ? sky : '#29494e', 14, false);
  glyph('HP LOST ' + f.damage, 563, 20, f.damage ? coral : honey, 14, false);
  const labels = [
    [16, 'U', 'Pot', honey],
    [88, 'W', 'Comb', jade],
    [165, '+', 'Mud', jade],
    [234, 'X', 'Sealed', '#fb9871'],
    [326, 'm', 'Mussler', '#ff8680'],
    [428, '>', 'Sprat', sky],
    [515, 'D', 'Drayshell', '#ffa35f'],
  ];
  for (const [p, mark, name, color] of labels) {
    glyph(mark, p, 381, color, 16, false);
    glyph(name, p + 12 + 3.6 * name.length, 381, '#bdd8d3', 12, false);
  }
  ctx.restore();
}

const guide =
  'Spend one pick per wave. Repeated parts stack. Each wave starts with a fresh garden. ' +
  'U pots start with one W comb each. Every 2 s they fill one free socket at the pot or up to three places left. ' +
  'Combs shoot the leader in reach for 2 every 0.5 s. Reach is 79 pixels, almost two sockets. At the narrows they can shoot across roads. ' +
  'Travellers eat combs they cross. Fallen m Musslers on + mud and fast > Glass Sprats anywhere sow a comb in the nearest socket, searching left if full. ' +
  'D Drayshells heal 2 per bite, seal their grave (X) and cost 2 core HP. Others cost 1. Protect the lantern on the right.';

const orchard = {
  id: 'garden',
  title: 'The Walking Orchard',
  color: '#a7e980',
  pitch: 'Grow a hungry orchard along two tidal roads and feed its next advance with the fallen.',
  guide,
  roster,
  create,
  pick,
  draw,
};
export default orchard;

export const rematch = {
  ...orchard,
  id: 'garden2',
  pitch: 'Read the narrows before you plant and choose where your hardest hits will land.',
  guide:
    'From wave 2, muddy narrows bring spray that halves hits within 40 pixels. Dry narrows bring dust that halves hits beyond 40 pixels. This affects both roads. Distances start at the firing socket or burst centre. Round down after halving. ' +
    guide,
  create: (seed, deal = seed) => makeRun(seed, deal, true),
  pick: pickRematch,
};
