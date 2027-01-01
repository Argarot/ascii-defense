// The silhouettes sit on the same bearings as the other Arc machines.
// Positive X is the local firing direction on the two traversing heads.
const { PI, sin, cos } = Math;
const sides = [-1, 1];

function lathe(p, x, y) {
  return (lo, hi, r, material, end = r) =>
    p.tube([x, y, lo], [x, y, hi], r, material, end, p.detail ? 10 : 7);
}

export function retort(p) {
  const { rod, tube, mark, phase, kick, slots } = p;
  const vessel = lathe(p, -.09, 0);
  // The liquid level swells with pressure and falls as the spout fires.
  const fill = .41 + .03 * sin(phase) - .09 * kick;
  vessel(0, .15, .29, 'dark', .34);
  vessel(.15, fill, .3, 'body', .4);
  vessel(fill, fill + .095, .4, kick > .6 ? 'hot' : 'energy', .38);
  vessel(fill + .095, .77, .38, 'body', .16);
  vessel(.73, .84, .2, 'copper');
  vessel(.84, 1.01, .14, 'ceramic');
  vessel(1, 1.09, .18, 'dark', .17);
  const tip = [.64 - .12 * kick, 0, .93 + .07 * kick];
  for (const side of slots[0] ? sides : [0]) {
    const neck = [.22, side * .11, .7];
    const end = [tip[0], side * .2, tip[2]];
    rod([-.08, 0, .87], neck, .092, 'copper');
    tube(neck, end, .085, 'ceramic', .12, 7);
    const mouth = [end[0] + .032, end[1], end[2] + .018];
    rod(end, mouth, .085, kick > .25 ? 'hot' : 'bore');
    if (slots[1]) mark(mouth, '*', 'amber');
  }
  if (p.detail) for (const side of sides) {
    rod([-.29, side * .22, .14], [-.38, side * .23, fill], .034, 'trim');
    rod([-.38, side * .23, fill], [-.23, side * .12, .76], .034, 'trim');
    if (p.close) mark([-.1, side * .399, fill + .053], 'o', 'hot');
  }
  return tip;
}

export function dynamo(p) {
  const { rod, mark, phase, kick, slots } = p;
  const crown = 1.08 - .13 * kick;
  for (const side of sides) {
    const x = side * .29;
    const coil = lathe(p, x, 0);
    coil(.01, .23, .19, 'steel', .155);
    coil(.21, crown, .118, 'dark');
    for (let i = 0; i < 3; i++) {
      const z = .26 + .22 * i;
      const live = cos(phase - i * 2 * PI / 3) > .5;
      coil(z, z + .119, .215, live ? 'energy' : 'copper', .2);
      if (p.detail) coil(z + .12, z + .152, .163, 'trim');
    }
    coil(crown - .107, crown, .222, 'body', .183);
    coil(crown, crown + .069, .135, kick > .3 ? 'hot' : 'energy', .09);
    if (slots[2]) rod([x, 0, crown], [x, 0, crown + .22], .035, 'silver');
    if (p.close) mark([x, .155, crown], '+', 'silver');
  }
  const spark = [0, .055 * cos(phase * 3), crown + .095 * sin(phase * 2) + .06];
  for (const side of sides) rod([side * .29, 0, crown + .04], spark, .029 + .022 * kick, 'hot');
  if (slots[1]) rod([-.29, .15, .12], [.29, .15, .12], .032, 'energy');
  return spark;
}

export function yoke(p) {
  const { box, rod, phase, kick, slots } = p;
  box([0, 0, .16], [.32, .34, .34], 'steel');
  box([0, 0, .35], [.27, .59, .18], 'body');
  // Pay out the tether between the braced arms, then draw it taut.
  const joint = [.23 + .31 * kick, 0, .91 + .033 * sin(phase)];
  for (const side of sides) {
    const root = [0, .17 * side, .29];
    const elbow = [.07, .44 * side, .53];
    const end = [.31 - .09 * kick, (.51 - .09 * kick) * side, 1];
    rod(root, elbow, .119, 'body');
    rod(elbow, end, .095, 'trim');
    box(end, [.24, .18, .21], 'body', .31);
    const tip = [end[0] + .109, end[1], 1.047];
    rod(tip, joint, .042, kick > .35 ? 'hot' : 'energy');
    if (p.detail) rod([-.12, 0, .06], elbow, .04, 'copper');
    if (slots[1]) rod(elbow, [.35, 0, .51], .039, 'amber');
  }
  if (slots[0]) rod([0, 0, .34], [.27, 0, .87], .067, 'body');
  box(joint, [.131, .147, .165], 'hot');
  return joint;
}

function arch(p, y, radius, trim) {
  const { box, phase, kick } = p;
  const n = p.detail ? 9 : 5;
  for (const side of sides) {
    box([side * radius, y, .37], [.156, .22, .75], trim);
    box([side * radius, y, .155], [.239, .32, .26], 'steel');
    box([side * (radius - .08), y + .02, .435], [.048, .218, .58], 'energy');
    if (p.close) for (let i = 0; i < 3; i++)
      p.mark([side * radius, y + .116, .34 + .108 * i], '+', 'silver');
  }
  const chord = 2 * radius * Math.tan(PI / (2 * n));
  for (let i = 0; i < n; i++) {
    const a = (i + .5) * PI / n;
    const at = r => [cos(a) * r, y, .73 + sin(a) * r];
    const keystone = i === (n - 1) / 2;
    box(at(radius), [chord, .245, .165], keystone ? 'ceramic' : trim, a + PI / 2);
    const flash = kick > .4 || cos(phase - a * 2) > .76;
    box(at(radius - .089), [chord * .78, .25, .047], flash ? 'hot' : 'energy', a + PI / 2);
  }
}

export function fold(p) {
  arch(p, 0, .421, 'body');
  if (p.slots[0]) arch(p, -.275, .373, 'silver');
  const centre = [0, 0, .612];
  // Leave a clear opening. The crossing itself launches from the middle.
  const span = .123 + .064 * p.kick;
  p.box(centre, [span, span, span], p.slots[1] ? 'amber' : 'energy', p.phase, p.phase);
  if (p.slots[2]) p.rod([-.26, 0, .18], [.26, 0, .18], .038, 'amber');
  return centre;
}

export function wager(p) {
  const { rod, mark, phase, kick, slots } = p;
  const glass = lathe(p, 0, 0);
  glass(0, .135, .408, 'body');
  glass(.134, .178, .357, 'copper');
  glass(1.09, 1.18, .398, 'body', .44);
  glass(1.18, 1.244, .44, 'trim', .36);
  // Two open cones with a visible line of falling sand. The brass
  // uprights turn about the vertical axis while the sand stays centred.
  const amount = .5 + .42 * cos(phase) - .055 * kick;
  const upper = .67 + .39 * (1 - amount);
  glass(upper, 1.1, .044 + .251 * (1 - amount), 'energy', .31);
  glass(.17, .21 + .36 * amount, .312, 'amber', .04);
  glass(.581, .682, .089, 'copper');
  rod([0, 0, .22], [0, 0, upper], .028, kick ? 'hot' : 'amber');
  for (const side of sides) {
    const a = .21 * sin(phase);
    const x = .364 * side * cos(a);
    const y = .364 * side * sin(a);
    rod([x, y, .119], [x, y, 1.13], .054, 'body');
    if (p.detail) {
      for (const z of [.203, 1.02]) rod([x, y, z], [x, y, z + .063], .079, 'copper');
      rod([side * .30, 0, 1.07], [0, 0, .636], .022, 'ceramic');
      rod([side * .30, 0, .17], [0, 0, .636], .022, 'ceramic');
    }
  }
  glass(1.242, 1.284, .227, slots[1] ? 'hot' : 'body');
  if (p.close) mark([0, 0, 1.291], '+', 'amber');
  return [0, 0, 1.284];
}
