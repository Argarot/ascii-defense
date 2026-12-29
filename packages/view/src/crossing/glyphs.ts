/** The small face from the island studies. A mask is five rows of four
 * bits each, leftmost bit first. Object positions never bypass this grid. */
export const GW = 4;
export const GH = 5;

const rows: Record<string, string> = {
  ' ': '00000',
  '/': '12248',
  '\\': '84421',
  '|': '22222',
  '-': '00700',
  '=': '07070',
  '+': '02720',
  '>': '42124',
  '<': '12421',
  _: '00007',
  '[': '64446',
  ']': '31113',
  '(': '24442',
  ')': '21112',
  O: '25552',
  o: '02520',
  X: '55255',
  '*': '52725',
  '^': '25000',
  v: '00052',
  '~': '03500',
  '!': '22202',
  '.': '00002',
  ',': '00024',
  '#': '57575',
  '%': '51245',
  x: '05250',
  // Box drawing and ornaments shared with interface art.
  '\u2500': '00f00',
  '\u2502': '22222',
  '\u250c': '00322',
  '\u2510': '00e22',
  '\u2514': '22300',
  '\u2518': '22e00',
  '\u251c': '22322',
  '\u2524': '22e22',
  '\u252c': '00f22',
  '\u2534': '22f00',
  '\u253c': '22f22',
  '\u2574': '00e00',
  '\u2576': '00300',
  '\u2575': '22200',
  '\u2577': '00222',
  '\u00b7': '00200',
  '\u2022': '06660',
  '\u25c6': '26f62',
  '\u25c7': '26962',
  '\u25b6': '46f64',
  '\u25b7': '46964',
  '\u2572': '84421',
  '\u2571': '12248',
  '\u2573': '95669',
  '\u256d': '03766',
  '\u256e': '0ce66',
  '\u256f': '6ec00',
  '\u2570': '67300',
  '\u2219': '00600',
  '\u2727': '02920',
  '\u2501': '0ff00',
  '\u2503': '66666',
  '\u250f': '07766',
  '\u2513': '0ee66',
  '\u2517': '66770',
  '\u251b': '66ee0',
  '\u2523': '67766',
  '\u252b': '6ee66',
  '\u2533': '0ff66',
  '\u253b': '66ff0',
  '\u254b': '6ff66',
  '\u2578': '0ee00',
  '\u257a': '07700',
  '\u2579': '66600',
  '\u257b': '00666',
  '\u254d': '06600',
  '\u2505': '0dd00',
  '\u254e': '22022',
  '\u25c0': '26f62',
  '\u25b9': '04640',
  '{': '32423',
  '}': '62126',
  A: '25755',
  B: '65656',
  '1': '26227',
  '2': '61647',
  ':': '02020',
};

export const strokes = '\u23ba\u23bb\u2500\u23bc\u23bd';
export const atlas = new Uint32Array(0x2900);
for (const [key, value] of Object.entries(rows)) {
  if (!/^[0-9a-f]{5}$/.test(value)) throw Error('Invalid bitmap ' + key);
  atlas[key.charCodeAt(0)] = parseInt(value, 16);
}
for (let i = 0; i < 5; i++) atlas[strokes.charCodeAt(i)] = 15 << (16 - i * 4);
for (let c = 1; c < 256; c++) {
  for (let i = 0; i < 8; i++) {
    if (c & (1 << i)) atlas[0x2800 + c] |= 1 << ((i === 6 || i < 3 ? 3 : 1) + (i < 6 ? 4 - (i % 3) : 0) * 4);
  }
}

export function mix(a: number, b: number, t: number): number {
  const f = 1 - t;
  return (
    (Math.round((a >> 16) * f + (b >> 16) * t) << 16) |
    (Math.round(((a >> 8) & 255) * f + ((b >> 8) & 255) * t) << 8) |
    Math.round((a & 255) * f + (b & 255) * t)
  );
}

const little = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
function rgba(rgb: number) {
  return little ? 0xff000000 | ((rgb & 255) << 16) | (rgb & 0xff00) | (rgb >>> 16) : (rgb << 8) | 255;
}

/** Three words per glyph. The immutable landscape is copied once each frame.
 * Compare with the previous composed sheet before touching any actual pixels. */
export class Sheet {
  readonly words: Uint32Array;
  readonly ground: Int32Array;
  private previous?: Uint32Array;
  private terrain!: Uint32Array;
  constructor(
    readonly cols: number,
    readonly rows: number,
  ) {
    this.words = new Uint32Array(cols * rows * 3);

    this.ground = new Int32Array(cols * rows).fill(-1);
  }
  cache(terrain: Uint32Array = this.words.slice()) {
    this.terrain = terrain;
  }
  begin(clip?: { x: number; y: number; cols: number; rows: number }) {
    if (!clip) {
      this.words.set(this.terrain);
      return;
    }
    // Offscreen ink is never presented. Restore it from the immutable
    // terrain when a pan or zoom first brings it into the crop.
    for (let j = clip.y; j < clip.y + clip.rows; j++) {
      const start = (j * this.cols + clip.x) * 3;
      this.words.set(this.terrain.subarray(start, start + clip.cols * 3), start);
    }
  }
  put(i: number, j: number, letter: string, fg: number, bg?: number) {
    if (i < 0 || j < 0 || i >= this.cols || j >= this.rows) return;
    const k = (j * this.cols + i) * 3;
    const cp = letter.charCodeAt(0);
    if (!atlas[cp] && cp !== 32) throw Error('Missing battlefield glyph ' + letter);
    this.words[k] = cp;
    this.words[k + 1] = fg;
    if (bg !== undefined) this.words[k + 2] = bg;
  }
  tint(i: number, j: number, hue: number, amount: number) {
    if (i < 0 || j < 0 || i >= this.cols || j >= this.rows) return;
    const k = (j * this.cols + i) * 3 + 2;
    this.words[k] = mix(this.words[k], hue, amount);
  }
  /** Call when a new backing bitmap replaces the old raster. */
  invalidate() {
    this.previous?.fill(0xffffffff);
  }
  /** The only pixel writes in the renderer. Works on a single native
   * resolution image, independent of the display's zoom and scroll. */
  raster(pixels: Uint32Array, bounds?: { x: number; y: number; width: number; height: number }) {
    const w = this.words,
      // A full terrain sheet is only sampled through its crop. Allocate
      // the comparison buffer on the sheets that actually rasterize.
      p = (this.previous ??= new Uint32Array(w.length).fill(0xffffffff)),
      stride = this.cols * GW;
    let left = this.cols, right = -1, top = this.rows, bottom = -1;
    for (let n = 0; n < w.length; n += 3) {
      if (w[n] === p[n] && w[n + 1] === p[n + 1] && w[n + 2] === p[n + 2]) continue;
      const cell = n / 3;
      const mask = atlas[w[n]],
        fg = rgba(w[n + 1]),
        bg = rgba(w[n + 2]);
      const y = Math.floor(cell / this.cols), x = cell % this.cols;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      bottom = y;
      let at = y * stride * GH + x * GW;
      for (let bit = 16; bit >= 0; bit -= 4, at += stride) {
        const row = mask >>> bit;
        pixels[at] = row & 8 ? fg : bg;
        pixels[at + 1] = row & 4 ? fg : bg;
        pixels[at + 2] = row & 2 ? fg : bg;
        pixels[at + 3] = row & 1 ? fg : bg;
      }
    }
    if (bottom === -1) return false;
    // Animated water or a single lit cell can occupy a fraction of a
    // large visible sheet. Upload just the rectangle that changed.
    p.set(w.subarray(top * this.cols * 3, (bottom + 1) * this.cols * 3), top * this.cols * 3);
    if (bounds) {
      bounds.x = left * GW;
      bounds.y = top * GH;
      bounds.width = (right + 1 - left) * GW;
      bounds.height = (bottom + 1 - top) * GH;
    }
    return true;
  }
}
