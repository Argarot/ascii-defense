// One rule per silhouette. Keep HP, speed, armour and Core loss available
// to the scout and the simulation from the same definitions.
import { rng, shuffle } from '../workshop/rng.mjs';

export const aid = Object.freeze({ heal: 6, period: 20, range: 3 });
export const foes = Object.freeze([
  {
    id: 'infantry', name: 'Infantry', glyph: 'i', color: '#ff9966',
    hp: 15, speed: .085, armour: 0, metal: false, leak: 1,
    description: 'Foot soldiers march in groups.',
    weakness: 'Hit the whole group with explosives or flame.',
  },
  {
    id: 'bike', name: 'Motorcycle', glyph: '>', color: '#ffdf5c',
    hp: 12, speed: .165, armour: 0, metal: true, leak: 1,
    description: 'Fast enough to outrun a falling shell.',
    weakness: 'Rapid gunfire catches bikes before they pass.',
  },
  {
    id: 'truck', name: 'Truck', glyph: 'T', color: '#7ee8ed',
    hp: 38, speed: .095, armour: 0, metal: true, leak: 2,
    description: 'Unarmoured but tougher and faster than infantry.',
    weakness: 'Give guns a long stretch of road to keep firing.',
  },
  {
    id: 'armoured', name: 'APC', glyph: 'A', color: '#91abff',
    hp: 54, speed: .080, armour: 4, metal: true, leak: 2,
    description: 'Armoured carrier. Stops up to 4 damage per bullet. Takes half blast, gas and fire damage, rounded up.',
    weakness: 'Use heavy hits or armour-piercing rounds.',
  },
  {
    id: 'tank', name: 'Tank', glyph: 'H', color: '#c1cd83',
    hp: 84, speed: .055, armour: 8, metal: true, leak: 3,
    description: 'Slow. Stops up to 8 damage per bullet. Takes half blast, gas and fire damage, rounded up.',
    weakness: 'Use armour-piercing rounds or high damage per shot.',
  },
  {
    id: 'medic', name: 'Medic', glyph: '+', color: '#f9f7ed',
    hp: 18, speed: .085, armour: 0, metal: false, leak: 1,
    description: `Heals one infantryman within ${aid.range} tiles for ${aid.heal} HP each second.`,
    weakness: 'Catch the medic and the squad in the same blast.',
  },
].map(Object.freeze));

const byId = new Map(foes.map(f => [f.id, f]));
export const foe = id => byId.get(id);
// Delay the HP climb until trucks have shown up. Scale every unit alike
// so bikes stay fragile and tanks keep their lead even against AP rounds.
const toughness = [1, 1, 1.7, 2.8, 4.5, 6.5];
export const health = (kind, wave = 1) => Math.round(foe(kind).hp * toughness[wave - 1]);

// An army favours foot soldiers, fast vehicles or armoured columns. Its
// formations stay together on a road so the player can see the difference.
// A medic marches inside its squad. Motorcycles can overtake their escort.
const patrol = ['infantry','infantry','bike'];
const squad = ['infantry','infantry','medic','infantry','infantry'];
const convoy = ['truck','infantry','infantry','truck'];
const riders = ['bike','bike','bike','bike'];
const escort = ['armoured','infantry','infantry','medic'];
const column = ['tank','armoured','bike'];
const armour = ['tank','tank','armoured'];
const waves = [
  [['Patrol', patrol, patrol, patrol]],
  [
    ['Foot patrol', convoy, patrol, patrol, patrol],
    ['Bike rush', riders, convoy, riders, patrol],
    ['Trucks', convoy, patrol, convoy, patrol],
  ],
  [
    ['Medics', squad, escort, squad, patrol],
    ['Raiders', riders, escort, riders, convoy, patrol],
    ['Carriers', escort, convoy, escort, patrol],
  ],
  [
    ['Escorts', squad, escort, squad, column, squad],
    ['Bike raid', riders, convoy, riders, column, riders, patrol],
    ['Tanks', column, convoy, escort, column, patrol],
  ],
  [
    ['Infantry', squad, escort, squad, column, squad, escort],
    ['Pursuit', riders, column, riders, convoy, riders, escort, riders],
    ['Tank line', armour, escort, convoy, column, escort, column],
  ],
  [
    ['Assault', squad, column, squad, escort, squad, column, squad, escort],
    ['Blitz', riders, escort, riders, column, riders, convoy, riders, column, riders],
    ['Heavy push', armour, escort, column, convoy, armour, escort, column, riders],
  ],
];

function order(army, wave) {
  const options = waves[wave - 1];
  return options[(army >>> 0) % options.length];
}

export const waveName = (army, wave) => order(army, wave)[0];

export function formation(map, army, wave) {
  const groups = shuffle(order(army, wave).slice(1), army, 'groups/' + wave);
  const lanes = shuffle(Array.from(map.roads, (_,i) => i), army, 'roads/' + wave);
  const march = rng(army, 'spacing/' + wave);
  const queue = [];
  let start = 0;
  for (let i = 0; i < groups.length; i++) {
    const lane = lanes[i % lanes.length];
    const step = wave === 1 ? 15 : 7 + Math.floor(march() * 4);
    groups[i].forEach((kind,j) => queue.push({ kind, lane, at: start + j * step }));
    start += groups[i].length * step + Math.floor(march()*12) + (wave === 1 ? 12 : 4);
  }
  return queue;
}
