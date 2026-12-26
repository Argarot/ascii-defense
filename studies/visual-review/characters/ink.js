import { cast, drawUnit } from './cast';
import { closePose } from './detail';

export const inkMode = (mode) => ['ink', 'compact', 'tiny'].includes(mode);

// The full-size control uses the previous drawing, down to the same
// characters, shading, position and state. Only keep its foreground.
export function drawInk(body, mode, put, detail = false) {
  if (mode === 'ink') {
    drawUnit(body, (x, y, ch, fg) => put(x, y, ch, fg));
    return;
  }
  // Tiny grows into the compact poses. Compact has room for a second set.
  const smallClose = detail && mode === 'tiny';
  const tiny = mode === 'tiny' && !detail;
  const { kind, id, distance } = body;
  const [light, ink] = cast[kind];
  const step = (Math.floor(distance * 3) + id) % 2;
  function row(y, text, colour = ink) {
    for (let n = 0; n < text.length; n++) {
      if (text[n] !== ' ') put(n - Math.floor(text.length / 2), y, text[n], colour);
    }
  }
  if (detail && mode === 'compact') closePose(body, row, put);
  else
    switch (kind) {
      case 'scout':
        row(0, tiny ? '<o>' : step ? '/o\\' : '\\o/');
        if (!tiny) row(-1, '^', light);
        break;
      case 'guard': {
        // The centre survives the break. Only the outer shell falls away.
        const shield = body.shield > 0;
        const charged = body.shield > body.maxShield * 0.4;
        if (shield && !tiny) {
          if (charged && !smallClose) row(-1, ' / \\ ', light);
          row(0, '(   )');
          row(1, ' \\ / ');
        }
        if (shield && tiny) row(0, '( )');
        if (!tiny) row(0, '< >');
        row(0, 'O', shield ? light : ink);
        break;
      }
      case 'heavy':
        // A low pair of horns and a moving pair of feet, no horizontal slab.
        row(-1, tiny ? '\\ /' : '\\_ _/');
        if (!tiny) row(0, '=   =');
        row(0, '(v)', light);
        if (!tiny) row(1, step ? '/   |' : '|   \\');
        break;
      case 'carrier':
        row(-1, 'o o', cast.scout[1]);
        if (tiny) row(0, '\\_/');
        else {
          row(0, '( v )');
          row(1, '\\_/', light);
        }
        break;
      case 'courser': {
        // Project the chevrons in the direction of travel. A hit folds the tail.
        const sign = body.dx < 0 || body.dy > 0 ? -1 : 1;
        if (body.dy) {
          const s = body.dy;
          if (body.sprinting) row(-s, s > 0 ? '\\ /' : '/ \\');
          row(0, s > 0 ? '\\v/' : '/^\\');
          if (!tiny && !smallClose) row(s, s > 0 ? 'v' : '^', light);
        } else {
          const right = sign > 0;
          row(0, right ? '>' : '<');
          if (body.sprinting) {
            put(-sign, 0, right ? '>' : '<', ink);
            put(sign, 0, right ? '>' : '<', light);
          } else if (tiny || smallClose) put(-sign, 0, '-', light);
          if (smallClose && body.sprinting) row(1, right ? '/  ' : '  \\');
          if (!tiny && !smallClose) {
            put(-sign, -1, right ? '\\' : '/', light);
            put(-sign, 1, right ? '/' : '\\', ink);
          }
        }
        break;
      }
      case 'drummer': {
        if (body.pulse) {
          row(-1, '!', light);
          if (!tiny) row(-1, '\\   /');
          row(0, tiny ? '(*)' : '( * )');
        } else {
          const up = body.windup > 0.5;
          if (tiny) {
            row(-1, up ? '! !' : 'o o');
            row(0, '(=)');
          } else {
            if (up) {
              row(-2, 'o   o', light);
              row(-1, '|   |');
            } else {
              row(-1, 'o   o');
              row(0, '-   -', light);
            }
            row(0, '(=)');
          }
        }
        break;
      }
    }
  // Status is an extra character below the body like the larger study.
  const foot = detail && mode === 'compact' ? 4 : tiny ? 1 : 2;
  if (body.chilled) put(0, foot, '*', 0xc2f5ff);
  else if (body.boosted) put(0, foot, '^', 0xff8fd1);
}
