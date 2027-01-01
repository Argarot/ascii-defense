// The same Arc projection, contact shadows and relief passes as Workshop.
import { place, renderField, sparks } from '../../../packages/view/src/crossing/arc/works/render.js';
import { printRelief } from '../../../packages/view/src/crossing/arc/characters/relief.js';
import { towerModel } from './tower-models.mjs';
import { enemyRelief } from './enemy-models.mjs';
import { paintEvents } from './effects.mjs';

// A roster supplies only its models and firing cues. Keep pose caches
// private so opening a saved Field run always uses the Field machinery.
export function makeActors(art) {
  const rig = { ...art, lastShot:new WeakMap(), ports:new WeakMap() };
  return (view,b,opts) => render(rig,view,b,opts);
}

// A guided round leaves in the original direction, then banks towards metal.
const heading = e => Math.atan2((e.aimY ?? e.ty) - e.y, (e.aimX ?? e.tx) - e.x);

function launch({ ports, towerModel, heading }, tower, site, e) {
  const saved = ports.get(e);
  if (saved) return saved;
  // Keep a fixed origin in world coordinates as the mount recoils and turns.
  const { tip, height } = towerModel(tower.family, heading(e,tower), 1, e.tick / 20, 2, tower.parts);
  const start = [site.x + tip[0], site.y + tip[1], site.z + height + tip[2]];
  ports.set(e, start);
  return start;
}

function mounts(rig, view, b, opts, preview, { fx, outside, shadow, weapons }, centres) {
  const { towerModel, paintEvents, lastShot, heading, isLaunch } = rig;
  const { selected, hover, tool, now, phase, reduced, events = b.events } = opts;
  const { sites, map } = view.land;
  const at = t => sites[t.x + map.width * t.y];
  const time = reduced ? 0 : opts.time / 1000;
  const bySite = new Map(b.towers.map(t => [t.site, t]));
  for (const e of events) {
    if (!isLaunch(e)) continue;
    const tower = bySite.get(e.site);
    if (tower) lastShot.set(tower, e);
  }
  function draw(tower, ghost = false) {
    const { x, y, z } = at(tower);
    const [u, v] = fx.screen([x, y, z]);
    if (outside(u, v)) return;
    const shot = lastShot.get(tower);
    const angle = shot ? heading(shot,tower) : 0;
    const kick = reduced || !shot ? 0 : Math.max(0, 1 - Math.max(0, now - shot.tick - 1) / 5) ** 2;
    const image = towerModel(tower.family, angle, kick, time, fx.d, tower.parts);
    const order = fx.depth(x, y, z);
    if (ghost) {
      place(preview, image, u, v, fx.d, order, true);
      for (const i of [-1, 1]) for (const j of [-1, 1]) {
        fx.mark([x + i * .48, y + j * .48, z + .04], '+', 0xfff3c2, 0xbc7423, fx.d);
      }
    } else {
      shadow(fx, [Math.round(u), Math.round(v)], tower);
      weapons.push({ x: u, y: v, image, order });
    }
  }
  for (const tower of b.towers) draw(tower);
  const index = selected >= 0 ? selected : hover;
  const point = b.map.sites[index];
  if (tool && tool !== 'base' && phase === 'planning' && point && !bySite.has(index)) {
    draw({ ...point, family: tool, parts: [] }, true);
  }

  const muzzle = e => {
    const t = bySite.get(e.site);
    return t ? launch(rig, t, at(t), e) : [e.x + .5, e.y + .5, .62];
  };
  paintEvents(fx, b, { events, now, reduced, muzzle, centres, outside, bySite });
}

function render(rig, view, b, opts) {
  if (!b.towers.length && !b.enemies.length && !opts.tool && !opts.events?.length) return;
  const { baseWorld: world, land: { map } } = view;
  const shadows = [], preview = [];
  const bodies = b.enemies.length && rig.enemyRelief(view, b, opts, world, map, shadows);
  const state = {
    frame: { guns: [], tick: b.tick }, world, shadows,
    density: 2 * view.density, landmark: new Map(),
    decorate: pass => mounts(rig, view, b, opts, preview, pass, bodies?.centres),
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

export const renderActors = makeActors({
  towerModel, enemyRelief, paintEvents, heading,
  isLaunch: e => e.type === 'shot' || e.type === 'arc' || e.type === 'flame',
});
