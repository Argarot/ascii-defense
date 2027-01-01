import { makeActors } from '../../field/ui/actors.mjs';
import { towerModel } from './tower-models.mjs';
import { enemyRelief } from './enemy-models.mjs';
import { paintEvents } from './effects.mjs';

// A shotgun fires once into its cone. Individual pellets and aircraft
// projectiles must not swivel the tower to their separate destinations.
function isLaunch(e) {
  if (e.type === 'arc') return e.family !== 'bomber';
  if (e.type === 'shot') return e.family !== 'swarm' && e.family !== 'shotgun';
  return e.type === 'flame' || e.type === 'mine' || e.type === 'flyover' ||
    e.type === 'sortie' || e.type === 'rail' || (e.type === 'fence' && e.site != null);
}

function heading(e,tower) {
  // The bomber run starts and the harpoon pull begins away from the tower.
  if (e.type === 'flyover' || e.type === 'hook') return Math.atan2(e.y-tower.y,e.x-tower.x);
  return Math.atan2((e.aimY ?? e.ty)-tower.y,(e.aimX ?? e.tx)-tower.x);
}

export const renderActors = makeActors({ towerModel, enemyRelief, paintEvents, isLaunch, heading });
