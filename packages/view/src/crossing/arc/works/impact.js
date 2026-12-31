import { cast } from '../characters/cast';

const { cos, sin, min, max, PI } = Math;
const hot = 0xfff7d5, iron = 0x213244, brass = 0xffac42;
const ice = 0xadffff, cobalt = 0x187fb5;

// Keep the information when flight and recoil are disabled. These marks
// stay fixed at the recorded contact, including when a Pump moves a body.
export function stillImpact(fx, event, elapsed) {
  if (elapsed < 0 || elapsed >= 0.22) return;
  const span = fx.d / 2;
  for (const { to: [x, y, z], hit } of event.hits) {
    const p = [x, y, z + 0.14];
    if (hit === 'break') {
      fx.mark([x - 0.08, y, p[2]], '<', ice, cobalt, span);
      fx.mark([x + 0.08, y, p[2]], '>', ice, cobalt, span);
    } else if (hit === 'shield') fx.mark(p, '◇', ice, cobalt, span);
    else if (hit === 'kill') fx.mark(p, '╳', brass, iron, fx.d);
    else fx.mark(p, '*', hot, iron, span);
  }
}

// The Guard sheds its crown in two pieces. A shield that absorbs the
// shot keeps its silhouette, with only a glint above the cage.
function shield(fx, [x, y, z], age, broken) {
  if (age < 0) return;
  if (!broken) {
    if (age < 0.105) fx.mark([x, y, z + 0.22], '◇', ice, cobalt, fx.d / 2);
    return;
  }
  const t = age / 0.26;
  if (t >= 1) return;
  const lift = 0.095 + 0.21 * sin(PI * t);
  const reach = 0.115 + 0.254 * t * (2 - t);
  for (const s of [-1, 1]) {
    const edge = [x + s * reach, y, z + lift];
    if (t < 0.67) {
      const wing = 0.095 * (1 - t);
      for (const k of [-1, 1])
        fx.line(edge, [edge[0] - s * wing, y, edge[2] + k * wing], ice, t < 0.34 ? cobalt : undefined);
    }
    fx.mark(edge, t > 0.67 ? '·' : s < 0 ? '<' : '>', t > 0.67 ? cobalt : ice, undefined, fx.d / 2);
    fx.point([x + s * reach * 0.57, y + t * s * 0.13, z + lift + 0.14 * t], t < 0.7 ? '◇' : '·', ice);
  }
}

// A direct hit already removed the machine. Hold its buckled plating
// for the brief visual flight to contact, then split it into tumbling
// pieces. Everything stays behind living bodies, including new Scouts.
function wreck(fx, { to: [x, y, z], victim }, age, seed) {
  const t = max(0, age / 0.32);
  if (t >= 1) return;
  const [rim, paint, shade] = cast[victim] ?? [hot, brass, 0x8b4530];
  const heavy = victim === 'heavy' || victim === 'carrier';
  const r = heavy ? 0.15 : 0.103;
  const spread = 1 - (1 - t) ** 2;
  const angle = 0.46 * fx.random(seed);
  const count = heavy ? 6 : 4;
  for (let k = 0; k < count; k++) {
    const a = 2 * PI * k / count + angle;
    const u = min(1, t * (1 + 0.37 * fx.random(seed + 2 * k)));
    const out = r * (0.68 + spread * (1.47 + fx.random(seed + k + 1)));
    const lift = 4 * u * (1 - u) * (0.12 + fx.random(seed + k + 9) * 0.26);
    const tip = [x + out * cos(a), y + out * sin(a), z * (1 - u) + lift + 0.027];
    if (u < 0.72) {
      const roll = a + u * (k % 2 ? 6 : -6);
      const w = r * (0.83 - u * 0.79);
      const tail = [tip[0] - w * cos(roll), tip[1] - w * sin(roll), tip[2] - 0.035];
      fx.line(tail, tip, u < 0.26 ? rim : paint, u < 0.28 ? shade : iron);
      fx.point(tip, u < 0.25 ? '=' : k % 2 ? '/' : '\\', rim, shade);
    } else if (u < 1) fx.point(tip, ',', shade);
    fx.under([tip[0], tip[1], 0.02], u > 0.7 ? '·' : '_', iron);
  }
  if (age < 0) fx.point([x, y, z], '#', rim, iron, fx.d / 2);
  else if (t < 0.4) fx.point([x, y, z + 0.08 * t], '╳', hot, 0xd64d22, fx.d);
  else fx.under([x, y, 0.02], t < 0.7 ? 'x' : '·', t < 0.7 ? brass : iron);
}

export function impact(fx, hit, age, seed) {
  if (hit.hit === 'kill') wreck(fx, hit, age, seed);
  if (hit.hit === 'shield' || hit.hit === 'break') shield(fx, hit.to, age, hit.hit === 'break');
}
