# ASCII Defence · Technical plan for the first playable milestones

**Build 1 on GitHub Pages. Build 2 scope agreed in D98.** The
[playtest guide](build-one.md) records the implemented scope and checks.
Follow the [playable release plan](../ROADMAP.md#playable-release-plan)
for timing. Exact roster, values and later systems remain proposals.
The combat, presentation
and release specialists reviewed the code at [1b0f967](https://github.com/Argarot/ascii-defense/tree/1b0f967)
against the [Phase II specification](one-battle.md). These are findings from
inspection and proposed acceptance tests. File references in the review
describe that baseline.

## Current sequence

D100 brings the [cell trial](../lab/cell-islands.md) ahead of COM.1.
Keep the battle, scenario, renderer and controls shared. Compare the
generators, then retain one after sign-off. Read the [product specification](../PRD.md)
and [production schedule](../ROADMAP.md) for subsequent scope. The review
below documents initial choices, including the original tile adapter.

## Original recommendation

Generate a new island from the first build. Put one real tower, a priced
foundation and a dense column on it. If a player cannot see the problem and
select the correct cell at speed, fix the camera and visual language before
making the other four towers. Keep this work in the actual game throughout.

Keep the seeded generator, fixed ticks, pathfinding, targeting, worker boundary
and interpolation. Build 1 uses a cached bitmap glyph sheet for the denser
artwork. The WebGL display remains in the older renderer. Replace the battle setup,
screen geometry and inventory assumptions in stages. A rewrite would give
us a simpler starting point but would also require proving projectile
ownership, targeting, replay and timing again. Adding another switch to
the existing setup would keep old progression rules in every new battle.

**Release boundary.** The integration branch served the first release.
Now target a complete playable improvement per development session.
Use focused PRs into `main` for approved changes. Use an integration
branch when an intermediate step would break play. A push to `main`
deploys Pages. Verify the checks, approval and public build. Preserve the
[old game](https://github.com/Argarot/ascii-defense/tree/pre-redesign)
at `b84bdb6`. One game entry. Limit temporary comparison inputs to the rule under review.

## What the review found

| Evidence | Consequence for the plan |
| --- | --- |
| [GLTerm](../../packages/render/src/GLTerm.ts) reads dimensions from the glyph set in `uploadAtlas`, but silently ignores missing glyphs in `put`. [Grid data](../../packages/content/assets/grid.json) still describes 5×8 glyphs. | Keep the WebGL backend initially. Validate every 4×5 glyph and its bitmap. Measure densely populated frames before assuming the renderer is fast enough. |
| The local landscape study skips a walker within 1.02 cells of an already drawn walker. [BoardView.cellFromPixel](../../packages/view/src/board/BoardView.ts) assumes rectangular cells. [App startup](../../packages/app/src/main.ts) chooses board dimensions from the screen. | Test smaller walkers across the road width in live traffic. Keep each generated island independent of viewport size. Use the same camera for drawing and ground selection. |
| [Sim](../../packages/engine/src/sim/sim.ts) updates `lastHit` after shield absorption, only when damage remains. `walkPhase` uses that time to allow regeneration. `detonate` can strike every body within 0.35 cells even for a nominally single-target bolt. | A column can regenerate under sustained shield hits and ordinary bolts can already hit several targets. Settle these rules with regression cases before comparing Shatter and Piercing. |
| [Worker setup](../../packages/app/src/workerRuntime.ts) filters towers through progression and generates a map. [Tower validation](../../packages/content/schema/towers.schema.json) requires three tiers when present. The current run holds relics globally. | Introduce one shared scenario definition, permit a single fork, remove legacy unlock filters from the run and make relics actual occupants of named cells. |
| [Minted tile storage](../../packages/app/src/mintedTiles.ts) runs a migration on import. | Omit the old profile and save paths from the new game. Runs live in memory. Reloading ends a run. |

## Generated islands and repeatable tests

**New run** rolls an island. **Retry** repeats that island, its entrance
assignments and the starting conditions in the same session. Show the
accepted seed so a failure can be reproduced on the same build. Use the
same [generator](../../packages/engine/src/mapgen/mapgen.ts) for play and
testing. No dedicated test island or handcrafted fallback is needed.

At [e76e42e](https://github.com/Argarot/ascii-defense/tree/e76e42e),
`node tools/map-sweep.mjs 100` produced 100/100 layouts on each of Calm,
Standard and Grim using the existing 7×5 tile board and shipped library.
The [sweep](../../packages/harness/src/lab/mapSweep.ts) used the same 100
seeds per difficulty. Standard averaged 8.98 entrances, ranging from 2 to
11. Two Standard maps needed a second internal attempt. This measures
the existing generator only. New terrain, readability and balance still
need testing.

The [road builder](../../packages/engine/src/mapgen/carve.ts) adds branches
to fill the board. Asking for two entrances sets a minimum. Keep that
variety. For the first crowd test, send traffic down two generated
approaches and indicate the active entrances. Later waves can use other
entrances. Resolve the wave plan once so previews and spawns agree.

Compare both schedules on the same seed and entrance assignments. Then
hold the waves steady and change seeds to test whether geography changes
the best positions. Keep examples with early and late merges and uneven
route lengths, and sample fresh seeds alongside them.

## One path through the game

- **Content** defines generation settings, terrain, schedules, tower forks,
  enemies, relics and starting resources as validated data. Use the same
  definition in the browser and the headless lab. Keep a stable identifier
  and rules version. Keep map randomness separate from combat.
- **Engine** accepts ordered commands at 20 ticks per second. It owns
  occupancy, cost, range, effects, XP, wave state and outcomes. A preview
  reads the same calculations used to resolve a purchase. Commands that
  fail validation spend nothing.
- **Worker** owns the live run. Distinguish planning before wave one, live
  combat, a deliberate pause, a reward decision and the result. Enforce
  which actions are legal there, including the restriction on purchases
  during pause. The same rules apply to keyboard and pointer input.
- **View and app** turn successive snapshots into a single world of glyphs.
  Keep ground coordinates and stable entity identities in snapshots.
  Presentation events can be dropped under load. Damage and relic effects
  must still resolve in the simulation. Keep the interface legible at an
  independent font size.
- **Replay and QA** share a driver for accepted commands, including their
  order within each tick. Record scenario, schedule, seed, content identity,
  rules version and ending tick. Reject incompatible input explicitly. Compare
  outcomes at every available speed. This is an in-memory test aid. Defer saved games,
  compatibility, migration, export and persistent progression.

## Build 1 · Trust the board

**Player outcome.** Pan a generated island, read the active approaches,
inspect a Gunner site, pay for rough ground, build and track a column
through a junction. This increment tests the rendering and interaction
foundation. D92 adds three movable relics with local stat bonuses and
a five-wave win, loss and retry loop at a single difficulty.

1. The simulation specialist reuses the road network and eastern Core.
   Map the land to ready, rough and permanent terrain. Omit legacy deposits,
   boons and progression requirements. Check [routes](../../packages/engine/src/sim/flow.ts)
   from every entrance, including separate bridge strands. Require an
   affordable opening that can hit the first wave. Bound generation retries
   and report a failing seed if exhausted. An uneven fight is acceptable.
2. The presentation specialist builds the camera and terrain ownership
   map on the shared glyph grid. Record the ground cell beneath each visible
   surface before drawing actors. Project ranges and selection through the
   same transform. Towers extending over other cells never steal clicks.
3. The app specialist connects the normal entry, worker, independent HUD
   sizing and purchase previews. Prove one animated tower with a visible specialisation and
   simple, distinct walkers, including a shield that cracks and reforms.

**Crowds.** Give smaller walkers a stable left or right offset
within the road before projecting onto the glyph grid. Ease toward the
centre on bends and at merges. Keep path length, speed, targeting, splash
and piercing unchanged. Draw aimed hits and shield flashes on the visible
walker. Reduce the offset if an area hit looks wrong. Compare against
centred walkers using identical traffic, including coincident arrivals.

**Review before expanding.** Check ground hits at edges, under overhangs,
after pan and resize, and after an attempted drag. Verify each legal
foundation charges once, blocked cells spend nothing and routes never
change. Compare each crowded column on screen with the simulated enemies.
Never omit nearby walkers or stagger spawn times to disguise crowding.
Check for missing glyphs.
Record actual frame intervals and distinct movement changes for a slow
walker at 1× and 2× on identified hardware. Target 60 fps and at least
30 visible motion updates per second. A frame counter alone cannot show
smooth glyph motion. Bring the running scene to the dedicated art review.

## Build 2 · Make a purchase matter

**Player outcome across several releases.** Plan, launch, defend, sell, pivot, fight the boss,
see the outcome and retry on the same island. The proposed baseline is
five towers, one permanent fork each, capped passive and kill XP, about
six enemy behaviours and eight continuous waves. Use the [three speed roles](build-one.md#first-playtest)
when evaluating pace.

- Bind wave timings and formations to the generated routes for both previews and spawning.
  Validate overlapping waves without losing queued spawns. Test clearance
  before allowing early calls and reward time saved. Keep separate clearance
  bonuses, mining and the old progression filters out of this battle.
- Preserve the [Build 1 regression tests](../../packages/engine/src/crossing/battle.test.ts)
  for shield-only hits and packed targets. They already cover a single
  victim for an ordinary bolt, additional distinct Pierce victims and
  the effect of shield hits on regeneration.
- Exercise XP during combat, late placement, kill attribution, rejected
  purchases, selling and rebuilding. No passive growth while waiting for
  wave one or while paused. A new specialist should contribute immediately.
- Run the same opening and spending plan on both formations. Hold roster,
  budget and offers steady initially. Compare against branch and placement
  changes. Then vary enemy composition. End each fight with a boss and
  escorts that repeat its tactical pressure.

**Review before expanding.** Show a loss, a recovery and a win through the
actual UI. Record breach timing, health, spending and how a late pivot plays.
If one unchanged junction build coasts through both schedules, revise the
encounters before adding relics. A simple increase in enemy health can
conceal this failure.

## Build 3 · Discover and intervene

**Player outcome.** Make a meaningful mid-battle choice, place a relic,
see what it affects and use its ability to change a fight.

- Offer the same pair on both schedules. Try Echo repeating the next attack
  and Relay diverting a volley to a chosen road. Specify what each weapon
  can repeat or redirect, particularly a fixed-line Laser and a Frost field.
  Show incompatible targets before spending a charge. Verify that a repeated
  effect cannot recursively trigger itself.
- Calculate adjacency and specialisation effects once for the passive,
  active, visible links and inspector. Test for an always-correct cluster and
  for movement that makes shuffling a relic before every activation optimal.
- Compare the familiar Missile, Tesla, Frost and Laser strategy with changed
  branches, distributed defence and a Gunner-led alternative. Repeat the
  crisis without the hoped-for combination. Keep setup, costs and schedules
  available with every result.

**Stop and playtest.** In a muted battle at everyday speed, can a player identify the
failing lane, make the intended intervention and explain why the next pack
broke earlier? Does the player voluntarily try a different defence? Use
the [decision criteria](one-battle.md#what-would-change-our-minds). Stop
before further production expansion of the roster or progression.

## Release checks and rollback

- Test fresh generation, same-seed retry and restart without a stored profile.
  The first builds have no save or resume requirement.
- Retain tests for shared code. Preserve the old balance results as history.
  Introduce reproducible comparisons for The Crossing before retiring checks
  tied to removed content. Run the local gate and [CI](../../.github/workflows/ci.yml),
  including content, generated types and a browser playthrough of the production
  bundle at its Pages base path.
- The lead integrates specialist work, verifies the tested commit, closes
  out the playtest findings and asks for release sign-off. Verify the merged
  tree, [deployment](../../.github/workflows/pages.yml) and loaded bundle at
  the normal URL. If the release breaks play, revert the release PR
  through the same checks.
