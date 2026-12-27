import { mix, strokes } from '../../../packages/view/src/crossing/glyphs';

// Each flake has its own tilt and split between sun and shadow. Add a
// fractured lip and an exposed seam across the larger faces up close.
function scree(put, roll, p, style, d) {
  const chalk = { meadow: 0xd8ce9d, terrace: 0xc2cfbf, ruins: 0xddc593 }[style];
  const top = mix(0x818779, chalk, p.light * 0.35 + roll() * 0.5);
  const sun = mix(top, 0xffefc6, 0.72),
    side = 0x42464a,
    shade = 0x2f3036;

  function flake(x, y, size, slope) {
    const start = Math.floor(size * roll());
    const facet = 0.25 + 0.5 * roll();
    for (let k = 0; k < size; k++) {
      const bevel = roll();
      for (let r = 0; r < d; r++) {
        const t = (k - start) * d + r;
        const v = Math.max(-d, Math.min(d, slope * t + y * d));
        const u = x * d + t,
          j = Math.round(v);
        const lit = k < size * facet;
        const face = mix(side, top, lit ? 0.46 : 0.13);
        const seam = slope < 0 ? '/' : '\\';
        put(u, j, k === 0 || bevel < 0.72 ? seam : ',', lit ? top : shade, face);
        put(u, j - 1, strokes[Math.round(3 + (v - j) * 2)], lit ? sun : top);
        if (d === 2 && lit && t) put(u, j - 1, r ? '_' : seam, sun, top);
        if (bevel < 0.8 && j < d) put(u, j + 1, strokes[0], shade);
      }
    }
    const foot = Math.min(1, Math.max(-1, y - Math.round(start * slope)));
    put((x - start) * d - 1, foot * d, '/', top);
  }

  const sideChip = roll() < 0.5 ? -1 : 1;
  const count = 1 + Math.floor(4 * roll());
  for (let k = 0; k < count; k++) {
    const x = (k % 2 ? -sideChip : sideChip) * (2 + Math.round(roll()));
    const y = Math.round((roll() - 0.5) * 2.6);
    if (!k || (k === 1 && roll() < 0.53)) flake(x, y, roll() < 0.34 ? 2 : 1, roll() * 1.6 - 0.8);
    else put(x * d, y * d, roll() < 0.5 ? 'o' : ',', roll() < 0.5 ? sun : shade);
  }
  flake(0, 0, 2 + Math.floor(roll() * 2), roll() * 1.6 - 0.8);
}

// Low canes can trail along the soil or rise into a flowering spray.
function briar(put, roll, p, style, d) {
  const root = 0x211931,
    wood = 0x392538,
    bark = 0xb37668;
  const bloom = { meadow: 0xffaeaf, terrace: 0xe0b8f3, ruins: 0xffc196 }[style];
  const bud = mix(0x9d4787, bloom, p.light * 0.4 + 0.35 * roll());
  const height = roll();
  for (const sign of [-1, 1]) {
    const n = 2 + Math.floor((sign > 0 ? 2 : 3) * roll());
    let y = 0;
    for (let k = 1; k <= n; k++) {
      const x = sign * k * d;
      const up = y > -2 && roll() < 0.17 + height * 0.47;
      const bend = up ? -1 : y < 1 && roll() < 0.25 ? 1 : 0;
      const stem = bend === 0 ? '~' : bend * sign > 0 ? '\\' : '/';
      if (d === 2) put(x - sign, 2 * y + bend, stem, bark, wood);
      y += bend;
      put(x, y * d, k === n ? 'x' : stem, k === n ? bloom : bark, k === n ? undefined : wood);
      if (k === n) continue;
      if (y > -2 && roll() < 0.7)
        put(x, y * d - 1, roll() < 0.5 ? 'o' : 'v', bud, roll() < 0.4 ? wood : undefined);
      if (y < 1 && roll() < 0.4) put(x, y * d + 1, ',', wood);
    }
  }
  const h = d + Math.round(height * d);
  for (let j = 1; j <= h; j++) {
    put(0, -j, j === h ? 'x' : 'v', j === h ? bloom : bud, j === h ? undefined : wood);
    if (d === 2) put(j % 2 ? -1 : 1, -j, roll() < 0.5 ? 'o' : '/', bud, wood);
  }
  put(0, 0, 'x', bark, root);
  put(0, 1, strokes[0], root);
}

// Walk the seam from corner to corner. Hairlines fork away from the
// widest opening. Double each leg at close range to keep the same bends.
function cracks(put, roll, p, style, d) {
  const clay = { meadow: 0xd6814b, terrace: 0xc67755, ruins: 0xdd8b57 }[style];
  const glint = mix(clay, 0xffd697, 0.32 + 0.4 * p.light),
    lip = 0x733931,
    cut = 0x321924;
  const down = roll() < 0.5;
  for (let j = 0; j < d; j++) put(down ? j : d - 1 - j, j, down ? '\\' : '/', cut, lip);
  if (d === 2) put(down ? 1 : 0, 0, strokes[4], glint);
  for (const sign of [-1, 1]) {
    let row = down === sign > 0 ? 1 : 0;
    const n = 2 + Math.floor((sign > 0 ? 2 : 3) * roll());
    const branch = roll() < 0.63 ? Math.ceil(n * 0.58) : -1;
    for (let k = 1; k <= n; k++) {
      const next = Math.min(2, Math.max(-1, row + Math.round(roll() * 2 - 1)));
      const straight = row === next;
      const stroke = straight ? strokes[row > 0 ? 4 : 0] : (next - row) * sign > 0 ? '\\' : '/';
      const wide = k < n && roll() < 0.24;
      const bright = straight && roll() < 0.54 && row >= 0 && row < 2;
      const up = row < next || (straight && row <= 0);
      for (let r = 0; r < d; r++) {
        const x = sign > 0 ? d * k + r : -d * k + d - 1 - r;
        const j = row * d + (straight ? (row > 0 ? -1 : 0) : up ? r : -1 - r);
        put(x, j, stroke, k === n ? lip : cut, wide && !r ? lip : undefined);
        if (bright) put(x, j + (row > 0 ? 1 : -1), strokes[row > 0 ? 0 : 4], glint);
        if (k === branch && row >= 0 && row < 2) {
          put(x, d * row + (up ? -1 - r : r), up === sign > 0 ? '/' : '\\', lip);
        }
      }
      row = next;
    }
  }
}

const marks = { scree, briar, cracks };

export function rough(land, p, style, kind) {
  const { world: w, density } = land;
  const [i, j] = w.screen([p.x, p.y, p.z]).map(Math.floor);
  function put(x, y, ch, fg, bg) {
    if (x < -4 * density || x >= 4 * density) return;
    if (w.ground[(j + y) * w.cols + i + x] === p.id) w.put(i + x, j + y, ch, fg, bg);
  }
  // Sample the site's existing phase independently of neighbours and zoom.
  let phase = p.salt * 91;
  const roll = () => Math.abs(Math.sin(phase++ * 17.3) * 497.1) % 1;
  marks[kind](put, roll, p, style, density);
}
