// A close-up rack has over six thousand glyphs and a relic has up to 56
// animation frames. Keep cached poses as packed strokes. Only the visible
// frame needs objects for compositing with terrain, effects and neighbours.
export class Stencil {
  constructor(capacity = 1024) {
    this.length = 0;
    this.ink = new Uint32Array(capacity * 4);
    this.z = new Float64Array(capacity);
  }

  add(x, y, ch, fg, bg, depth) {
    if (this.length === this.z.length) {
      const more = new Stencil(this.length * 2);
      more.ink.set(this.ink);
      more.z.set(this.z);
      this.ink = more.ink;
      this.z = more.z;
    }
    const k = this.length * 4;
    this.ink[k] = (x << 16) | (y & 0xffff);
    this.ink[k + 1] = ch.charCodeAt(0);
    this.ink[k + 2] = fg;
    this.ink[k + 3] = bg === undefined ? 0 : bg + 1;
    this.z[this.length++] = depth;
  }

  seal() {
    const art = new Stencil(this.length);
    art.ink.set(this.ink.subarray(0, this.length * 4));
    art.z.set(this.z.subarray(0, this.length));
    art.length = this.length;
    this.length = 0;
    return art;
  }

  place(out, u, v, origin) {
    const { length, ink, z } = this;
    for (let i = 0; i < length; i++) {
      const k = i * 4;
      const paper = ink[k + 3];
      out.push({
        x: u + (ink[k] >> 16), y: v + ((ink[k] << 16) >> 16),
        ch: String.fromCharCode(ink[k + 1]), fg: ink[k + 2], bg: paper ? paper - 1 : undefined,
        depth: origin + z[i], solid: !!paper,
      });
    }
  }
}

export class Stamp {
  constructor(stencil, height, tip, sparks = []) {
    this.stencil = stencil;
    this.height = height;
    this.tip = tip;
    this.sparks = sparks;
  }
  // Retain the unpacked view for the inspection gallery and studies.
  get cells() {
    const cells = [];
    this.stencil.place(cells, 0, 0, 0);
    return cells.concat(this.sparks);
  }
}
