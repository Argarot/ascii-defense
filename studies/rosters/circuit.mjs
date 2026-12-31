import { rng } from './random.mjs';

// A packet has a finite supply. No terminal has a cooldown or a battery of its own.
const starters = [
  ['even', 'Twin tide', 'Send two-cell charges north and south in turn. Equal coverage on both roads.'],
  ['north', 'North winding', 'Route two charges north for each one south. Strong in the north, long gaps in the south.'],
  ['south', 'South winding', 'Route two charges south for each one north. Strong in the south, long gaps in the north.'],
];
const parts = [
  ['cell', 'Third cell', 'Launch every charge with 3 cells. One can be stolen and both towers can still fire.'],
  ['gain', 'Overtone', 'Both towers deal +3 damage per cell left in their charge after paying for the shot.'],
  ['reclaim', 'Salvage reel', 'Every kill adds a cell to the charge that earned it, including kills by fragments and repeat notes.'],
  ['repeat', 'Carillon', 'Exit bells spend spare cells on more notes, one every 0.2s while targets remain.'],
  ['bridge', 'Transom', 'Send any charge left after a bell to the opposite bell. One crossing per charge.'],
  ['reach', 'Sounding board', 'Bells cover their whole road, all the way back to the inlet.'],
  ['ground', 'Copper bait', 'Wireworms add a cell instead of stealing one. Each contact also shocks the worm for 12.'],
  ['fork', 'Twin prongs', 'Inlet lances hit the first two enemies in reach for the same one cell.'],
  ['stitch', 'Keel stitch', 'The first lance hit on each enemy anchors it in place for 1.5s.'],
  ['salt', 'Brine dye', 'Lance hits leave a lasting mark. Every bell note deals +5 damage to marked enemies.'],
  ['glass', 'Sea glass', 'Each lance hit throws fragments for 4 damage to all neighbours within 62 px.'],
  ['northTap', 'North sluice', 'Launch an extra charge north every 1.8s. Does not change your regular route.'],
  ['southTap', 'South sluice', 'Launch an extra charge south every 1.8s. Does not change your regular route.'],
  ['push', 'Undertow', 'Every bell hit pushes the target 21 px back toward the inlet, even on repeat notes.'],
  ['flash', 'Wake flash', 'Each charge shocks everyone within 77 px of the middle tap for 2 per cell. Theft happens first.'],
  ['borer', 'Hull auger', 'Lance hits deal +7 to hullhouses. Bells ignore hull armour.'],
  ['split', 'Paired rotors', 'Every fourth regular launch also sends a charge down the other road. Check your winding.'],
];
const plain = ['plain', 'Thicker wire', '+1 damage on every lance and bell hit. Stacks with other wire purchases.'];
const choice = ([id, name, desc]) => ({ id, name, desc });
const roster = {
  towers: ['Inlet lance', 'Exit bell'],
  enemies: ['Mud mote', 'Keelfly', 'Wireworm', 'Hullhouse'],
  parts: parts.map(p => p[1]),
};
const guide = [
  'Defend 10 HP. Choose a winding, then buy one permanent part or wire per tide. Only wire can repeat.',
  'A charge leaves every 0.45s with 2 cells. Its number shows cells left.',
  'A tower spends 1 only if it can fire. L lances hit the leader on the inlet half for 5.',
  'B bells hit everyone on the exit half for 2. Spare cells normally dissipate.',
  'Chevrons speed enemies by 25%. m mud motes travel in packs. v keelflies sprint.',
  'One W wireworm by the tap can steal 1 cell per passing charge.',
  'H hullhouses take 2 less per bell hit (minimum 1). Leaks cost 1 HP, or 2 for H.',
].join(' ');
const routes = { even: [0, 1], north: [0, 1, 0], south: [1, 0, 1] };
const lanes = ['N', 'S'];
const glyphs = ['m', 'v', 'W', 'H'];
const fleets = ['mote flotilla', 'keelfly rush', 'wireworm shoal', 'heavy hulls'];
const speed = [4, 6, 3.5, 3.25];
const health = [6, 8, 12, 17, 23, 29];
const scale = [1, .77, 1.06, 1.28];
const armySize = [9, 12, 15, 17, 20, 23];
const duration = [104, 116, 118, 124, 131, 134];
const cadence = 9;

function create(seed, deal = seed) {
  const land = rng(seed, 'tide.reef'), army = rng(seed, 'tide.spawn'), shop = rng(deal, 'tide.parts');
  const fast = land(2), wind = land(3), bend = [land(25) - 12, land(25) - 12];
  const terrain = { fast, bend, rock: land(99) };
  const common = army(4);
  const stock = parts.slice();
  const waves = armySize.map((n, i) => {
    const type = i === 0 ? 0 : army(3) === 0 ? army(4) : common;
    const north = Math.round(n * [.65, .35, .5][wind] + (i ? army(3) - 1 : 0));
    let left = north;
    const units = [], counts = [0, 0, 0, 0];
    for (let j = 0; j < n; j++) {
      const lane = army(n - j) < left ? 0 : 1;
      if (lane === 0) left--;
      const kind = i === 0 ? (army(4) === 0 ? 1 : 0) : army(10) < 6 ? type : army(4);
      counts[kind]++;
      const at = Math.floor(j * duration[i] / (n - 1));
      const hp = Math.round(health[i] * scale[kind]);
      units.push({ at, lane, kind, x: 26, hp, max: hp, anchored: 0, marked: false });
    }
    const picks = i ? [0, 1, 2].map(() => stock.splice(shop(stock.length), 1)[0]).concat([plain]) : starters;
    const mix = counts.map((k, j) => `${k}${glyphs[j]}`).join(' ');
    const drift = wind === 2 ? 'balanced' : `${lanes[wind]} heavy`;
    const forecast = `N ${north} / S ${n - north}  ·  ${mix}  ·  ${lanes[fast]} fast (+25%)  ·  Usual tides ${drift}, ${fleets[common]}`;
    return { units, forecast, choices: picks.map(choice) };
  });
  function offer(path) {
    const { forecast, choices } = waves[path.length];
    return { forecast, choices: choices.map(c => ({ ...c })) };
  }
  function battle(path, capture = false) {
    const wave = waves[path.length - 1];
    const budget = path.filter(id => id === 'plain').length;
    const route = routes[path[0]], mod = Object.fromEntries(path.map(id => [id, true]));
    const units = wave.units.map(u => ({ ...u })), spawned = units.length;
    const alive = [[], []], packets = [], frames = [];
    const stats = { lances: 0, notes: 0, stolen: 0, repeats: 0, crossings: 0 };
    let damage = 0, kills = 0, leaks = 0, entered = 0, t = 0, launch = 0;
    let effects = [];
    function send(lane) {
      packets.push({ lane, age: 0, cells: mod.cell ? 3 : 2, crossing: false, repeats: 0 });
    }
    function hurt(target, amount, p, type) {
      target.hp -= amount;
      if (target.hp <= 0) {
        kills++;
        if (mod.reclaim) p.cells++;
      }
      if (capture) effects.push({
        type, t, x: target.x, lane: target.lane, amount, death: target.hp <= 0,
        charged: type === 'B' && target.marked, salvage: mod.reclaim && target.hp <= 0,
      });
    }
    // Per-shot costs are paid once, before calculating power or collecting salvage.
    function lance(p, road) {
      const targets = [];
      for (const u of road) if (u.hp > 0 && u.x < 337) {
        targets.push(u);
        if (targets.length === (mod.fork ? 2 : 1)) break;
      }
      if (!targets.length) return;
      p.cells--;
      stats.lances++;
      const power = 5 + budget + (mod.gain ? 3 * p.cells : 0);
      for (const u of targets) {
        if (u.hp <= 0) continue;
        if (mod.stitch && !u.anchored) u.anchored = t + 30;
        if (mod.salt) u.marked = true;
        hurt(u, power + (mod.borer && u.kind === 3 ? 7 : 0), p, 'L');
        if (mod.glass) for (const v of road) {
          if (v !== u && v.hp > 0 && Math.abs(v.x - u.x) <= 62) hurt(v, 4, p, '*');
        }
      }
    }
    function tap(p, road) {
      for (const u of road) if (u.hp > 0 && u.kind === 2 && Math.abs(u.x - 320) <= 77) {
        if (mod.ground) {
          p.cells++;
          hurt(u, 12, p, '+');
        } else {
          p.cells--;
          stats.stolen++;
          if (capture) effects.push({ type: '-', t, lane: u.lane, x: u.x });
        }
        break;
      }
      if (mod.flash && p.cells) {
        const power = 2 * p.cells;
        for (const u of road) if (u.hp > 0 && Math.abs(u.x - 320) <= 77) hurt(u, power, p, '~');
      }
    }
    function bell(p, road) {
      let fired = false, power;
      for (const u of road) if (u.hp > 0 && (mod.reach || u.x >= 303)) {
        if (!fired) {
          p.cells--;
          power = 2 + budget + (mod.gain ? 3 * p.cells : 0);
          if (p.repeats) {
            stats.repeats++;
            if (capture) effects.push({ type: 'r', t, x: 446, lane: p.lane, amount: p.repeats });
          }
          stats.notes++;
          fired = true;
        }
        hurt(u, Math.max(1, power + (u.marked ? 5 : 0) - (u.kind === 3 && !mod.borer ? 2 : 0)), p, 'B');
        if (mod.push) u.x = Math.max(26, u.x - 21);
      }
      if (fired && mod.repeat && p.cells) {
        p.repeats++;
        p.age = 29; // sit at the bell for four ticks before the next note
      } else if (mod.bridge && p.cells && !p.crossing) {
        p.crossing = true;
        p.age = 11;
        p.lane ^= 1;
        p.repeats = 0;
        stats.crossings++;
      } else p.cells = 0;
    }
    while (kills + leaks < spawned) {
      if (entered < spawned && units[entered].at === t) {
        const u = units[entered++];
        alive[u.lane].push(u);
      }
      if (t % cadence === 0) {
        const lane = route[launch++ % route.length];
        send(lane);
        if (mod.split && launch % 4 === 0) send(lane ^ 1);
      }
      if (t % 36 === 14) {
        if (mod.northTap) send(0);
        if (mod.southTap) send(1);
      }
      for (const road of alive) road.sort((a, b) => b.x - a.x);
      let n = 0;
      for (const p of packets) {
        const road = alive[p.lane];
        if (!p.crossing && p.age === 13) lance(p, road);
        if (!p.crossing && p.age === 23) tap(p, road);
        if (p.age === 33) bell(p, road);
        if (p.cells) packets[n++] = p;
      }
      packets.length = n;
      for (const road of alive) {
        n = 0;
        for (const u of road) if (u.hp > 0) {
          if (u.anchored <= t) u.x += speed[u.kind] * (u.lane === fast && u.x >= 181 && u.x < 459 ? 1.25 : 1);
          if (u.x >= 610) {
            damage += u.kind === 3 ? 2 : 1;
            leaks++;
            if (capture) effects.push({ type: '!', t, lane: u.lane, x: 610 });
          } else road[n++] = u;
        }
        road.length = n;
      }
      if (capture) {
        effects = effects.filter(e => t - e.t < 10);
        frames.push({ t, terrain, mod, budget, damage, kills, spawned, entered, effects: effects.slice(),
          packets: packets.map(p => ({ ...p })), units: alive.flat().map(u => ({ ...u })),
          stats: { ...stats }, next: route[launch % route.length] });
      }
      for (const p of packets) p.age++;
      t++;
    }
    return { damage, kills, spawned, ticks: t, stats, frames };
  }
  return { offer, battle };
}

// Read the same forecast as the player. Favour a matching second part over
// a new project. Wire is the fallback, especially in the last two shops.
function pick(path, { forecast, choices }) {
  const [, north, south, motes, flies, worms, hulls] = forecast.match(/N (\d+) \/ S (\d+)\D+(\d+)m (\d+)v (\d+)W (\d+)H/).map(Number);
  const n = north + south;
  const heavy = forecast.includes('heavy hulls') || hulls * 2 >= n;
  const shunt = forecast.includes('wireworm shoal') || worms * 2 >= n;
  const tight = forecast.includes('mote flotilla') || motes * 2 >= n;
  const fastN = forecast.includes('N fast');
  const pressure = (north - south) / n + (fastN ? .09 : -.09);
  if (!path.length) return forecast.includes('N heavy') ? 'north' : forecast.includes('S heavy') ? 'south' : 'even';
  const has = id => path.includes(id);
  const spare = has('cell') || has('reclaim') || (has('ground') && shunt);
  const load = has('flash') || has('gain') || has('repeat') || has('bridge');
  const bias = pressure - (has('north') ? .33 : has('south') ? -.33 : 0)
    - (has('northTap') ? .25 : has('southTap') ? -.25 : 0);
  const score = {
    plain: path.length >= 4 ? 5.8 : 4.1,
    cell: load ? 12 : shunt ? 9 : 5.1,
    gain: spare ? 13 : has('fork') ? 9 : 5,
    reclaim: load ? 10 : heavy ? 1 : 3,
    repeat: spare ? 11 : has('reach') ? 6 : 3,
    bridge: spare ? 8 : 2,
    reach: has('push') || has('repeat') ? 10 : heavy ? 2 : 7,
    ground: shunt ? 14 : worms * 4 > n ? 6 : 1,
    fork: has('salt') || has('glass') || has('gain') ? 12 : heavy ? 8 : 6.3,
    stitch: has('fork') ? 9 : heavy || flies * 2 >= n ? 5 : 2,
    salt: has('fork') ? 14 : heavy ? 8 : 6,
    glass: has('fork') ? 12 : tight ? 6 : 4,
    northTap: 5 + 12 * bias,
    southTap: 5 - 12 * bias,
    push: has('reach') || has('repeat') ? 9 : heavy ? 2 : 4,
    flash: spare ? 12 : shunt ? 2 : 6.5,
    borer: heavy ? 13 : hulls * 4 > n ? 6.5 : 1,
    split: has('even') ? (bias > -.04 ? 7 : 3) : 6,
  };
  return choices.reduce((best, c) => score[c.id] > score[best.id] ? c : best).id;
}

export default { id: 'circuit', title: 'Tidewire',
  pitch: 'Wind a tidal dynamo and guide each dwindling charge through two towers before wireworms drain the line.',
  guide, color: '#6ce5d5', create, draw, pick, roster };

// The road is indexed by horizontal progress. Renderers never feed back into combat.
const ink = '#061923', ivory = '#f6f7d8', mint = '#69efd1', gold = '#ffda76';
const coral = '#ff806d', iris = '#daa6ff', ice = '#84d9ff';
const typeColor = [coral, '#ffbf67', '#f1a0ff', '#f0ae89'];
const fxColor = { L: ice, B: gold, '*': mint, '+': mint, '-': iris, '~': mint };
const roadY = (terrain, lane, x) => {
  const bank = Math.min(1, (x - 25) / 105, (612 - x) / 105);
  const turn = bank * bank * (3 - 2 * bank);
  return Math.round(200 + turn * ((lane ? 89 : -89) + terrain.bend[lane] * Math.sin((x - 320) / 74)));
};
function brushes(ctx) {
  function fill(x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  }
  function txt(s, x, y, size, color, weight = 700, align = 'center') {
    ctx.font = weight + ' ' + size + 'px ui-monospace,Consolas,"Liberation Mono",monospace';
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.fillText(s, Math.round(x), Math.round(y));
  }
  function line(points, color, width = 1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.stroke();
  }
  function disc(x, y, r, c) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return { fill, txt, line, disc };
}

function landscape(ctx, { terrain, mod, budget }) {
  const { fill, line, txt } = brushes(ctx);
  const tide = rng(terrain.rock, 'tide.foam');
  const water = ctx.createLinearGradient(0, 0, 0, 400);
  water.addColorStop(0, '#061725');
  water.addColorStop(.5, '#073746');
  water.addColorStop(1, '#051b2b');
  fill(0, 0, 640, 400, water);
  for (let x = 3; x < 640; x += 11) for (let y = 4; y < 400; y += 12) {
    if (tide(5) < 2) {
      txt('~.-:,='[tide(6)], x, y, 12, ['#0c4150', '#0a3749', '#105260'][tide(3)], 400);
    }
  }
  // Layered waterline, wet rock, grass, paving and timber edging.
  for (const lane of [0, 1]) {
    const d = lane ? 1 : -1, y = 200 + d * 141;
    const road = x => roadY(terrain, lane, x);
    const trace = [];
    for (let x = 26; x <= 611; x += 5) trace.push(x, road(x));
    for (const side of [-1, 1]) {
      const shore = [], grass = [];
      for (let x = 37; x < 609; x += 8) {
        const variation = 4 * Math.sin(x / 16 + lane) + 3 * Math.cos(x / 8);
        const edge = road(x) + side * (20 + variation + tide(7));
        shore.push(x, edge);
        grass.push([x, edge + 5 * side]);
      }
      line(shore, '#155966', 38);
      line(shore, '#337a72', 32);
      line(shore, '#133637', 28);
      line(shore, '#20483e', 24);
      for (const [x, h] of grass) {
        txt("'%;+,v"[tide(6)], x, h, 12, ['#477b5a', '#579678', '#2c6652'][tide(3)]);
      }
    }
    line(trace, '#09242a', 47);
    line(trace, '#94845b', 43);
    line(trace, '#544e3c', 39);
    line(trace, '#3a3d37', 34);
    for (let x = 40; x < 603; x += 13) {
      const h = road(x), active = lane === terrain.fast && x >= 181 && x < 459;
      txt(active ? '>' : '-', x, h, 13, active ? '#b99962' : '#686450');
      txt(tide(2) ? '.' : ':', x, h + 11, 9, '#736b52');
      txt(tide(2) ? '.' : ',', x, h - 9, 9, '#736b52');
    }
    for (const x of [196, 446]) {
      line([x, y, x, road(x) + d * 20], '#0a262c', 27);
      line([x, y, x, road(x) + d * 20], '#90764a', 21);
      for (let k = 0; k < 5; k++) fill(x - 12, y - d * k * 6, 24, 4, '#544b39');
    }
    line([320, 200, 196, y, 320, y - 23 * d, 446, y], '#04171f', 7);
    line([320, 200, 196, y, 320, y - 23 * d, 446, y], '#269990', 2.5);
    line([320, 200, 196, y, 320, y - 23 * d, 446, y], '#96e6b9', .8);
    const tap = y - 23 * d;
    line([243, road(243) + 16*d, 243, tap, 397, tap, 397, road(397) + 16*d], mod.ground ? mint : '#ab82ba', 1.5);
    for (const x of [243, 397]) txt('|', x, road(x) + d * 15, 12, iris);
    fill(304, tap - 7, 32, 14, ink);
    txt('TAP', 320, tap, 12, mod.ground ? mint : iris);
    // Road names stay on the same side as the terrain they describe.
    const bar = 200 + d * 186;
    fill(0, bar - 14, 640, 28, '#04151f');
    fill(0, bar - 13*d, 640, 1, '#1c4950');
    txt(lane ? 'SOUTH' : 'NORTH', 13, bar, 14, ivory, 700, 'left');
    txt(terrain.fast === lane ? '>> +25%' : '-- EVEN', 70, bar, 12, terrain.fast === lane ? gold : '#8abebd', 700, 'left');
    txt('LANCE ' + (5 + budget), 196, bar, 13, ice);
    txt('BELL ' + (2 + budget), 446, bar, 13, gold);
    txt(mod.reach ? '< ALL ROAD >' : '< HALF ROAD >', 625, bar, 12, '#a5c6bb', 700, 'right');
    // Tiny reefs and marker buoys in the corners.
    for (const x of [41, 570]) {
      const h = 200 + d * (129 + tide(12));
      if ((x < 100) === Boolean(lane)) {
        txt('~', x, h + 6, 15, '#258794');
        txt('^', x + 25, h - 9, 13, '#477b71');
        txt('~ ~', x + 28, h + 11, 13, '#1b636f');
        continue;
      }
      txt('   /|', x, h - 9, 13, '#478d84');
      txt(' _/ |_', x, h, 13, '#6daca0');
      txt('~====~', x, h + 10, 13, '#247284');
    }
  }
  if (mod.bridge) {
    line([446, 59, 446, 341], ink, 5);
    line([446, 59, 446, 341], '#b886ea', 2);
    txt('|', 446, 200, 18, iris);
  }
}

// The static island is cached per wave in browsers. Headless renderers can
// draw the same layer directly without depending on DOM or canvas packages.
const islands = new WeakMap();
function draw(ctx, f) {
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (typeof globalThis.OffscreenCanvas === 'function') {
    if (!islands.has(f.mod)) {
      const canvas = new globalThis.OffscreenCanvas(640, 400);
      const layer = canvas.getContext('2d');
      layer.textBaseline = 'middle';
      layer.lineCap = layer.lineJoin = 'round';
      landscape(layer, f);
      islands.set(f.mod, canvas);
    }
    ctx.drawImage(islands.get(f.mod), 0, 0);
  } else landscape(ctx, f);

  const { fill, txt, line, disc } = brushes(ctx);
  const { terrain, effects, t, mod } = f;
  const sign = lane => lane ? 1 : -1;
  const road = (lane, x) => roadY(terrain, lane, x);
  const label = (s, x, y, c) => {
    fill(x - s.length * 3.7 - 4, y - 8, s.length * 7.4 + 8, 16, '#061923ed');
    txt(s, x, y, 12, c);
  };
  for (let i = 0; i < 11; i++) {
    const y = [47, 67, 335, 354, 146, 252][i % 6];
    const x = ((i * 113 + t * .6) % 660) - 10;
    if (x < 125 || x > 510) txt('~', x, y, 14, '#297581');
  }

  // Landing pier and heart of the defended island.
  for (const x of [26, 610]) {
    disc(x, 200, 24, '#041722');
    disc(x, 200, 22, x < 100 ? '#4e3539' : '#246165');
    txt(x < 100 ? '>>' : '[+]', x, 200, 18, x < 100 ? coral : ivory);
  }
  // A charge about to be stolen makes the whole tap flash.
  for (const lane of [0, 1]) {
    const d = sign(lane), y = 200 + d * 141;
    const worm = f.units.some(u => u.lane === lane && u.kind === 2 && Math.abs(u.x - 320) <= 77);
    if (worm) label(mod.ground ? 'BAIT +1' : 'DRAIN', 320, y, mod.ground ? mint : iris);
    for (const [x, type, c] of [[196, 'L', ice], [446, 'B', gold]]) {
      const firing = effects.some(e => e.lane === lane && e.type === type && t - e.t < 4);
      disc(x, y, 22, ink);
      disc(x, y, 19, firing ? ivory : c);
      disc(x, y, 17, firing ? c : ink);
      txt(type === 'L' ? '[L]' : '(B)', x, y, 19, firing ? ink : c);
    }
  }
  // Readouts sit between the roads, clear of the launch wires.
  const stolen = f.stats.stolen;
  label('SENT ' + f.entered + '/' + f.spawned, 162, 187, ivory);
  label('KILLS ' + f.kills, 162, 211, mint);
  label('STOLEN ' + stolen, 490, 187, stolen ? iris : ivory);
  label('LOST ' + f.damage, 490, 211, f.damage ? coral : ivory);
  const r = 26 + (t % cadence) * .45;
  disc(320, 200, r, '#19685f');
  disc(320, 200, 24, mint);
  disc(320, 200, 22, ink);
  txt('(' + '|/-\\'[Math.floor(t / 2) % 4] + ')', 320, 200, 19, mint);
  label('NEXT ' + lanes[f.next], 320, 237, mint);
  txt('L ' + f.stats.lances + '   B ' + f.stats.notes, 320, 14, 13, ivory);
  txt('ECHO ' + f.stats.repeats + ' HOP ' + f.stats.crossings, 320, 386, 12, ivory);

  // Pulses use the same 13 / 10 / 10 tick segments as the simulation.
  for (const p of f.packets) {
    const d = sign(p.lane), y = 200 + d * 141, a = p.age;
    let px, py;
    if (p.repeats) {
      px = 469;
      py = y + d * 8;
    } else if (p.crossing) {
      px = 446;
      py = 200 + d * 141 * (a - 22) / 11;
    } else if (a < 13) {
      px = 320 - 124 * a / 13;
      py = 200 + d * 141 * a / 13;
    } else if (a < 23) {
      px = 196 + 124 * (a - 13) / 10;
      py = y - d * 23 * (a - 13) / 10;
    } else {
      px = 320 + 126 * (a - 23) / 10;
      py = y - d * 23 * (33 - a) / 10;
    }
    const c = p.crossing ? iris : p.cells >= 3 ? gold : mint;
    disc(px, py, 15, c + '44');
    disc(px, py, 11, ink);
    disc(px, py, 9, c);
    txt(p.cells, px, py, 13, ink);
  }

  for (const e of effects) {
    const age = t - e.t;
    if (age >= 6 || e.type === 'r' || e.type === '!') continue;
    const c = e.charged ? iris : fxColor[e.type];
    const y = road(e.lane, e.x), d = sign(e.lane);
    const x = e.type === 'B' ? 446 : e.type === 'L' ? 196 : 320;
    const start = (x === 320 ? 118 : 141) * d + 200;
    ctx.globalAlpha = 1 - age / 6;
    if (e.type !== '*') {
      const beam = [x, start, (x + e.x) / 2 + (age % 2 ? -3 : 3), (y + start) / 2, e.x, y];
      line(beam, c + '55', 6);
      line(beam, c, 1.8);
    }
    txt(age % 2 ? '+' : '*', e.x, y, 23, ivory);
    ctx.globalAlpha = 1;
  }

  // Alternate rows for overlapping units so a fast keelfly can overtake a hull.
  const last = [-100, -100], offset = [-1, -1];
  for (const u of f.units) {
    const { x, kind, lane } = u;
    const close = Math.abs(last[lane] - x) < 24;
    last[lane] = x;
    offset[lane] = close ? -offset[lane] : -1;
    const y = road(lane, x) + 8 * offset[lane];
    fill(x - 10, y - 10, 20, 20, '#101521');
    fill(x - 10, y - 12, 20, 3, '#331e27');
    fill(x - 10, y - 12, Math.ceil(20 * u.hp / u.max), 3, typeColor[kind]);
    txt(glyphs[kind], x, y + 1, 18, typeColor[kind]);
    if (u.anchored > t) txt('=', x, y + 9, 15, mint);
    if (u.marked) txt('*', x + 8, y - 3, 12, iris);
  }

  // Give each recent impact its own space even when the bell hits a cluster.
  const labels = [[], []];
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i];
    const age = t - e.t, y = road(e.lane, e.x), d = sign(e.lane);
    ctx.globalAlpha = Math.min(1, (10 - age) / 4);
    if (e.type === 'r') {
      label('ECHO', 519, 200 + d * 141, gold);
    } else if (e.type === '!') {
      label('BREACH', 609, 200 - d * 37, coral);
    } else if (e.type === '+' || e.type === '-') {
      label(e.type === '+' ? '+1 CELL' : '-1 CELL', 320, 200 + d * 49, e.type === '+' ? mint : iris);
    } else {
      const c = e.charged ? iris : fxColor[e.type];
      if (e.death) txt(age < 4 ? '<*>' : '. .', e.x, y, 16, ivory);
      if (labels[e.lane].some(x => Math.abs(x - e.x) < 23)) continue;
      labels[e.lane].push(e.x);
      const delta = e.salvage ? '+1' : '-' + e.amount;
      const h = e.x < 110 || e.x > 530 ? y - 24 - age : y - d * (23 + age);
      fill(e.x - 11, h - 7, 22, 14, '#061923ea');
      txt(delta, e.x, h, 12, e.salvage ? mint : c);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
