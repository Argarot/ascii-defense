# Discussion roadmap

**2026-12-21 · Planning only** · [Current handoff](../HANDOFF.md)

Start from the working game. For each topic, show what already exists,
identify a specific conflict with the [design pillars](identity-and-relics.md),
and explain the benefit and cost of changing it. Keep existing behaviour
where it serves the goal. Record decisions separately from suggestions.
Specialists may review the design under the [working agreement](../../AGENTS.md#collaborate-on-design).
Implementation remains on hold.

## Strategic priorities

Resume with [how towers fire at low roads](terrain-and-progression.md#next-discussion).
Then examine foundations on socketed or imprinted ground. Keep the 15 px
rise and corner sub-tiles as proposals for comparison.

Before detailed screen design, use the [existing pillars](identity-and-relics.md#the-feeling-were-after)
to test decisions where two goals pull in different directions. The following
are discussion prompts, with no answers assumed.

- **During a wave.** Consider a two-lane defence where a player can move
  a relic once to rescue a lane or shuttle it repeatedly to save Scrap.
  Establish how much attention a standard run should demand.
- **Between runs.** Consider a narrow defeat that earns the last barrier
  for a tile. Decide how quickly players should be able to retry and how
  much preparation they should expect.
- **After long-term investment.** Consider a veteran who owns many copies
  of a favourite tile. Decide how much uncertainty should remain in their
  opening build and first mining decision.

Keep settled mechanics in place while discussing these priorities. Defer
exact numbers, artwork and controls until the experience is clear.

## 1. Visual identity and rendering

[Visual direction and reference frames](visual-direction.md) record the
agreed battlefield grid, motion, camera, selection and map sizing. During
a future technical review, assess the existing renderer against a crowded
board at normal size. Specify hardware, board load, game speed and frame
pacing. Check save and resume across display sizes. Exact map dimensions
belong with the generation discussion.

## 2. Interface and menus

Use [separate activity screens](visual-direction.md#separate-activity-screens).
Show the three visual treatments before asking for a choice.

Walk through the existing title, run setup, Workshop, Codex, settings and
results. Map the journey from collecting a reward to researching, upgrading
cells, minting a tile and starting the next run. Compare a terminal UI with
a hybrid approach using browser controls. Examine mouse, keyboard, pause,
accessibility and information density.

**Outcome:** screen hierarchy and representative layouts. Include a busy
battlefield, a selected tower explaining its stat sources, relic movement
and fusion, a crystal destination, and the Tilesmith.

## 3. Persistent progression and player ownership

Trace a new profile through the first win and into late research. Reconcile
the existing unlock tree with permanent power, Variants, miner rewards,
lootboxes, cell upgrades, consumables and crafting costs. Decide rewards
on defeat and the economic boundaries for custom maps.

Review [current persistence](../../packages/app/src/persistence.ts). Decide
target platforms, local profiles, storage, backups, export and import,
save migration, map sharing and whether cloud sync is worth pursuing.
Preserve the distinction between a profile and an active run.

**Outcome:** ownership rules, resource flows, progression milestones and a
compatibility policy for existing saves and player creations.

## 4. Battlefield and map generation

Keep the existing 5×5 geometry, edge rules, seeded generation, Core and lane
guarantees as the baseline. Compare scattered and clustered pads. Examine
how [authored tiles](tiles-and-ground.md) enter a valid map without losing
their terrain. Review default terrain, ore, crystals, barriers and editor
validation. Explore translating generic roads and barriers into existing
road connections before replacing any routing logic.

**Outcome:** specific changes to generation and validation, with examples
of layouts that must still work.

## 5. Combat and the run

Audit the current tower roster, branching upgrades, targeting, enemies,
bosses, waves, difficulty, Core and active abilities against the proposed
relic system. Review existing relics for effects that could become doctrines.
Settle how doctrines enter play, how consumables are equipped and used, and
whether enemy interactions justify selective gates.

**Outcome:** identify what to keep, adapt, repurpose or retire and give a
reason for each proposed change.

## 6. Consolidate before building

Compare the agreed design with the running game and the pending rework in
[PRD §32](../PRD.md). Prepare targeted PRD revisions, a visual specification,
an architecture review, a progression and economy model, and an ordered
implementation plan with acceptance criteria. Agree on scope with Daniil.

| When to decide | Examples |
| --- | --- |
| Before substantial development | Visual and camera constraints, platforms, UI structure, save compatibility, resource ownership, terrain rules and how the progression systems interact |
| Before the affected feature | Specific research branches, doctrine and consumable lists, recipes, editor tools, Variants and roster revisions |
| During authorized tests | Costs, drop rates, cell density, wave curves, effect intensity and timing |

**Proposed first playable milestone.** Reuse existing content to test a
complete loop across several runs. Play a small roster on a legible board,
place and fuse relics, use special ground, mine ore, collect cells, spend
rewards and mint a tile that can appear in a later run. Assess that loop
before scaling up content production.
