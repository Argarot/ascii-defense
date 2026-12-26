# The Crossing · Build 1

[Play on GitHub Pages](https://argarot.github.io/ascii-defense/) or
[replay island 1](https://argarot.github.io/ascii-defense/?seed=1).
[D92–D93](../ROADMAP.md#decisions) cover this first playtest on `main`.
The [previous game](https://github.com/Argarot/ascii-defense/tree/pre-redesign)
stays on its own branch.

## Play a battle

Defend the blue Core for five waves on a generated island. The two orange
flags mark the entrances in use. Follow the lighter roads to their junction.

- Click green ground and choose **Gunner**, or choose the Gunner first
  and then click a site. It costs 60 of your starting 180 Scrap.
  Rough brown ground needs a **Foundation** first. The first costs 20,
  then each additional foundation costs 10 more. They survive a sale.
- Click a tower's base for range, stats, specialisation or sale. Spend 40
  for **Pierce** to hit up to two nearby enemies at half damage, or
  **Shatter** for triple damage against shields. Each choice is permanent
  on its tower. Selling refunds 70% of the investment.
- Place a relic on its own site. Its links reach every adjacent Gunner,
  including diagonals. **Overclock** adds 25% fire rate, **Ember** adds
  50% damage and **Prism** adds 25% range. All three work together.
  Select a placed relic to move or pick it up for free, even mid-wave.
- Launch when ready. Waves start 30 game seconds apart. Kills pay Scrap
  and later waves bring 20 extra each. Build during combat. Pause locks
  purchases. Choose 1× or 2×. Losing the last point of Core health ends
  the battle. Clear the last attackers to win.
- Drag to pan, scroll or pinch to zoom, and press **F** to fit the map.
  **1/2** select Gunner or Foundation. **Q/W/E** select the three relics.
  **Esc** cancels placement. **Space** launches, pauses or resumes.
  Open the menu for a retry or a new map. Reloading ends the run.
  Append `?seed=1` to the game URL to reproduce island 1 on this build.

## What to judge

[Compare interface lettering and speed on Island 1](https://argarot.github.io/ascii-defense/island-study/).
This separate replay loops wave four. Tap A or B to swap lettering at the same
moment, open Menu to compare longer text, or try 1×, 1.5× and 2×. Full size
lets you pan across the original glyphs on a smaller screen. The comparison
has no purchases and leaves the playable build unchanged.

Can you recognise a breach developing at 2×, make a purchase, and see
its effect on the next pack? Does changing islands change where you put
your best Gunner? Try moving one relic between a single tower and two
weaker positions. The current starting kit makes every relic available
for this comparison. Drafting, active abilities, XP, more towers, multiple
difficulties, permanent progression and persistence remain outside Build 1.

## Where it runs

- The [app entry](../../packages/app/src/crossing/main.ts) handles controls and
  motion. A [worker](../../packages/app/src/crossing/worker.ts) advances
  the headless [battle](../../packages/engine/src/crossing/battle.ts) in
  20 Hz steps. Speed changes wall time per tick.
- The [island adapter](../../packages/engine/src/crossing/island.ts) uses
  the shipped tile library, road generator and flow field. The current
  board spans 4×3 tiles plus the Core strip. [Waves](../../packages/engine/src/crossing/waves.ts)
  define the same formations and timing on every island.
- The [view](../../packages/view/src/crossing/CrossingView.ts) uses one
  global 4×5 bitmap character grid, cached terrain and ground-cell picking.
  Canvas displays the composed grid. Walker offsets affect the picture only.
  The HUD uses independently sized HTML controls and pixel icons.

## Checks

Run `npm run gate` and `node tools/crossing-browser.mjs` with Playwright
Chromium installed. The latter drives real browser input and reports frame
intervals. The original balance bands cover the previous game only.

Run `node tools/crossing-sweep.mjs 100` to compare four simple spending
rules on identical seeds 0–99. These scripts know both routes, place on
ready ground and never sell. The initial results were 0 wins with three
opening guns left alone, 71 with continued plain purchases, 78 alternating
specialisations and 96 with specialisations and relics. These are controlled
comparisons. They cannot estimate a human player's win rate or enjoyment.

The [seed 1 regression](../../packages/harness/src/lab/crossingSweep.test.ts)
holds every command constant except one late Gunner. The control loses.
The additional purchase saves the Core with 4 HP remaining.
