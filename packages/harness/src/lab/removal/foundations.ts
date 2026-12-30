import {
  Battle, BRANCH_COST, START_SCRAP, TICK_HZ, TOWERS, WAVE_INCOME,
  type BattleAction, type Island, type Population, type TowerKind,
} from '@ascii-defense/engine';
import { sweepLimit } from '../crossingSweep';
import { arsenalMap, type rankSites } from '../crossingSweepArsenal';

type Site = ReturnType<typeof rankSites>[number];

/** The scoring copy lets the arsenal search all four facings on rough land.
 * Every purchase still goes through Battle on the untouched island. */
export function foundationBoard(island: Island, opener: 'tesla' | 'cannon' = 'tesla') {
  const scoring = arsenalMap({
    ...island, cells: island.cells.map(c => c === 'rough' ? 'ready' : c),
  });
  const sites = (kind: TowerKind, terrain: 'ready' | 'rough'): Site[] => scoring.sites(kind, null)
    .filter(s => !s.prism && s.score > 0 && island.cells[s.cell] === terrain);
  const first = sites(opener, 'ready')[0];
  const fee = new Battle(island).snapshot().foundationCost;
  function candidates(kind: TowerKind, depth = 2): { ready: Site[]; rough: Site[] } {
    const ready = sites(kind, 'ready').filter(s => s.cell !== first.cell).slice(0, depth);
    const rough = sites(kind, 'rough').slice(0, depth);
    if (ready.length !== depth || rough.length !== depth)
      throw new Error('Need ' + depth + ' firing sites per terrain for ' + kind + ' on ' + island.seed);
    return { ready, rough };
  }
  return { island, sites, candidates, fee, opener };
}

/** Only the second purchase can use a foundation. Enumerate both short
 * lists so a player can decline the branch. The long list keeps buying. */
export function playFoundation(map: ReturnType<typeof foundationBoard>, army: Population,
  weapon: TowerKind, site: Site, tail: 'stop' | 'upgrade' | 'repeat', cap = 3) {
  if (!Number.isSafeInteger(cap) || cap < 3) throw new Error('Expected at least three towers');
  const battle = new Battle(map.island, army);
  const order = (action: BattleAction) => {
    const error = battle.command(action);
    if (error) throw new Error(error + ' on seed ' + map.island.seed);
  };
  const used = new Set<number>();
  const tesla = map.opener === 'tesla';
  const loop: TowerKind[] = tesla ? ['tesla', 'cannon', 'frost'] : ['cannon', 'pump', 'gun'];
  let upgraded = false;
  const interval = 2 * TICK_HZ;
  const limit = sweepLimit(army);
  let spent = 0;
  for (let tick = 0; tick <= limit; tick += interval) {
    const frame = battle.snapshot();
    if (frame.phase === 'won' || frame.phase === 'lost') {
      const bounty = frame.scrap + spent - START_SCRAP - WAVE_INCOME * (frame.wave - 1);
      return { frame, spent, bounty, inputs: battle.inputs };
    }
    let cash = frame.scrap;
    while (used.size < cap || tail === 'repeat') {
      const second = used.size === 1;
      const kind = second ? weapon : loop[used.size % loop.length];
      const foundation = second && map.island.cells[site.cell] === 'rough';
      const cost = TOWERS[kind].cost + (foundation ? frame.foundationCost : 0);
      if (cash < cost) break;
      const next = second ? site : map.sites(kind, 'ready').find(s => !used.has(s.cell));
      if (!next) break;
      const { cell, facing } = next;
      if (foundation) order({ type: 'foundation', cell });
      order({ type: 'build', kind, cell, facing });
      used.add(cell);
      spent += cost;
      cash -= cost;
    }
    if (used.size === cap && tail === 'upgrade' && !upgraded && cash >= BRANCH_COST) {
      const cell = [...used][tesla ? 0 : 2];
      order({ type: 'specialise', cell, branch: tesla ? 'surge' : 'pierce' });
      upgraded = true;
      spent += BRANCH_COST;
    }
    if (!tick) order({ type: 'start' });
    for (let i = 0; i < interval; i++) battle.step();
  }
  throw new Error('Battle timed out on ' + map.island.seed);
}
