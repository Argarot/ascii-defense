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

// The rear socket stays planted. Elevation moves the top of the light
// bipod, and each telescoping leg follows its own pin on the cradle.
export function mortar(p) {
  const { box, tube, rod, mark, branch, kick, detail, time } = p;
  const siege = branch === 'siege',
    wide = branch === 'wide',
    forge = p.style === 'forge';
  const cycle = Math.sin((time * Math.PI * 4) / 3);
  const pitch = (siege ? 0.72 : 0.84) + 0.127 * cycle * (1 - kick);
  const socket = [-0.278, 0, 0.117];
  const fixed = slide(p, socket[0], socket[2], pitch, 0);
  const { at, sleeve, bore } = slide(p, socket[0], socket[2], pitch, 0.108 * kick);
  const end = siege ? 1.53 : wide ? 1.21 : 1.29;
  const lip = siege ? 0.16 : wide ? 0.219 : 0.146;
  const collar = forge ? 'trim' : 'silver';

  box([-0.258, 0, 0.053], [0.26, 0.4, 0.114], 'dark');
  tube([-0.278, -0.157, 0.117], [-0.278, 0.157, 0.117], 0.106, 'steel');
  fixed.sleeve(0.021, 0.435, 0.149, 'body', 0.166);
  fixed.sleeve(0.388, 0.478, 0.174, collar);
  for (const sign of sides) {
    const foot = [0.254, 0.272 * sign, 0.05],
      pin = fixed.at(0.394, 0.143 * sign);
    const joint = foot.map((v, i) => v + (pin[i] - v) * 0.53);
    box(foot, [0.216, 0.132, 0.092], 'steel');
    rod(foot, pin, 0.045, 'silver');
    rod(foot, joint, 0.068, forge ? 'copper' : 'dark');
    tube(fixed.at(0.394, 0.111 * sign), fixed.at(0.394, 0.205 * sign), 0.077, 'body');
    if (detail) {
      rod(fixed.at(0.111, 0.14 * sign), pin, 0.022, collar);
      mark(fixed.at(0.394, 0.21 * sign), '+', 'silver');
      mark([foot[0], foot[1], 0.103], 'o', 'dark');
    }
    if (siege) {
      rod(pin, at(1.16, 0.123 * sign), 0.043, 'silver');
      rod(at(0.639, 0.141 * sign), at(1.163, 0.123 * sign), 0.066, 'body');
    }
  }
  sleeve(0.427, end - 0.06, 0.118, 'steel', 0.112);
  sleeve(0.53, 0.755, 0.139, 'body');
  if (siege) sleeve(1.083, 1.193, 0.186, 'dark');
  if (wide) sleeve(0.801, end - 0.066, 0.119, 'body', lip - 0.015);
  if (detail) {
    sleeve(0.75, 0.781, 0.131, collar);
    sleeve(end - 0.171, end - 0.13, lip - 0.018, 'dark');
  }
  sleeve(end - 0.113, end, lip, collar);
  return bore(end, lip * 0.867);
}

// An exposed pintle, small feed box and one short, plain barrel.
// The breech moves across the top of the receiver as the belt advances.
export function gun(p) {
  const { box, tube, rod, mark, branch, kick, time, detail } = p;
  const pierce = branch === 'pierce',
    shatter = branch === 'shatter',
    forge = p.style === 'forge';
  const cycle = (time * Math.PI * 2) / 3;
  const pitch = 0.025 + 0.093 * Math.sin(cycle) * (1 - kick);
  const { at, sleeve, bore } = slide(p, 0, 0.392, pitch, 0.094 * kick);
  tube([0, 0, 0], [0, 0, 0.079], 0.218, 'dark', 0.176, 8);
  tube([0, 0, 0.061], [0, 0, 0.314], 0.091, 'steel', 0.106, 8);
  box([0, 0, 0.264], [0.219, 0.336, 0.091], 'dark');
  tube([0, -0.169, 0.349], [0, 0.169, 0.349], 0.092, 'steel', 0.092, 8);
  box([-0.05, 0, 0.393], [0.467, 0.252, 0.196], 'body');
  box([-0.238, 0, 0.421], [0.096, 0.267, 0.178], 'dark');
  box([-0.07, 0, 0.494], [0.339, 0.182, 0.036], 'bore');
  const bolt = -0.065 + 0.101 * Math.cos(2 * cycle) - kick * 0.068;
  box([bolt, 0, 0.542], [0.141, 0.11, 0.074], 'silver');
  if (forge) {
    tube([-0.1, 0.128, 0.313], [-0.1, 0.343, 0.313], 0.129, 'steel', 0.129, 8);
  } else box([-0.1, 0.24, 0.307], [0.271, 0.181, 0.198], 'steel');
  box([-0.106, 0.213, 0.429], [0.19, 0.224, 0.078], 'dark');
  for (let i = 0; i < 3; i++) {
    const y = 0.074 + 0.084 * i;
    const z = 0.484 + 0.026 * Math.sin(2 * cycle + 1.7 * i);
    rod([-0.171, y, z], [-0.022, y, z], 0.04, 'copper');
  }
  if (detail) {
    mark([bolt, 0, 0.586], '-', 'dark');
    mark([0, -0.171, 0.349], '+', 'silver');
    box([-0.107, 0.335, 0.331], [0.162, 0.036, 0.043], 'dark');
  }

  sleeve(0.138, 0.354, 0.108, 'dark', 0.093);
  if (pierce) {
    // Long penetrator with a second band over its forward brace.
    sleeve(0.338, 1.012, 0.073, 'steel');
    rod(at(0.301, 0, -0.083), at(0.771, 0, -0.079), 0.038, 'body');
    for (const f of [0.702, 0.899]) sleeve(f, f + 0.076, 0.101, 'trim');
    return bore(1.012, 0.064);
  }
  if (shatter) {
    // Two spreading jaws around one charged bore.
    sleeve(0.33, 0.615, 0.104, 'energy');
    for (const sign of sides) {
      const y = sign * (0.124 + 0.044 * kick);
      box(at(0.481, y), [0.314, 0.09, 0.142], 'body', pitch, sign * 0.21);
      box(at(0.647, y + 0.032 * sign), [0.095, 0.094, 0.207], 'steel', pitch);
    }
    sleeve(0.589, 0.688, 0.111, 'dark');
    return bore(0.688, 0.078);
  }
  sleeve(0.341, 0.715, 0.062, 'steel');
  sleeve(0.65, 0.733, 0.08, 'dark');
  return bore(0.733, 0.058);
}

// Reserved heavy model from the first review. The roster uses gun().
// A squat tracking gun on a broad rotary race. Leave air below the
// barrel. Short exposed feeds join the side drums to the receiver.
export function reserveGun(p) {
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
