// Each frame is a few lines of printable type. Use ; for the backslash in sketches.
// Rows are centred over the same footfall. Each gait is tied to distance.
export const cast = {
  scout: ['#ffdf38', 'Fast in packs'],
  guard: ['#29deff', 'Shield recharges'],
  heavy: ['#ff6743', 'Heavy armour'],
  carrier: ['#cb8aff', 'Releases Scouts'],
  courser: ['#65ffa2', 'Sprints until hit'],
  drummer: ['#ff62b2', 'Speeds up allies'],
};

const drawings = {
  scout(b, p) {
    // A hood, a long trailing scarf and a forward lunge.
    return [
      ['  /; ', ' ( o>', '~-/| ', ' _/ >'],
      ['  /; ', ' ( o>', '~~/; ', '  > ;'],
      ['     ', '  /; ', ' ( o>', '~< / ', '  // '],
      ['  /; ', ' ( o>', '-~/| ', ' / > '],
    ][p];
  },
  guard(b, p) {
    const feet = [' / | ', ' | | ', ' | ; ', ' | | '][p];
    if (!b.shield) return ['  ^  ', ' (O) ', '-/|;-', '  |  ', p === 0 ? '_/ ;_' : feet];
    // A tall pointed shield with a central boss. The rim cracks before breaking.
    return [
      '  _^_  ',
      ' /___; ',
      b.shield / b.maxShield < 0.4 ? ' /   | ' : ' |   | ',
      ' | O | ',
      '  ;v/  ',
      feet,
    ];
  },
  heavy(b, p) {
    // An ox with a low visor. One fist stays planted while the other lifts.
    const step = [
      ['[ ]/ ;| |', '  /  ;[_]'],
      ['[_]/ ;[_]', '  /  ;   '],
      ['| |/ ;[ ]', '[_]/  ;  '],
      ['[_]/ ;[_]', '   /  ;  '],
    ][p];
    return [' ;     / ', '  ;_O_/  ', ' /| V |; ', '/_|___|_;', ...step];
  },
  carrier(b, p) {
    // The heads in a swaying basket belong to the Scouts it will release.
    return [
      p === 1 ? '  ^   ^  ' : p === 3 ? ' ^   ^   ' : ' ^  ^    ',
      p === 1 ? ' (o) (o) ' : p === 3 ? '(o) (o)  ' : '(o)(o)   ',
      ';_____/^ ',
      ' ;___/(o>',
      '  / | /  ',
      ['_/  | ;  ', ' ;  / |  ', ' | ;  /_ ', ' /  | ;  '][p],
    ];
  },
  courser(b, p) {
    // The sprint stretches the hound from its nose to its trailing paw.
    if (!b.sprinting) return ['    ^^  ', ';__/o_) ', ' |__|   ', ' /  ;   '];
    return [
      ['     ^^  ', ';___/o_) ', ' /___/   ', '/    ;_  '],
      ['      ^^ ', ' ;___/o_)', '  /__/   ', '  > /    '],
      ['     ^^  ', ';___/o_) ', ' |__|    ', '_|  |_   '],
      ['     ^^  ', ';___/o_) ', ' /___/   ', '/    >   '],
    ][p];
  },
  drummer(b, p) {
    let arms = ['       ', '  (o)  ', 'o-/|;-o'];
    if (b.windup > 0)
      arms = b.windup > 0.52 ? ['O     O', ' ;(o)/ ', '  ;|/  '] : [' o   o ', ' |(o)| ', '  ;|/  '];
    if (b.pulse) arms = ['   !   ', '  (o)  ', ' ;o o/ '];
    return [
      ...arms,
      b.pulse ? '((===))' : ' (===) ',
      '  ;_/  ',
      [' /  |  ', '  | |  ', '  |  ; ', '  | |  '][p],
    ];
  },
};
const mirror = { '/': '\\', '\\': '/', '(': ')', ')': '(', ']': '[', '[': ']', '<': '>', '>': '<' };
export function pose(body) {
  const phase = Math.floor(body.distance * 3 + body.id) % 4;
  const backward = body.dx < 0 || body.dy > 0;
  const rows = drawings[body.kind](body, phase);
  return rows.map((row) => {
    const text = row.replaceAll(';', '\\');
    return backward
      ? [...text]
          .reverse()
          .map((ch) => mirror[ch] ?? ch)
          .join('')
      : text;
  });
}
// Track real examples from the staged group. At the key moments the
// shield and drum in the guide belong to the actual fighters on the bend.
export function guidePose(kind, bodies) {
  const id = { guard: 29, drummer: 31 }[kind];
  const b = bodies.find((b) => b.kind === kind && b.id === id) ?? bodies.find((b) => b.kind === kind);
  return b ? pose(b) : [];
}
