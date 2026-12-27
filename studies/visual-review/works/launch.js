const sides = [-1, 1];

// A horizontal optical bench. The two guide rails part on discharge,
// exposing the luminous spine even when the lens faces away from us.
export function laser(p) {
  const { branch, style, detail, kick, box, tube, rod, mark } = p;
  const forge = style === 'forge';
  const focus = branch === 'focus';
  const sweep = branch === 'sweep';
  const h = 0.52;
  const light = kick > 0.35 ? 'hot' : 'energy';
  const shaft = (x, end, radius, metal, taper = radius) => tube([x, 0, h], [end, 0, h], radius, metal, taper);

  // A low saddle behind the aiming axis keeps the long front end clear.
  tube([0, 0, 0], [0, 0, 0.28], 0.345, 'dark', 0.235, 8);
  box([-0.08, 0, 0.29], [0.51, 0.48, 0.18], 'steel');
  shaft(-0.45, -0.31, 0.18, 'dark', 0.27);
  // Rear coolant grille leaves the optical end as the brightest surface.
  for (const z of [-0.082, 0, 0.082]) box([-0.455, 0, h + z], [0.03, z ? 0.219 : 0.261, 0.039], 'steel');
  shaft(-0.32, 0.1, 0.275, 'body', 0.23);
  shaft(0.04, 0.15, 0.25, 'trim', 0.19);
  box([-0.14, 0, 0.77], [0.31, 0.16, 0.1], 'dark');
  const charge = Math.sin((2 * p.time * Math.PI) / 3);
  const indicator = 0.173 + 0.087 * charge;
  box([-0.269 + indicator / 2, 0, 0.827], [indicator, 0.082, 0.031], light);
  const reach = focus ? 0.968 : sweep ? 0.73 : 0.82;
  shaft(0.1, reach, 0.077, light, focus ? 0.04 : 0.077);

  for (const side of sides) {
    const y = (0.17 + 0.07 * kick) * side;
    if (forge) {
      // Round pressure vessels and a return pipe on each cheek.
      tube([-0.26, side * 0.255, 0.29], [-0.26, side * 0.255, 0.68], 0.106, 'copper');
      tube([-0.26, side * 0.255, 0.64], [-0.26, side * 0.255, 0.73], 0.12, 'trim', 0.06);
      rod([-0.26, side * 0.255, 0.34], [0.17, y, 0.43], 0.049, 'copper');
    } else {
      // Sloped ceramic heat sinks, with a thin illuminated vent.
      box([-0.05, side * 0.254, 0.5], [0.56, 0.127, 0.255], 'ceramic', -0.4);
      box([-0.012, side * 0.32, 0.49], [0.31, 0.036, 0.095], 'dark', -0.4);
      box([0.03, side * 0.343, 0.48], [0.19, 0.02, 0.036], light, -0.4);
    }
    const length = sweep ? 0.41 : reach - 0.14;
    box([0.05 + length / 2, y, h], [length, 0.114, 0.17], 'body');
    box([length, y, h], [0.12, 0.146, 0.19], 'trim');
    if (detail) {
      for (let n = 0; n < 3; n++)
        box([-0.21 + n * 0.087, side * 0.125, 0.753], [0.036, 0.084, 0.059], 'steel');
      box([0.09 + length / 2, y, h + 0.09], [length * 0.73, 0.036, 0.025], 'silver');
      // Recessed rail slots remain visible from the flanks.
      box([length * 0.53, y + side * 0.058, h], [length * 0.6, 0.017, 0.042], 'bore');
      mark([length, y + side * 0.083, h], '+', 'silver');
      if (forge) {
        for (const z of [0.35, 0.594])
          tube([-0.26, side * 0.255, z], [-0.26, side * 0.255, z + 0.037], 0.127, 'dark');
      }
    }
    if (sweep) {
      // The short, wide fan has two extra lenses for the outer lanes.
      const end = side * (0.437 + kick * 0.071);
      rod([0.29, y, h], [0.57, end, h], 0.102, 'trim');
      box([0.57, end * 0.5, h], [0.142, Math.abs(end), 0.22], 'dark');
      tube([0.49, end, h], [0.713, end, h], 0.133, 'body', 0.11, 6);
      tube([0.705, end, h], [0.745, end, h], 0.089, light, 0.074, 6);
      box([0.58, end * 0.5, h + 0.116], [0.078, Math.abs(end), 0.022], 'energy');
    }
  }
  if (focus) {
    // Paired sliding condenser rings gather the beam into a needle.
    for (const x of [0.31 + 0.11 * kick, 0.65 - 0.075 * kick]) {
      shaft(x - 0.031, x + 0.001, 0.245, light);
      shaft(x, x + 0.092, 0.263, 'body');
      shaft(x + 0.092, x + 0.136, 0.25, 'trim', 0.174);
      shaft(x + 0.135, x + 0.146, 0.142, 'energy');
    }
  }
  shaft(reach - 0.17, reach, focus ? 0.245 : 0.124, 'body', focus ? 0.091 : 0.168);
  shaft(reach, reach + 0.056, focus ? 0.106 : 0.175, 'trim');
  shaft(reach + 0.056, reach + 0.098, focus ? 0.077 : 0.138, light, focus ? 0.034 : 0.087);
  const tip = [reach + 0.098, 0, h];
  mark(tip, kick > 0.35 ? '*' : 'o', 'hot');
  return tip;
}

// The whole bank traverses together. At launch only the selected round
// leaves its sleeve. A fresh nose rises as the cradle settles.
export function missile(p) {
  const { branch, style, detail, kick, box, tube, rod, mark } = p;
  const heavy = branch === 'warhead';
  const cluster = branch === 'cluster';
  const forge = style === 'forge';
  const angle = (heavy ? 1.08 : 0.97) - 0.096 * kick;
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const h = 0.53;
  const span = cluster ? 0.482 : heavy ? 0.27 : 0.34;
  const at = (x, y = 0, z = 0) => [x * c - z * s, y, h + x * s + z * c];
  const plate = (x, y, z, size, metal) => box(at(x, y, z), size, metal, angle);
  tube([0, 0, 0], [0, 0, 0.18], 0.36, 'dark', 0.26, 8);
  box([0, 0, 0.23], [0.25, span * 1.91, 0.21], 'steel');
  plate(-0.045, 0, 0, [0.57, span * 2, 0.48], 'body');
  plate(-0.325, 0, 0, [0.085, span * 2 + 0.02, 0.511], 'dark');
  plate(0.245, 0, 0, [0.09, span * 2 + 0.034, 0.52], 'trim');
  plate(0.295, 0, 0, [0.031, span * 2 - 0.012, 0.46], 'bore');
  for (const side of sides) {
    const y = side * (span + 0.034);
    if (forge) {
      rod([0.24, side * 0.2, 0.075], [0, y, h], 0.079, 'copper');
      tube([0, side * span, h], [0, y + side * 0.074, h], 0.163, 'dark', 0.147, 8);
      rod([0, y + side * 0.073, h], [0, y + side * 0.112, h], 0.093, 'trim');
    } else {
      plate(0, y, 0, [0.49, 0.081, 0.29], 'dark');
      plate(-0.07, y + side * 0.046, 0, [0.43, 0.047, 0.185], 'ceramic');
      plate(0.098, y + side * 0.074, 0, [0.143, 0.018, 0.073], 'energy');
    }
    if (detail) {
      for (let n = 0; n < 3; n++)
        plate(-0.21 + n * 0.085, side * span * 0.68, 0.249, [0.04, span * 0.37, 0.025], 'dark');
      mark(at(0.257, y, 0.26), '+', 'silver');
      if (forge) {
        mark([0, y + side * 0.126, h], '+', 'dark');
        rod([0.24, side * 0.2, 0.075], [0.145, side * (0.12 + span * 0.4), 0.255], 0.094, 'steel');
      }
      const edge = side * (span - 0.055);
      plate(0.027, edge, 0.243, [0.276, 0.03, 0.027], 'trim');
      mark(at(0.32, edge, -0.183), 'o', 'silver');
    }
  }
  // Seeker window on top of the trainable mount.
  const scan = 0.088 * Math.sin((p.time * Math.PI) / 3);
  plate(0.02, 0, 0.274, [0.295, 0.29, 0.122], 'dark');
  plate(0.16, scan, 0.312, [0.065, 0.092, 0.074], 'amber');
  plate(0.059, 0, 0.337, [0.104, 0.218, 0.025], 'body');
  if (detail) plate(-0.051, 0, 0.341, [0.05, 0.213, 0.026], 'steel');

  function round(y, z, r, active) {
    const end = (heavy ? 0.573 : 0.42) - (active ? 0.24 * kick : 0);
    const tip = (heavy ? 0.815 : 0.604) - (active ? (heavy ? 0.44 : 0.29) * kick : 0);
    const sleeve = (a, b, metal, r1, r2 = r1) => tube(at(a, y, z), at(b, y, z), r1, metal, r2, 8);
    sleeve(0.304, 0.37, 'steel', r * 1.19);
    sleeve(0.37, 0.385, 'bore', r * 1.075);
    if (end > 0.385) sleeve(0.385, end, 'ceramic', r * 0.91);
    if (tip > 0.385) sleeve(Math.max(0.385, end), tip, heavy ? 'body' : 'ceramic', r * 0.91, 0.018);
    if (tip > 0.43) {
      if (detail || heavy)
        sleeve(tip - 0.066, tip + 0.011, heavy ? 'trim' : 'body', heavy ? 0.059 : 0.042, 0.011);
      mark(at(tip, y, z), '^', heavy ? 'amber' : 'silver');
      if (detail && heavy && end > 0.46) sleeve(end - 0.042, end - 0.01, 'dark', 0.18);
    }
    if (detail) sleeve(-0.379, -0.363, 'bore', r * 0.93);
  }
  const row = heavy ? 0 : 0.111;
  if (heavy) {
    for (const side of sides) plate(0.44, side * 0.201, 0, [0.19, 0.13, 0.07], 'trim');
  } else {
    for (const side of sides) {
      round(side * (cluster ? 0.17 : 0.152), -row, 0.096, false);
      if (cluster) round(side * 0.303, row, 0.102, false);
    }
  }
  round(0, row, heavy ? 0.195 : 0.107, true);
  return at(0.385, 0, row);
}
