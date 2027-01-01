// Adapt the Workshop's decisions to The Crossing's island. The simulation uses
// integer centres and site indexes. The camera uses half-integer centres and
// row-major cells. Keep both conversions here, including the hit mask.
import { CrossingView } from '../../../packages/view/src/crossing/CrossingView.ts';
import { drawLane } from '../../../packages/view/src/crossing/forecast.ts';
import { GW, GH, mix } from '../../../packages/view/src/crossing/glyphs.ts';
import { headingRows } from '../../../packages/view/src/crossing/lettering.ts';
import { lines } from '../../../packages/view/src/crossing/arc/highlands/lines.js';
import { isReducedMotion } from '../../../packages/view/src/motion.ts';
import { family } from '../catalog.mjs';
import { terrain } from '../islands.mjs';
import { address, crossingIsland } from './crossing-view-map.mjs';
import { renderActors } from './crossing-actors.mjs';
import { foldExample } from './crossing-view-fold.mjs';

const copper = 0xffcc78, mint = 0x85ffe4;
const terrainInk = new Map(terrain.map(t => [t.id, Number.parseInt(t.color.slice(1), 16)]));
const foldInk = Number.parseInt(family('fold').color.slice(1), 16);

// Small fitted islands shrink a heading below one pixel per stroke. Keep
// the same lettering, extend the verticals and ink the stroke backgrounds.
function legibleDigits(n) {
  const [a, b, c] = headingRows(n).map(row => row.slice(0, 3) + ' ' + row.slice(3));
  const stems = row => row.replace(/[^┏┓┃┣┫]/g, ' ').replace(/[^ ]/g, '┃');
  return [a, stems(a), b, stems(b), c];
}

function label(w, p, rows, ink, paper) {
  const [u,v] = w.screen(p);
  const x = Math.floor(u - rows[0].length / 2), y = Math.floor(v - (rows.length - 1) / 2);
  const back = rows.length > 3 ? mix(paper, ink, .6) : paper;
  for (let j = 0; j < rows.length; j++)
    for (let i = 0; i < rows[j].length; i++) {
      const glyph = rows[j][i];
      w.put(x + i, y + j, glyph, ink, glyph === ' ' || glyph === '·' ? paper : back);
    }
}

const roadPoint = p => [p.x + 0.5, p.y + 0.5, 0.08];
const entrance = headingRows('IN'), exit = headingRows('OUT');
function path(w, from, to, ink, solid) {
  if (solid) return w.line(roadPoint(from), roadPoint(to), ink);
  const [x,y] = w.screen(roadPoint(from)), [u,v] = w.screen(roadPoint(to));
  const span = Math.max(Math.abs(u - x), Math.abs(v - y));
  for (let i = 0; i < span; i++) {
    if (i % (5 * w.density) >= 2 * w.density) continue;
    w.put(Math.floor(x + (u - x) * i / span), Math.floor(y + (v - y) * i / span), '•', ink, 0x171b2b);
  }
}

function foldPreview(w, example, parts) {
  if (!example) return;
  const { from, to, back } = example;
  if (back && parts.includes('fold-ticket')) {
    path(w, back, from, copper, false);
    w.token(roadPoint(back), '◆', copper, 0x171b2b);
  }
  path(w, from, to, foldInk, parts.includes('fold-seam'));
  label(w, roadPoint(from), entrance, 0xffeeff, 0x42295e);
  label(w, roadPoint(to), exit, 0xffeeff, 0x42295e);
}

export class WorkshopView extends CrossingView {
  constructor(canvas, map, seed) {
    super(canvas, crossingIsland(map, seed));
    this.baseWorld = this.land.world;
    this.pads = map.sites.map(address(map.width));
    this.indexes = new Map(this.pads.map((id, i) => [id, i]));
    this.labels = map.sites.map(({terrain}, i) => {
      const number = String(i + 1).padStart(2, '0');
      return { rows: headingRows(number), bold: legibleDigits(number), ink: terrainInk.get(terrain) };
    });
    this.examples = map.sites.map((_, i) => foldExample(map, i));
    // Share the live construction grid. Open meadow between the twelve
    // sockets is scenery and must never advertise a legal purchase.
    this.grid = this.land.sites.map(p => this.indexes.has(p.id) ? p : { ...p, terrain: 'void' });
  }

  pick(x, y) {
    return this.indexes.get(super.pick(x, y)) ?? -1;
  }

  road(x, y) {
    const id = super.pick(x, y);
    return this.land.map.routes.findIndex(route => route.includes(id));
  }

  project(index) {
    return super.project(this.pads[index]);
  }

  point(x, y, z = 0) {
    const [u, v] = this.land.world.screen([x + 0.5, y + 0.5, z]);
    const k = this.scale / this.density;
    return { x: this.left + u * GW * k, y: this.top + v * GH * k };
  }

  render(b, opts = {}) {
    const { selected = -1, hover = -1, tool, lane, time = 0, phase = 'planning' } = opts;
    const reduced = isReducedMotion();
    // The simulation mutates a battle while running, and creates a fresh one
    // for each planning edit. Retain a still snapshot across idle frames so
    // the camera can reuse its pixels and still react to zoom worker replies.
    const key = phase === 'running' || (phase === 'planning' && !reduced)
      ? null : [b, b.tick, phase, reduced, selected, hover, tool, lane];
    if (!key || !this.stillKey || key.some((v, i) => v !== this.stillKey[i])) {
      this.layers = this.scene(b, { selected, hover, time, phase, now: b.tick, events: b.events, ...opts, reduced });
      this.stillKey = key;
    }
    const { frame, range } = this.layers;
    // Use the radial coverage path without asking The Crossing for a weapon
    // model. Workshop attacks and equipment belong to the actor layer.
    super.render(frame, time, selected >= 0 ? -1 : this.pads[hover] ?? -1, this.pads[selected] ?? -1, range,
      undefined, 0, 0, undefined, undefined, false, this.layers);
  }

  scene(b, opts) {
    const { selected, hover, tool, lane, phase } = opts;
    const focus = selected >= 0 ? selected : hover;
    const tower = b.towers.find(t => t.site === focus);
    const kind = tower?.family ?? tool;
    const range = kind && focus >= 0 ? family(kind).range : 0;
    const frame = {
      tick: b.tick, hp: b.hp, maxHp: 15, phase, foundations: this.pads,
      guns: [], enemies: [], shots: [], projectiles: [],
    };
    const occupied = new Set(b.towers.map(t => t.site));
    const ground = (land, ms) => {
      const w = land.world;
      if (lane === 0 || lane === 'both') drawLane(land, 0, lane === 'both', ms);
      if (lane === 1 || lane === 'both') drawLane(land, 1, lane === 'both', ms);
      if (tool) {
        const guns = b.towers.map(t => ({ cell: this.pads[t.site] }));
        lines({ world: w, sites: this.grid, cells: land.cells }, { guns, foundations: this.pads }, true, this.pads[focus]);
      }
      for (const [index, cell] of this.pads.entries()) {
        if (occupied.has(index)) continue;
        const p = land.sites[cell];
        const { rows, bold, ink } = this.labels[index];
        const hue = index === selected ? copper : index === hover ? mint : ink;
        label(w, [p.x, p.y, p.z], this.scale / w.density < .65 ? bold : rows, hue, 0x11263a);
      }
      if (kind === 'fold') foldPreview(w, this.examples[focus], tower?.parts ?? []);
    };
    return { frame, range, ground, actors: () => renderActors(this, b, opts) };
  }
}
