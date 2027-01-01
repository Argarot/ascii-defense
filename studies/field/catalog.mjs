// A weapon describes what it delivers. Discoveries operate on that delivery
// method and can unlock another method, independent of installation order.
function weapon(id,name,glyph,color,cost,range,minRange,period,damage,tags,role,weakness,description) {
  return {id,name,glyph,color,cost,range,minRange,period,damage,tags,role,weakness,description};
}
const bullet = ['bullet','projectile'];
const shell = ['blast','projectile'];
export const families = [
  weapon('gun','Rifle','R','#8de2dd',35,5,0,12,11,bullet,
    'Cheap single shots','Struggles against armour and crowds.',
    'Shoots the enemy closest to the Core. Good for picking off stragglers.'),
  weapon('mg','Machine gun','M','#ffce74',50,4.5,0,4,5,bullet,
    'Rapid fire for bikes','Armour stops most of each bullet.',
    'Fires five shots a second. Cover a bend to keep fast enemies in reach.'),
  weapon('sniper','Sniper','S','#99cfff',65,10,0,36,38,bullet,
    'Long-range heavy hits','Slow against groups.',
    'Picks the strongest target in range. A single heavy hit gets through thick armour.'),
  weapon('grenade','Grenade launcher','G','#b4db79',45,4.75,0,19,13,shell,
    'Blasts nearby groups','Short reach. Weak against lone tanks.',
    'Lobs a grenade into a group. Bursts after 0.2 s within 1.8 tiles.'),
  weapon('artillery','Artillery','A','#e3a1fe',65,10,3,38,26,shell,
    'Long-range bombardment','Misses close or fast targets.',
    'Shells land after 0.6 s, up to 1.5 tiles off aim. Blast radius 2.5. Cannot aim inside 3 tiles.'),
  weapon('flame','Flamethrower','F','#ff8e60',45,3.5,0,5,4,['fire'],
    'Burns groups up close','Very short reach.',
    'Sweeps a 60° cone. Catches more targets along straight roads. Fire ignites gas.'),
];
const byId = new Map(families.map(f=>[f.id,f]));
export const family = id => byId.get(id);

function component(id,name,requires,adds,description,color,glyph) {
  return {id,name,requires,adds,description,color,glyph};
}
export const parts = [
  component('ap','Armour piercing','bullet',null,
    'Bullets ignore armour. Useful against tanks and APCs.','#8de2dd','>'),
  component('split','Shattering rounds','bullet',null,
    'Each bullet breaks into two fragments. Each can hit another enemy within 2.5 tiles for half damage.','#f9d480','Y'),
  component('explosive','Explosive rounds','bullet','blast',
    'Bullets also explode for half damage within 1.5 tiles. Fragments explode too.','#ffb258','*'),
  component('gas','Gas shells','blast','gas',
    'Gas replaces the blast. It deals ⅓ blast damage every 0.5 s for 2 s. Fire consumes it for double blast damage.','#b4db79','~'),
  component('incendiary','Incendiary rounds','projectile','fire',
    'Targets burn for 2 damage every 0.25 s for 1 s. Fire ignites gas.','#ff8e60','!'),
  component('magnet','Magnetic guidance','projectile',null,
    'Shots track metal vehicles within 2.5 tiles of the aim point. They can miss infantry.','#a7d9ff','U'),
  component('napalm','Napalm','fire|blast',null,
    'Burn the ground for 2 s. Fire deals 2 every 0.25 s, never stacks and ignites gas.','#ff956e','^'),
];
const keyed = new Map(parts.map(p=>[p.id,p]));
export const part = id => keyed.get(id);
export const tagName = {bullet:'Bullets',projectile:'Projectiles',blast:'Explosions',fire:'Fire',gas:'Gas','fire|blast':'Fire or explosions'};
export const coord = site => {
  let n=site.x+1, col='';
  while(n>0) {
    col=String.fromCharCode(65+(n-1)%26)+col;
    n=Math.floor((n-1)/26);
  }
  return col+(site.y+1);
};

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

// Compose the active payload in firing order. Show it before the fitting list,
// especially when a discovery has removed the stock weapon's weakness.
export function payload(id,kit) {
  const f=family(id);
  if(!kit.length) return f.description+' '+f.weakness;
  const has=key=>kit.includes(key);
  const bullet=f.tags.includes('bullet');
  const steps=[];
  if(bullet) steps.push(has('ap')?'Bullets ignore armour.':'Armour reduces bullet damage.');
  if(has('magnet')) steps.push('Shots track nearby vehicles.');
  if(has('split')) steps.push('Hits send out two fragments.');
  const subject=has('split')?'Bullets and fragments':bullet?'Bullets':'Shells';
  if(has('gas')) steps.push(subject+' leave gas for 2 s.');
  else if(has('explosive')) steps.push(subject+' explode on impact.');
  if(has('incendiary')) steps.push('Hits set enemies on fire.');
  if(has('napalm')) steps.push('The ground burns for 2 s.');
  if(has('gas')) steps.push(has('incendiary') || has('napalm')?'Your own fire ignites the gas.':'Fire from another tower can ignite it.');
  return steps.join(' ');
}
