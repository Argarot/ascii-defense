// The original Field replay has its own immutable balance. Borrow the six
// mounts and shared fittings by value, then extend their delivery methods.
import {family as stock, parts as originals, tagName as labels} from '../field/catalog.mjs';
export {coord} from '../field/catalog.mjs';

function weapon(id,name,glyph,color,cost,range,minRange,period,damage,tags,role,weakness,description) {
  return {id,name,glyph,color,cost,range,minRange,period,damage,tags,role,weakness,description};
}
const bullet = ['bullet','projectile'];
const shell = ['blast','projectile'];
const lineup = [
  {...stock('gun'),period:17},stock('mg'),{...stock('grenade'),period:24},{...stock('flame'),tags:['fire','spray']},
  stock('sniper'),stock('artillery'),
  weapon('mine','Minelayer','X','#ffb258',60,3.5,0,36,36,['blast'],
    'Traps a road','Drones fly over mines. Sweepers clear them.',
    'Plants up to 3 mines on nearby road tiles. Each explodes within 1.6 tiles when a ground unit approaches.'),
  weapon('acid','Acid sprayer','%','#b4db79',60,4,0,7,4,['spray','acid'],
    'Strips armour','Slow to kill on its own.',
    'Sprays a 60° cone. Each hit ignores armour and strips 1 point for following shots.'),
  weapon('harpoon','Harpoon','H','#8de2dd',65,6,0,29,16,['projectile'],
    'Drags vehicles back','Cannot drag drones or reinforced tracks.',
    'Prefers ground vehicles. Pulls the target back 2 tiles. Each enemy can be moved back 6 tiles in total.'),
  weapon('foam','Foam cannon','O','#99cfff',50,4,0,9,2,['spray'],
    'Slows groups','Little damage. Tracks and drones resist.',
    'Halves ground speed for 1.5 s inside a 60° cone. Cover another gun’s firing lane.'),
  weapon('microwave','Microwave','W','#ff956e',80,4.5,0,7,5,['fire','energy'],
    'Heats metal','Heat shields absorb the first hits.',
    'Heats a 90° sector. Deals double fire damage to metal and lights gas.'),
  weapon('fence','Arc coil','Z','#a7d9ff',70,5,0,14,9,['energy'],
    'Shocks clusters','Insulation cuts electric damage.',
    'Shocks one target and up to 3 more within 2.5 tiles. Electricity bypasses armour.'),
  weapon('shotgun','Shotgun','D','#ffce74',55,3.75,0,16,9,bullet,
    'Point-blank volleys','Armour stops pellets at distance.',
    'Fires at up to 5 enemies in a 60° cone. Deals double damage inside 2 tiles.'),
  weapon('rail','Railgun','I','#8de2dd',190,13,0,54,88,[...bullet,'energy'],
    'Punches through a column','Slow reload. Needs a straight lane.',
    'Shoots through up to 6 targets in a line. Place it at the end of a straight.'),
  weapon('bomber','Carpet bomber','B','#ffb258',190,15,3,60,55,shell,
    'Bombs a stretch of road','Long reload. Cannot aim inside 3 tiles.',
    'Drops 3 bombs spaced 2 tiles apart along the road, centred on the target. Each hits within 1.6 tiles.'),
  weapon('swarm','Drone hangar','V','#b6dcff',170,16,0,31,18,bullet,
    'Five long-range shots','Armour reduces each shot.',
    'Sends 5 drones to fire on up to 5 enemies. All five focus a lone target.'),
];
export const families=lineup.map((f,i)=>({...f,tags:[...f.tags],tier:i<4?'starter':i<13?'specialist':'heavy'}));
const byId = new Map(families.map(f=>[f.id,f]));
export const family = id => byId.get(id);
export function effective(id,kit=[]) {
  const spec=family(id);
  const extra=(kit.includes('optic')?1.5:0)+(kit.includes('jet')?2:0);
  return extra?{...spec,range:spec.range+extra}:spec;
}

function component(id,name,requires,adds,description,color,glyph) {
  return {id,name,requires,adds,description,color,glyph};
}
export const parts = [
  ...originals.map(p=>({
    ...p,
    adds:p.id==='napalm'?'fire':p.adds,
    description:p.id==='ap'?'Bullets ignore armour. Reactive plates still soften hits.'
      :p.description.replace('half damage','⅓ damage'),
  })),
  component('emp','EMP pulse','projectile|energy',null,
    'Disables electronic gear for 2 s on hit. Drones take 8 extra electric damage.','#8de2dd','!'),
  component('tandem','Twin charge','blast',null,
    'A second blast hits the same spot at ⅓ power. Gas shells leave a second cloud.','#ffb258','*'),
  component('tracer','Tracer rounds','bullet',null,
    'Marks a target for 2 s. Other towers deal 25% more damage to it. Marks do not stack.','#ffce74','+'),
  component('corrosive','Corrosive mix','spray|blast','acid',
    'Each spray or blast strips 1 armour before damage. Works even on a gas burst.','#b4db79','%'),
  component('plasma','Plasma','fire',null,
    'Your fire cuts straight through armour and heat shields.','#e3a1fe','^'),
  component('conductor','Arc wire','spray|energy',null,
    'Forks an electric hit at half power to a neighbour within 2 tiles. One arc per spray, pulse or direct Railgun hit.','#a7d9ff','Z'),
  component('residue','Sticky spray','spray',null,
    'Fire or acid lingers for 1 s at 2 damage every 0.25 s. Foam slows for 2.5 s instead.','#b4db79','~'),
  component('shock','Shockwave','blast',null,
    'Each blast pushes ground units back 1 tile. Limit 6 tiles per enemy. Tracks resist.','#99cfff','O'),
  component('ghost','Ghost rounds','bullet',null,
    'At 60% damage a bullet passes through up to 3 more enemies. Railgun doubles its width and loses its hit limit.','#99cfff','»'),
  component('ricochet','Ricochet','bullet',null,
    'Each shot bounces once to another enemy within 4 tiles for half damage.','#f9d480','/'),
  component('airburst','Airburst','blast',null,
    'Blasts cover 50% more radius at 75% power.','#ffce74','*'),
  component('smart','Smart guidance','projectile',null,
    'Bullets prioritise earliest arrivals. Shells track movement. Seeks a new target within 3 tiles on a kill. Beware decoys.','#8de2dd','?'),
  component('wide','Fan nozzle','spray',null,
    'Doubles spray angle from 60° to 120°, or 30° to 60° with a jet.','#99cfff','W'),
  component('jet','Pressure jet','spray',null,
    'Adds 2 tiles of range but halves spray angle.','#8de2dd','>'),
  component('capacitor','Capacitor','energy',null,
    'Deals double damage on the first shot and after 2 s without firing.','#ffce74','='),
  component('burst','Burst fire','projectile',null,
    'Fires 3 volleys 0.1 s apart, then reloads. Each cycle takes 2.5 times as long as one normal shot.','#ffb258',':'),
  component('optic','Thermal sight','projectile|energy',null,
    'Sees through smoke. Adds 1.5 tiles of range.','#ff8e60','@'),
];
const keyed = new Map(parts.map(p=>[p.id,p]));
export const part = id => keyed.get(id);
export const tagName = {...labels,acid:'Acid',spray:'Sprays',energy:'Energy',
  'spray|blast':'Sprays or explosions','projectile|energy':'Projectiles or energy','spray|energy':'Sprays or energy'};

export function tags(id,kit=[]) {
  const set=new Set(family(id)?.tags);
  for(const key of kit) {
    const add=part(key)?.adds;
    if(add) set.add(add);
  }
  return [...set];
}

export function compatible(id,kit,key) {
  if (!family(id) || !part(key) || kit.includes(key)) return false;
  const active=tags(id,kit);
  return part(key).requires.split('|').some(t=>active.includes(t));
}

export function validKit(id,kit) {
  if(!family(id) || !Array.isArray(kit) || kit.length>3 || new Set(kit).size!==kit.length) return false;
  const active=[];
  while(active.length<kit.length) {
    const key=kit.find(k=>compatible(id,active,k));
    if (!key) return false;
    active.push(key);
  }
  return true;
}

export function payload(id,kit=[]) {
  const f=family(id);
  if (!kit.length) return f.description+' '+f.weakness;
  const has=key=>kit.includes(key);
  if (has('gas')) {
    const source=has('split')?'Shots and fragments':has('explosive')?'Bullets':'Blasts';
    const heat=has('napalm') || has('incendiary');
    return source+' release gas. '+(heat?'This weapon also lights it.':'Use fire to ignite it.');
  }
  if (has('split') && has('explosive')) return 'The bullet and both fragments explode on impact.';
  if (has('smart') && has('magnet')) return 'Metal steals the lock first. Smart guidance can replace a dead target.';
  if (has('jet') || has('wide')) return 'Sprays a '+(has('jet')?(has('wide')?60:30):120)+'° cone. '+f.role+'.';
  if (has('ghost')) return (id==='rail'?'Pierces a wider line':'Pierces up to 3 extra enemies')+' at 60% power.';
  if (has('burst')) return 'Fires 3 times, then reloads. '+f.role+'.';
  if (has('ap')) return f.role+'. Bullets pierce armour. Reactive plates still work.';
  return f.role+'. '+kit.map(key=>part(key).name).join(' + ')+'.';
}
