# ASCII Defense · Identity and relics

**Design discovery, updated 2026-12-21 · [Roadmap D58–D63](../ROADMAP.md#decisions)**

**Earlier exploration.** The [creative brief](redesign-brief.md#reopened-or-undecided)
and [battle decisions](one-battle.md#discoveries-and-intervention)
take precedence over the economy, tile, relic, socket and doctrine
assumptions below.

This records the direction Daniil chose for a future design. The
[PRD](../PRD.md) still describes the existing game and planned rework.
No gameplay work, prototypes or changes to the release defaults are authorized.
Examples illustrate decisions. Values, names and drop rates remain open.

## The feeling we're after

> I found a build I'd never tried because this map made me see it.

The map presents a problem. The player spots a possibility, then finds a way
to exploit it with the tools that actually drop. We want players to take equal
pride in reading the terrain and discovering a surprising build.

| Pillar | What it means in play |
| --- | --- |
| Spatial strategy | A prime build cell can hold a tower or make several others stronger. |
| Build discovery | A drop can change which part of the map is worth defending most heavily. |
| Economic tension | Buying a miner now means facing the next wave with less firepower. |
| Meaningful progression | Research makes existing tools stronger and opens new ways to play. |
| Player agency | Players influence generation and unlock ways to change the rules. |
| Earned absurdity | When luck, positioning and commitment align, let extraordinary builds break the usual power curve. |

### The nine-cell test

Imagine finding nine buildable cells in a square. Put a cannon in the middle,
imprint attack speed underneath it, then give up all eight surrounding tower
positions to point eight more speed relics at it. You needed the terrain,
nine matching relics, the right shapes and either an empty socket or a
full central relic with an Imprint modifier.

```text
×  │  ×      Each outer glyph is a speed relic.
–  C  –      C is the cannon on the imprinted cell.
×  │  ×      Every pattern reaches the centre.
```

At an illustrative +30% per source, the result is **+270% attack speed**,
or **3.7 times the original firing rate**. Let the player enjoy it. The
generator needn't promise this square on any given run.

Balance around ordinary runs. Make exceptional power legible in the action
and statistics. Investigate a strategy when it reliably crowds out other
choices across maps. Look at access, setup costs and sacrificed alternatives
before weakening the payoff. A spectacular outlier alone is no reason for a cap.

## The standard run

1. **Prepare.** Manage the active pool of minted tiles. Equip consumables
   from a catalogue larger than the available slots. Select any applicable
   researched ruleset options.
2. **Read the map.** A fresh map draws eligible tiles from the
   [standard pool](tiles-and-ground.md#standard-generation-and-the-editor).
   A minted copy can appear at most once, with no guaranteed appearances.
   Show the entire layout before wave one. Roads stay fixed. The player
   adapts by building, opening cells and using the drops the run provides.
3. **Spend Scrap.** Towers, upgrades and miners compete for the same money.
   A miner extracts tiered ore for future use. Ore cannot be spent in combat.
4. **Adapt.** Make room for local relics, exploit terrain opened by combat
   and develop a build around the run's opportunities.
5. **Win.** Beat the final wave, then choose whether to finish or continue
   into endless play.

### Crystals and scarce cells

The playtest found value in scarce positions. [D73](terrain-and-progression.md#foundations)
keeps height cosmetic and opens rough ground through foundations.
The proposed replacement for prospecting treats a crystal
as a stationary enemy with the **lowest automatic targeting priority**.
Towers with spare shots gradually open possibilities. Manual targeting
orders are unnecessary.

A crystal can open its own cell, give a reward or unlock a different cell.
Clicking it should show its effect and destination, where applicable, in the
side panel. A linked unlock could make a quiet lane valuable to a crowded one.
The exact cost in time and how to handle idle periods between waves need study.

### Progression between runs

Stockpile ore for permanent research or spend it on consumables for a future
loadout. Aim for noticeable permanent power gains alongside more strategic
options. Veterans should outgrow earlier challenges while still having
meaningful placement and mining choices on appropriate difficulties.

[Core components and Heat](terrain-and-progression.md#progression-and-core-choices)
give research a role in run setup. The earlier **Variants** concept covers
optional changes to how a run works.
They can be easier, harder or simply different. Candidate settings include
fixed or generated layouts, tower availability, permanent research and
extra bonuses. Which settings belong in the base game, how they combine
and how they affect rewards are open.

## Three different roles

| System | When the player gets it | What it does |
| --- | --- | --- |
| Consumables | Buy between runs and choose a limited loadout before the run | Provide active tools the player planned to bring. |
| Relics | Research unlocks types in the loot pool. Ordinary drops surprise the player and bosses offer one of three. | Occupy space and boost local stats. Include dedicated mining relics as well as combat relics. |
| Doctrines | Drafting during the run is the current preference. Timing is provisional. | Change how the game behaves. For example, a doctrine might turn overkill into splash damage. |

## Relics on the board

- **Type** determines the stat. Research unlocks a type for possible drops
  and improves its power. Unlocking a type never guarantees a copy each run.
- **Shape** determines which neighbours get that full researched bonus.
  A small footprint can be just as powerful on one cannon as a complete ring.
- **Rarity** can distinguish relic types and special modifier drops. Keep the
  exact relationship between shape frequency and type rarity open. The glyph
  already communicates coverage.
- **Space** is the cost of a deployed relic. It occupies an ordinary build
  cell that could have held a tower. Every applicable source stacks additively
  with others of the same stat, including identical auras and an imprint.

### Read the footprint from the glyph

```text
   –         │         +         ×         *
  ···       ·■·       ·■·       ■·■       ■■■
  ■R■       ·R·       ■R■       ·R·       ■R■
  ···       ·■·       ·■·       ■·■       ■■■
   2         2         4         4         8
```

`R` occupies the centre. Each square marks an affected neighbour. These five
readable shapes replace the earlier idea of fractional stat power or arbitrary
sets of lit cells.

### Movement and fusion

Placement, pickup, relocation and activation are free and immediate, including
during combat. Moving support along a lane is legitimate active play. It
requires available cells. Watch whether this becomes essential on ordinary
difficulties. **Fusion happens in inventory only**, consumes ingredients and
costs no Scrap. There is no placement fee to reset by fusing.

The working recipes combine complementary shapes of the **same type**.

| Inputs | Result |
| --- | --- |
| Horizontal `–` and vertical `│` | Cross `+` |
| Cross `+` and diagonal `×` | Full ring `*` |

Two separate Accelerators can both boost one cannon. Fusing them frees a
cell and spreads support, but the cannon can lose one bonus. That makes
completion a choice even when all the pieces are available.

### Modifier drops

Modifiers transform a relic. Recipes have a minimum coverage requirement.
A larger footprint can pay for a smaller recipe. Line and Expansion requirements
remain illustrative. Imprint requires a full ring.

| Modifier | Example minimum | Direction |
| --- | --- | --- |
| Rotate | 2 | Common loot only. Swap `–` with `│` or `+` with `×`. No free rotation or guaranteed starter copy. |
| Line | 2 | Extend along an axis. Exact length and orientation rules remain open. |
| Imprint | 8 | Combine with a full `*` in inventory. Apply the prepared imprint to a cell with capacity. |
| Expansion | 8 | A possible legendary drop that reaches beyond the immediate neighbours. |

An **imprint** remains on the cell for the run, affects only its occupant
and stacks with nearby auras. A socket can accept any relic shape directly.
See [ground and capacity rules](tiles-and-ground.md#an-imprint-stays-with-the-cell)
for the two ways to imprint. Inventory limits, modifier combinations and
other modifier timings remain open. Defer dual relics.

## Where to resume

Read [Cells, the Tilesmith and special ground](tiles-and-ground.md) for
the follow-up decisions and [the discussion roadmap](discussion-roadmap.md)
for the next topics. The [handoff](../HANDOFF.md) records current scope.
