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
  const indicator = 0.16 + 0.112 * charge;
  box([-0.269 + indicator / 2, 0, 0.827], [indicator, 0.082, 0.031], light);
  const feed = 0.5 + 0.5 * charge;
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
    // Twin sliding induction blocks follow the rails without steering the optic.
    const travel = focus ? 0.09 : sweep ? 0.135 : 0.31;
    const block = 0.18 + travel * feed * (1 - kick);
    box([block, y, h + 0.085], [0.119, 0.157, 0.118], 'steel');
    box([block + 0.035, y, h + 0.152], [0.046, 0.122, 0.032], light);
    if (p.close) {
      // Return hoses articulate with the two induction blocks.
      rod([-0.27, side * 0.181, h + 0.172], [0.027, side * 0.24, h + 0.111], 0.028, 'copper');
      rod([0.027, side * 0.24, h + 0.111], [0.146, y, h + 0.045], 0.027, 'copper');
      // Porcelain coolant ribs with a moving green lens in the rail.
      for (let i = 0; i < 3; i++)
        box([-0.264 + 0.047 * i, side * 0.325, h + 0.092 - 0.02 * i], [0.132, 0.027, 0.026], 'steel', 1.16);
      box([-0.078 + feed * 0.179, side * 0.353, h + 0.008 - feed * 0.076],
        [0.057, 0.042, 0.084], 'hot', -0.4);
      mark([block - 0.026, y, h + 0.154], 'o', 'dark');
      for (let i = 0; i < 4; i++)
        mark([0.15 + (length - 0.16) * i / 4, y + side * 0.043, h + 0.095], '|', 'trim');
      mark([length, y, h + 0.104], side > 0 ? '1' : '2', 'dark');
    }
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
      if (p.close) {
        tube([0.564, end, h], [0.595, end, h], 0.153, 'trim', 0.152, 6);
        mark([0.754, end, h], 'o', 'hot');
      }
    }
  }
  if (focus) {
    // Paired sliding condenser rings gather the beam into a needle.
    const squeeze = kick + (1 - kick) * feed * 0.44;
    for (const x of [0.31 + 0.11 * squeeze, 0.65 - 0.075 * squeeze]) {
      shaft(x - 0.031, x + 0.001, 0.245, light);
      shaft(x, x + 0.092, 0.263, 'body');
      shaft(x + 0.092, x + 0.136, 0.25, 'trim', 0.174);
      shaft(x + 0.135, x + 0.146, 0.142, 'energy');
      if (p.close) {
        for (let i = 0; i < 9; i++) {
          const a = i * Math.PI * 2 / 9 + squeeze * Math.PI;
          mark([x + 0.038, 0.264 * Math.cos(a), h + 0.264 * Math.sin(a)], 'o', 'trim');
        }
      }
    }
  }
  shaft(reach - 0.17, reach, focus ? 0.245 : 0.124, 'body', focus ? 0.091 : 0.168);
  shaft(reach, reach + 0.056, focus ? 0.106 : 0.175, 'trim');
  shaft(reach + 0.056, reach + 0.098, focus ? 0.077 : 0.138, light, focus ? 0.034 : 0.087);
  if (p.close && !focus) {
    shaft(reach + 0.064, reach + 0.08, 0.124, 'dark');
    shaft(reach + 0.078, reach + 0.09, 0.094, 'energy');
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      mark([reach + 0.058, 0.157 * Math.cos(a), h + 0.157 * Math.sin(a)], '+', 'bore');
    }
  }
  const tip = [reach + 0.098, 0, h];
  mark(tip, kick > 0.35 ? '*' : 'o', 'hot');
  return tip;
}

// The seeker traverses its window as the bank tests its elevation.
// At launch the cradle locks to the firing pitch. The lip of the empty
// centre sleeve is the same point used to launch the in-flight model.
export function missile(p) {
  const { branch, style, detail, kick, box, tube, rod, mark } = p;
  const heavy = branch === 'warhead';
  const cluster = branch === 'cluster';
  const forge = style === 'forge';
  const cycle = (p.time * Math.PI) / 3;
  const scan = Math.sin(cycle);
  const elevation = 0.09 * Math.sin(2 * cycle) * (1 - kick);
  const angle = (heavy ? 1.12 : 1.03) + elevation - 0.087 * kick;
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const h = 0.625;
  const span = cluster ? 0.545 : heavy ? 0.334 : 0.421;
  const at = (x, y = 0, z = 0) => [x * c - z * s, y, h + x * s + z * c];
  const plate = (x, y, z, size, metal) => box(at(x, y, z), size, metal, angle);
  tube([0, 0, 0], [0, 0, 0.239], 0.373, 'dark', 0.277, 8);
  box([0, 0, 0.265], [0.325, span * 1.85, 0.246], 'steel');
  plate(-0.05, 0, 0, [0.664, span * 2, 0.583], 'body');
  plate(-0.374, 0, 0, [0.095, span * 2 + 0.02, 0.611], 'dark');
  plate(0.259, 0, 0, [0.102, span * 2 + 0.036, 0.621], 'trim');
  plate(0.316, 0, 0, [0.042, span * 2 - 0.015, 0.557], 'bore');
  for (const side of sides) {
    const y = side * (span + 0.034);
    rod([0.243, side * 0.246, 0.082], [0, y, h], 0.083, forge ? 'copper' : 'steel');
    if (forge) {
      tube([0, side * span, h], [0, y + side * 0.074, h], 0.172, 'dark', 0.16, 8);
      rod([0, y + side * 0.073, h], [0, y + side * 0.112, h], 0.098, 'trim');
    } else {
      plate(0, y, 0, [0.574, 0.086, 0.335], 'dark');
      plate(-0.07, y + side * 0.046, 0, [0.509, 0.055, 0.22], 'ceramic');
      plate(0.098 - kick * 0.194, y + side * 0.078, 0, [0.154, 0.024, 0.099], 'energy');
    }
    if (detail) {
      for (let n = 0; n < 3; n++)
        plate(-0.254 + n * 0.098, side * span * 0.68, 0.298, [0.048, span * 0.37, 0.025], 'dark');
      mark(at(0.268, y, 0.311), '+', 'silver');
      if (forge) mark([0, y + side * 0.126, h], '+', 'dark');
      const edge = side * (span - 0.055);
      plate(0.027, edge, 0.295, [0.276, 0.03, 0.027], 'trim');
      mark(at(0.337, edge, -0.24), 'o', 'silver');
    }
    if (p.close) {
      // Armoured feed tracks scale to the launcher width.
      const rail = side * (span - 0.042);
      plate(-0.117, rail, -0.295, [0.476, 0.061, 0.041], 'dark');
      plate(-0.103, y + side * 0.081, 0, [0.208, 0.046, 0.151], 'dark');
      for (let i = 0; i < 3; i++)
        plate(-0.177 + i * 0.061, y + side * 0.109, 0, [0.033, 0.017, 0.124], 'silver');
      // Striped safety collars join the tube well to the launcher.
      plate(0.167, side * (span - 0.094), 0, [0.059, 0.241, 0.615], 'copper');
      plate(0.169, side * (span + 0.043), 0, [0.041, 0.057, 0.546], 'dark');
      for (let i = 0; i < 5; i++) {
        const x = -0.311 + 0.086 * i;
        mark(at(x, rail, -0.32), '=', 'silver');
        mark(at(x, y + side * 0.083, -0.073), '|', 'dark');
      }
      mark(at(0.098 - kick * 0.194, y + side * 0.096, 0), 'o', 'hot');
    }
  }

  // Armoured gimbal above the rear cooling grille.
  plate(-0.054, 0, 0.323, [0.349, 0.396, 0.105], 'dark');
  plate(-0.012, 0.119 * scan, 0.39, [0.181, 0.151, 0.107], 'steel');
  plate(0.076, 0.119 * scan, 0.412, [0.071, 0.118, 0.096], 'amber');
  if (detail) plate(-0.149, 0, 0.381, [0.049, 0.308, 0.024], 'trim');
  if (p.close) {
    // The scanner's moving aperture and the crossed fixed sights
    // remain legible from the back as well as the business end.
    plate(0.107, 0.119 * scan, 0.412, [0.026, 0.056, 0.045], 'bore');
    mark(at(0.124, 0.119 * scan, 0.412), '+', 'hot');
    for (const s of sides) {
      plate(0.174, s * 0.132, 0.344, [0.041, 0.036, 0.112], 'dark');
      mark(at(0.183, s * 0.132, 0.406), '+', 'ceramic');
    }
  }

  const lip = 0.431;
  function round(y, z, r, active) {
    const sleeve = (a, b, metal, r1, r2 = r1) => tube(at(a, y, z), at(b, y, z), r1, metal, r2, 8);
    sleeve(0.332, lip - 0.024, 'steel', r * 1.14);
    sleeve(lip - 0.024, lip, 'bore', r * 1.045);
    if (p.close) {
      sleeve(lip - 0.045, lip - 0.023, 'trim', r * 1.147);
      // The emptied launch tube vents during recoil.
      if (active && kick > 0.32) sleeve(lip, lip + 0.006, 'copper', r * 0.73, r * 0.58);
      mark(at(lip + 0.007, y, z - r), 'o', active && kick > 0.32 ? 'amber' : 'silver');
    }
    if (detail) sleeve(-0.431, -0.419, 'bore', r * 0.9);

    // One round clears the tube, then the elevator feeds its replacement.
    const loaded = active ? Math.max(0, 1 - Math.sqrt(kick) * 1.6) : 1;
    const length = heavy ? 0.648 : active ? 0.507 : 0.418;
    const tip = lip + loaded * length;
    if (tip <= lip) return;
    const cone = heavy ? 0.335 : 0.213;
    const shoulder = tip - cone;
    if (shoulder > lip) {
      sleeve(lip, shoulder, 'ceramic', r * 0.911);
      if (detail && shoulder > lip + 0.09)
        sleeve(shoulder - 0.082, shoulder - 0.04, 'dark', r * 0.934);
      if (p.close && shoulder > lip + 0.127) {
        sleeve(shoulder - 0.12, shoulder - 0.09, 'copper', r * 0.951);
        if (heavy)
          for (const s of sides)
            plate(shoulder - 0.14, s * 0.223, z, [0.198, 0.065, 0.065], 'dark');
      }
    }
    sleeve(Math.max(lip, shoulder), tip, 'body', r * 0.915 * Math.min(1, (tip - lip) / cone), 0.015);
    if (tip > lip + 0.093) {
      if (heavy || detail) sleeve(tip - 0.073, tip + 0.009, 'trim', r * 0.29, 0.009);
      mark(at(tip, y, z), '^', heavy ? 'amber' : 'silver');
    }
  }

  const row = heavy ? 0 : 0.146;
  if (heavy) {
    for (const side of sides)
      plate(0.485, side * 0.252, 0, [0.235, 0.105, 0.085], 'trim');
  } else {
    for (const side of sides) {
      round(side * 0.179, -row, 0.135, false);
      if (cluster) round(side * 0.358, row, 0.135, false);
    }
  }
  round(0, row, heavy ? 0.256 : 0.135, true);
  return at(lip, 0, row);
}

