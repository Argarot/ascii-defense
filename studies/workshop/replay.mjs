// Share decisions, never frames. Replaying goes through the same purchase and draft checks.
import { family, families, parts, builds } from './catalog.mjs';
import { initial, buy, sell, fit, choose, advance } from './forge.mjs';
import { createBattle, finish } from './simulation.mjs';
import { island } from './islands.mjs';

export const LATEST = 3;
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
      if (s.draft) return s;
      const b = battle ?? finish(createBattle({ ...s, map: island(s.seed), visual: false, version: s.config.version }));
      const next = advance(s,b);
      if (next === s || !s.config.build) return next;
      return { ...s, hp: next.hp, complete: true };
    }
    default: return s;
  }
}

const sizes = new Map([['buy',3],['sell',2],['fit',3],['choose',2],['wave',1],['clear',1],['reset',1]]);
export function act(s, action, battle) {
  if (s.complete || !Array.isArray(action) || sizes.get(action[0]) !== action.length) return s;
  const next = apply(s,action,battle);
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
  return prefix + btoa(JSON.stringify([s.config, s.actions])).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
}

export function decode(hash) {
  if (!hash?.startsWith(prefix) || hash.length > 32768) return null;
  try {
    const [config, actions] = JSON.parse(atob(hash.slice(prefix.length).replaceAll('-','+').replaceAll('_','/')));
    if (!config || typeof config !== 'object' || !Object.hasOwn(config,'version')) return null;
    return replay(config, actions);
  } catch {
    return null;
  }
}
