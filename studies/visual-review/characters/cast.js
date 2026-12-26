import { mix } from '../../../packages/view/src/crossing/glyphs';

// Upper rim, body colour and shaded face. The same palette drives the
// colour control and the new silhouettes. Keep the terrain's light direction.
export const cast = {
  scout: [0xfff2aa, 0xffda1e, 0xad6002, 'Fast in packs'],
  guard: [0xb6faff, 0x24dcff, 0x1664b6, 'Shield recharges'],
  heavy: [0xffbb78, 0xff5835, 0xab2032, 'Heavy armour'],
  carrier: [0xefcdff, 0xc581ff, 0x7536c5, 'Releases Scouts'],
  courser: [0xbaffae, 0x45ff91, 0x06936d, 'Sprints until hit'],
  drummer: [0xffc0dc, 0xff478f, 0xb31666, 'Speeds up allies'],
};
const dark = 0x0b1326;
export const hex = (n) => '#' + n.toString(16).padStart(6, '0');

export function tint(kind, colour) {
  const [top, body, face] = cast[kind];
  const r = colour >> 16,
    g = (colour >> 8) & 255,
    b = colour & 255;
  const light = 0.4 * Math.max(r, g, b) + 0.24 * r + 0.24 * g + 0.12 * b;
  if (light < 75) return mix(dark, face, 0.14);
  if (light < 140) return mix(dark, face, (light - 65) / 75);
  if (light < 210) return mix(face, body, (light - 140) / 70);
  return mix(body, top, Math.min(r, g, b) / 255);
}

// The patterns are written in the island's existing 4 × 5 face.
// Local coordinates below are integer offsets on the global sheet.
export function drawUnit(body, put) {
  const { kind, distance, id } = body;
  const phase = Math.floor(distance * 3 + id) % 4;
  const sway = phase < 2 ? -1 : 1;
  const [top, main, low] = cast[kind];
  const paper = mix(dark, low, 0.18);
  const glyph = (x, y, ch, ink = main, bg = paper) => put(x, y, ch, ink, bg);
  const row = (x, y, text, ink, bg) => {
    for (const [i, c] of [...text].entries()) if (c !== ' ') glyph(x + i, y, c, ink, bg);
  };
  // The same gold fleck appears inside a Carrier before the split.
  const seed = (x, y) => {
    glyph(x - 1, y, '<', cast.scout[1], 0x462418);
    glyph(x, y, 'o', cast.scout[0], cast.scout[2]);
    glyph(x + 1, y, '>', cast.scout[1], 0x462418);
  };
  switch (kind) {
    case 'scout':
      glyph(0, -1, '^', top);
      seed(0, 0);
      row(-1, 1, sway === 1 ? '/ \\' : '\\ /', main);
      break;
    case 'guard':
      // Shell segments disappear as the charge drops. The inner body stays.
      if (body.shield > 0) {
        const full = body.shield / body.maxShield > 0.4;
        if (full) row(-1, -2, '___', top);
        row(-2, -1, '/   \\', main);
        row(-2, 0, '(   )', main);
        row(-2, 1, '\\   /', main);
        if (full) row(-1, 1, '___', main);
      }
      row(-1, 0, '<O>', top, low);
      if (!body.shield) row(-1, -1, '___', main);
      glyph(0, 1, 'v', main, paper);
      break;
    case 'heavy':
      // Broad plough, glint along the top lip and two moving treads.
      row(-2, -2, ' ___ ', top);
      row(-3, -1, '/=====\\', main);
      row(-3, 0, '[\\_ _/]', top, paper);
      glyph(0, 0, 'v', top, low);
      row(-2, 1, '\\===/', main, low);
      for (const s of [-1, 1]) glyph(s * 3, 1, s === sway ? '=' : '-', main, paper);
      break;
    case 'carrier':
      // Twins sit proud of an open violet cradle, always left and right.
      seed(-2, -1);
      seed(2, -1);
      row(-3, 0, '\\__v__/', top);
      row(-2, 1, '\\===/', top, low);
      row(-2, 2, sway === 1 ? '/   \\' : '\\   /', main);
      break;
    case 'courser': {
      // Two swept vanes point down the actual road. Fold the rear pair on a hit.
      const sprint = body.sprinting;
      const sign = body.dx < 0 || body.dy > 0 ? -1 : 1;
      if (body.dy) {
        const s = body.dy;
        for (const side of [-1, 1]) {
          if (sprint) glyph(3 * side, -s, side * s > 0 ? '/' : '\\', main);
          glyph(side * 2, 0, side * s > 0 ? '/' : '\\', main);
          glyph(side, s, side * s > 0 ? '/' : '\\', top);
        }
        glyph(0, s, s > 0 ? 'v' : '^', top, low);
        row(-1, 0, s > 0 ? '\\v/' : '/^\\', top, low);
      } else {
        for (const s of [-1, 1]) {
          row(-1, s, '==', main, paper);
          glyph(sign, s, s * sign > 0 ? '/' : '\\', top);
          if (sprint) glyph(-2 * sign, s, s * sign > 0 ? '/' : '\\', main);
        }
        glyph(2 * sign, 0, sign > 0 ? '>' : '<', top, low);
        row(-1, 0, sign > 0 ? '>>>' : '<<<', top, low);
      }
      break;
    }
    case 'drummer': {
      // Two moving mallets over a stack of resonating rings.
      const raised = body.windup > 0.5;
      if (body.pulse) {
        row(-3, -1, '( o o )', top);
        row(-3, 0, '(     )', main);
      } else {
        for (const s of [-1, 1]) {
          glyph((raised ? 2 : 3) * s, raised ? -3 : -1, 'O', top, low);
          glyph(raised ? s : s * 2, raised ? -2 : -1, raised ? (s < 0 ? '\\' : '/') : '-', main);
        }
      }
      glyph(0, -1, body.pulse ? '!' : 'o', top);
      row(-2, 0, '(===)', top, low);
      row(-1, 1, '\\_/', main);
      break;
    }
  }
  if (body.chilled) glyph(0, 2, '*', 0xc2f5ff, 0x0d3982);
  else if (body.boosted) glyph(0, 2, '^', 0xff8fd1, dark);
}
export function example(kind, bodies) {
  const id = { guard: 29, drummer: 31 }[kind];
  return bodies.find((b) => b.kind === kind && b.id === id) ?? bodies.find((b) => b.kind === kind);
}
