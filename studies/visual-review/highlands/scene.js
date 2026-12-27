/* global document */
import { GW, GH, mix } from '../../../packages/view/src/crossing/glyphs';
import { World } from '../../../packages/view/src/crossing/projection';
import { printRelief } from '../characters/relief';
import { reveal } from './landforms';

// Draw just strokes on the terrain. A grid must never recolour a biome.
export function lines(land, frame, grid, focus) {
  const { world: w, sites, cells } = land;
  const occupied = new Set([...frame.guns.map((g) => g.cell), ...Object.values(frame.relics)]);
  for (const p of sites) {
    const selected = p.id === focus;
    const buildable = p.terrain === 'ready' || p.terrain === 'rough';
    if (!selected && (!grid || !buildable)) continue;
    for (const k of cells[p.id]) {
      const left = w.ground[k - 1] !== p.id,
        top = w.ground[k - w.cols] !== p.id;
      const right = w.ground[k + 1] !== p.id,
        lower = w.ground[k + w.cols] !== p.id;
      if (!(left || top || right || lower)) continue;
      // Share a single line between neighbours, with closed outer edges.
      if (!selected && !left && !top) {
        const shared = (n) => ['rough', 'ready'].includes(sites[w.ground[n]]?.terrain);
        if ((!right || shared(k + 1)) && (!lower || shared(k + w.cols))) continue;
      }
      const ink = selected ? 0xffedbd : mix(w.words[k * 3 + 2], 0xfff8d5, 0.69);
      w.put(k % w.cols, Math.floor(k / w.cols), left || right ? '/' : '─', ink);
    }
    if (grid && buildable && !occupied.has(p.id)) {
      const ready = p.terrain === 'ready' || frame.foundations.includes(p.id);
      const [u, v] = w.screen([p.x, p.y, p.z]).map(Math.floor);
      w.put(u, v, ready ? '+' : '#', ready ? 0xffffff : 0xffdf94);
    }
  }
}

// The study doubles terrain resolution only. Draw the original actors
// on the same projection at their original size, aligned to pairs of
// fine cells. Use the replay's existing transparent glyph compositor.
export function renderer(player, base, overlay) {
  const { view } = player;
  const actors = new World(base.map.width, base.map.height);
  const cells = new Map(),
    water = new Map();
  let animated, stamp;
  const surface = document.createElement('canvas'),
    ctx = surface.getContext('2d', { alpha: false });
  let land, bitmap, pixels;
  actors.begin = () => cells.clear();
  actors.put = (x, y, ch, fg, bg) => {
    if (x < 0 || y < 0 || x >= actors.cols || y >= actors.rows) return;
    const k = x + actors.cols * y;
    cells.set(k, { x, y, ch, fg, bg: bg ?? cells.get(k)?.bg });
  };
  view.present = () => {
    const { left, top, scale } = view;
    const { density } = land;

    view.ctx.fillStyle = '#091d2e';
    view.ctx.fillRect(0, 0, view.width, view.height);
    view.ctx.imageSmoothingEnabled = scale * view.ctx.getTransform().a < density;
    view.ctx.drawImage(
      surface,
      left,
      top,
      (surface.width * scale) / density,
      (surface.height * scale) / density,
    );
    printRelief(view.ctx, { density, cells: water }, left, top, scale);
    printRelief(view.ctx, { density: 1, cells }, left, top, scale);
    overlay?.(view, land);
  };
  view.land = { map: base.map, world: actors, animate: () => {} };
  return {
    set(next) {
      if (next === land) return;
      land = next;
      const { world: w, density } = land;
      view.land.sites = land.sites;
      if (surface.width !== w.cols * GW || surface.height !== w.rows * GH || !bitmap) {
        surface.width = w.cols * GW;
        surface.height = w.rows * GH;
        bitmap = ctx.createImageData(surface.width, surface.height);
        pixels = new Uint32Array(bitmap.data.buffer);
      }
      stamp = null;
      w.previous.fill(0xffffffff);
      // Isolate animated glints so close-up replay doesn't upload the
      // entire double-resolution island on every frame.
      animated = Object.create(land);
      animated.world = Object.create(w);
      animated.world.put = (x, y, ch, fg, bg) => water.set(y * w.cols + x, { x, y, ch, fg, bg });
      // Supply the underlying terrain tone for translucent gunfire.
      for (let y = 0; y < actors.rows; y++)
        for (let x = 0; x < actors.cols; x++)
          actors.words[(x + y * actors.cols) * 3 + 2] = w.words[(x + y * w.cols) * density * 3 + 2];
    },
    pick(x, y) {
      const { world: w, density } = land;
      const i = Math.floor(((x - view.left) * density) / (GW * view.scale));
      const j = Math.floor(((y - view.top) * density) / (GH * view.scale));
      return i >= 0 && j >= 0 && i < w.cols && j < w.rows ? w.ground[i + j * w.cols] : -1;
    },
    draw(frame, ms, grid, focus) {
      const id = grid + '-' + focus + '-' + frame.guns.length;
      if (id !== stamp) {
        land.world.begin();
        reveal(land, grid, focus);
        if (grid || focus >= 0) lines(land, frame, grid, focus);
        if (land.world.raster(pixels)) ctx.putImageData(bitmap, 0, 0);
        stamp = id;
      }
      water.clear();
      animated.animate(ms);
      player.draw(frame, ms, 'machine', false, view.scale / view.fit >= 2);
    },
  };
}
