import { StudyView } from '../../../packages/view/src/crossing/study/StudyView';
import { GW, GH, Sheet } from '../../../packages/view/src/crossing/glyphs';
import { poses } from '../../../packages/view/src/crossing/traffic';
import { Traffic } from '../../../packages/view/src/crossing/study/Traffic';
import { drawUnit, tint } from './cast';
import { island } from './reel';
import { inkMode } from './ink';
import { layout, print } from './strokes';
import { relief, printRelief } from './relief';

// Ask the live enemy painter which cells belong to this walker. Its stance,
// gait, blink and status symbols stay in place in the palette comparison.
function marks(world, p, ms, put) {
  const proxy = Object.create(world);
  proxy.screen = () => [p.i + p.u - Math.floor(p.u), p.j + p.v - Math.floor(p.v)];
  proxy.put = put;
  new Traffic().draw(proxy, island, [p.body], [], new Map(), ms, 0, false);
}

export function stage(canvas) {
  const view = new StudyView(canvas, island);
  let mode, letters, detail;
  const fire = view.traffic.draw.bind(view.traffic);
  view.traffic.draw = (world, map, bodies, shots, tips, ms, tick, ...rest) => {
    if (mode === 'live') return fire(world, map, bodies, shots, tips, ms, tick, ...rest);
    const active = [...poses(world, map, bodies).values()];
    if (mode === 'palette') {
      fire(world, map, bodies, shots, tips, ms, tick, ...rest);
      const owners = new Map(),
        eyes = new Map();
      for (const p of active) {
        marks(world, p, ms, (x, y, ch, ink, bg) =>
          owners.set(x + y * world.cols, { body: p.body, paper: bg !== undefined }),
        );
        eyes.set(p.i + p.j * world.cols, { body: p.body, paper: true });
      }
      for (const [cell, { body, paper }] of new Map([...owners, ...eyes])) {
        const k = cell * 3;
        world.words[k + 1] = tint(body.kind, world.words[k + 1]);
        if (paper) world.words[k + 2] = tint(body.kind, world.words[k + 2]);
      }
      return;
    }
    // Use the live projectile and impact renderer with the same target centres.
    if (tick < view.traffic.lastTick) {
      view.traffic.ends.clear();
      view.traffic.launches.clear();
    }
    view.traffic.lastTick = tick;
    for (const { body, p } of active) view.traffic.ends.set(body.id, p);
    fire(world, map, [], shots, tips, ms, tick, ...rest);
    if (mode === 'machine' || mode === 'shell') {
      letters = relief(
        active.sort((a, b) => a.v - b.v),
        ms,
        detail,
        mode,
      );
      return;
    }
    if (inkMode(mode)) {
      letters = layout(
        active.sort((a, b) => a.v - b.v),
        mode,
        detail,
      );
      return;
    }
    const centres = new Map(active.map(({ i, j, body }) => [i + j * world.cols, body.id]));
    for (const { body, i, j } of active.sort((a, b) => a.v - b.v)) {
      drawUnit(body, (x, y, ch, fg, bg) => {
        const owner = centres.get(i + x + (j + y) * world.cols);
        if (owner === undefined || owner === body.id) world.put(i + x, j + y, ch, fg, bg);
      });
    }
  };
  return {
    view,
    fit(width, height) {
      view.resize(width, height);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
    },
    camera(close, zoom = 2, subject) {
      view.reset();
      // Keep the shield break and the drumbeat in the same close crop.
      if (close) view.zoom(zoom, view.width * (zoom === 4 ? 0.4 : 0.34), view.height * 0.54);
      if (close && subject) {
        const here = poses(view.land.world, island, [subject]).get(subject.id);
        view.pan(
          view.width / 2 - view.left - here.u * GW * view.scale,
          view.height / 2 - view.top - here.v * GH * view.scale,
        );
      }
    },
    draw(frame, ms, which, bitmap, lod) {
      detail = lod;
      mode = which;
      view.dirty = true;
      view.render(frame, ms);
      if (mode === 'machine' || mode === 'shell')
        printRelief(view.ctx, letters, view.left, view.top, view.scale);
      if (inkMode(mode))
        print(view.ctx, letters, view.left, view.top, detail ? view.scale / 2 : view.scale, bitmap, detail);
    },
  };
}

// Magnify the very same grid cells for the key without changing Fit on the map.
export function portrait(canvas) {
  const w = new Sheet(11, 8);
  w.cache();
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w.cols * GW, w.rows * GH);
  canvas.width = img.width;
  canvas.height = img.height;
  const pixels = new Uint32Array(img.data.buffer);
  return (body, ms, mode, bitmap, detail) => {
    if (inkMode(mode) || mode === 'machine' || mode === 'shell') {
      const ratio = 6;
      if (canvas.width !== img.width * ratio) {
        canvas.width = img.width * ratio;
        canvas.height = img.height * ratio;
        canvas.style.imageRendering = 'auto';
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (body && (mode === 'machine' || mode === 'shell')) {
        const pose = { i: 5, j: 4, u: 5.5, v: 4.5, body };
        printRelief(ctx, relief([pose], ms, detail, mode), 0, 0, ratio);
      } else if (body)
        print(
          ctx,
          layout([{ i: 5, j: 4, body }], mode, detail),
          0,
          0,
          detail ? ratio / 2 : ratio,
          bitmap,
          detail,
        );
      return;
    }
    if (canvas.width !== img.width) {
      canvas.width = img.width;
      canvas.height = img.height;
      canvas.style.imageRendering = '';
    }
    w.begin();
    if (body && mode === 'shape') drawUnit(body, (x, y, ...args) => w.put(x + 5, y + 4, ...args));
    else if (body) {
      marks(w, { i: 5, j: 4, u: 5.5, v: 4.5, body }, ms, (x, y, ch, fg, bg) => {
        if (mode === 'live') w.put(x, y, ch, fg, bg);
        else w.put(x, y, ch, tint(body.kind, fg), bg === undefined ? bg : tint(body.kind, bg));
      });
    }
    if (w.raster(pixels)) {
      for (let k = 0; k < img.data.length; k += 4)
        if (!(img.data[k] | img.data[k + 1] | img.data[k + 2])) img.data[k + 3] = 0;
    }
    ctx.putImageData(img, 0, 0);
  };
}
