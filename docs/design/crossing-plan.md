# ASCII Defence · Technical plan for the first playable milestones

**Build 1 on GitHub Pages. Build 2 in progress.** The
[playtest guide](build-one.md) records the implemented scope and checks.
Follow the [playable release plan](../ROADMAP.md#playable-release-plan)
for timing. Current values and long-term roles remain provisional.
The combat, presentation
and release specialists reviewed the code at [1b0f967](https://github.com/Argarot/ascii-defense/tree/1b0f967)
against the [Phase II specification](one-battle.md). These are findings from
inspection and proposed acceptance tests. File references in the review
describe that baseline.

## Current sequence

The cell generator is standard. Six weapons share one battle and renderer.
The demonstration Forge is retired. The [coastline and opening comparisons](../lab/arsenal.md)
describe the earlier single schedule. The [current rules](../PRD.md#enemies-and-encounter-design)
use three populations and seven enemies. Follow the
[current schedule](../ROADMAP.md#the-next-session). The original review below describes
the earlier tile adapter and the rationale for the first build.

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

**Current path.** A new run uses the [cell generator](../../packages/engine/src/crossing/cellIsland.ts).
The map stream builds both routes. The waves stream selects one
[population](../../packages/engine/src/crossing/waves.ts) for that
seed. Retry keeps the island, population, entry assignments and starting
conditions. The lab can pass a different population to the same battle
constructor while holding the island fixed. Record the build as well as
the seed. A generator or schedule change can alter the comparison.

**Historical baseline.** The first review used the earlier tile generator.

At [e76e42e](https://github.com/Argarot/ascii-defense/tree/e76e42e),
`node tools/map-sweep.mjs 100` produced 100/100 layouts on each of Calm,
Standard and Grim using the existing 7×5 tile board and shipped library.
The [sweep](../../packages/harness/src/lab/mapSweep.ts) used the same 100
seeds per difficulty. Standard averaged 8.98 entrances, ranging from 2 to
11. Two Standard maps needed a second internal attempt. This measures
the existing generator only. New terrain, readability and balance still
need testing.

The original [road builder](../../packages/engine/src/mapgen/carve.ts)
could add extra entrances. The current generator supplies exactly two
active approaches. Keep the same route indices for entry markers,
forecast and movement.

Compare all three populations on the same seed and entrance assignments. Then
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

**Current checkpoint.** The earlier playtest exposed similar firing
patterns despite six distinct weapons. Test the same island against
Convoy, Swarm and Raid. After the common first wave, a good response
should sometimes be a different position, facing or permanent branch
without selling an early tower.

| System | Contract | Regression to catch |
| --- | --- | --- |
| Forecast | Show paths and incoming groups on the roads in planning. Entry, road and forecast taps use the inline inspector. Group queued arrivals by approach, type and pack start tick. | A popup, a paused clock, a lost overlap or two successive groups shown as one. Keep unscheduled Scout releases out of initial counts. |
| Facing | Preview and fire with the same [attack geometry](../../packages/engine/src/crossing/towers.ts). Rotate Mortar and Laser in quarter turns. Keep the Missile's broad hunting area and blind spot visible. | Rotating resets a cooldown, shifts a shell in flight or changes the picking surface. Prism should enlarge the blast around the original point. |
| Movement | [Enemy movement](../../packages/engine/src/crossing/foes.ts) and Mortar predictions share the same tick rules. Existing effects can expire in flight. A new hit or pulse can still change the result. | A Hinge opens on the wrong path, a Courser keeps sprinting through damage or a Drummer's reach depends on spawn order. |
| Resolution | A destroyed Carrier releases three Scouts on its own road after the volley. Resolve the victory check after inserting the Scouts. | A blast clears its own offspring, a breach spawns new enemies or a kill pays twice. |

Retain [battle regressions](../../packages/engine/src/crossing/battle.test.ts)
for shield-only hits, packed targets and replay. Check [formation and
status boundaries](../../packages/engine/src/crossing/foes.test.ts) in
addition to playing through a busy junction. Preserve the 20 Hz simulation.

**Review before expanding.** Show a loss, a recovery and a win through
the normal UI. Repeat one opening on each population with the same
starting funds and relics. Record actual bounty income, breach timing,
remaining HP, purchases and the value of a late pivot. A fixed build
winning everywhere suggests the encounters need another look. Test
whether the player noticed the difference before tuning numbers.

**Later proposals.** Evaluate the [three speed roles](build-one.md#first-playtest)
while making purchases. Check passive and kill XP, useful late placements
and abuse of sale or pause when growth returns to scope. Test early calls
and rewards for saved time against overlapping queues. An escorted boss
should repeat the population's tactical pressure. None of these is
required for the visual review. Leave Capacitor parked unless a future
encounter gives the player control over the explosion.

## Build 3 · Discover and intervene

> **Historical brief.** The following relic and tower comparisons have
> been superseded. For new work use the [design roster](../PRD.md#design-roster)
> and [current Forge comparison](../ROADMAP.md#the-next-session).

**Player outcome.** Make a meaningful mid-battle choice, place a relic,
see what it affects and use its ability to change a fight.

- Offer the same pair across populations. Try Echo repeating the next attack
  and a second relic diverting a volley to a chosen road. Specify what each weapon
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
- The lead integrates specialist work, verifies the tested commit and
  resolves findings within the [approved release scope](workflow.md).
  Obtain reserved sign-off for experimental defaults. Verify the merged
  tree, [deployment](../../.github/workflows/pages.yml) and loaded bundle at
  the normal URL. If the release breaks play, revert the release PR
  through the same checks.
