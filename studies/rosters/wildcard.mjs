// The Misprint Mill. One strip of paper folded back on itself twice.
// Distances along the strip and distances across the page are both in pixels.
import { rng } from "./random.mjs";

const card = (id, name, desc) => Object.freeze({ id, name, desc });
const layouts = [
  card(
    "quill",
    "Centre inkwell",
    "Put I in the middle socket. Hit for 2 and add an ink. Build up big wet strikes.",
  ),
  card(
    "clamp",
    "Centre platen",
    "Put P in the middle socket. Hit for 4 plus 2 per ink, then wipe. Splash nearby type for 1.",
  ),
];
const plain = card(
  "plain",
  "Steel bearings",
  "+1 damage on every direct hit, including copies and repeats. Stacks.",
);
const stock = [
  card("twin", "Split nib", "All I add a second ink."),
  card(
    "multiply",
    "Folding nib",
    "Each I first doubles ink already on its target. Best with a run of I.",
  ),
  card("etch", "Copper mordant", "P deals 2 more damage per ink."),
  card(
    "varnish",
    "Permanent ink",
    "A P wipes just 1 ink instead of all ink. Feed several presses with one big load.",
  ),
  card(
    "prick",
    "Engraving needle",
    "I deals 4 extra damage per ink already on its target.",
  ),
  card(
    "tub",
    "Dye baths",
    "Triple ink still on a foe at each bend, after wax wipes it.",
  ),
  card("chisel", "Stone type", "Every dry P hit deals 6 extra damage."),
  card(
    "spring",
    "Return spring",
    "Each P that hits a dry foe strikes it once more. Repeats cannot repeat.",
  ),
  card(
    "lead",
    "Lead type",
    "P gains 4 direct damage but loses 2 damage per ink.",
  ),
  card(
    "corners",
    "Corner binders",
    "Install an extra P at each bend, just after any wax wipe or dye bath.",
  ),
  card(
    "carousel",
    "Revolving drum",
    "A P directly after another P in road order strikes twice. Counts added presses.",
  ),
  card(
    "mimeo",
    "Blue carbon",
    "On the tight fold, each I also prints opposite itself, after the local gate. Copies never copy.",
  ),
  card(
    "offset",
    "Red carbon",
    "On the tight fold, each P also strikes opposite itself, after the local gate. Copies never copy.",
  ),
  card(
    "same",
    "Register pins",
    "Same letters across the tight fold? Both originals strike twice.",
  ),
  card(
    "mixed",
    "Locking chase",
    "Different letters across the tight fold? Both originals gain 5 direct damage per hit.",
  ),
  card(
    "blow",
    "Air bellows",
    "Increase every P splash radius from 66 to 178 pixels, even across folds.",
  ),
  card(
    "fleck",
    "Ink spatter",
    "Every P splash puts an ink on each neighbour it hits.",
  ),
  card(
    "burst",
    "Flying type",
    "Every P splash deals 2 extra damage per ink on the main target.",
  ),
  card(
    "rattle",
    "Shaking bed",
    "Each P splash deals 4 more damage to neighbours.",
  ),
];
const towerNames = ["Rotary inkwell", "Type platen"];
const types = [
  { name: "Orphan sort", glyph: "&", color: "#f2ecd6", pace: 14, bite: 1 },
  { name: "Wax seal", glyph: "%", color: "#bafa88", pace: 17, bite: 1 },
  { name: "Iron folio", glyph: "#", color: "#f6a0ff", pace: 12, bite: 2 },
  { name: "Twin quote", glyph: '"', color: "#ffe267", pace: 14, bite: 1 },
];
const roster = {
  towers: towerNames,
  enemies: types.map((t) => t.name),
  parts: [...stock, plain].map((c) => c.name),
};

function shuffled(arr, roll) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = roll(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const left = 55,
  right = 585,
  width = right - left,
  top = 79,
  bottom = 309;
const end = 3 * width + bottom - top;
const durability = [21, 29, 37, 48, 62, 80];

function geography(seed) {
  const die = rng(seed, "mill banks");
  const [a, b, c, d] = shuffled(["I", "I", "P", "P"], die);
  return {
    road: "I" + a + b + "?" + c + d + "P",
    fold: die(2) ? "top" : "lower",
  };
}

function shipment(die, round) {
  const cargo = [];
  const pairs = 1 + die(3);
  const count = 9 + round;
  const special = die(3);
  const line = [];
  for (let i = 0; i < count - pairs; i++)
    line.push(die(5) < 2 ? special : die(3));
  for (let i = 0; i < pairs; i++) line.push(3);
  shuffled(line, die);
  let t = 0;
  for (const k of line) {
    for (let copy = 0; copy < (k === 3 ? 2 : 1); copy++) {
      const hp = durability[round] + die(5) - 2 + [2, -1, 0, -3][k];
      cargo.push({ k, hp, t });
      if (k === 3 && !copy) t += 3;
    }
    t += 8 + die(4);
  }
  return cargo;
}

// Read a gate train in travel order. The two aligned pairs on the
// close fold are reflected in the horizontal axis of the screen.
function linksAcross(map) {
  return map.fold === "top"
    ? [4, 2, 1, -1, 0, -1, -1]
    : [-1, -1, 6, -1, 5, 4, 2];
}

function machine(map, path) {
  const glyphs = map.road.replace("?", path[0] === "quill" ? "I" : "P");
  const y = map.fold === "top" ? top + 84 : bottom - 84;
  const links = linksAcross(map);
  const roll = path.includes("mimeo"),
    stamp = path.includes("offset");
  const pins = path.includes("same"),
    lock = path.includes("mixed");
  const bounds = [0, width + y - top, 2 * width + bottom - top];
  const xs = [184, 456, 456, 320, 184, 184, 456];
  const gates = [];
  function make(d, x, h, mark, other = -1) {
    const print = { d, x, y: h, mark, other, hits: [] };
    gates.push(print);
    return print;
  }
  for (let i = 0; i < 7; i++) {
    const row = i < 2 ? 0 : i < 5 ? 1 : 2;
    const x = xs[i],
      h = [top, y, bottom][row];
    const link = links[i];
    const mark = glyphs[i],
      across = glyphs[link];
    const gate = make(
      bounds[row] + (row === 1 ? right - x : x - left),
      x,
      h,
      mark,
      link < 0 ? -1 : link < 2 ? top : link < 5 ? y : bottom,
    );
    gate.hits.push({
      mark,
      bonus: lock && across && across !== mark ? 5 : 0,
      twice: pins && across === mark,
      copy: false,
    });
    if ((roll && across === "I") || (stamp && across === "P"))
      gate.hits.push({ mark: across, bonus: 0, twice: false, copy: true });
    if (i === 1 || i === 4) {
      const x2 = i === 1 ? right : left;
      const y2 = Math.floor((h + (i === 1 ? y : bottom)) / 2);
      const turn = make(bounds[row] + width + y2 - h, x2, y2, "/");
      if (path.includes("corners"))
        turn.hits.push({ mark: "P", bonus: 0, twice: false, copy: false });
    }
  }
  let previous = "";
  for (const gate of gates)
    for (const hit of gate.hits) {
      hit.chain =
        path.includes("carousel") && previous === "P" && hit.mark === "P";
      previous = hit.mark;
    }
  const flat = path.filter((p) => p === "plain").length;
  const lead = path.includes("lead");
  return {
    gates,
    y,
    bounds,
    glyphs,
    iBase: 2 + flat,
    pBase: 4 + flat + (lead ? 4 : 0),
    rate: (lead ? 0 : 2) + (path.includes("etch") ? 2 : 0),
    ink: path.includes("twin") ? 2 : 1,
    factor: path.includes("multiply") ? 2 : 1,
    needle: path.includes("prick") ? 4 : 0,
    tub: path.includes("tub"),
    varnish: path.includes("varnish"),
    chisel: path.includes("chisel") ? 6 : 0,
    spring: path.includes("spring"),
    splash: path.includes("rattle") ? 5 : 1,
    radius: path.includes("blow") ? 178 : 66,
    fleck: path.includes("fleck") ? 1 : 0,
    burst: path.includes("burst") ? 2 : 0,
  };
}

function turnInk(m, k, ink) {
  return k === 1 ? 0 : Math.min(32, ink * (m.tub ? 3 : 1));
}
function wetInk(m, ink) {
  return Math.min(32, ink * m.factor + m.ink);
}
function dryInk(m, ink) {
  return m.varnish && ink ? ink - 1 : 0;
}
function pDamage(m, k, ink) {
  return m.pBase + (ink ? ink * m.rate : m.chisel - (k === 2 ? 3 : 0));
}

// All type advances first. Resolve coincident arrivals in original file
// order so ink ejected by an earlier impression can feed a later one.
function resolve(map, cargo, path, capture) {
  const m = machine(map, path),
    frames = [],
    people = [];
  const stats = { impressions: 0, copies: 0, splashes: 0, inkSpent: 0 };
  let damage = 0,
    kills = 0,
    spawned = 0,
    ticks = 0;
  const board = capture
    ? { m, map, round: path.length, total: cargo.length, coast: shore(m) }
    : null;
  let trail = [];
  while (spawned < cargo.length || people.length) {
    const effects = capture ? [] : null;
    while (spawned < cargo.length && cargo[spawned].t === ticks) {
      const u = cargo[spawned++];
      people.push({
        id: spawned,
        k: u.k,
        hp: u.hp,
        full: u.hp,
        d: -types[u.k].pace,
        gate: 0,
        ink: 0,
      });
    }
    for (const p of people) {
      p.d += types[p.k].pace;
      const [, b, c] = m.bounds;
      if (p.d <= width) {
        p.x = left + p.d;
        p.y = top;
      } else if (p.d <= b) {
        p.x = right;
        p.y = top + p.d - width;
      } else if (p.d <= b + width) {
        p.x = right + b - p.d;
        p.y = m.y;
      } else if (p.d <= c) {
        p.x = left;
        p.y = bottom + p.d - c;
      } else {
        p.x = left + p.d - c;
        p.y = bottom;
      }
    }
    for (const p of people) {
      if (p.hp <= 0) continue;
      const gate = m.gates[p.gate];
      if (!gate || p.d < gate.d) continue;
      p.gate++;
      if (gate.mark === "/") {
        const before = p.ink;
        p.ink = turnInk(m, p.k, p.ink);
        if (capture && p.ink !== before)
          effects.push({
            what: "turn",
            x: p.x,
            y: p.y,
            amount: p.ink - before,
          });
      }
      for (const hit of gate.hits) {
        const press = hit.mark === "P";
        const repeats = 1 + Number(hit.twice) + Number(hit.chain);
        let total = 0,
          count = 0;
        for (let n = 0; n < repeats && p.hp > 0; n++) {
          const spring = press && m.spring && !p.ink;
          for (let j = 0; j <= (spring ? 1 : 0) && p.hp > 0; j++) {
            const value =
              hit.bonus +
              (press ? pDamage(m, p.k, p.ink) : m.iBase + m.needle * p.ink);
            p.hp -= value;
            total += value;
            count++;
            if (hit.copy) stats.copies++;
            if (press) {
              stats.impressions++;
              for (const q of people) {
                if (p === q || q.hp <= 0) continue;
                const dx = q.x - p.x,
                  dy = q.y - p.y;
                if (dx * dx + dy * dy > m.radius * m.radius) continue;
                const splash = m.splash + m.burst * p.ink;
                q.hp -= splash;
                q.ink = Math.min(32, q.ink + m.fleck);
                stats.splashes++;
                if (capture)
                  effects.push({
                    what: "spill",
                    x: q.x,
                    y: q.y,
                    fromX: p.x,
                    fromY: p.y,
                  });
              }
              const after = dryInk(m, p.ink);
              stats.inkSpent += p.ink - after;
              p.ink = after;
            } else p.ink = wetInk(m, p.ink);
          }
        }
        if (capture && count)
          effects.push({
            what: hit.mark,
            x: gate.x,
            y: gate.y,
            fromY: hit.copy ? gate.other : gate.y,
            amount: total,
            count,
          });
      }
    }
    let keep = 0;
    for (const p of people) {
      if (p.hp <= 0) {
        kills++;
        if (capture) effects.push({ what: "kill", x: p.x, y: p.y });
      } else if (p.d >= end) {
        damage += types[p.k].bite;
        if (capture)
          effects.push({
            what: "leak",
            x: right,
            y: bottom,
            amount: types[p.k].bite,
          });
      } else people[keep++] = p;
    }
    people.length = keep;
    if (capture) {
      trail = trail.filter((e) => ticks - e.t < 9);
      for (const e of effects) trail.push({ ...e, t: ticks });
      frames.push({
        board,
        t: ticks,
        people: people.map((p) => ({ ...p })),
        effects: trail,
        stats: { ...stats },
        kills,
        spawned,
        damage,
      });
    }
    ticks++;
  }
  return { damage, kills, spawned, ticks, stats, frames };
}

function create(seed, deal = seed) {
  return issueRun(seed, deal, false);
}

// Both layouts do 28 direct damage to a sort. Each quote needs two
// splashes as well. The two halves of a pair stay 42 px apart on a
// straight, within the 66 px splash of the other's platen hits.
function proofRun(original) {
  const cargo = [
    { k: 0, hp: 28, t: 0 },
    { k: 0, hp: 28, t: 18 },
  ];
  for (const t of [36, 54, 72]) {
    cargo.push({ k: 3, hp: 30, t }, { k: 3, hp: 30, t: t + 3 });
  }
  // Let one local hazard test the layout after the demonstration.
  const scout = original.find((u) => u.k === 1 || u.k === 2);
  cargo.push({ k: scout?.k ?? 0, hp: 25, t: 98 });
  return cargo;
}

function issueRun(seed, deal, proof) {
  const map = geography(seed);
  const army = rng(seed, "mill sort");
  const depot = shuffled([...stock], rng(deal, "mill post"));
  const waves = Array.from({ length: 6 }, (_, r) => shipment(army, r));
  // Draw the entire original manifest before swapping the first issue.
  if (proof) waves[0] = proofRun(waves[0]);
  const pairs = linksAcross(map)
    .flatMap((other, i) =>
      other > i ? [map.road[i] + "-" + map.road[other]] : [],
    )
    .join(" and ");
  const forecasts = waves.map((cargo) => {
    const by = types
      .map((t, k) => cargo.filter((p) => p.k === k).length + t.glyph)
      .join(" ");
    const hp = cargo.map((u) => u.hp);
    const road = map.road.replace(/(..)(...)(..)/, "$1/$2/$3");
    return `${by}  HP ${Math.min(...hp)}-${Math.max(...hp)}. Road ${road} in travel order. Tight fold at ${map.fold} bend pairs ${pairs}.`;
  });
  function offer(path) {
    const n = path.length;
    if (n === 6) return { forecast: "All six issues printed.", choices: [] };
    return {
      forecast: forecasts[n],
      choices:
        n === 0 ? [...layouts] : [...depot.slice((n - 1) * 3, n * 3), plain],
    };
  }
  function battle(path, capture = false) {
    return resolve(map, waves[path.length - 1], path, capture);
  }
  return { offer, battle };
}

// A player's damage worksheet. Test one of each advertised type in
// isolation, and estimate how many neighbours a typical splash will hit.
// No exact unit HP, spawn times, future offers, or combat results.
function estimate(m, k, company) {
  let tally = 0,
    ink = 0;
  for (const gate of m.gates) {
    if (gate.mark === "/") ink = turnInk(m, k, ink);
    for (const hit of gate.hits) {
      for (let i = 0; i < 1 + Number(hit.twice) + Number(hit.chain); i++) {
        if (hit.mark === "I") {
          tally += m.iBase + m.needle * ink + hit.bonus;
          ink = wetInk(m, ink);
        } else {
          const neighbours = m.radius === 178 ? 1.7 : company;
          const repeats = m.spring && !ink ? 2 : 1;
          tally +=
            repeats *
            (pDamage(m, k, ink) +
              hit.bonus +
              neighbours * (m.splash + m.burst * ink + m.fleck * m.rate));
          ink = dryInk(m, ink);
        }
      }
    }
  }
  return tally;
}

function pick(path, { forecast, choices }) {
  const counts = forecast
    .split(" ")
    .slice(0, 4)
    .map((x) => parseInt(x, 10));
  const total = counts.reduce((a, b) => a + b);
  const company = 0.32 + counts[3] / total;
  const map = {
    road: forecast.match(/Road (\S+)/)[1].replaceAll("/", ""),
    fold: forecast.includes("top bend") ? "top" : "lower",
  };
  let best = -Infinity,
    id;
  for (const c of choices) {
    const m = machine(map, [...path, c.id]);
    let score = 0;
    for (let k = 0; k < 4; k++) {
      score += estimate(m, k, company) * (1 + counts[k]) * types[k].bite;
    }
    if (score > best) {
      best = score;
      id = c.id;
    }
  }
  return id;
}

const guide = [
  "Start with I or P in the ? socket. After waves 1 to 5, spend one contract on one of three unique parts or stack Steel bearings (+1 to every direct hit).",
  "Read the road left to right in the forecast. / marks a bend. The middle row runs right to left on the island. Gold stitches link the two pairs across the tight fold. The centre socket has no partner.",
  "Each foe triggers every gate it reaches. I hits for 2 and adds 1 ink (blue count, limit 32). P hits for 4 plus 2 per ink, then wipes the ink. Dry means zero ink. Each P hit also splashes all neighbours within 66 pixels for 1.",
  "A small letter copies a gate after the local one. + adds damage. x adds strikes. Pins and drum each add one strike. A spring can repeat each dry strike. The drum reads gate order, including copies, ignoring bends without binders.",
  '& Orphan sort walks. " Twin quotes come in close pairs. % Wax seals sprint and shed all ink at both bends. # Iron folios resist 3 on each dry P hit. A folio costs 2 core HP, others cost 1.',
].join("\n");
const mill = {
  id: "wildcard",
  title: "The Misprint Mill",
  color: "#69e1df",
  pitch:
    "Fold the road into a printing press and turn a file of runaway type into confetti.",
  roster,
  guide,
  create,
  draw,
  pick,
};
export default mill;

export const rematch = {
  ...mill,
  id: "wildcard2",
  title: "Misprint Mill II",
  guide:
    "Watch two lone sorts take all 28 direct damage. The 30 HP quotes need splash from each other. A final scout tests the layout.\n" +
    guide,
  create(seed, deal = seed) {
    return issueRun(seed, deal, true);
  },
};

// Paper roads amid little typeset islands. Static shoreline work belongs
// to the replay board so headless runs do not pay for it.
const night = "#071322",
  cream = "#ffefce",
  dim = "#88a8b8",
  brass = "#ffc862";
const cyan = "#48ecea",
  red = "#ff8e57",
  sign = { I: cyan, P: red };

function shore(m) {
  const swatches = [
    ["#10384a", "#286176", "...~ ~:  ~"],
    ["#145361", "#32868c", "~ :~=. .~ "],
    ["#226269", "#399590", ",::~~=:."],
    ["#705844", "#b79257", "-+*=%:.."],
    ["#274d48", "#559375", ":.vY,+."],
    ["#203f3f", "#4a806d", ",.:Y+  ;"],
  ];
  const cells = [];
  const gap = m.y === top + 84 ? (m.y + bottom) / 2 : (top + m.y) / 2;
  for (let y = 34; y < 358; y += 9)
    for (let x = 0; x < 640; x += 8) {
      const u = x + 4,
        v = y + 4;
      const horiz = Math.max(left - u, 0, u - right);
      const road = Math.hypot(
        horiz,
        Math.min(Math.abs(v - top), Math.abs(v - m.y), Math.abs(v - bottom)),
      );
      const east = Math.hypot(u - right, Math.max(top - v, 0, v - m.y));
      const west = Math.hypot(u - left, Math.max(m.y - v, 0, v - bottom));
      const reef = Math.min(
        Math.hypot((u - 121) * 0.67, (v - gap) * 1.6) + 9,
        Math.hypot((u - 521) * 0.72, (v - gap) * 1.42) + 11,
      );
      const salt = Math.abs(Math.floor(Math.sin(u * 17 + v * 413) * 100000));
      const distance =
        Math.min(road, east, west, reef) +
        4 * Math.sin(u * 0.067 + v * 0.012) +
        2 * Math.cos(v * 0.11 + u * 0.19) +
        ((salt % 5) - 2);
      if (distance < 8) continue;
      const kind =
        distance > 54
          ? 0
          : distance > 42
            ? 1
            : distance > 34
              ? 2
              : distance > 28
                ? 3
                : distance > 22
                  ? 4
                  : 5;
      const [fill, colour, chars] = swatches[kind];
      cells.push({
        x,
        y,
        fill,
        colour,
        c: chars[salt % chars.length],
        sea: kind < 3,
        seed: salt % 41,
      });
    }
  return { cells, gap };
}

function draw(ctx, frame) {
  const { board, t, people, effects, stats } = frame;
  const { m, coast } = board;
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  const box = (x, y, w, h, colour) => {
    ctx.fillStyle = colour;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  let font = "";
  function text(x, y, value, colour, size = 12, bold = false) {
    const f = (bold ? "bold " : "") + size + 'px "DejaVu Sans Mono",monospace';
    if (f !== font) ctx.font = font = f;
    ctx.fillStyle = colour;
    ctx.fillText(value, Math.round(x), Math.round(y));
  }
  function badge(x, y, w, h, bg, edge = night) {
    const l = x - w / 2,
      b = y - h / 2;
    box(l + 2, b, w - 4, h, edge);
    box(l, b + 2, w, h - 4, edge);
    box(l + 2, b + 2, w - 4, h - 4, bg);
  }
  function line(x, y, X, Y, w, colour) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(X, Y);
    ctx.stroke();
  }
  function art(x, y, lines, colour) {
    for (let j = 0; j < lines.length; j++) {
      text(x + 1, y + 1 + j * 10, lines[j], night, 12, true);
      text(x, y + j * 10, lines[j], colour, 12, true);
    }
  }

  // Water, reed beds, two marker buoys, passing sail.
  box(0, 0, 640, 400, night);
  for (const a of coast.cells) {
    box(a.x, a.y, 8, 9, a.fill);
    const glint = a.sea && (a.seed + Math.floor(t / 3)) % 41 < 3;
    if (a.c !== " ")
      text(
        a.x + 4,
        a.y + 5,
        glint ? "~" : a.c,
        glint ? "#5ebab9" : a.colour,
        10,
      );
  }
  const tide = coast.gap;
  for (const x of [121, 521]) {
    art(x - 10, tide - 10, ["^", "/Y\\", "|"], "#91bc71");
    art(x + 9, tide - 12, ["+", "/Y\\", "/|\\"], "#61b887");
  }
  const boatX = 262 + t * 0.37,
    boatY = tide + Math.round(2 * Math.sin(t * 0.2));
  art(boatX, boatY - 13, ["  |\\ ", " /|> ", "===U==="], "#90bdc2");
  text(boatX, boatY + 16, "~ ~ ~", "#48adae", 12, true);
  for (const x of [224, 406]) {
    const y = tide + 8 * Math.sin(x) - 2 * Math.sin(t * 0.21 + x);
    art(x, y - 2, ["i", "=o="], "#d8a579");
    text(x, y - 10, "*", t % 30 < 15 ? "#ffdb78" : "#d77d57", 12, true);
  }

  // Successive layers form a single folded ribbon with ASCII edge marks.
  function road(w, colour, dy = 0) {
    const r = w / 2;
    for (const y of [top, m.y, bottom])
      box(left - r, y - r + dy, width + w, w, colour);
    box(right - r, top + dy, w, m.y - top, colour);
    box(left - r, m.y + dy, w, bottom - m.y, colour);
  }
  road(40, "#0a2530", 4);
  road(38, "#5f4c3f");
  road(34, "#c79763");
  road(30, "#3c373b");
  road(26, "#202836");
  road(20, "#161f30");
  for (const y of [top, m.y, bottom]) {
    const back = y === m.y;
    for (let x = left + 24; x < right - 10; x += 16) {
      const shine = (x / 16) % 4 < 1;
      for (const d of [-1, 1])
        box(x - 2, y + d * 16, 4, 1, shine ? "#ffe092" : "#695b54");
    }
    for (let x = left + 34; x < right - 16; x += 42) {
      const lit = (Math.floor(t / 4) + (back ? x : -x) / 42 + 30) % 6 < 1;
      text(x, y, back ? "<" : ">", lit ? "#ac9c7d" : "#596070", 13, true);
    }
  }
  for (const [x, a, b] of [
    [right, top, m.y],
    [left, m.y, bottom],
  ]) {
    for (let y = a + 16; y <= b - 14; y += 20)
      text(x, y, "v", "#737683", 12, true);
    for (const y of [a, b]) text(x, y, "+", "#ac9574", 14, true);
  }

  // Keep extra gates, double strikes and cross-fold carbon visible
  // between hits. The socket stamp sits on the outside of the fold.
  for (const gate of m.gates) {
    const { x, y, other } = gate;
    if (other < 0 || other < y) continue;
    for (let h = y + 20; h <= other - 18; h += 6)
      box(
        x - 1,
        h,
        3,
        3,
        (t + Math.floor(h / 6)) % 9 < 3 ? "#ffec9e" : "#ce9148",
      );
    const middle = (y + other) / 2;
    badge(x, middle, 20, 14, "#3e3234");
    text(x, middle + 1, "=", brass, 14, true);
  }
  for (const gate of m.gates) {
    const { x, y, hits } = gate;
    const turn = gate.mark === "/";
    if (turn && !hits.length) continue;
    const hit = hits[0],
      colour = sign[hit.mark];
    const age = effects.reduce(
      (dt, e) => (e.x === x && e.fromY === y ? Math.min(dt, t - e.t) : dt),
      99,
    );
    const strike = age < 4;
    const dx = turn ? (x === left ? -1 : 1) : 0;
    const dy = turn ? 0 : y === top || (y === m.y && m.y > 190) ? -1 : 1;
    const bx = x + dx * 30,
      by = y + dy * 29;
    line(bx, by, x - dx * 13, y - dy * 13, 6, night);
    line(
      bx,
      by,
      x - dx * 13,
      y - dy * 13,
      strike ? 4 : 2,
      strike ? cream : colour,
    );
    for (const s of [-1, 1]) {
      const xx = x + dx * 13 * s,
        yy = y + dy * 13 * s;
      box(xx - 5, yy - 4, 11, 8, night);
      box(xx - 4, yy - 3, 9, 6, strike ? cream : colour);
      box(xx - 2, yy - 1, 5, 2, night);
    }
    const offset = strike ? 4 - age : 0;
    const cx = bx - dx * offset,
      cy = by - dy * offset;
    badge(cx, cy + 2, 32, 24, "#142437");
    badge(cx, cy, 30, 23, strike ? cream : colour);
    text(cx, cy + 1, hit.mark, night, 18, true);
    for (const d of [-1, 1]) text(cx + 10 * d, cy + 1, ":", night, 11, true);
    if (x === 320) {
      text(cx - 23, cy, "[", brass, 17, true);
      text(cx + 23, cy, "]", brass, 17, true);
    }
    if (hit.twice || hit.bonus || hit.chain) {
      badge(cx + 20, cy, 15, 16, night);
      text(cx + 20, cy, hit.bonus ? "+" : "x", brass, 13, true);
    }
    if (hits.length > 1) {
      badge(cx - 21, cy, 16, 18, night);
      text(cx - 21, cy + 1, hits[1].mark, sign[hits[1].mark], 13, true);
    }
  }

  const lost = effects.some((e) => e.what === "leak");
  badge(29, top, 36, 31, "#112438", "#6d968c");
  text(29, top + 1, ">>", cyan, 16, true);
  badge(610, bottom, 38, 32, lost ? "#7f3338" : "#392e3e", lost ? red : brass);
  text(610, bottom + 1, "{*}", lost ? cream : brass, 16, true);

  // Trail events carry their birth tick. Seeking a replay never needs
  // a previous draw call, including animated splashes and rising totals.
  for (const e of effects) {
    const { x, y, what } = e;
    const age = t - e.t;
    ctx.globalAlpha = (9 - age) / 9;
    if (what === "spill") {
      if (age < 4) {
        line(e.fromX, e.fromY, x, y, 1, "#ffb274");
        text(x, y, "+", cream, 17, true);
      }
    } else if (what === "I" || what === "P") {
      if (age < 5 && e.fromY !== y) line(x, y, x, e.fromY, 3, sign[what]);
      const r = age * 3 + 5 + Math.min(4, e.count - 1) * 2;
      for (const s of [-1, 1]) {
        text(x + s * r, y - 3, "*", sign[what], 12, true);
        text(x - (s * r) / 2, y + 6, ".", cream, 13, true);
      }
      if (age < 6) {
        const yLabel =
          y < 105 || (y > 205 && y < 257) ? y + 22 + age : y - 22 - age;
        const value = "-" + e.amount;
        const xLabel = e.fromY === y ? x + 34 : x - 34;
        badge(xLabel, yLabel, 8 * value.length + 6, 16, night);
        text(xLabel, yLabel, value, sign[what], 12, true);
      }
    } else if (what === "kill") {
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785,
          r = 5 + age * (2 + (i % 2));
        text(
          x + Math.sin(a) * r,
          y + Math.cos(a) * r,
          "+*.,"[i % 4],
          i % 2 ? cream : brass,
          13,
          true,
        );
      }
    } else if (what === "turn") {
      text(
        x,
        y - 12 - age,
        (e.amount > 0 ? "+" : "") + e.amount,
        cyan,
        14,
        true,
      );
    } else if (what === "leak") {
      text(610, bottom - 22 - age, "-" + e.amount, "#ff896e", 15, true);
    }
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < people.length; i++) {
    const p = people[i],
      type = types[p.k];
    const near = people.find((q) => p !== q && Math.abs(p.d - q.d) < 23);
    const y = p.y + (near ? (p.id > near.id ? 6 : -6) : 0);
    const x = p.x;
    badge(x, y + 2, 22, 23, night);
    text(x, y + 2, type.glyph, type.color, 20, true);
    box(x - 10, y - 13, 20, 5, night);
    box(x - 9, y - 12, 18, 3, "#563843");
    box(x - 9, y - 12, Math.ceil((p.hp * 18) / p.full), 3, type.color);
    if (p.ink) {
      const w = p.ink > 9 ? 20 : 14;
      badge(x + 13, y + 6, w, 15, cyan);
      text(x + 13, y + 7, p.ink, night, 11, true);
    }
  }

  // Letterpress masthead and live counters.
  box(0, 0, 640, 33, night);
  box(0, 32, 640, 1, "#344e60");
  box(0, 355, 640, 45, night);
  box(0, 355, 640, 1, "#344e60");
  text(51, 17, "ISSUE 0" + board.round, cream, 14, true);
  let cursor = 119;
  for (let i = 0; i < 7; i++) {
    if (i === 2 || i === 5) {
      text(cursor, 17, "/", dim, 13);
      cursor += 15;
    }
    if (i === 3) box(cursor - 7, 6, 14, 21, "#324459");
    const g = m.glyphs[i];
    text(cursor, 17, g, sign[g], 15, true);
    cursor += 15;
  }
  ctx.textAlign = "left";
  const topLabel = (x, title, n, colour) => {
    text(x, 17, title, dim, 12, true);
    text(x + title.length * 7.4 + 6, 17, n, colour, 14, true);
  };
  topLabel(276, "IN", frame.spawned + "/" + board.total, cream);
  topLabel(393, "PULPED", frame.kills, cream);
  topLabel(513, "CORE HIT", frame.damage, frame.damage ? red : cream);
  text(17, 377, "I", cyan, 18, true);
  text(33, 377, "INK SPENT", dim, 12, true);
  text(107, 377, stats.inkSpent, cyan, 15, true);
  text(168, 377, "P", red, 18, true);
  text(184, 377, "STRIKES", dim, 12, true);
  text(245, 377, stats.impressions, red, 15, true);
  text(307, 377, "=", brass, 18, true);
  text(323, 377, "COPIES", dim, 12, true);
  text(381, 377, stats.copies, brass, 15, true);
  text(455, 377, "*", cream, 18, true);
  text(471, 377, "SPLASH HITS", dim, 12, true);
  text(563, 377, stats.splashes, cream, 15, true);
  ctx.restore();
}
