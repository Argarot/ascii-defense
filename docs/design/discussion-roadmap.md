# Discussion roadmap

**2026-12-23 · Planning only** · [Current handoff](../HANDOFF.md)

## Strategic priorities

Start with the [redesign brief](redesign-brief.md#start-here-next-time).
Compare the player experience in Tower Dominion and Infinitode 2 and
recommend how ASCII Defence will stand apart. Give the near-complete
visual overhaul equal weight with gameplay. Use existing systems as
evidence and reuse them when they help. Treat the topics below as prompts.

Coordinate specialists under the [working agreement](../../AGENTS.md#collaborate-on-design).
Implementation remains on hold.

## Redesign phases

The lead coordinates the [specialist briefs](../creative-leadership.md#give-specialists-room-to-disagree).
For each phase, bring Daniil the priority that needs his judgement, a
recommendation and the strongest reason to choose differently. The team
owns the supporting work. Keep the current phase in the [handoff](../HANDOFF.md).

| Phase | Work and expected result |
| --- | --- |
| I · Creative direction | Compare one tense wave, the recovery, the late game and the next run. Describe ASCII Defence without naming its references. Agree on the creative brief, pillars and what to avoid. |
| II · Gameplay and visual identity | Explore two tracks together. Show how the run, terrain, economy and discoveries work alongside the animated battlefield, effects, feedback and menus. Produce a high-level design and representative visual studies. |
| III · System interactions | Trace decisions from first build to replay. Reconcile combat, terrain, mining, progression, difficulty, rewards and interface. Produce a coherent specification with uncertainties and explicit cuts. |
| IV · Technical strategy | Identify what to reuse, extend, replace or migrate. Cover renderer, simulation, data boundaries and saves. Recommend a staged architecture and implementation plan with major risks and acceptance criteria. |
| V · Playable vertical slice | With explicit approval, build one small, representative experience. Evaluate the intended visual quality, distinct strategies, terrain, mining and a surprising discovery. Decide what needs rework before expanding. |
| VI · Production and expansion | After design, technical strategy and production approval, expand content and progression, complete the UI and art, build the Tilesmith and editor, balance and test with players. |

A phase can send us back to an earlier decision. After agreeing on creative
direction, ask for a narrow disposable prototype only when it could resolve
an important uncertainty. State the question, limits, success criterion and
when to stop. Prototype approval covers only that experiment. Check the
[working agreement](../../AGENTS.md#collaborate-on-design) before building.

## Questions across phases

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

### Visual identity and rendering

[Visual direction and reference frames](visual-direction.md) record the
agreed battlefield grid, motion, camera, selection and map sizing. During
a future technical review, assess the existing renderer against a crowded
board at normal size. Specify hardware, board load, game speed and frame
pacing. Check save and resume across display sizes. Exact map dimensions
belong with the generation discussion.

### Interface and menus

Use [separate activity screens](visual-direction.md#separate-activity-screens).
Show the three visual treatments before asking for a choice.

Walk through the existing title, run setup, Workshop, Codex, settings and
results. Map the journey from collecting a reward to researching, upgrading
cells, minting a tile and starting the next run. Compare a terminal UI with
a hybrid approach using browser controls. Examine mouse, keyboard, pause,
accessibility and information density.

**Outcome** — screen hierarchy and representative layouts. Include a busy
battlefield, a selected tower explaining its stat sources, relic movement
and fusion, a crystal destination, and the Tilesmith.

### Persistent progression and player ownership

Trace a new profile through the first win and into late research. Reconcile
the existing unlock tree with permanent power, Variants, miner rewards,
lootboxes, cell upgrades, consumables and crafting costs. Decide rewards
on defeat and the economic boundaries for custom maps.

Review [current persistence](../../packages/app/src/persistence.ts). Decide
target platforms, local profiles, storage, backups, export and import,
save migration, map sharing and whether cloud sync is worth pursuing.
Preserve the distinction between a profile and an active run.

**Outcome** — ownership rules, resource flows, progression milestones and a
compatibility policy for existing saves and player creations.

### Battlefield and map generation

Keep the existing 5×5 geometry, edge rules, seeded generation, Core and lane
guarantees as the baseline. Compare scattered and clustered pads. Examine
how [authored tiles](tiles-and-ground.md) enter a valid map without losing
their terrain. Review default terrain, ore, crystals, barriers and editor
validation. Explore translating generic roads and barriers into existing
road connections before replacing any routing logic.

**Outcome** — specific changes to generation and validation, with examples
of layouts that must still work.

### Combat and the run

Audit the current tower roster, branching upgrades, targeting, enemies,
bosses, waves, difficulty, Core and active abilities against the proposed
relic system. Review existing relics for effects that could become doctrines.
Settle how doctrines enter play, how consumables are equipped and used, and
whether enemy interactions justify selective gates.

**Outcome** — identify what to keep, adapt, repurpose or retire and give a
reason for each proposed change.

### Consolidate before building

Compare the agreed design with the running game and the pending rework in
[PRD §32](../PRD.md). Prepare targeted PRD revisions, a visual specification,
an architecture review, a progression and economy model, and an ordered
implementation plan with acceptance criteria. Agree on scope with Daniil.

| When to decide | Examples |
| --- | --- |
| Before substantial development | Visual and camera constraints, platforms, UI structure, save compatibility, resource ownership, terrain rules and how the progression systems interact |
| Before the affected feature | Specific research branches, doctrine and consumable lists, recipes, editor tools, Variants and roster revisions |
| During authorized tests | Costs, drop rates, cell density, wave curves, effect intensity and timing |

### First playable milestone

Once authorized, test a small roster on a legible generated battlefield
at the intended graphical quality. Show at least two ways of defending it,
a terrain decision, an opportunity to risk Scrap on a miner and a discovery
that changes the plan. Watch whether the player can recognise a coming
breach, intervene and enjoy the recovery. Decide whether to revise the
slice before scaling up content. A full crafting catalogue and map editor
can wait. Include a second run if the uncertainty concerns replay.
