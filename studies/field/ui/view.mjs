import { CrossingView } from '../../../packages/view/src/crossing/CrossingView.ts';
import { drawLane } from '../../../packages/view/src/crossing/forecast.ts';
import { GW, GH } from '../../../packages/view/src/crossing/glyphs.ts';
import { foundation } from '../../../packages/view/src/crossing/machines.ts';
import { isReducedMotion } from '../../../packages/view/src/motion.ts';
import { family } from '../catalog.mjs';
import { renderActors } from './actors.mjs';
import { address, crossingIsland } from './view-map.mjs';

export class FieldView extends CrossingView {
  constructor(canvas, map, seed, weaponFor = family, actors = renderActors) {
    super(canvas, crossingIsland(map, seed));
    this.weaponFor = weaponFor;
    this.actors = actors;
    this.baseWorld = this.land.world;
    // Simulation edits refer to an index in the list of open sites. The
    // camera owns every cell, including roads, mountains, trees and sea.
    this.cells = map.sites.map(address(map.width));
    this.indexes = new Map(this.cells.map((cell, i) => [cell, i]));
    // On a west-coast approach the cloth can hide the build marker
    // immediately north of the entry. Fly it over the sea in that case.
    this.westFlags = this.land.map.entries.filter(cell => this.indexes.has(cell - map.width));
  }

  pick(x, y) {
    return this.indexes.get(super.pick(x, y)) ?? -1;
  }

  road(x, y) {
    const id = super.pick(x, y);
    return this.land.map.routes.findIndex(route => route.includes(id));
  }

  project(index) {
    return super.project(this.cells[index]);
  }

  point(x, y, z = 0) {
    const [u, v] = this.land.world.screen([x + 0.5, y + 0.5, z]);
    const step = this.scale / this.density;
    return { x: this.left + u * GW * step, y: this.top + v * GH * step };
  }

  render(b, opts = {}) {
    const { selected = -1, hover = -1, tool, lane, time = 0, phase = 'planning', foundations = [] } = opts;
    const reduced = isReducedMotion();
    // Reuse a paused or still scene while allowing the camera to install a
    // newly prepared zoom sheet. A planning edit produces a fresh battle.
    const key = phase === 'running' || (phase === 'planning' && !reduced)
      ? null : [b, b.tick, phase, reduced, selected, hover, tool, lane, foundations.join(',')];
    if (!key || !this.stillKey || key.some((v, i) => v !== this.stillKey[i])) {
      this.layers = this.scene(b, { selected, hover, time, phase, foundations, now: b.tick, events: b.events, ...opts, reduced });
      this.stillKey = key;
    }
    const { frame, weapon } = this.layers;
    // Pin both the preview and its range to the selected site until cleared.
    // The standard radial guide also marks artillery's inner blind spot.
    super.render(frame, time, selected >= 0 ? -1 : this.cells[hover] ?? -1, this.cells[selected] ?? -1,
      weapon?.range ?? 0, undefined, weapon?.minRange ?? 0, 0, undefined, undefined, !!tool, this.layers);
  }

  scene(b, opts) {
    const { selected, hover, tool, lane, phase, foundations } = opts;
    const focus = selected >= 0 ? selected : hover;
    const tower = b.towers.find(t => t.site === focus);
    const rough = b.map.sites[focus]?.terrain === 'rough' && !foundations.includes(focus);
    const vacant = focus >= 0 && !tower && phase === 'planning';
    const preview = vacant && !rough && tool !== 'base' ? tool : null;
    const weapon = tower || preview ? this.weaponFor(tower?.family ?? preview, tower?.parts) : null;
    const frame = {
      tick: b.tick, hp: b.hp, maxHp: 15, phase, westFlags: this.westFlags,
      guns: b.towers.map(t => ({ cell: this.cells[t.site] })),
      foundations: foundations.map(i => this.cells[i]),
    };
    const ground = (land, ms) => {
      for (const index of land.map.routes.keys()) {
        if (lane === 'both' || lane === index) drawLane(land, index, lane === 'both', ms);
      }
      if (vacant && rough && tool === 'base') foundation(land.world, land.sites[this.cells[focus]]);
    };
    return { frame, weapon, ground, actors: () => this.actors(this, b, { ...opts, tool: preview }) };
  }
}
