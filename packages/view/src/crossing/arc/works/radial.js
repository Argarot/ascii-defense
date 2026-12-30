const { sin, cos, PI } = Math;
const turn = 2 * PI;
const radial = (a, r, z) => [r * cos(a), r * sin(a), z];
const axis = (z) => [0, 0, z];

// Start the opposed parts across the camera so both sides stay readable.
const across = -0.38;

// A suspended transformer. The lower windings feed a hollow top load,
// with a moving contact that drives through the gap on discharge.
export function tesla({ tube, rod, box, mark, branch, style, kick, time, detail, close }) {
  const forge = style === 'forge';
  const relay = branch === 'relay';
  const surge = branch === 'surge';
  const load = (relay ? 0.97 : surge ? 1.12 : 1.02) + 0.065 * kick;
  // The distributor advances by exactly one contact per two-second
  // cache cycle. The shaft and feed pipes stay fixed to the plinth.
  const poles = relay ? 5 : 3;
  const spin = (time * PI) / poles;
  const insulator = forge ? 'ceramic' : 'body';
  const live = kick > 0.4;
  tube(axis(0), axis(0.16), 0.37, 'dark', 0.32, 8);
  tube(axis(0.12), axis(0.23), 0.3, 'body', 0.27, 8);
  tube(axis(0.2), axis(load), surge ? 0.19 : 0.135, 'dark');
  for (let i = 0; i < 4; i++) {
    const a = across + (i * turn) / 4;
    if (forge) {
      const elbow = radial(a, 0.36, 0.26);
      rod(radial(a, 0.37, 0.025), elbow, 0.067, 'copper');
      rod(elbow, radial(a, 0.135, 0.4), 0.052, 'trim');
      if (detail) tube(radial(a, 0.36, 0.13), radial(a, 0.36, 0.19), 0.082, 'steel');
    } else {
      box(radial(a, 0.318, 0.23), [0.41, 0.105, 0.14], 'body', 1.25, a);
      box(radial(a, 0.39, 0.37), [0.115, 0.113, 0.09], 'silver', 1.25, a);
      if (detail) rod(radial(a, 0.36, 0.13), radial(a, 0.42, 0.32), 0.022, 'energy');
    }
  }
  // Dark between turns. A short light runs up the front of the coil.
  const count = surge ? 4 : 3;
  for (let i = 0; i < count; i++) {
    const z = 0.35 + (i * (load - 0.39)) / count;
    const r = (surge ? 0.26 : 0.218) - i * 0.012;
    tube(axis(z), axis(z + 0.082), r, live ? 'energy' : i === 0 ? 'copper' : 'body', r - 0.012);
    if (detail) {
      tube(axis(z - 0.038), axis(z), r * 0.94, forge ? 'copper' : 'silver');
      rod(radial(0.9, r - 0.025, z + 0.055), radial(1.6, r - 0.025, z + 0.16), 0.023, 'trim');
    }
    mark(radial(1.29, r + 0.015, z + 0.068), '=', sin(time * PI - i) > 0.45 ? 'hot' : 'energy');
    if (close) {
      // Spiral taps alternate copper and ceramic. The travelling edge
      // climbs to the distributor and lights the contacts on discharge.
      for (let k = 0; k < 12; k++) {
        const a = k * turn / 12 + i * 0.46;
        const active = live || sin(time * PI - a - i) > 0.84;
        mark(radial(a, r + 0.006, z + 0.049), active ? '✧' : '/', active ? 'hot' : 'copper');
      }
      tube(axis(z + 0.082), axis(z + 0.107), r * 0.86, 'dark', r * 0.74);
      const active = live || Math.floor(time * count / 2) === i;
      tube(axis(z - 0.017), axis(z + 0.012), r + 0.023, active ? 'energy' : 'copper');
      // Spring clips stand clear of the winding on either side.
      for (const a of [across, across + PI])
        box(radial(a, r + 0.03, z + 0.043), [0.061, 0.094, 0.102], 'ceramic', 0.17, a);
    }
  }
  tube(axis(load - 0.18), axis(load - 0.065), 0.13, insulator, 0.096);
  if (surge) {
    // One large, banded terminal stores the charge for the first hit.
    tube(axis(load - 0.12), axis(load + 0.065), 0.15, 'body', 0.298);
    tube(axis(load + 0.065), axis(load + 0.143), 0.312, 'trim');
    tube(axis(load + 0.143), axis(load + 0.295), 0.29, 'energy', 0.14);
    tube(axis(load + 0.29), axis(load + 0.35), 0.14, live ? 'hot' : 'silver', 0.07);
    for (let i = 0; i < poles; i++) {
      const a = across + spin + (i * turn) / poles;
      const shoe = radial(a, 0.31, load + 0.126);
      rod(shoe, radial(a, 0.102, load + 0.33), 0.047, 'dark');
      box(shoe, [0.102, 0.123, 0.133], 'trim', 0, a);
      if (detail) mark(radial(a, 0.366, load + 0.136), 'o', 'hot');
      if (close) {
        rod(shoe, radial(a, 0.191, load - 0.094), 0.028, 'copper');
        mark(radial(a, 0.224, load + 0.273), '+', 'ceramic');
        mark(radial(a, 0.346, load + 0.194), 'o', 'bore');
      }
    }
    return axis(load + 0.35);
  }
  const radius = relay ? 0.204 : 0.26;
  for (let i = 0; i < 3; i++) {
    const a = across + (relay ? 0 : spin) + (i * turn) / 3;
    rod(axis(load - 0.095), radial(a, radius, load), 0.034, 'steel');
    if (!relay) {
      // Sliding shoes sweep the rim of the toroid. Keep this silhouette
      // much tighter than the five long outriggers on Relay.
      box(radial(a, radius, load), [0.19, 0.108, 0.179], 'body', 0, a);
      box(radial(a, radius, load + 0.093), [0.135, 0.083, 0.041], 'energy', 0, a);
    }
  }
  const n = detail ? 16 : 10;
  for (let i = 0; i < n; i++) {
    const a = (i * turn) / n;
    const shell = forge ? 'trim' : 'silver';
    rod(radial(a, radius, load), radial(a + turn / n, radius, load), 0.073, shell);
    if (close) {
      mark(radial(a, radius + 0.042, load + 0.057), i % 4 === 0 ? '+' : '|', 'dark');
    }
  }
  const pin = load + 0.13 + kick * 0.13;
  tube(axis(load - 0.08), axis(pin), 0.095, live ? 'hot' : 'energy', 0.055);
  if (close) {
    tube(axis(pin - 0.088), axis(pin - 0.049), 0.092, 'dark', 0.081);
    mark(axis(pin + 0.012), live ? '*' : 'o', 'hot');
  }
  if (relay) {
    // Five charging contacts reach out beyond the coil together.
    for (let i = 0; i < 5; i++) {
      const a = across + spin + (i * turn) / 5 - PI / 10;
      const r = 0.41 + kick * 0.06;
      const end = radial(a, r, load + 0.09);
      rod(radial(a, 0.2, load), end, 0.041, 'body');
      tube(end, radial(a, r, load + 0.22), 0.096, live ? 'hot' : 'energy', 0.073, 6);
      if (detail) tube(radial(a, r, load + 0.085), radial(a, r, load + 0.132), 0.108, 'trim');
      if (close) {
        rod(radial(a, 0.217, load - 0.072), end, 0.026, 'copper');
        mark(radial(a, r, load + 0.229), live ? '*' : '+', live ? 'hot' : 'dark');
      }
    }
  }
  return axis(pin);
}

// The refrigeration plant runs continuously, including between hits.
// Alternating prism faces repeat every third turn. The outer jaws
// counter-rotate on a separate bearing while the coolant tanks stay put.
export function frost({ tube, rod, box, panel, mark, branch, style, time, kick, detail, close }) {
  const deep = branch === 'deep';
  const shards = branch === 'shards';
  const forge = style === 'forge';
  const phase = (time * turn) / 3;
  const lift = 0.066 * sin(phase);
  // A discharge opens the chuck around the spinning crystal. Each jaw
  // pivots at its knuckle so the crystal and contact origin stay put.
  const flash = kick > 0.4;
  const c = cos(0.28 * kick), s = sin(0.28 * kick);
  tube(axis(0), axis(0.145), 0.38, 'dark', 0.345, 8);
  tube(axis(0.14), axis(0.204), 0.354, forge ? 'trim' : 'silver', 0.381, 8);
  tube(axis(0.205), axis(0.27), 0.284, flash ? 'hot' : 'energy', 0.226, 8);
  tube(axis(0.272), axis(0.3), 0.182, 'bore', 0.195, 8);
  const width = deep ? 0.261 : 0.191;
  const waist = (deep ? 0.755 : 0.67) + lift;
  const tip = axis((deep ? 1.28 : shards ? 0.99 : 1.105) + lift);
  const heel = axis(0.37 + lift);
  if (close) {
    // A pair of chips follows the crystal, lifted out of the rotating
    // chuck. Keep both inside the existing reach of the jaws.
    for (const s of [-1, 1]) {
      const a = s * PI / 2 + phase;
      const chip = (h) => radial(a, width + 0.092, waist + h + 0.102 * s);
      tube(chip(-0.082), chip(0), 0, 'body', 0.047, 4);
      tube(chip(0), chip(0.113), 0.047, 'energy', 0, 4);
      mark(chip(0.086), '✧', 'hot');
    }
  }
  // Alternate light through the cut faces. The far facet reflects
  // below the waist on the opposite side, like a prism.
  const edge = 0.16 + phase / 3;
  const facet = (i) => radial(edge + (i * turn) / 6, width, waist);
  for (let i = 0; i < 6; i++) {
    panel([facet(i), facet(i + 1), tip], i % 2 ? 'energy' : 'body');
    panel([facet(i + 1), facet(i), heel], i % 2 ? 'body' : flash ? 'hot' : 'energy');
    if (close) {
      // Split the cut at the waist. Reflected strokes slide up the
      // far facet as the crystal turns, leaving the outline clean.
      const a = edge + i * turn / 6 + PI / 6;
      const up = tip[2] - waist;
      const crown = radial(a, width * 0.736, waist + 0.223 * up);
      panel([facet(i), facet(i + 1), crown], i % 2 ? 'hot' : 'steel');
      const f = 0.395 + 0.103 * sin(phase + a * 3);
      mark(radial(a, width * 0.881 * (1 - f), waist + f * up), i % 2 ? '✧' : '/', 'hot');
    }
    if (i % 2 === 0) continue;
    rod(facet(i), tip, 0.019, 'hot');
    if (detail) {
      rod(facet(i), heel, 0.015, 'hot');
      const glint = radial(edge + (i * turn) / 6 + 0.55, width * 0.83, waist - 0.067);
      rod(facet(i), glint, 0.011, 'energy');
      mark(glint, '*', 'hot');
    }
  }
  const jaws = shards ? 6 : 4;
  for (let i = 0; i < jaws; i++) {
    const a = across + (i * turn) / jaws + (shards ? 0 : PI / 4) - (deep ? 0 : phase / jaws);
    const r = 0.312;
    const foot = radial(a, 0.191, 0.124);
    const knuckle = radial(a, r, 0.34);
    const jaw = (radius, z) => {
      const x = radius - r, y = z - 0.34;
      return radial(a, r + x * c + y * s, 0.34 + y * c - x * s);
    };
    if (forge) {
      rod(foot, knuckle, 0.079, 'copper');
      tube(knuckle, radial(a, r, 0.447), 0.096, 'trim', 0.069, 6);
    } else {
      box(radial(a, r, 0.245), [0.37, 0.163, 0.102], 'ceramic', 1.03, a);
      box(radial(a, r + 0.054, 0.313), [0.23, 0.164, 0.105], 'body', 1.03, a);
    }
    if (shards) {
      const point = jaw(0.554, 0.817);
      tube(knuckle, point, 0.134, 'body', 0, 4);
      const shoulder = radial(a + 0.25, r + 0.078, 0.355);
      panel([radial(a, r + 0.118, 0.297), shoulder, point], flash ? 'hot' : 'energy');
      if (detail) rod(shoulder, point, 0.017, 'hot');
    } else if (!deep) {
      tube(knuckle, jaw(r + 0.097, 0.625), 0.095, flash ? 'energy' : 'body', 0, 4);
    }
    if (detail) {
      // Each jaw has a short piston anchored to the drum.
      const pin = radial(a, r + 0.071, 0.313);
      rod(radial(a, 0.33, 0.092), pin, 0.031, 'steel');
      rod(radial(a - 0.13, r + 0.073, 0.313), radial(a + 0.13, r + 0.073, 0.313), 0.038, 'trim');
      mark(radial(a, r + 0.114, 0.313), 'o', 'dark');
    }
    if (close) {
      const anchor = radial(a, 0.366, 0.132);
      rod(anchor, radial(a, 0.45, 0.289), 0.021, 'copper');
      mark(anchor, '+', 'hot');
      if (shards) {
        rod(jaw(0.419, 0.427), jaw(0.51, 0.657), 0.014, 'copper');
        mark(jaw(0.531, 0.747), '✧', 'hot');
      }
    }
  }
  if (deep) {
    // Opposed flasks and their insulated return pipes flank the long core.
    for (const a of [across, across + PI]) {
      const port = (h) => radial(a, 0.336, h);
      tube(port(0.16), port(0.33), 0.138, 'steel', 0.123);
      tube(port(0.33), port(0.702), 0.129, 'body');
      tube(port(0.702), port(0.797), 0.144, 'trim', 0.103);
      // The two pressure relief valves lift together on Deep Chill.
      const valve = 0.797 + 0.1 * kick;
      if (kick) tube(port(0.79), port(valve), 0.058, 'dark');
      tube(port(valve), port(valve + 0.06), 0.095, flash ? 'hot' : 'energy', 0.064);
      const elbow = radial(a, 0.491, 0.572);
      rod(radial(a, 0.433, 0.26), elbow, 0.038, 'dark');
      rod(elbow, port(0.697), 0.038, 'dark');
      if (detail) {
        const [x, y] = port(0);
        rod([x + 0.05, y + 0.118, 0.374], [x + 0.05, y + 0.118, 0.66], 0.023, 'energy');
        tube(port(0.365), port(0.408), 0.134, 'trim');
        if (close) {
          for (let i = 0; i < 4; i++)
            mark([x - 0.018, y + 0.134, 0.421 + i * 0.067], '-', 'trim');
          tube(port(0.623), port(0.66), 0.135, 'dark');
          mark([x + 0.052, y + 0.144, 0.536 + lift], 'o', 'hot');
        }
      }
    }
  }
  return tip;
}
