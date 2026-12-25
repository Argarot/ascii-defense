/** Each cell in a HUD stamp is a pixel. Keep the foreground indices
 * common to the active and inactive palettes. */
const art = {
  keep: [
    '     hh     ',
    '     hhvv   ',
    '     h      ',
    ' hb  h   hb ',
    ' hb hb b hb ',
    ' hb hbbb hb ',
    ' hbbbbbbbbv ',
    '  hvbvvvbv  ',
    '  hbbhhbbv  ',
    '  hbv  vbv  ',
    '  hbv  vbv  ',
    ' hbbv  vbbv ',
  ],
  heart: [
    ' hhh  hhh ',
    'hwwbbhbbbb',
    'hwbbbbbbbb',
    'hbbbbbbbbv',
    'hbbbbbbbvv',
    ' bbbbbbvv ',
    '  bbbbvv  ',
    '   bbvv   ',
    '    bv    ',
  ],
  scrap: [
    '     hhhhh ',
    '    hbbbwbv',
    '    bvvvvvb',
    '  hhhhhbbbv',
    ' hbbbhbbvvb',
    ' bvvvvvbbbv',
    ' hbbbbbvvvb',
    ' bvvvvvbbbv',
    ' hbbbbbv   ',
    '  vvvvv    ',
  ],
  wave: [
    '         hh  ',
    '   h    hbbh ',
    '  hbh  hb  bh',
    ' hbbbhdv    b',
    'hb  bbv      ',
    'b     vvvvv  ',
    '  hh    hh   ',
    ' hbbhhhhbbhh ',
    ' bvvbbbbvvbb ',
  ],
  gun: [
    '        hhhhh   ',
    '       hbbbdb   ',
    '       hbbbbv   ',
    '    hhhbbhhbv   ',
    ' hhhhhhhhhbbv   ',
    'hhbbbdbbbvvvb   ',
    'vbvvvdbvvhbbv   ',
    ' vvvvdbbhbbvv   ',
    '     vvbdddb    ',
    '      hvvvvb    ',
    '    hhbbbbhbb   ',
    '   hbvvvvbbvvb  ',
    '  vbbxdddbbxxvb ',
    '  vvvvvvvvvvvvv ',
  ],
  base: [
    '       h        ',
    '      hbh       ',
    '    hhbbbhh     ',
    '  hhbbbhbbbhh   ',
    'hhbbbhhvhbbbvhh ',
    'hbbhhvvvbbhvbbbv',
    'vbhvbbbvvbbbbvbv',
    'vvbhhbbbbbbhvbvv',
    'bdvvbhhbbhhbvvdb',
    'vbbvvvbhhbvvvbbv',
    ' vvbbvvvvvvbbvv ',
    '   vvbbbbbbvv   ',
    '     vvbbvv     ',
    '       vv       ',
  ],
  haste: [
    '       hh     ',
    '      hwb     ',
    '     hwbb     ',
    '    hwbbv     ',
    '   hwbbv      ',
    '  hwbbhhhhhh  ',
    ' hwbbbbbbbbv  ',
    ' vvvvvvbbbv   ',
    '     vhbbv    ',
    '     hbbv     ',
    '    hbbv      ',
    '    hbv       ',
    '   hv         ',
  ],
  power: [
    '      h      ',
    '     hbh     ',
    '     hwbh    ',
    '    hwbbv    ',
    '  h hbbbvh   ',
    '  bhbbbvbvh  ',
    ' hbbbbhbbbh  ',
    ' hbbbhwhbbbh ',
    ' hbbhwwhbbvh ',
    ' vbhwwwwhbv  ',
    '  vbhwwhbv   ',
    '   vbhhbv    ',
    '    vvvv     ',
  ],
  range: [
    '      wh      ',
    '    h hb h    ',
    '   h  hv  h   ',
    '  h  hvvh  h  ',
    ' h  hv  vh  h ',
    ' h hb hw bh h ',
    'wwbv bwwb vhww',
    ' hvhb bw bvhv ',
    '  v vh  hv v  ',
    '   v bhhb v   ',
    '    v bb v    ',
    '      bv      ',
    '      v       ',
  ],
  foe: [
    ' hb      hb ',
    '  bv    bv  ',
    '  hhhhhhhh  ',
    ' hbbbbbbbbh ',
    'vbddwbbddwbv',
    'vbdddbbdddbv',
    ' vbvbbbbvbv ',
    ' hbbvvvvbbh ',
    ' h v    v h ',
    ' b        b ',
  ],
  play: ['h      ', 'hhh    ', 'hhhhh  ', 'hhhhhhh', 'hhhhh  ', 'hhh    ', 'h      '],
  pause: ['hh  hh', 'hh  hh', 'hh  hh', 'hh  hh', 'hh  hh', 'hh  hh', 'hh  hh'],
  menu: [
    'hhhhhhhhh',
    'hhhhhhhhh',
    '         ',
    'hhhhhhhhh',
    'hhhhhhhhh',
    '         ',
    'hhhhhhhhh',
    'hhhhhhhhh',
  ],
  fit: [
    'hhhh  hhhh',
    'h        h',
    'h        h',
    'h   hh   h',
    '   hhhh   ',
    '   hhhh   ',
    'h   hh   h',
    'h        h',
    'h        h',
    'hhhh  hhhh',
  ],
  scaleUp: ['   h   ', '   h   ', '   h   ', 'hhhhhhh', '   h   ', '   h   ', '   h   '],
  scaleDown: ['       ', '       ', '       ', 'hhhhhhh', '       ', '       ', '       '],
  close: ['h     h', ' h   h ', '  h h  ', '   h   ', '  h h  ', ' h   h ', 'h     h'],
  flag: [
    'hh        ',
    'hhhhhhh   ',
    'hbbbbbbhh ',
    'hbbbbbbbhh',
    'hvvvvvvvv ',
    'h     vv  ',
    'h         ',
    'h         ',
    'h         ',
    'h         ',
  ],
};
type Stamp = keyof typeof art;
export function icon(name: Stamp, size = 24) {
  const rows = art[name];
  const w = Math.max(...rows.map((row) => row.length));
  const colors: Record<string, string> = {
    w: '#fffde5',
    h: 'var(--light,currentColor)',
    b: 'currentColor',
    v: 'var(--shade,currentColor)',
    d: '#16243b',
    x: '#ffcb66',
  };
  const paths: Record<string, string> = {};
  rows.forEach((row, y) =>
    [...row].forEach((key, x) => {
      if (key !== ' ') paths[key] = (paths[key] ?? '') + 'M' + x + ' ' + y + 'h1v1h-1z';
    }),
  );
  return (
    '<svg class="stamp ' +
    name +
    '" width="' +
    size +
    '" height="' +
    size +
    '" aria-hidden="true" viewBox="0 0 ' +
    w +
    ' ' +
    rows.length +
    '" shape-rendering="crispEdges">' +
    Object.entries(paths)
      .map(([k, path]) => '<path fill="' + colors[k] + '" d="' + path + '"/>')
      .join('') +
    '</svg>'
  );
}
const letters: Record<string, number[]> = {
  A: [14, 27, 27, 31, 27, 27, 27],
  S: [15, 24, 24, 14, 3, 3, 30],
  C: [15, 24, 24, 24, 24, 24, 15],
  I: [15, 6, 6, 6, 6, 6, 15],
  D: [30, 27, 27, 27, 27, 27, 30],
  E: [31, 24, 24, 30, 24, 24, 31],
  F: [31, 24, 24, 30, 24, 24, 24],
  N: [17, 25, 29, 31, 23, 19, 17],
};
export function wordmark() {
  let offset = 0;
  let path = '';
  for (const char of 'ASCII DEFENCE') {
    if (char === ' ') {
      offset += 3;
      continue;
    }
    const width = char === 'I' ? 4 : 5;
    letters[char].forEach((mask, y) => {
      for (let x = 0; x < width; x++)
        if (mask & (1 << (width - 1 - x))) path += 'M' + (x + offset) + ' ' + y + 'h1v1h-1z';
    });
    offset += width + 1;
  }
  return (
    '<svg class="wordmark" role="img" aria-label="ASCII Defence" viewBox="0 0 ' +
    (offset - 1) +
    ' 7"><path fill="currentColor" d="' +
    path +
    '"/></svg>'
  );
}
