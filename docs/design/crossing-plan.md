# The Crossing · Proposed implementation plan

**For Daniil's decision. No game code authorised.** The combat, presentation
and release specialists reviewed the code at [1b0f967](https://github.com/Argarot/ascii-defense/tree/1b0f967)
against the [Phase II specification](one-battle.md). These are findings from
inspection and proposed acceptance tests. We have no runtime measurements
of the redesigned game yet. All file references describe that baseline.

## Recommendation

Start with the first increment. Put one real tower, a priced foundation and a
dense column on the tilted island. If a player cannot see the problem and
select the correct cell at speed, fix the camera and visual language before
making the other four towers. Keep this work in the actual game throughout.

Keep the deterministic simulation, pathfinding, targeting, worker boundary,
interpolation and WebGL character display. Replace the current battle setup,
screen geometry and inventory assumptions in stages. A rewrite would give
us a simpler starting point but would also require proving projectile
ownership, targeting, replay and timing again. Adding another switch to
the existing setup would keep old progression rules in every new battle.

**Release boundary.** Build through reviewed feature branches into a shared
integration branch. Exercise the ordinary game entry throughout. Give Daniil
playable builds at the checkpoints. A push to `main` deploys Pages, so
keep unfinished intermediate builds off it. After playtest sign-off and
green checks, merge the reviewed release into `main`. Preserve the
[old game](https://github.com/Argarot/ascii-defense/tree/pre-redesign)
at `b84bdb6`. No selectable legacy game, alternate URL or prototype switch.

## What the review found

| Evidence | Consequence for the plan |
| --- | --- |
| [GLTerm](../../packages/render/src/GLTerm.ts) reads dimensions from the glyph set in `uploadAtlas`, but silently ignores missing glyphs in `put`. [Grid data](../../packages/content/assets/grid.json) still describes 5×8 glyphs. | Keep the WebGL backend initially. Validate every 4×5 glyph and its bitmap. Measure densely populated frames before assuming the renderer is fast enough. |
| The local landscape study skips a walker within 1.02 cells of an already drawn walker. [BoardView.cellFromPixel](../../packages/view/src/board/BoardView.ts) assumes rectangular cells. [App startup](../../packages/app/src/main.ts) chooses board dimensions from the screen. | The study demonstrates a look. Test crowding with live, overlapping enemies. Keep island geometry fixed. Make a single camera responsible for drawing and ground selection. |
| [Sim](../../packages/engine/src/sim/sim.ts) updates `lastHit` after shield absorption, only when damage remains. `walkPhase` uses that time to allow regeneration. `detonate` can strike every body within 0.35 cells even for a nominally single-target bolt. | A column can regenerate under sustained shield hits and ordinary bolts can already hit several targets. Settle these rules with regression cases before comparing Shatter and Piercing. |
| [Worker setup](../../packages/app/src/workerRuntime.ts) filters towers through progression and generates a map. [Tower validation](../../packages/content/schema/towers.schema.json) requires three tiers when present. The current run holds relics globally. | Introduce one shared scenario definition, permit a single fork, remove legacy unlock filters from the run and make relics actual occupants of named cells. |
| [Minted tile storage](../../packages/app/src/mintedTiles.ts) runs a migration on import. [Persistence](../../packages/app/src/persistence.ts) and the app share browser storage at the existing origin. | A Git branch protects source, but cannot restore browser saves. Isolate storage before the first redesigned boot. |

## One path through the game

- **Content** defines the island, terrain, routes, schedules, tower forks,
  enemies, relics and starting resources as validated data. Use the same
  definition in the browser and the headless lab. Keep a stable identifier
  and rules version. A hand-authored scenario is a reusable test case.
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
  outcomes at 1× and 2×. Save and resume must not each implement different
  versions of [replay](../../packages/engine/src/sim/replay.ts).

## Build 1 · Trust the board

**Player outcome.** Pan a full island, read the two approaches, inspect a
Gunner site, pay for rough ground, build and track a column crossing a
recognisable landmark. This increment tests the rendering and interaction
foundation. A full victory loop comes in Build 2.

1. The simulation specialist defines a fixed island and a short traffic
   schedule. Keep [road connectivity](../../packages/engine/src/sim/flow.ts)
   and the east Core. Use a genuine junction where roads merge. A bridge
   used as a landmark must not accidentally introduce disconnected strands.
2. The presentation specialist builds the camera and terrain ownership
   map on the shared glyph grid. Record the ground cell beneath each visible
   surface before drawing actors. Project ranges and selection through the
   same transform. Towers extending over other cells never steal clicks.
3. The app specialist connects the normal entry, worker, independent HUD
   sizing and purchase previews. Stop importing the old storage migration
   on boot. Prove one animated tower with a visible specialisation and
   simple, distinct walkers, including a shield that cracks and reforms.

**Review before expanding.** Check ground hits at edges, under overhangs,
after pan and resize, and after an attempted drag. Verify each legal
foundation charges once, blocked cells spend nothing and routes never
change. Compare each crowded column on screen with the simulated enemies
without artificially spacing walkers or hiding threats. Check for missing glyphs.
Record actual frame intervals and distinct movement changes for a slow
walker at 1× and 2× on identified hardware. Target 60 fps and at least
30 visible motion updates per second. A frame counter alone cannot show
smooth glyph motion. Bring the running scene to the dedicated art review.

## Build 2 · Make a purchase matter

**Player outcome.** Plan, launch, defend, sell, pivot, fight the boss,
see the outcome and retry on the same island. The proposed baseline is
five towers, one permanent fork each, capped passive and kill XP, about
six enemy behaviours and eight continuous waves at 1× or 2×.

- Use authored lane and tick schedules for both previews and spawning.
  Validate overlapping waves without losing queued spawns. Test clearance
  before allowing early calls and reward time saved. Keep separate clearance
  bonuses, mining and the old progression filters out of this battle.
- Start with focused tests of shield-only hits and packed targets. Recommend
  restarting the regeneration delay on a damaging shield hit, hitting one
  target with an ordinary bolt and distinct additional targets with Pierce.
  These are proposed behaviour changes. Skipping them risks tuning prices
  to compensate for hidden combat rules.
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

**Stop and playtest.** In a muted 2× battle, can a player identify the
failing lane, make the intended intervention and explain why the next pack
broke earlier? Does the player voluntarily try a different defence? Use
the [decision criteria](one-battle.md#what-would-change-our-minds). Stop
before adding more maps, content or progression.

## Release checks and rollback

- Keep the old save keys untouched, including run, meta, both minted pools
  and rework settings. Use a new namespace for the redesign. Explain any
  incompatible save and allow raw export. Test boot, retry, reset, storage
  failure and rollback using copies of legacy data. No requirement to play an
  old run under new rules.
- Retain tests for shared code. Preserve the old balance results as history.
  Introduce reproducible comparisons for The Crossing before retiring checks
  tied to removed content. Run the local gate and [CI](../../.github/workflows/ci.yml),
  including content, generated types and a browser playthrough of the production
  bundle at its Pages base path.
- The lead integrates specialist work, verifies the tested commit, closes
  out the playtest findings and asks for release sign-off. Verify the merged
  tree, [deployment](../../.github/workflows/pages.yml) and loaded bundle at
  the normal URL. If the release breaks play or storage, revert the release PR
  through the same checks. Leave both generations of browser data intact.
