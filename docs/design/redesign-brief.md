# What makes a run of ASCII Defence worth replaying?

**Design checkpoint · 2026-12-22 · [D73–D76](../ROADMAP.md#decisions)**

The brief is a substantial redesign with a near-complete graphical overhaul.
Use the current game to learn what works. Its tower roster, balance and
art direction are all open to change. Keep implementation on
[hold](../HANDOFF.md).

## Start here next time

Compare the same moment in each reference game through Daniil's experience.
A wave is getting dangerously close, there is enough money for one purchase,
and the player has spotted an unexpected opportunity. What would they notice,
choose and see happen in ASCII Defence? Follow that decision into the late
game and the next run. Bring a recommendation and the trade-off before
opening another mechanics discussion.

| Reference | What to carry forward | Risk to avoid |
| --- | --- | --- |
| Tower Dominion | Terrain, adapting to a draft and discovering an interaction that makes an ordinary tower extraordinary | Different openings that all accumulate the same winning late build |
| Infinitode 2 | Readable management screens, the risk of buying a miner, tiered ore, deep research and a collection that shapes future maps | Investment in favourites making a newly tried tower feel useless for hours |
| ASCII Defence | A player recognises a formation they minted, reads the rest of a generated island and exploits an unexpected combination on it | A collection of systems the player must administer before the defence gets interesting |

The last row is a working example of the game's own identity. A minted
tile is never guaranteed. Keep that first run rewarding even without a
collection. Use the references to understand experiences. Avoid building a feature
checklist.

## The moment the art must sell

Enemies advance further every wave. A player recognises the danger, buys
an upgrade or triggers an occasional active ability, then watches the
defence push the front back. Give that relief time to register. A player
may already be thinking about risking their next Scrap on a miner.

Treat the [visual direction](visual-direction.md) as central to the pitch.
A dense, animated global character grid, a tilted and pannable island and
readable effects should show the danger, the intervention and its payoff
even in a busy fight. Keep at least 30 visible motion updates per second
as the target. Separate activity screens should make progression legible
without requiring a codex. Reuse working internals where they help.
Settle the experience before camera tuning or a tower-by-tower art pass.

## Agreed design targets

- **Commitment with room to pivot.** Early choices shape the run. A change
  of direction stays viable in the middle and late game, getting more
  expensive the longer the player waits. Measure the cost against income
  when testing. No refund rate has been chosen for the redesign.
- **Interactions carry the late game.** Raw tower strength can carry early
  waves. By late game, unsupported towers should struggle even fully
  upgraded. A well-supported basic gunner can outdo an expensive launcher.
  Preserve both concentrated builds and distributed defences. They should
  feel different to play, including how each recovers from danger.
- **Difficulty.** Exceptional tower combinations and placement alone can
  win Standard without relics or doctrines. That feat should be almost
  impossible on Hard. A specific lucky drop should not become the only
  exciting route. Keep the [earned absurdity](identity-and-relics.md#the-feeling-were-after)
  of a spectacular build.
- **Terrain.** Keep the island full while making good positions matter.
  [Cosmetic relief and foundations](terrain-and-progression.md#foundations)
  replace mechanical elevation. The percentage ready at the start is open.
- **Pacing.** Continuous waves with voluntary early calls after sufficient
  clearance. Reward time saved and drop the separate proposed clear bonus.
  No ordinary gameplay actions while paused. Explore 1×, 2× and 3× with
  2× typical and roughly 25–40 minutes at 1×. Exact pacing, mining
  compensation and any crafting pause still need testing.

## Reopened or undecided

The previous [relic patterns](identity-and-relics.md) and
[socket rules](tiles-and-ground.md) are alternatives under review. The
latest candidate uses three shards from the start, any triple valid,
probably unordered. Three identical shards might create a Core effect.
Other relics could cover all eight neighbours. Placed relics would live
on the map. Direct use of a shard in a socket is another possibility.

Enemy affinities, rare finds, pickup deadlines, limited inventory, ore
salvage, research gates and whether separate doctrines add value remain
unsettled. Test whether any proposed system changes a player's decisions
enough to justify learning it. Avoid compulsory grinding, paid relief
from friction and excessive currencies or menus.

Water near a Laser and mountains near a vein are examples to explore.
Whether terrain replaces Core bonuses, and whether effects are innate or
chosen through upgrades, remain open. Revisit free Tilesmith scenery if it
ever gains economic value.

## What the current game taught us

The following observations at [b84bdb6](https://github.com/Argarot/ascii-defense/commit/b84bdb6eca46666f591e901efdfdb7e8a4c1f624)
are diagnostic. They set no balance target or development queue.

- In paired Standard trials, a first gun favouring converging lanes won
  59 seeds the road-coverage opening lost. The reverse happened twice.
  Delaying the Refinery until after the first Bolt's upgrades changed
  only two outcomes in 240. Both placements used simple rules.
- On 60 Standard seeds declining all natural relics, a scripted mixed
  defence won 50 and a repeated Gatling–Piercing–Railbore line won 57.
  The mixed line won zero on current Grim with base unlocks. Grim is
  only a proxy for Hard. These scripted results cannot measure enjoyment.
- Across 400 default 7×5 Standard maps, the opt-in pad rule left about a
  third of road tiles without a ready site. A hypothetical 35% ready
  mask over ordinary ground left 19 of 11,705 such tiles empty. On 31
  maps one missing ground conversion could complete a roadside 3×3.
  This was a geometry check with no combat, foundation prices, custom
  tiles or new island art. 35% is an example only.
- One verified interaction to remember if the existing Frost survives
  the redesign. The Core and Absolute Zero intervals add to seven
  pulses, slower than either alone. See the
  [stat calculation](../../packages/engine/src/sim/defs.ts) and
  [pulse logic](../../packages/engine/src/sim/sim.ts). No fix was made.

Use specialist critique and small matched tests to challenge proposals.
Player observation still decides whether a strategy feels different and
whether a comeback is satisfying. Stop adding rules when existing ones
already deliver that experience.
