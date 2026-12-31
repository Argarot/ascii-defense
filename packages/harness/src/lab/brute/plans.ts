import { PLAYABLE_TOWERS, type TowerKind } from '@ascii-defense/engine';
import type { Policy } from './policy';

export type Plans = Record<string, Policy>;
const solo = (kind: TowerKind): Policy => ({ repeat: [kind] });

const starter: Plans = {
  Tesla: solo('tesla'),
  Cannon: solo('cannon'),
  TG_CT: { opening: ['tesla', 'gun'], repeat: ['cannon', 'tesla'] },
  TG_C: { opening: ['tesla', 'gun'], repeat: ['cannon'] },
  TC: { repeat: ['tesla', 'cannon'] },
  CT: { repeat: ['cannon', 'tesla'] },
  CG_T: { opening: ['cannon', 'gun'], repeat: ['tesla'] },
};

const all = PLAYABLE_TOWERS;

const exploit: Plans = {
  TT_CT: { opening: ['tesla', 'tesla'], repeat: ['cannon', 'tesla'] },
  TT_C: { opening: ['tesla', 'tesla'], repeat: ['cannon'] },
  TTC: { repeat: ['tesla', 'tesla', 'cannon'] },
  TTT_C: { opening: ['tesla', 'tesla', 'tesla'], repeat: ['cannon'] },
};

const balanced = { repeat: ['tesla', 'cannon', 'gun'], rank: 'balanced' } as const;

// Compare distinct openers to base spam and pairs. Keep the ranking explicit.
function finalists(): Plans {
  const policies: Plans = {
    TCG: balanced, Tesla: solo('tesla'), TC: starter.TC,
    TCG_path: { ...balanced, rank: 'dwell' },
    TTCG: { repeat: ['tesla', 'tesla', 'cannon', 'gun'], rank: 'balanced' },
  };
  const triples = cycles(true);
  for (const name of [
    'tesla+cannon+pump', 'cannon+gun+pump', 'tesla+pump+cannon',
  ]) policies[name] = triples[name];
  return policies;
}

function subsets(): Plans {
  const policies: Plans = { TCG: balanced };
  for (let mask = 1; mask < 7; mask++) {
    const repeat = balanced.repeat.filter((_, i) => mask & 1 << i);
    policies[repeat.join('+')] = { repeat, rank: 'balanced' };
  }
  return policies;
}

function sensitivity(): Plans {
  const policies: Plans = {
    TCG: balanced,
    casual: { ...balanced, seconds: 10, rank: 'merge', stop: 8 },
  };
  for (const rank of ['coverage', 'merge', 'runnerUp', 'dwell'] as const) {
    policies[rank] = { ...balanced, rank };
  }
  for (const seconds of [1, 10, 30]) policies[seconds + 's'] = { ...balanced, seconds };
  for (const stop of [6, 8, 10, 12]) policies['stop-' + stop] = { ...balanced, stop };
  return policies;
}

function replication(): Plans {
  const { TCG, dwell, casual, 'stop-10': ten } = sensitivity();
  return { TCG, dwell, ten, casual };
}

function ranks(list: Plans): Plans {
  const policies: Plans = {};
  for (const rank of ['balanced', 'coverage', 'merge'] as const) {
    for (const [name, p] of Object.entries(list)) policies[name + '-' + rank] = { ...p, rank };
  }
  return policies;
}

function cycles(triples: boolean): Plans {
  const policies: Plans = {};
  for (const a of all) {
    for (const b of all) {
      if (triples) {
        for (const c of all) policies[[a, b, c].join('+')] = { repeat: [a, b, c], rank: 'balanced' };
      } else {
        policies[a + '+' + b] = { repeat: [a, b] };
      }
    }
  }
  return policies;
}

// Concentrate a longer search on the Cannon and Tesla openers, and
// allow a cheap Gunner anywhere after the first purchase. Compare exact
// geometric lengths against the simpler lane-count rule on identical maps.
function fours(): Plans {
  const policies: Plans = {};
  const pool = ['gun', 'cannon', 'tesla'] as const;
  for (const rank of ['balanced', 'dwell'] as const) {
    for (const a of ['tesla', 'cannon'] as const) {
      for (const b of pool) for (const c of pool) for (const d of pool) {
        const repeat = [a, b, c, d];
        policies[rank + '-' + repeat.join('+')] = { repeat, rank };
      }
    }
  }
  return policies;
}

export function plans(mode: string): Plans {
  switch (mode) {
    case 'target': return { TCG: balanced };
    case 'finalists': return finalists();
    case 'subsets': return subsets();
    case 'sensitivity': return sensitivity();
    case 'replication': return replication();
    case 'pairs': return cycles(false);
    case 'triples': return cycles(true);
    case 'fours': return fours();
    case 'starter': return starter;
    case 'exploit': return ranks(exploit);
    case 'solo': return Object.fromEntries(all.map(k => [k, solo(k)]));
    default: throw new Error('Unknown experiment ' + mode);
  }
}
