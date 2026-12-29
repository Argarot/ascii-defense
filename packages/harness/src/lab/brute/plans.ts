import { TOWERS, type TowerKind } from '@ascii-defense/engine';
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
  CF_T: { opening: ['cannon', 'frost'], repeat: ['tesla'] },
};

const all = Object.keys(TOWERS) as TowerKind[];

const exploit: Plans = {
  TT_CT: { opening: ['tesla', 'tesla'], repeat: ['cannon', 'tesla'] },
  TT_C: { opening: ['tesla', 'tesla'], repeat: ['cannon'] },
  TTC: { repeat: ['tesla', 'tesla', 'cannon'] },
  TFC: { repeat: ['tesla', 'frost', 'cannon'] },
  TCF: { repeat: ['tesla', 'cannon', 'frost'] },
  TFC_C: { opening: ['tesla', 'frost'], repeat: ['cannon'] },
  TTT_C: { opening: ['tesla', 'tesla', 'tesla'], repeat: ['cannon'] },
  TTFC: { repeat: ['tesla', 'tesla', 'frost', 'cannon'] },
};

const balanced = { ...exploit.TCF, rank: 'balanced' } as const;

// Seven three-buy lists survived the narrow screen. Include the strongest
// base spam and pair as controls. Keep placement explicit across comparisons.
function finalists(): Plans {
  const policies: Plans = {
    TCF: balanced, Tesla: solo('tesla'), CF: { repeat: ['cannon', 'frost'] },
    TCF_path: { ...balanced, rank: 'dwell' },
    TTFC_path: { ...exploit.TTFC, rank: 'dwell' },
    TTCF: { repeat: ['tesla', 'tesla', 'cannon', 'frost'], rank: 'balanced' },
  };
  const triples = cycles(true);
  for (const name of [
    'cannon+frost+pump', 'cannon+pump+frost', 'pump+cannon+frost',
    'tesla+cannon+pump', 'cannon+gun+pump', 'tesla+pump+cannon',
  ]) policies[name] = triples[name];
  return policies;
}

function subsets(): Plans {
  const policies: Plans = { TCF: balanced };
  for (let mask = 1; mask < 7; mask++) {
    const repeat = balanced.repeat.filter((_, i) => mask & 1 << i);
    policies[repeat.join('+')] = { repeat, rank: 'balanced' };
  }
  return policies;
}

function sensitivity(): Plans {
  const policies: Plans = {
    TCF: balanced,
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
  const { TCF, dwell, casual, 'stop-10': ten } = sensitivity();
  return { TCF, dwell, ten, casual };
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

// Concentrate a longer search on the strongest repeatable openers, and
// allow a cheap Gunner anywhere after the first purchase. Compare exact
// geometric lengths against the simpler lane-count rule on identical maps.
function fours(): Plans {
  const policies: Plans = {};
  const pool = ['gun', 'cannon', 'frost', 'tesla'] as const;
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
    case 'target': return { TCF: balanced };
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
