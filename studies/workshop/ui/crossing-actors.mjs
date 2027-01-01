// The workshop changes the simulation. All silhouettes, frames of motion,
// effects and shadows still land on the Crossing's common projected grid.
import { place, renderField, sparks } from '../../../packages/view/src/crossing/arc/works/render.js';
import { printRelief } from '../../../packages/view/src/crossing/arc/characters/relief.js';
import { towerModel } from './crossing-actors-towers.mjs';
import { enemyRelief } from './crossing-actors-enemies.mjs';
import { paintEvents } from './crossing-actors-effects.mjs';

const lastShot = new WeakMap();
const ports = new WeakMap();

function isFire(e) {
  return e.type === 'shot' || e.type === 'arc' || e.type === 'beam' ||
    (e.type === 'link' && e.glyph === 'J');
}

// The shot angle is sampled at launch. A projectile already in flight
// stays attached to that position even after the mount recoils or turns.
function tip(tower, site, e) {
  const saved = ports.get(e);
  if (saved) return saved;
  const angle = Math.atan2(e.ty - e.y, e.tx - e.x);
  const image = towerModel(tower.family, angle, 1, e.tick / 20, 2, tower.parts);
  const start = [site.x + image.tip[0], site.y + image.tip[1], site.z + image.height + image.tip[2]];
  ports.set(e, start);
  return start;
}

function mounts(view, b, opts, preview, { fx, outside, shadow, weapons }) {
  const { selected, hover, tool, now, phase, reduced, events = b.events } = opts;
  const { sites, map } = view.land;
  const at = (x, y) => sites[x + map.width * y];
  const time = reduced ? 0 : opts.time / 1000;
  const towerAt = (x,y) => b.towers.find(t => t.x === x && t.y === y);
  for (const e of events) {
    if (!isFire(e)) continue;
    const tower = towerAt(e.x, e.y);
    if (tower) lastShot.set(tower, e);
  }
  function draw(tower, ghost = false) {
    const site = at(tower.x, tower.y);
    const { x, y, z } = site;
    const [u, v] = fx.screen([x, y, z]);
    if (outside(u, v)) return;
    const shot = lastShot.get(tower);
    const idle = tower.family === 'yoke' || tower.family === 'toss' ? Math.PI / 2 : 0;
    const angle = shot ? Math.atan2(shot.ty - shot.y, shot.tx - shot.x) : idle;
    const kick = reduced || !shot ? 0 : Math.max(0, 1 - Math.max(0, now - shot.tick - 1) / 5) ** 2;
    const image = towerModel(tower.family, angle, kick, time, fx.d, tower.parts);
    const order = fx.depth(x, y, z);
    if (ghost) {
      // Let the numbered plate show through until the player commits.
      place(preview, image, u, v, fx.d, order, true);
      for (const i of [-1, 1]) for (const j of [-1, 1]) {
        const p = [x + i * .48, y + j * .48, z + .04];
        fx.mark(p, '+', 0xfff3c2, 0xbc7423, fx.d);
      }
    } else {
      shadow(fx, [Math.round(u), Math.round(v)], tower);
      weapons.push({ x: u, y: v, image, order });
    }
  }
  for (const tower of b.towers) draw(tower);
  const index = selected >= 0 ? selected : hover;
  const point = b.map.sites[index];
  if (tool && phase === 'planning' && point && !towerAt(point.x, point.y)) {
    draw({ ...point, family: tool, parts: [] }, true);
  }

  const endpoint = (e, x, y) => {
    const t = towerAt(x, y);
    if (!t) return [x + .5, y + .5, .16];
    const site = at(x, y);
    if (e && isFire(e)) return tip(t, site, e);
    return [site.x, site.y, site.z + .62];
  };
  paintEvents(fx, events, now, reduced, endpoint);
}

export function renderActors(view, b, opts) {
  if (!b.towers.length && !b.enemies.length && !opts.tool && !opts.events?.length) return;
  // Arc resolves actor coordinates at fit density first, even at close zoom.
  const { baseWorld: world, land: { map } } = view;
  const shadows = [], preview = [];
  const bodies = b.enemies.length && enemyRelief(view, b, opts, world, map, shadows);
  const state = {
    frame: { guns: [], tick: b.tick }, world, shadows,
    density: 2 * view.density, landmark: new Map(),
    decorate: pass => mounts(view, b, opts, preview, pass),
  };
  renderField(view, view.land, state);
  if (preview.length) {
    view.ctx.save();
    view.ctx.globalAlpha = .62;
    printRelief(view.ctx, { cells: preview, density: state.density }, view.left, view.top, view.scale);
    view.ctx.restore();
  }
  if (bodies) printRelief(view.ctx, bodies, view.left, view.top, view.scale);
  sparks(view, state);
}
