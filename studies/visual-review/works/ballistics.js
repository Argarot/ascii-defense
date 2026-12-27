const sides = [-1, 1];

// Slide the whole barrel, including its bore and the attachment points of
// the rams, through a fixed cradle. The shot originates at the moving lip.
function slide(p, x, z, pitch, travel) {
  const c = Math.cos(pitch),
    s = Math.sin(pitch);
  const at = (f, y = 0, h = 0) => [
    x + (f * 0.91 - travel) * c - h * s,
    y,
    z + (f * 0.91 - travel) * s + h * c,
  ];
  const sleeve = (a, b, r, metal, r2 = r) =>
    p.tube(at(a), at(b), r * 0.92, metal, r2 * 0.92, p.detail ? 12 : 8);
  function bore(end, r) {
    sleeve(end - 0.005, end + 0.018, r, 'dark');
    sleeve(end + 0.018, end + 0.034, 0.83 * r, p.kick > 0.55 ? 'hot' : 'bore');
    return at(end + 0.034);
  }
  return { at, sleeve, bore };
}

// The two runners point at the target even when the camera looks
// almost straight into the muzzle. The trunnion stays put on recoil.
export function mortar(p) {
  const { box, tube, rod, mark, branch, kick, detail, time } = p;
  const siege = branch === 'siege',
    wide = branch === 'wide',
    forge = p.style === 'forge';
  const pitch = siege ? 0.56 : 0.67;
  const { at, sleeve, bore } = slide(p, -0.065, 0.455, pitch, 0.16 * kick);
  const end = siege ? 1.08 : wide ? 0.82 : 0.87;
  const lip = siege ? 0.224 : wide ? 0.375 : 0.274;
  for (const sign of sides) {
    const y = 0.295 * sign;
    box([-0.01, y, 0.06], [0.74, 0.13, 0.13], 'dark');
    box([0.31, y, 0.09], [0.19, 0.15, 0.13], 'trim', 0.23);
    box([-0.18, y, 0.25], [0.49, 0.132, 0.18], 'body', 0.93);
    rod([0.27, y, 0.13], [-0.065, y, 0.455], 0.072, 'steel');
    if (forge) {
      tube([-0.065, y, 0.455], [-0.065, 0.414 * sign, 0.455], 0.182, 'dark', 0.173, 8);
      tube([-0.065, 0.41 * sign, 0.455], [-0.065, 0.453 * sign, 0.455], 0.127, 'trim', 0.105, 8);
      if (detail) mark([-0.065, 0.468 * sign, 0.455], '+', 'bore');
    } else {
      box([0.005, 0.361 * sign, 0.39], [0.38, 0.135, 0.29], 'body', -0.44);
      box([0.072, 0.433 * sign, 0.4], [0.24, 0.03, 0.073], 'energy', -0.44);
    }
    if (siege) {
      // A long recoil cylinder lives beside each side of the tube.
      rod(at(0.41, 0.256 * sign, -0.066), at(0.81, 0.256 * sign, -0.066), 0.054, 'silver');
      tube(at(0.7, 0.256 * sign, -0.066), at(0.94, 0.234 * sign, -0.066), 0.089, 'body');
      box(at(0.86, 0.19 * sign, -0.066), [0.105, 0.166, 0.159], 'trim', pitch);
    } else if (wide) {
      box(at(0.654, 0.324 * sign), [0.29, 0.078, 0.16], 'body', pitch);
    }
    if (detail) {
      rod([-0.34, y, 0.14], [-0.13, y, 0.375], 0.029, 'silver');
      mark([0.314, y, 0.171], 'o', 'dark');
    }
  }
  // Rounded breech, insulated jacket and a wide metal band. The back
  // plug is stepped so that rear views cannot be mistaken for a bore.
  sleeve(-0.34, -0.18, 0.141, 'steel', 0.263);
  sleeve(-0.215, 0.178, 0.273, 'body', 0.244);
  sleeve(-0.188, -0.109, 0.286, 'trim');
  sleeve(0.17, 0.37, 0.24, 'dark', 0.204);
  sleeve(0.32, 0.422, 0.238, 'trim');
  sleeve(0.419, end - 0.11, 0.203, 'body', wide ? 0.35 : lip - 0.048);
  sleeve(end - 0.139, end - 0.076, lip - 0.012, 'dark');
  sleeve(end - 0.093, end, lip, 'trim');
  // A pressure pin rises and settles in the breech.
  const height = 0.323 + 0.033 * Math.sin((time * Math.PI * 4) / 3) + 0.048 * kick;
  tube(at(0.016, 0, 0.219), at(0.016, 0, height), 0.047, 'steel');
  tube(at(0.016, 0, height), at(0.016, 0, height + 0.048), 0.069, forge ? 'trim' : 'energy');
  if (detail) {
    sleeve(-0.39, -0.334, 0.093, 'trim');
    sleeve(0.244, 0.285, 0.247, forge ? 'copper' : 'silver');
    sleeve(end - 0.21, end - 0.164, wide ? 0.348 : lip - 0.016, 'steel');
    for (const sign of sides) {
      rod(at(-0.17, 0.15 * sign, 0.202), at(0.38, 0.15 * sign, 0.202), 0.032, forge ? 'copper' : 'silver');
    }
  }
  return bore(end, lip * 0.805);
}

// A squat tracking gun on a broad rotary race. Leave air below the
// barrel. Short exposed feeds join the side drums to the receiver.
export function gun(p) {
  const { box, tube, rod, mark, kick, branch, detail, time } = p;
  const pierce = branch === 'pierce',
    shatter = branch === 'shatter',
    forge = p.style === 'forge';
  const pitch = 0.035;
  const { at, sleeve, bore } = slide(p, 0, 0.515, pitch, 0.116 * kick);
  tube([0, 0, 0], [0, 0, 0.16], 0.351, 'dark', 0.29, 8);
  tube([0, 0, 0.135], [0, 0, 0.208], 0.296, 'trim', 0.274, 8);
  box([-0.058, 0, 0.355], [0.56, 0.451, 0.318], 'steel');
  box([-0.046, 0, 0.523], [0.642, 0.375, 0.281], 'body');
  box([-0.27, 0, 0.648], [0.274, 0.358, 0.114], 'dark', 0.24);
  box([-0.104, 0, 0.678], [0.352, 0.21, 0.094], 'trim');
  // Sight and reciprocating top slide.
  box([0.07 - 0.11 * kick, 0, 0.702], [0.28, 0.111, 0.094], 'steel');
  const lit = Math.sin((time * Math.PI * 2) / 3) > 0.59;
  box([0.175 - 0.11 * kick, 0, 0.733], [0.083, 0.109, 0.065], lit ? 'hot' : forge ? 'amber' : 'energy');
  for (const sign of sides) {
    const y = sign * 0.222;
    box([0.11, y, 0.482], [0.246, 0.098, 0.36], 'body', 0.25);
    if (forge) {
      tube([-0.155, y, 0.438], [-0.155, 0.407 * sign, 0.438], 0.186, 'dark', 0.186, 8);
      tube([-0.155, 0.36 * sign, 0.438], [-0.155, 0.41 * sign, 0.438], 0.196, 'trim', 0.175, 8);
      tube([-0.155, 0.41 * sign, 0.438], [-0.155, 0.439 * sign, 0.438], 0.125, 'body', 0.116, 8);
      if (detail) mark([-0.155, 0.447 * sign, 0.438], 'o', 'silver');
    } else {
      box([-0.143, 0.302 * sign, 0.461], [0.404, 0.178, 0.342], 'body', -0.26);
      box([-0.19, 0.395 * sign, 0.462], [0.216, 0.035, 0.072], 'energy', -0.26);
      if (detail) box([-0.18, 0.323 * sign, 0.627], [0.196, 0.14, 0.046], 'ceramic', -0.26);
    }
    if (detail) {
      for (let n = 0; n < 4; n++) {
        const y0 = (0.174 + 0.047 * n) * sign;
        rod(
          [-0.229, y0, 0.666 - 0.009 * n],
          [-0.084, y0, 0.666 - 0.009 * n],
          0.02,
          forge ? 'copper' : 'steel',
        );
      }
      mark([0.128, 0.277 * sign, 0.495], '+', 'silver');
    }
  }
  sleeve(0.203, 0.401, 0.146, 'dark', 0.127);
  sleeve(0.319, 0.407, 0.15, 'trim');
  if (pierce) {
    // A drawn-out, braced penetrator with a second band at the muzzle.
    sleeve(0.39, 1.035, 0.082, 'steel');
    for (const sign of sides) box(at(0.61, 0.091 * sign), [0.521, 0.063, 0.105], 'body', pitch);
    sleeve(0.644, 0.71, 0.134, 'trim');
    sleeve(0.846, 0.93, 0.116, 'dark');
    sleeve(0.964, 1.049, 0.112, 'silver');
    if (detail) rod(at(0.391, 0, 0.101), at(0.82, 0, 0.101), 0.027, 'silver');
    return bore(1.049, 0.078);
  }
  if (shatter) {
    // A single central bore with two charged breaker jaws. On recoil
    // the paired arms splay and expose the insulated inner chamber.
    sleeve(0.39, 0.723, 0.156, 'energy');
    sleeve(0.648, 0.765, 0.187, 'dark');
    for (const sign of sides) {
      const y = sign * (0.183 + kick * 0.068);
      box(at(0.622, y), [0.486, 0.128, 0.242], 'body', pitch, sign * 0.14);
      box(at(0.838, y + sign * 0.03), [0.142, 0.153, 0.31], 'trim', 0.19);
      if (detail) box(at(0.626, y, 0.13), [0.235, 0.055, 0.032], 'energy', pitch);
    }
    return bore(0.765, 0.124);
  }
  sleeve(0.407, 0.804, 0.091, 'steel');
  sleeve(0.709, 0.841, 0.117, 'dark');
  sleeve(0.794, 0.864, 0.128, 'trim');
  if (detail) for (let k = 0; k < 3; k++) sleeve(0.42 + k * 0.079, 0.455 + k * 0.079, 0.108, 'body');
  return bore(0.864, 0.093);
}
