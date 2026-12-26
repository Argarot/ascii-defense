import { GW, GH, Sheet } from './glyphs';

// Three columns by three rows of the same glyphs that draw the island.
// Keep the public lettering study and the playable interface in sync.
export const letters: Record<string, string> = {
  A: '\u250f\u2501\u2513\u2523\u2501\u252b\u2503 \u2503',
  B: '\u250f\u2501\u256e\u2523\u2501\u252b\u2517\u2501\u256f',
  C: '\u250f\u2501\u2578\u2503  \u2517\u2501\u2578',
  D: '\u250f\u2501\u256e\u2503 \u2503\u2517\u2501\u256f',
  E: '\u250f\u2501\u2578\u2523\u2501\u2578\u2517\u2501\u2578',
  F: '\u250f\u2501\u2578\u2523\u2501\u2578\u2503  ',
  G: '\u250f\u2501\u2578\u2503\u257a\u2513\u2517\u2501\u251b',
  H: '\u2503 \u2503\u2523\u2501\u252b\u2503 \u2503',
  I: '\u257a\u2533\u2578 \u2503 \u257a\u253b\u2578',
  J: '\u257a\u2501\u2513  \u2503\u2517\u2501\u251b',
  K: '\u2503 \u2503\u2523\u2501\u256f\u2503 \u2513',
  L: '\u2503  \u2503  \u2517\u2501\u2578',
  M: '\u250f\u2533\u2513\u2503\u2579\u2503\u2503 \u2503',
  N: '\u250f\u2513\u2503\u2503\u2503\u2503\u2503\u2517\u251b',
  O: '\u250f\u2501\u2513\u2503 \u2503\u2517\u2501\u251b',
  P: '\u250f\u2501\u2513\u2523\u2501\u251b\u2503  ',
  Q: '\u250f\u2501\u2513\u2503 \u2503\u2517\u253b\u2513',
  R: '\u250f\u2501\u256e\u2523\u2533\u256f\u2503\u2517\u2578',
  S: '\u250f\u2501\u2578\u2517\u2501\u2513\u257a\u2501\u251b',
  T: '\u257a\u2533\u2578 \u2503  \u2503 ',
  U: '\u2503 \u2503\u2503 \u2503\u2517\u2501\u251b',
  V: '\u2503 \u2503\u2503 \u2503\u2570\u2533\u256f',
  W: '\u2503 \u2503\u2503\u257b\u2503\u2517\u253b\u251b',
  X: '\u2572 \u2571 \u2573 \u2571 \u2572',
  Y: '\u2503 \u2503\u2517\u2533\u251b \u2503 ',
  Z: '\u257a\u2501\u2513\u250f\u2501\u251b\u2517\u2501\u2578',
  0: '\u250f\u2501\u2513\u2503\u00b7\u2503\u2517\u2501\u251b',
  1: '\u257a\u2513  \u2503 \u257a\u253b\u2578',
  2: '\u257a\u2501\u2513\u250f\u2501\u251b\u2517\u2501\u2578',
  3: '\u257a\u2501\u2513 \u257a\u252b\u257a\u2501\u251b',
  4: '\u2503 \u2503\u2517\u2501\u252b  \u2503',
  5: '\u250f\u2501\u2578\u2517\u2501\u2513\u257a\u2501\u251b',
  6: '\u250f\u2501\u2578\u2523\u2501\u2513\u2517\u2501\u251b',
  7: '\u257a\u2501\u2513  \u2503  \u2503',
  8: '\u250f\u2501\u2513\u2523\u2501\u252b\u2517\u2501\u251b',
  9: '\u250f\u2501\u2513\u2517\u2501\u252b\u257a\u2501\u251b',
  '/': '  \u2571 \u2571 \u2571  ',
  '.': '       \u2022 ',
  '+': ' \u257b \u257a\u254b\u2578 \u2579 ',
  '-': '   \u257a\u2501\u2578   ',
  ':': ' \u2022     \u2022 ',
  '%': '\u2022 \u2571 \u2571 \u2571 \u2022',
  '>': '\u2572   \u25b6 \u2571  ',
  '<': '  \u2571 \u25c0   \u2572',
  '*': '   \u257a\u254b\u2578   ',
  '!': ' \u2503  \u2579  \u2022 ',
  ' ': '         ',
  x: '\u2572 \u2571 \u2573 \u2571 \u2572',
  '=': '\u257a\u2501\u2578   \u257a\u2501\u2578',
};

export function headingRows(title: string) {
  const lines = ['', '', ''];
  for (const key of title.toUpperCase()) {
    const parts = letters[key];
    if (!parts) throw Error('No display lettering for ' + key);
    for (let y = 0; y < 3; y++) lines[y] += parts.slice(y * 3, y * 3 + 3);
  }
  return lines;
}

/** Rasterise static UI art once at native size. Black paper keys out to
 * transparent, leaving the control's background free to change on focus. */
export function glyphImage(lines: string[], colour: number, accent?: number) {
  const cols = Math.max(...lines.map((row) => row.length));
  const sheet = new Sheet(cols, lines.length);
  lines.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const char = row[x];
      const highlight = accent && '\u2501\u2500\u25c7\u2727*'.includes(char);
      sheet.put(x, y, char, highlight ? accent : colour);
    }
  });
  return sheetImage(sheet);
}

export function sheetImage(sheet: Sheet) {
  const canvas = document.createElement('canvas');
  canvas.width = sheet.cols * GW;
  canvas.height = sheet.rows * GH;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(canvas.width, canvas.height);
  const pixels = new Uint32Array(image.data.buffer);
  sheet.raster(pixels);
  for (let i = 0; i < pixels.length; i++)
    if (image.data[i * 4] === 0 && image.data[i * 4 + 1] === 0 && image.data[i * 4 + 2] === 0) pixels[i] = 0;
  ctx.putImageData(image, 0, 0);
  return { url: canvas.toDataURL(), width: canvas.width, height: canvas.height };
}
