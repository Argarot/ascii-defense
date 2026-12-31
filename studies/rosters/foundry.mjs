import { rng } from './random.mjs';

const id = 'foundry';
const title = 'Wreck Loom';
const color = '#ffad64';
const pitch = 'Seize a raider and hurl its hull through the rest of the convoy.';
const guide = String.raw`Spend one credit on a pair, then one each round on a permanent fitting or quicker jaws. Each fitting appears once.
Raiders race from N and S on the left to the heart on the right. Past the gold teeth each jaw seizes the leader on its rail, even at full health. A late bite leaves little time for a second catch.
Blue braces show a catch, gold stars a hit. The captive flies left as a shell. Its number shows remaining force. A hit spends force on hull and any surplus keeps going. The Whipjack crosses first. A wide cut costs time.
>< Nipper, 1 hull and 1 force.
/! Needle, 2 hull and 1 force, fast.
[O] Keel, 3 hull and 2 force.
/A\ Kite, 2 hull and 1 force. Sprints for 0.4s after each catch on its rail.
Keels and Kites cost 2 HP each, others 1.`;

const card = (id, name, desc) => ({ id, name, desc });
const starts = [
  card(
    'wringer',
    'Wringer pair',
    'Catch every 1.25s on each rail. Fire the captive straight back up its own rail.',
  ),
  card(
    'whip',
    'Whipjack pair',
    'Catch every 1.10s (wide cut 1.35s). Sling across before firing. Each captive gains 1 force.',
  ),
];
const plain = card(
  'plain',
  'Trim the gears',
  'Cut the wait after every catch by 0.10s on both rails. Stacks.',
);
const parts = [
  card(
    'relay',
    'Salvage line',
    'Each shell kill slings that wreck onto the other rail as a new 1-force shell. Can chain.',
  ),
  card(
    'spool',
    'Overwinder',
    'Each crossing adds another 1 force. Applies to wrecks and spare shells too.',
  ),
  card('stud', 'Rivet die', 'A hit on a full 3-hull Keel strips a plate before it spends force.'),
  card(
    'shock',
    'Kick plate',
    'Each survivor slides back 140 units. Can push a fast leader behind the pack.',
  ),
  card(
    'drive',
    'Slip clutch',
    'Every hit that leaves a survivor trims 0.30s off both active waits.',
  ),
  card(
    'split',
    'Saw table',
    'Each catch also fires a 1-force shell on the unused route. Add 0.20s to both waits.',
  ),
  card(
    'bridge',
    'Long tongs',
    'An idle jaw can seize the leader across the cut if its own reach is empty.',
  ),
  card(
    'early',
    'Infeed apron',
    'Move both bite lines 160 units upstream. Catch sooner with less runway for shells.',
  ),
  card('run', 'Rack drive', 'Shells gain 1 force every 220 units of travel along a rail.'),
  card(
    'return',
    'Heel spring',
    'Shells clearing the entry bounce back down that rail once at high speed.',
  ),
  card('core', 'Hot mandrel', 'A kill with spare force restores 1 force before the next contact.'),
  card(
    'mold',
    'Second casting',
    'Each shell that runs out of force on a kill gets 1 more force, once per shell.',
  ),
  card('pin', 'Shoe press', 'Needles travel at half speed inside the bite lines.'),
  card('brake', 'Hammer brake', 'Add 1 force to every captive. Add 0.25s to both waits.'),
  card(
    'haul',
    'Haul chain',
    'Seizing a Keel fires its twin straight up the same rail with 2 force.',
  ),
];
const hulls = [
  { name: 'Nipper', hp: 1, force: 1, speed: 8, damage: 1 },
  { name: 'Needle', hp: 2, force: 1, speed: 12, damage: 1 },
  { name: 'Keel', hp: 3, force: 2, speed: 6, damage: 2 },
  { name: 'Kite', hp: 2, force: 1, speed: 6, damage: 2 },
];
const roster = {
  towers: ['Wringer', 'Whipjack'],
  enemies: hulls.map((h) => h.name),
  parts: parts.map((p) => p.name),
};

function create(seed, deal = seed) {
  return mill(seed, deal, false);
}

function mill(seed, deal, anchored) {
  const island = rng(seed, 'foundry.island');
  const army = rng(seed, 'foundry.convoys');
  const deck = rng(deal, 'foundry.fittings');
  const cut = island(2) ? 8 : 18;
  const line = island(2) ? 510 : 678;
  const fleet = island(3);
  const pool = [...parts];
  const waves = [];
  for (let i = 0; i < 6; i++) {
    const choices =
      i === 0
        ? starts
        : [...Array.from({ length: 3 }, () => pool.splice(deck(pool.length), 1)[0]), plain];
    const size = [12, 16, 20, 24, 28, 32][i] + army(3);
    const main = army(2);
    const share = [50, 62, 76][army(3)];
    const bias = i && army(4) === 0 ? army(3) : fleet;
    const count = [0, 0, 0];
    const train = [];
    let north = 0;
    for (let j = 0; j < size; j++) {
      const lane =
        Math.floor(((j + 1) * share) / 100) > Math.floor((j * share) / 100) ? main : 1 - main;
      const kind = army(100) < (i ? 48 : 15) ? bias : army(i ? 3 : 2);
      if (lane === 0) north++;
      count[kind]++;
      train.push({ lane, kind, at: Math.floor((j * 145) / size) + army(3) });
    }
    // The trailing gliders follow each seizure in their own rail.
    const kites = [0, 0, 0, 2, 4, 6][i];
    for (let j = 0; j < kites; j++) {
      const lane = j % 3 ? main : 1 - main;
      if (lane === 0) north++;
      train.push({ lane, kind: 3, at: Math.floor(((j + 0.5) * 145) / kites) });
    }
    train.sort((a, b) => a.at - b.at);
    const forecast =
      `N${north} S${size + kites - north} | ${count[0]} Nipper, ${count[1]} Needle, ${count[2]} Keel, ${kites} Kite. ` +
      `${cut === 8 ? 'Narrow' : 'Wide'} cut ${(cut / 20).toFixed(1)}s. ${line === 510 ? 'Early' : 'Late'} bite ${line}/900.` +
      (anchored && kites ? ' Intact Kites shrug off the first catch.' : '');
    waves.push({ choices, train, forecast });
  }
  function offer(path) {
    const { choices, forecast } = waves[path.length];
    return { choices, forecast };
  }
  function battle(path, capture = false) {
    if (!path.length || path.some((choice, i) => !waves[i]?.choices.some((c) => c.id === choice))) {
      throw Error('Unavailable Wreck Loom purchase');
    }
    return resolve(path, waves[path.length - 1].train, cut, line, capture, anchored);
  }
  return { offer, battle };
}

function resolve(path, train, cut, line, capture, anchored) {
  const fit = new Set(path);
  const fitted = capture ? path.slice(1) : [];
  const whip = fit.has('whip');
  const bite = line - (fit.has('early') ? 160 : 0);
  const cycle =
    (whip ? (cut === 8 ? 22 : 27) : 25) -
    path.filter((x) => x === 'plain').length * 2 +
    (fit.has('split') ? 4 : 0) +
    (fit.has('brake') ? 5 : 0);
  const stats = { catches: 0, hits: 0, ricochets: 0, relays: 0 };
  if (anchored) stats.escapes = 0;
  const frames = [];
  const live = [];
  const wait = [0, 0];
  const shells = [];
  const sparks = [];
  let tick = 0;
  let born = 0;
  let damage = 0;
  let kills = 0;
  function flash(type, lane, x, source = lane) {
    if (capture) sparks.push({ type, lane, x, source, at: tick });
  }
  function cast(m, cross, force) {
    shells.push({
      lane: cross ? 1 - m.lane : m.lane,
      x: m.x,
      force: force + (cross && fit.has('spool') ? 1 : 0),
      across: cross ? cut : 0,
      bounced: false,
      molded: false,
      travel: 0,
    });
  }
  function catchOne(m, source) {
    wait[source] = cycle;
    if (anchored && m.kind === 3 && m.hp === 2) {
      stats.escapes++;
      flash('escape', m.lane, m.x, source);
      m.hp--;
      m.x -= 100;
      return;
    }
    stats.catches++;
    kills++;
    flash('catch', m.lane, m.x, source);
    m.hp = 0;
    for (const k of live) if (k.kind === 3 && k.lane === m.lane) k.boost = 8;
    cast(m, whip, hulls[m.kind].force + Number(whip) + Number(fit.has('brake')));
    if (fit.has('split')) cast(m, !whip, 1);
    if (fit.has('haul') && m.kind === 2) cast(m, false, 2);
  }
  function contact(s, m) {
    stats.hits++;
    flash('hit', m.lane, m.x);
    if (m.hp === 3 && fit.has('stud')) m.hp--;
    const spent = Math.min(m.hp, s.force);
    m.hp -= spent;
    s.force -= spent;
    if (m.hp > 0) {
      if (fit.has('shock')) m.x = Math.max(0, m.x - 140);
      if (fit.has('drive')) {
        for (let j = 0; j < 2; j++) wait[j] = Math.max(0, wait[j] - 6);
      }
      return;
    }
    kills++;
    if (s.force > 0 && fit.has('core')) s.force++;
    if (!s.force && fit.has('mold') && !s.molded) {
      s.force++;
      s.molded = true;
    }
    if (fit.has('relay')) {
      cast(m, true, 1);
      stats.relays++;
    }
  }
  while (born < train.length || live.length) {
    while (born < train.length && train[born].at <= tick) {
      const { lane, kind } = train[born++];
      const raider = { lane, kind, hp: hulls[kind].hp, x: 0 };
      if (capture) raider.row = (born % 3) - 1;
      live.push(raider);
    }
    for (const m of live) {
      const speed = m.kind === 1 && fit.has('pin') && m.x >= bite ? 6 : hulls[m.kind].speed;
      m.last = m.x;
      m.x += m.boost ? 16 : speed;
      if (m.boost) m.boost--;
    }
    // Resolve nearest contacts along the swept rail. New wrecks wait until next tick.
    const end = shells.length;
    for (let j = 0; j < end; j++) {
      const s = shells[j];
      if (s.across) {
        s.x = Math.min(882, s.x + 5);
        s.across--;
        continue;
      }
      const from = s.x;
      const step = s.bounced ? 22 : -16;
      s.x += step;
      s.travel += Math.abs(step);
      if (fit.has('run') && s.travel >= 220) {
        s.force++;
        s.travel -= 220;
      }
      while (s.force) {
        let nearest;
        let time = Infinity;
        for (const m of live) {
          if (!m.hp || m.lane !== s.lane) continue;
          const t = (m.last - from) / (step - (m.x - m.last));
          if (t >= 0 && t <= 1 && t < time) {
            nearest = m;
            time = t;
          }
        }
        if (!nearest) break;
        contact(s, nearest);
      }
      if (s.x < 0 && s.force && fit.has('return')) {
        s.x = 0;
        s.bounced = true;
        stats.ricochets++;
        flash('bounce', s.lane, 0);
      } else if (s.x < 0 || s.x > 900) s.force = 0;
    }
    for (let i = shells.length - 1; i >= 0; i--) if (!shells[i].force) shells.splice(i, 1);
    for (let lane = 0; lane < 2; lane++) {
      if (wait[lane]) wait[lane]--;
      if (wait[lane]) continue;
      let lead;
      for (const m of live) {
        if (!m.hp || m.x < bite || (m.lane !== lane && !fit.has('bridge'))) continue;
        if (
          !lead ||
          (m.lane === lane && lead.lane !== lane) ||
          (m.lane === lead.lane && m.x > lead.x)
        )
          lead = m;
      }
      if (lead) catchOne(lead, lane);
    }
    for (let i = live.length - 1; i >= 0; i--) {
      const m = live[i];
      if (m.hp && m.x >= 900) {
        damage += hulls[m.kind].damage;
        flash('leak', m.lane, 900);
        m.hp = 0;
      }
      if (!m.hp) live.splice(i, 1);
    }
    if (capture) {
      while (sparks.length && tick - sparks[0].at > 6) sparks.shift();
      frames.push({
        tick,
        cut,
        bite,
        cycle,
        whip,
        wait: [...wait],
        fitted,
        wave: path.length,
        live: live.map((m) => ({ ...m })),
        shells: shells.map((s) => ({ ...s })),
        sparks: [...sparks],
        kills,
        damage,
        size: train.length,
        stats: { ...stats },
      });
    }
    tick++;
  }
  return { damage, kills, spawned: born, ticks: tick, stats, frames };
}

function pick(path, offer) {
  const [n, s, light, needles, heavy, kites] = offer.forecast.match(/\d+/g).map(Number);
  const fast = needles + kites;
  const skew = Math.abs(n - s) / (n + s);
  const wide = offer.forecast.includes('Wide');
  const late = offer.forecast.includes('Late');
  if (!path.length) return wide ? 'wringer' : 'whip';
  const cross = path[0] === 'whip';
  const has = (x) => path.includes(x);
  const score = {
    bridge: skew * 10 + 14,
    early: late ? 8 : 3,
    pin: needles > heavy + light ? 8 : 3,
    relay: has('spool') || light > heavy ? 15 : 11,
    spool: has('relay') ? 17 : cross || has('split') ? 10 : 0,
    split: has('spool') || has('relay') ? 16 : 13,
    core: light >= heavy && cross ? 9 : 5,
    mold: heavy > light ? 7 : 10,
    run: late ? 6 : 5,
    return: 2,
    shock: 3,
    drive: light < fast + heavy ? 16 : 9,
    stud: heavy > fast + light ? 10 : 3,
    haul: heavy > fast + light ? 11 : 4,
    brake: has('core') ? 9 : 4,
    plain: 7,
  };
  return offer.choices.reduce((a, b) => (score[a.id] >= score[b.id] ? a : b)).id;
}

// One 106 x 50 sheet. North and south are the two usable faces of the mill.
// The channel between has the same width cues as the crossing time in the draft.
const ink = '#07131f';
const aqua = '#62f5ef';
const snow = '#edffff';
const gold = '#ffbb5e';
const orange = '#ff713a';
const pink = '#ff75ae';
const red = '#ff5440';
const steel = '#77a4b1';
const labels = {
  relay: '><',
  spool: '@@',
  stud: '!!',
  shock: '<<',
  drive: '%=',
  split: '/|',
  bridge: '[]',
  early: '-<',
  run: '++',
  return: 'U>',
  core: '<>',
  mold: 'x2',
  pin: 'TT',
  brake: '##',
  haul: 'OO',
  plain: '==',
};

function draw(ctx, f) {
  const { tick, cut, bite, whip, wait, sparks, fitted } = f;
  const anchor = '#efaeff';
  const anchored = f.stats.escapes !== undefined;
  const channel = cut === 8 ? 7 : 10;
  const at = (x) => Math.round(9 + (x * 84) / 900);
  const rail = (lane, x) => 24 + (lane ? channel : -channel) + Math.round((x - 51) / 40);
  const left = at(bite);
  const beat = Math.floor(tick / 3);
  const danger = sparks.some((s) => s.type === 'leak');
  ctx.save();
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, 640, 400);
  ctx.font = 'bold 10px monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const box = (x, y, w, h, fill) => {
    ctx.fillStyle = fill;
    ctx.fillRect(2 + x * 6, y * 8, 6 * w, 8 * h);
  };
  const put = (x, y, str, fg, bg) => {
    if (bg) box(x, y, str.length, 1, bg);
    ctx.fillStyle = fg;
    ctx.fillText(str, 2 + x * 6, y * 8 + 4, str.length * 6);
  };
  const stamp = (x, y, str, fg, bg) => put(x - Math.floor(str.length / 2), y, str, fg, bg);

  // Reflections in the cut. The double row at the waterline moves independently.
  for (let y = 4; y < 45; y++) {
    box(0, y, 106, 1, y % 3 ? '#0a1f2d' : '#0b2231');
    for (let j = 0; j < 6; j++) {
      const x = (y * 43 + j * 19 + Math.floor((tick + y) / (4 + (j % 3)))) % 102;
      put(x, y, ['..', '~.', '~~', ".-',", '.'][j % 5], j % 2 ? '#1e4550' : '#266073');
    }
  }

  function quay(lane) {
    const dir = lane ? 1 : -1;
    for (let x = 4; x < 97; x++) {
      const y = rail(lane, x);
      const ledge = 5 + Math.round((x % 19) / 15) + (x % 17 < 4 ? 1 : 0);
      const high = y - (lane ? 5 : ledge);
      const low = y + (lane ? ledge : 5);
      box(x, high, 1, low - high + 1, '#1d3941');
      put(x, high, x % 4 ? '_' : '+', '#68878a', '#122c37');
      put(x, high + 1, '.,:x..'[(x + lane) % 6], '#3f666b');
      put(x, low, x % 6 ? '=' : 'H', '#376375');
      put(x, low + 1, x % 6 ? '/' : 'H', '#3a4c55', '#0e202b');
      put(x, low + 2, x % 3 ? "'" : 'v', '#1e4956');
      box(x, y - 3, 1, 7, x >= left ? '#38262d' : '#242432');
      for (const side of [-1, 1]) {
        put(x, y + side * 4, x % 9 ? '=' : 'O', '#966748', '#472e2b');
        put(x, y + side * 3, x % 3 ? '-' : '|', x >= left ? '#ba7d40' : '#725151');
        put(x, y + side * 2, x % 4 === 0 ? ':' : '.', '#54424a');
      }
      if (x % 5 === 0) put(x, y, (x + beat) % 15 === 0 ? '>' : '-', '#79504b');
      if (x % 12 === 0) put(x, y + dir * 5, 'I', '#789098');
    }
    // Cast-in burn marks on the intake and the jaws' working length.
    const origin = rail(lane, 9);
    for (const side of [-1, 1]) {
      put(3, origin + side * 3, 'H=|>|', orange, '#43252a');
      put(3, origin + side * 2, 'H  /', '#d49068', '#2c2532');
    }
    put(2, origin - 1, '/==\\', '#eda677', '#402830');
    put(2, origin, lane ? '[S]>' : '[N]>', snow, '#8d432a');
    put(2, origin + 1, '\\==/', '#b56e4c', '#402830');
    const y = rail(lane, left);
    for (const side of [-1, 1]) {
      put(left - 2, y + side * 3, side === 1 ? '^^^^^' : 'vvvvv', gold, '#7b401f');
      put(left, y + side * 2, '|', gold);
    }
    put(left, y, ':', gold);
    put(92, rail(lane, 92), '>>', danger ? red : gold, '#3a2832');
  }
  quay(0);
  quay(1);

  // Twin hot stacks. Belt drums and cold pipes bracket the moving mouths.
  function stacks(x, y) {
    for (let j = 0; j < 2; j++) {
      const cx = x + 5 * j;
      const frame = (beat + j + x) % 4;
      stamp(cx, y - 4, [' .', " .'", "' ", '..'][frame], '#bc866c');
      stamp(cx, y - 3, ['vY', '!.', 'v!', '*Y'][frame], frame % 2 ? orange : gold);
      stamp(cx, y - 2, '|=|', '#ae835e', '#412f2b');
      stamp(cx, y - 1, '/H\\', '#8d6453', '#382c32');
    }
    put(x - 3, y, '/#=[%%%]=#\\', '#68858a', '#19313a');
    put(x - 3, y + 1, '|_o====o__|', '#557887', '#122635');
  }
  stacks(19, rail(0, 19) - 5);
  stacks(30, rail(1, 30) + 9);
  stacks(87, rail(0, 87) - 5);
  for (const x of [9, 26, 40, 81]) {
    put(x, 23, '_/\\_', '#3d6771', '#122e3c');
    put(x - 1, 24, '/=::=\\', '#385059', '#112332');
    put(x - 2, 25, '.~====~.', '#275067');
  }
  put(7, 24, cut === 8 ? ' NARROW CUT  0.4s ' : ' WIDE CUT  0.9s ', '#7ab5c8', '#102535');
  if (anchored && f.wave >= 4) {
    const torn = sparks.some((s) => s.type === 'escape');
    put(
      59,
      24,
      torn ? ' # ANCHOR TORN # ' : ` # EMPTY GRABS ${f.stats.escapes} `,
      torn ? snow : anchor,
      torn ? '#803362' : ink,
    );
  }

  // Two feeds terminate at a shared incandescent heart.
  for (let y = rail(0, 95); y <= rail(1, 95); y++) {
    const pulse = (Math.abs(y - 24) + beat) % 6 === 0;
    put(
      95,
      y,
      pulse ? '|*|' : y % 4 ? '|:|' : '|=|',
      danger ? orange : pulse ? gold : '#8b6858',
      '#252736',
    );
  }
  const face = danger ? red : gold;
  stamp(99, 21, '/==\\', '#a97750', '#392b30');
  stamp(99, 22, '/=+==+=\\', face, '#56362a');
  stamp(99, 23, '/ /====\\ \\', '#ba824c', '#432a2e');
  stamp(99, 24, 'H((|**|))H', danger ? snow : face, danger ? '#9d2226' : '#713c22');
  stamp(99, 25, '\\ \\====/ /', '#bc7650', '#432a2e');
  stamp(99, 26, '\\=+==+=/', '#ac693b', '#392b30');
  stamp(99, 27, 'HEART', face, ink);

  function machine(lane) {
    const dir = lane ? 1 : -1;
    const y = rail(lane, left);
    const mouth = y + 5 * dir;
    const active = sparks.find(
      (s) => (s.type === 'catch' || s.type === 'escape') && s.source === lane,
    );
    const tint = active?.type === 'escape' ? anchor : active ? snow : wait[lane] ? '#4cb0bb' : aqua;
    const shell = '#123d4b';
    const rotor = '|/-\\'[Math.floor(tick / (wait[lane] ? 2 : 6)) % 4];
    const power = Math.round(9 * (1 - wait[lane] / f.cycle));
    stamp(
      left,
      mouth + dir * 3,
      '[' + '='.repeat(power) + ' '.repeat(9 - power) + ']',
      tint,
      '#10202c',
    );
    stamp(left, mouth + dir * 2, whip ? ' /==(o)==\\ ' : ' /=[#=#]=\\ ', steel, shell);
    stamp(left, mouth + dir, whip ? `\\\\_(@${rotor}@)_//` : `[=(@${rotor}@)=]`, tint, shell);
    stamp(left, mouth, whip ? '>\\___/<' : 'M]=== [M', tint, '#145564');
    stamp(left, mouth - dir, active ? '>|||<' : '>   <', tint);
    if (active) {
      const x = at(active.x);
      const sy = rail(active.lane, x);
      put(left + 3, mouth, '='.repeat(Math.max(0, x - left - 2)), aqua);
      for (let yy = Math.min(sy, mouth) + 1; yy < Math.max(sy, mouth); yy++) {
        put(x, yy, ':', '#50aeca');
      }
    }
  }
  machine(0);
  machine(1);

  for (const m of f.live) {
    const x = at(m.x);
    const y = rail(m.lane, x) + m.row * 2;
    const gait = (Math.floor(m.x / 18) + m.row) % 2;
    const hurt = m.hp < hulls[m.kind].hp;
    const bg = hurt ? '#5f2734' : '#211926';
    if (m.kind === 0) {
      stamp(x, y - 1, gait ? "'v." : ".v'", '#ff9872');
      stamp(x, y, '><>', '#ff7258', '#581f2f');
    } else if (m.kind === 1) {
      stamp(x, y - 1, hurt ? '/.' : '/!', '#ffb8df');
      stamp(x, y, gait ? 'o=>' : '*=>', pink, bg);
    } else if (m.kind === 2) {
      stamp(x, y - 1, ['', ' . ', '/-\\', '/==\\'][m.hp], '#ffe3b3', bg);
      stamp(x, y, gait ? '[O]>' : '[o]>', '#fff4dc', bg);
    } else {
      stamp(x, y - 1, m.boost ? '\\^/' : '/A\\', m.boost ? snow : gold, bg);
      if (anchored && !hurt) stamp(x, y, '#=>', anchor, '#4d2142');
      else stamp(x, y, hurt ? 'v>' : 'v=>', orange, bg);
      if (m.boost) put(x - 5, y, '~~~', gold);
    }
  }
  for (const s of f.shells) {
    const x = at(s.x);
    const h = s.across / cut;
    const y = Math.round(rail(s.lane, x) * (1 - h) + rail(1 - s.lane, x) * h);
    const hot = s.force >= 3 ? gold : aqua;
    if (s.across) {
      const dir = s.lane ? -1 : 1;
      put(x, y + dir, ':', aqua);
      put(x - 1, y + 2 * dir, '.', '#65b9bb');
    }
    const nose = s.across ? (s.lane ? 'v' : '^') : s.bounced ? '>' : '<';
    stamp(x, y, s.bounced ? s.force + nose : nose + s.force, hot, '#074052');
    if (!s.across) put(x + (s.bounced ? -3 : 1), y, '=-', '#65b9bb');
  }
  for (const spark of sparks) {
    const age = tick - spark.at;
    const x = at(spark.x);
    const y = rail(spark.lane, x);
    const radius = age < 2 ? 1 : age < 4 ? 2 : 3;
    const hue =
      spark.type === 'escape'
        ? anchor
        : spark.type === 'catch'
          ? aqua
          : spark.type === 'leak'
            ? red
            : gold;
    if (age < 3)
      stamp(x, y, spark.type === 'catch' ? '{*}' : '-*+', age ? snow : ink, age === 0 ? hue : ink);
    if (spark.type === 'hit' && age < 4) {
      put(x - radius - 1, y, '+-', gold);
      put(x + radius, y, '-+', gold);
      put(x, y - radius, '*', snow);
      put(x, y + radius, '*', orange);
    }
    if (spark.type === 'escape') stamp(x, y, age < 3 ? '#!#' : '<#>', anchor, ink);
    for (const side of [-1, 1]) {
      put(x + side * radius, y - radius, age > 3 ? '.' : side > 0 ? '/' : '\\', hue);
      put(x + side * radius, y + radius, age > 3 ? "'" : side > 0 ? '\\' : '/', hue);
      if (spark.type === 'catch' && age < 5) put(x + side * 2, y, side > 0 ? '}' : '{', hue);
    }
  }

  box(0, 0, 106, 4, ink);
  box(0, 45, 106, 5, ink);
  for (const y of [3, 45]) put(1, y, '+' + '-'.repeat(102) + '+', '#315566');
  ctx.font = 'bold 12px monospace';
  function label(x, y, str, fg) {
    ctx.fillStyle = fg;
    ctx.fillText(str, x, y);
  }
  label(16, 15, whip ? 'WHIPJACK' : 'WRINGER', aqua);
  label(119, 15, `WAVE 0${f.wave}`, steel);
  label(230, 15, `DOWN ${f.kills}/${f.size}`, snow);
  label(375, 15, `CATCHES ${f.stats.catches}`, aqua);
  label(524, 15, `LOST ${f.damage} HP`, f.damage ? red : gold);
  label(16, 381, `CYCLE ${(f.cycle / 20).toFixed(2)}s`, aqua);
  label(137, 381, `HITS ${f.stats.hits}`, gold);
  label(220, 381, `RELAYS ${f.stats.relays}`, snow);
  label(327, 381, `BOUNCES ${f.stats.ricochets}`, steel);
  let slot = 0;
  for (const key of fitted) {
    if (labels[key]) label(450 + slot++ * 35, 381, '[' + labels[key] + ']', aqua);
  }
  ctx.restore();
}
export default { id, title, pitch, guide, color, roster, create, draw, pick };

export const rematch = {
  id: 'foundry2',
  title: 'Wreck Loom / Anchors',
  pitch: 'Break the anchor with a shell before the Kite wastes a jaw cycle.',
  color,
  guide:
    guide +
    '\nFrom wave four, # marks an anchored Kite. The first grab tears off the anchor and knocks the Kite back 100 units with one hull left. The jaw reloads empty. Hit it with a shell first to break the anchor.',
  roster,
  create: (seed, deal = seed) => mill(seed, deal, true),
  draw,
  pick,
};
