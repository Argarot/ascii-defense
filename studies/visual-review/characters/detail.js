import { cast } from './cast';

// Close-up poses use the same camera and anchors. A five-column body
// has ten character positions at twice the detail. Leave room for light.
export function closePose(body, row, put) {
  const { kind, distance, id } = body;
  const [light, ink] = cast[kind],
    step = (Math.floor(distance * 3) + id) % 2;
  switch (kind) {
    case 'scout':
      row(-2, '^', light);
      row(-1, '/ \\');
      row(0, '(<o>)');
      row(1, step ? '/   |' : '|   \\');
      break;
    case 'guard':
      if (body.shield > 0) {
        if (body.shield > body.maxShield * 0.4) row(-2, '/ ^ \\', light);
        row(-1, '//   \\\\');
        row(0, '(<     >)');
        row(1, '\\\\   //');
        row(2, '\\ v /');
      }
      row(0, body.shield ? '<O>' : '<(O)>', body.shield ? light : ink);
      if (!body.shield) row(1, '\\_/');
      break;
    case 'heavy':
      row(-2, '\\       /');
      row(-1, '\\_   _/');
      row(0, '=( v )=');
      row(0, '\\v/', light);
      row(1, '/= \\_/ =\\');
      row(2, step ? '|      / ' : ' \\      |');
      row(3, step ? '/_    _/ ' : ' \\_    _\\');
      break;
    case 'carrier':
      // Echo two small Scouts in the pod.
      row(-2, '^   ^', cast.scout[0]);
      row(-1, '/o\\ /o\\', cast.scout[1]);
      row(0, '( \\ v / )');
      row(1, '\\  v  /');
      row(2, '\\___/', light);
      break;
    case 'courser': {
      // Outer feather folds in once the sprint is over.
      const s = body.dy || body.dx;
      if (body.dy) {
        row(0, s > 0 ? '\\\\v//' : '//^\\\\');
        row(s, s > 0 ? '\\v/' : '/^\\', light);
        if (body.sprinting) {
          row(-s, s > 0 ? '\\   /' : '/   \\');
          row(-2 * s, s > 0 ? '\\ /' : '/ \\', light);
        }
      } else {
        for (const y of [-1, 1]) {
          const ch = s * y > 0 ? '/' : '\\';
          put(-s, y, ch, ink);
          put(s, y, ch, ink);
          if (body.sprinting) put(-2 * s, y * 2, ch, light);
        }
        row(0, s > 0 ? '>>>' : '<<<');
        if (body.sprinting) put(2 * s, 0, s > 0 ? '>' : '<', light);
      }
      break;
    }
    case 'drummer':
      if (body.pulse) {
        row(-2, '!', light);
        row(-1, '\\     /');
        row(0, '( * )', light);
      } else {
        if (body.windup > 0.5) {
          row(-4, 'O       O', light);
          row(-3, '|       |');
          row(-2, '\\     /');
          row(-1, '\\   /', light);
        } else {
          row(-2, 'o       o', light);
          row(-1, '\\     /');
        }
        row(0, '((===))');
      }
      row(1, '\\_/', light);
      break;
  }
}
