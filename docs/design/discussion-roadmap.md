# Discussion roadmap

**2026-12-20 · Planning only** · [Current handoff](../HANDOFF.md)

Start from the working game. For each topic, show what already exists,
identify a specific conflict with the [design pillars](identity-and-relics.md),
and explain the benefit and cost of changing it. Keep existing behaviour
where it serves the goal. Record decisions separately from suggestions.
This agenda gives no authorization to build or delegate.

## 1. Visual identity and rendering

**Starting brief.** Daniil wants smooth animation at a minimum of 30 fps,
more detail without block characters and an efficient way to animate tower
variants, relics and interactions. Use Stone Story RPG as a reference for
expressive character motion. Develop original artwork.

- Inspect the [current renderer](../../packages/render/src/GLTerm.ts),
  [art pipeline](../ASSETS.md) and existing tower animations. Separate
  display frame rate, the 20 Hz simulation and authored animation poses.
  Keep the existing 60 fps target in view. Establish the test hardware,
  board load, game speed and frame pacing needed for the minimum.
- Compare smaller bitmap glyphs, independently scaled interface text and
  a zoomable battlefield. Judge silhouettes, moving targets and effects
  on a busy board at actual display size. Define which symbols and layers
  preserve the game's ASCII identity.
- Compare authored key poses, animated reusable parts and procedural
  effects. A relic should be able to alter firing cadence without requiring
  a new animation for every tower and relic combination.
- Decide whether the logical map should depend on screen size. Today
  [board sizing](../../packages/app/src/boardSize.ts) follows the viewport,
  which can prevent a saved run from fitting after a resolution change.

**Outcome:** an agreed visual direction, camera and scaling requirements,
reference views and criteria for retaining or extending WebGL2.

## 2. Interface and menus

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
