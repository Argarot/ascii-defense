# What makes a battle of ASCII Defence worth replaying?

**Phase I closed · 2026-12-23 · [D78–D81](../ROADMAP.md#decisions)**

Defend a living mechanical island drawn in type. Read the roads, combine
familiar equipment in unexpected ways and watch an ordinary tower turn a
losing fight around. A player should want another battle even after they
have unlocked everything.

This is the creative direction for a substantial redesign. The
[current build](../PRD.md) is evidence. Its roster, balance and artwork
can change. [Phase II](one-battle.md) records the battle decisions and
narrows the open questions below. [Current priorities and releases](../ROADMAP.md).

## Where the player creates

The player invents a defence on the battlefield. Give them a small set of
understandable behaviours that can recur across towers, enemies, relics
and terrain. A player who recognises an interaction should be able to
exploit it in a new setting. Random opportunities can change a plan while
leaving room for judgement and recovery.

Imagine two streams of enemies. When they merge before a bend, a gunner
covering both stretches can carry the defence. Move the junction downstream
and half the enemies bypass that gun. It might now break up the first pack
early so a second position can finish both streams. The telling difference
is what the player watches, fears and buys next. This is a design example,
not a playtest result or a prescribed tower.

Tower Dominion inspired the pleasure of making an ordinary tower exceptional.
Daniil found that different openings eventually converged. Infinitode 2
made him weigh immediate survival against future gain, but investing in
favourites discouraged switching. Preserve those pleasures while protecting
late variety and the ability to try unfamiliar equipment. A collection,
recipe book or currency balance should never be required to enjoy wave one.

## The moment the art must sell

A pack passes a landmark it never reached before. The player commits their
last Scrap. A mechanism engages, its firing rhythm changes and the next
pack breaks before the landmark. For a moment the road to the Core lies
empty. Give that relief time to register. Daniil also enjoyed the timing
and spectacle of an occasional active ability. Its delivery remains open.

Aim for a living mechanical miniature. Natural landmarks make islands
recognisable. Articulated parts reveal what the machines do. Prioritise the
threat, intervention and result over decorative motion or overlapping
effects. A viewer should be able to follow that sequence even with sound off.

Keep the [visual direction](visual-direction.md) central to the redesign,
including one dense global glyph grid, phased motion targeting at least 30
visible updates per second and a tilted, pannable island. Timing, palette
and individual effects still need evaluation. Keep activity screens separate.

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
  of a spectacular build. Protect strategic variety in ordinary runs even
  when that means limiting how reliably a favourite build can be assembled.
- **Terrain.** Keep the island full while making good positions matter.
  [Cosmetic relief and foundations](terrain-and-progression.md#foundations)
  replace mechanical elevation. The percentage ready at the start is open.
- **Pacing.** Continuous waves with voluntary early calls after sufficient
  clearance. Reward time saved and drop the separate proposed clear bonus.
  No ordinary gameplay actions while paused. Use the [three speed roles](build-one.md#first-playtest)
  from the first playtest. Keep the earlier 25–40 minute full-battle estimate
  provisional until the slow setting is calibrated.

## Between battles

- Each battle stands on its own. Prefer choosing an island and playing
  immediately. Use a standard Core in normal play. Alternative Cores could
  belong in special modifiers or a future editor.
- A cycle gives continuity. Both victory and defeat move it forward. Allow
  extraordinary temporary power while preserving long-term progress across
  resets. Leave the mechanism, duration and rewards open.
- The game should remain compelling after all unlocks. A permanent unlock
  should never teach players to avoid experimenting. Preserve the tension
  of risking resources for future gain even for veterans if an economy
  returns. Combat must first stand on its own.

## Reopened or undecided

**Parked means no implementation commitment.** This takes precedence over
earlier plans wherever they assume the following systems. Preserve the
ideas for comparison. Revisit one only when a specific player decision
needs it and a simpler approach falls short.

| Area | Ideas set aside | Reason |
| --- | --- | --- |
| Economy | Miners, ore tiers, shards, laboratories, aspects, direct research | Several ways to make the same trade. A permanent reward alone loses value after the last unlock. |
| Progression | Separate or combined research and Forge, fixed blueprints, acquisition and enemy affinities | A second unlock tree can repeat the first. More unlocks can dilute interesting drops. |
| In-battle discoveries | Exact [relic shapes and fusion](identity-and-relics.md), three-shard recipes, sockets, imprints, standalone doctrines and consumable loadouts | Keep the goal of discovering interactions. Which rules help the player improvise remains open. |
| Setup and challenge | Core components and selection, Heat, Variants, enemy responses to research, cycle extensions and escalation rules | Avoid compulsory setup and penalties for learning. Territory competition and a strategic arms race are out of the current direction. |
| World and terrain | [Tilesmith and minted terrain](tiles-and-ground.md), full-map editor, biome effects, technology-specific terrain bonuses and world map rules | Authorship during a battle comes first. Compare [cell generation](../lab/cell-islands.md) independently of player-made terrain. |

These are design hypotheses, not a development queue. Avoid grind,
paid relief from friction, excessive currencies and mandatory housekeeping.
The [Phase II conclusions](one-battle.md) take precedence for the redesign.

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
