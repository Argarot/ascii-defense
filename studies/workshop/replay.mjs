// Share decisions, never frames. Replaying goes through the same purchase and draft checks.
import { family, families, parts, builds } from './catalog.mjs';
import { initial, buy, sell, fit, choose, advance } from './forge.mjs';
import { createBattle, finish } from './simulation.mjs';
import { island } from './islands.mjs';
import { demos } from './demos.mjs';

export const LATEST = 5;
const prefix = '#forge1.';
const invalid = () => { throw new Error('Invalid workshop replay'); };
const validSeed = n => Number.isInteger(n) && n > 0 && n <= 999999;

function showcase(s, build) {
  const map = island(s.seed);
  const reach = family(build.family).range;
  // Two sites covering both roads. Prefer close pairs to keep tower links in reach.
  const scores = map.sites.map((t, site) => {
    const [a,b] = map.roads.map(path => path.filter(p => Math.hypot(p.x-t.x, p.y-t.y) <= reach).length);
    return { ...t, site, score: a+b+Math.min(a,b) };
  });
  const [first] = scores.sort((a,b) => b.score-a.score);
  const second = scores.slice(1).find(t => Math.hypot(first.x-t.x, first.y-t.y) <= 6) ?? scores[1];
  const partner = s.config.version >= 2 && build.family === 'dynamo' ? 'wheel' : build.family;
  return {
    ...s, known: parts.map(p => p.id), wave: 5, scrap: 300,
    towers: [
      { site: first.site, family: build.family, parts: [...build.parts] },
      { site: second.site, family: partner, parts: partner === build.family ? [...build.parts] : [] },
    ],
  };
}

export function start({ seed = 1, army = seed, draw = seed, mode = 'direct',
  starter = families[0].id, build = '', version = LATEST } = {}) {
  if (![seed, army, draw].every(validSeed) || !Number.isInteger(version) || version < 1 || version > LATEST) invalid();
  const config = { seed, army, draw, mode, starter, build, version };
  const preset = builds.find(b => b.id === build);
  if (!preset && build !== '') invalid();
  const s = { ...initial(config), config, actions: [] };
  return preset ? showcase(s, preset) : s;
}

function apply(s, action, battle) {
  const [op, site, id] = action;
  switch (op) {
    case 'buy': return buy(s, site, id);
    case 'sell': return sell(s, site);
    case 'fit': return fit(s, site, id);
    case 'choose': return choose(s, site);
    case 'clear': return s.config.build && s.towers.some(t => t.parts.length) ? { ...s, towers: s.towers.map(t => ({...t, parts: []})) } : s;
    case 'reset': return s.config.build && (s.towers.length || s.scrap !== 400) ? { ...s, towers: [], scrap: 400 } : s;
    case 'wave': {
      if (s.draft || !s.towers.length) return s;
      const b = battle ?? finish(createBattle({ ...s, map: island(s.seed), visual: false, version: s.config.version }));
      const next = advance(s,b);
      if (next === s || !s.config.build) return next;
      return { ...s, hp: next.hp, complete: true };
    }
    default: return s;
  }
}

const sizes = new Map([['buy',3],['sell',2],['fit',3],['choose',2],['wave',1],['clear',1],['reset',1]]);
// Reserve room for every possible remaining paid move, choice and launch.
// Even selling every purchase consumes 15 of the 300 Scrap budget per cycle.
export const atEditLimit = s => s.actions.length >= 440;
export function act(s, action, battle) {
  if (s.complete || !Array.isArray(action) || sizes.get(action[0]) !== action.length) return s;
  if (atEditLimit(s) && (['fit', 'clear', 'reset'].includes(action[0]) ||
      (s.config.build && action[0] !== 'wave'))) return s;
  const next = apply(s, action, battle);
  return next === s ? s : { ...next, actions: [...s.actions, [...action]] };
}

export function replay(config, actions) {
  let s = start(config);
  if (!Array.isArray(actions) || actions.length > 512) invalid();
  for (const action of actions) {
    const next = act(s, action);
    if (next === s) invalid();
    s = next;
  }
  return s;
}

export function encode(s) {
  return prefix + globalThis.btoa(JSON.stringify([s.config, s.actions])).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
}

// Short links to the actual pre-decision states from the pivot study.
// Store the opening moves only. The offer and all consequences are simulated.
const decisions = new Map([
  ['#try/retort', [17001,17104,'retort','retort-glue']],
  ['#try/skipper', [17014,17155,'wheel','wheel-rack']],
]);
export function decode(hash) {
  if (hash === '#try/lanterns') {
    // Wave six of the paired Switchboard loss. Only record legal player moves.
    const gear = (site, ...names) => names.map(name => ['fit', site, 'escapement-' + name]);
    const full = site => [['buy',site,'escapement'], ...gear(site,'throw','fan','pawl')];
    return replay({ seed: 41029, army: 42029, draw: 43029, mode: 'relay', starter: 'escapement', version: 5 }, [
      ['buy',7,'escapement'], ['wave'],
      ['choose',1], ['buy',5,'yoke'], ...gear(7,'pawl'), ['wave'],
      ['choose',1], ['buy',2,'escapement'], ...gear(2,'throw','pawl'), ...gear(7,'throw'), ['wave'],
      ['choose',2], ['buy',11,'escapement'], ...gear(2,'fan'), ...gear(7,'fan'), ...gear(11,'throw','fan','pawl'), ['wave'],
      ['choose',1], ...full(8), ['fit',5,'yoke-fork'], ['wave'],
      ['choose',-1], ...full(0),
    ]);
  }
  if (hash === '#try/switchboard') return replay({ seed: 2, mode: 'relay', starter: 'kiln', version: 4 }, [
    ['buy',8,'kiln'], ['buy',11,'yoke'], ['wave'],
    ['choose',0], ['fit',11,'yoke-fork'], ['wave'],
    ['choose',0], ['buy',4,'kiln'], ['fit',8,'kiln-peel'], ['fit',4,'kiln-peel'], ['wave'],
    ['choose',0], ['buy',10,'kiln'], ['fit',10,'kiln-peel'], ['wave'],
    ['choose',0], ['buy',2,'kiln'], ['fit',2,'kiln-peel'], ['wave'],
    ['choose',1], ['buy',9,'kiln'], ['fit',9,'kiln-peel'],
  ]);
  if (decisions.has(hash)) {
    const [seed,draw,starter,id] = decisions.get(hash);
    return replay({ seed, army: seed, draw, starter, version: 4 }, [
      ['buy',8,starter], ['buy',10,starter], ['wave'], ['choose',0],
      ['fit',8,id], ['fit',10,id], ['wave'],
    ]);
  }
  if (hash?.startsWith('#build/')) {
    const build = builds.find(x => x.id === hash.slice(7));
    return build ? start({ ...demos[build.id], build: build.id, starter: build.family }) : null;
  }
  if (!hash?.startsWith(prefix) || hash.length > 32768) return null;
  try {
    const [config, actions] = JSON.parse(globalThis.atob(hash.slice(prefix.length).replaceAll('-','+').replaceAll('_','/')));
    if (!config || typeof config !== 'object' || !Object.hasOwn(config,'version')) return null;
    return replay(config, actions);
  } catch {
    return null;
  }
}
