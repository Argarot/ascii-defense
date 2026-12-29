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
    if (p.close) {
      // The range wheel turns with the elevation screw, independent
      // of recoil. The graduated leaf stays on the fixed sleeve.
      const wheel = fixed.at(0.394, 0.231 * sign);
      tube(pin, wheel, 0.11, 'copper', 0.118, 12);
      tube(wheel, fixed.at(0.394, 0.248 * sign), 0.081, 'dark');
      rod(fixed.at(0.394, 0.251 * sign),
        fixed.at(0.394 + 0.083 * Math.cos(cycle), 0.251 * sign, 0.075 * Math.sin(cycle)), 0.02, 'amber');
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + cycle * 1.6;
        mark(fixed.at(0.394 + 0.087 * Math.cos(a), 0.25 * sign, 0.079 * Math.sin(a)), 'o', 'silver');
      }
      mark(fixed.at(0.394, 0.251 * sign), '+', 'amber');
      rod(fixed.at(0.395, 0.162 * sign, 0.095), fixed.at(0.689, 0.162 * sign, 0.189), 0.028, 'dark');
      for (let i = 0; i < 4; i++)
        mark(fixed.at(0.505 + i * 0.06, 0.189 * sign, 0.134 + i * 0.02), i === 3 ? '+' : '-', 'ceramic');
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
  if (p.close) {
    sleeve(0.539, 0.578, 0.147, 'dark');
    sleeve(0.591, 0.62, 0.145, 'trim');
    // Siege has an extension lock, Wide has vanes on its flaring mouth.
    for (const side of sides) {
      if (siege) {
        rod(at(1.139, 0.14 * side, 0.12), at(1.331, 0.1 * side, 0.077), 0.031, 'copper');
        mark(at(1.095, 0.168 * side), '+', 'silver');
      }
      if (wide) rod(at(0.826, 0.07 * side, 0.085), at(1.121, 0.119 * side, 0.154), 0.029, 'steel');
      mark(at(end - 0.054, side * lip * 0.92), 'o', 'dark');
    }
  }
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
    if (p.close) {
      tube([-0.032, y, z], [0.049, y, z], 0.038, 'amber', 0.005, 6);
      mark([-0.149, y, z + 0.04], '|', 'ceramic');
    }
  }
  if (p.close) {
    // The sight stays on the receiver as the cocking handle slides.
    box([0.123, 0, 0.537], [0.052, 0.117, 0.102], 'dark');
    mark([0.123, 0, 0.592], '^', 'amber');
    rod([bolt, -0.047, 0.526], [bolt, -0.185, 0.526], 0.032, 'steel');
    rod([bolt, -0.185, 0.526], [bolt, -0.185, 0.602], 0.038, 'dark');
    for (let i = 0; i < 3; i++) {
      const x = -0.186 + 0.081 * i;
      box([x, 0.337, 0.288], [0.035, 0.026, 0.112], 'dark');
      mark([x, 0.353, 0.296], '|', 'trim');
    }
    sleeve(0.211, 0.264, 0.121, 'trim');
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
    if (p.close) {
      rod(at(0.348, 0, 0.064), at(0.722, 0, 0.09), 0.028, 'body');
      for (const f of [0.702, 0.899]) mark(at(f + 0.036, 0, 0.096), 'x', 'bore');
    }
    return bore(1.012, 0.064);
  }
  if (shatter) {
    // Two spreading jaws around one charged bore.
    sleeve(0.33, 0.615, 0.104, 'energy');
    for (const sign of sides) {
      const y = sign * (0.124 + 0.044 * kick);
      box(at(0.481, y), [0.314, 0.09, 0.142], 'body', pitch, sign * 0.21);
      box(at(0.647, y + 0.032 * sign), [0.095, 0.094, 0.207], 'steel', pitch);
      if (p.close) {
        rod(at(0.417, y, 0.071), at(0.599, y + 0.023 * sign, 0.076), 0.021, 'copper');
        mark(at(0.646, y + 0.032 * sign, 0.11), '*', 'amber');
      }
    }
    sleeve(0.589, 0.688, 0.111, 'dark');
    return bore(0.688, 0.078);
  }
  sleeve(0.341, 0.715, 0.062, 'steel');
  sleeve(0.65, 0.733, 0.08, 'dark');
  return bore(0.733, 0.058);
}

// The original heavy Gunner's rotary race, armoured cheeks and top
// slide now carry the Cannon. The breech travels back into the casing
// as the compensator rams collapse, leaving the trunnions planted.
export function cannon(p) {
  const { box, tube, rod, mark, kick, detail, time, charge } = p;
  const cycle = Math.sin((time * Math.PI * 2) / 3);
  const pitch = 0.035 + 0.074 * cycle * (1 - kick);
  const { at, sleeve, bore } = slide(p, 0, 0.515, pitch, 0.224 * kick);
  const ready = charge === 1;
  const lamp = ready ? (cycle > 0.72 ? 'hot' : 'energy') : 'dark';

  tube([0, 0, 0], [0, 0, 0.16], 0.351, 'dark', 0.29, 8);
  tube([0, 0, 0.135], [0, 0, 0.208], 0.296, 'trim', 0.274, 8);
  box([-0.058, 0, 0.355], [0.56, 0.451, 0.318], 'steel');
  box([-0.046, 0, 0.523], [0.642, 0.375, 0.281], 'body');
  box([-0.27, 0, 0.648], [0.274, 0.358, 0.114], 'dark', 0.24);
  box([-0.104, 0, 0.678], [0.352, 0.21, 0.094], 'trim');
  const slideX = 0.07 - 0.2 * kick;
  box([slideX, 0, 0.724], [0.28, 0.154, 0.094], 'steel');
  box([slideX + 0.07, 0, 0.784], [0.128, 0.146, 0.065], lamp);
  for (const sign of sides) {
    const y = sign * 0.222;
    box([0.11, y, 0.482], [0.246, 0.098, 0.36], 'body', 0.25);
    box([-0.143, 0.302 * sign, 0.461], [0.404, 0.178, 0.342], 'body', -0.26);
    box([-0.19, 0.395 * sign, 0.462], [0.216, 0.035, 0.072], lamp, -0.26);
    box([-0.167, 0.302 * sign, 0.65], [0.337, 0.158, 0.059], 'dark', -0.26);
    for (let i = 0; i < 4; i++) {
      const metal = i < charge * 4 ? (ready ? 'energy' : 'amber') : 'steel';
      box([-0.28 + i * 0.078, 0.302 * sign, 0.721 - i * 0.021], [0.059, 0.128, 0.044], metal, -0.26);
    }
    const pin = at(0.721, 0.132 * sign, -0.022);
    rod([0.12, y, 0.445], pin, 0.047, 'silver');
    rod([0.12, y, 0.445], [0.377, 0.175 * sign, 0.476], 0.069, 'dark');
    if (detail) {
      mark([0.128, 0.277 * sign, 0.495], '+', 'silver');
      mark([-0.29, 0.4 * sign, 0.545], 'o', 'ceramic');
      rod(at(0.725, 0.13 * sign), at(0.762, 0.13 * sign), 0.059, 'trim');
    }
    if (p.close) {
      // The spring packs close up against the fixed hydraulic casing.
      for (let i = 1; i <= 3; i++) {
        const spring = [0.315 + i * (0.088 - 0.053 * kick), sign * (0.185 - 0.014 * i), 0.48];
        rod(spring, [spring[0] + 0.034, spring[1], 0.48], 0.071, 'copper');
      }
      box([-0.149, sign * 0.395, 0.356], [0.248, 0.033, 0.087], 'dark', -0.26);
      for (let i = 0; i < 4; i++) {
        mark([-0.229 + 0.062 * i, sign * 0.421, 0.378 - 0.016 * i], '/', 'silver');
        mark([-0.28 + i * 0.078, sign * 0.302, 0.748 - i * 0.021], i < charge * 4 ? '+' : '-', 'dark');
      }
      rod([slideX - 0.12, sign * 0.087, 0.726], [slideX + 0.103, sign * 0.087, 0.726], 0.025, 'dark');
      // The counterweight exhaust is visible when the bore points away.
      for (let i = 0; i < 3; i++)
        box([-0.352, sign * 0.295, 0.421 + i * 0.088], [0.057, 0.132, 0.045], 'steel', -0.26);
      tube([0.094, sign * 0.259, 0.508], [0.094, sign * 0.309, 0.508], 0.083, 'dark', 0.063, 8);
      mark([0.094, sign * 0.317, 0.508], '+', 'trim');
    }
  }
  sleeve(0.203, 0.447, 0.171, 'dark');
  sleeve(0.378, 0.464, 0.19, 'trim');
  sleeve(0.462, 0.89, 0.138, 'steel');
  if (detail) for (let k = 0; k < 3; k++) sleeve(0.48 + k * 0.079, 0.518 + k * 0.079, 0.161, 'body');
  sleeve(0.735, 0.867, 0.193, 'dark');
  sleeve(0.845, 0.938, 0.204, lamp);
  sleeve(0.933, 1.017, 0.209, 'trim', 0.19);
  if (p.close) {
    // Muzzle brake. Cut dark ports into the collar around the lamp.
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6;
      mark(at(0.973, 0.187 * Math.cos(a), 0.187 * Math.sin(a)), 'o', 'bore');
    }
  }
  return bore(1.017, 0.161);
}
