# ASCII Defence · Playtest guide

[Play current build](https://argarot.github.io/ascii-defense/).
The [Arsenal trial](../../studies/arsenal/README.md) opens at the root.
Check the [handoff](../HANDOFF.md) for the published revision.

Scout this wave and the next, pick a weapon and tap open ground. Preview
the range and **Confirm build**. A rough cell first needs a foundation.
Defend the Core through 15 waves. After the first wave, pick one part and
fit it to any number of compatible towers. Ask the player to predict what
will happen on the first wave with enemy gear. Check their prediction
against combat details. Restart via **Menu** to try different access to
weapons without changing opponents.

[Six-wave Field](https://argarot.github.io/ascii-defense/?field=1)
keeps its earlier [matched final wave](../../studies/field/lab/ignition.md).

[Play the previous Forge Workshop](https://argarot.github.io/ascii-defense/?workshop=1)
with numbered sites. **Menu → Forge rules** and **Menu → Versions** restart the attempt.

For a single wave choose **Menu → Try a build**, pick a combination and
**Launch wave**. Compare Core health with and without parts. **Rewind wave**
lets you change a component on one tower. **Menu → Share run → Copy link**
preserves your decisions. See the [Workshop results](../lab/workshop.md).

The rest of this guide covers [The Crossing](https://argarot.github.io/ascii-defense/?classic=1).
[Replay island 1](https://argarot.github.io/ascii-defense/?seed=1) for
the first playtest described in [D92–D93](../ROADMAP.md#decisions).
The [previous game](https://github.com/Argarot/ascii-defense/tree/pre-redesign)
stays on its own branch.

## Play a battle

Defend the blue Core through eight waves. Follow the amber A and blue B
paths until they merge. During planning the portraits by each flag show
which enemies are coming. The paths light again five seconds before each
subsequent wave if you have no build or inspection active.

- Tap a road or the forecast above Launch to open the inspector. Switch
  roads at a junction, browse all eight waves and tap an enemy group to
  see its behaviour. Times begin at the start of that wave. The battle
  keeps running. Tap a build site or close the inspector to return.
- Try wave two on [Convoy](https://argarot.github.io/ascii-defense/?seed=1),
  [Swarm](https://argarot.github.io/ascii-defense/?seed=4) and
  [Raid](https://argarot.github.io/ascii-defense/?seed=2). The opening is shared.
  The [enemy guide](../PRD.md#enemies-and-encounter-design) covers all seven bodies.

- Choose a green site and a tower in either order. Check the highlighted
  site against the coordinate and price in the preview. Select a different
  site to move it. Repeated taps spend nothing. **Confirm build** or
  **Enter** commits the purchase. **Cancel** or **Esc** abandons it.
  An invalid site clears the target. After panning it out of view, pick a
  new site. The same confirmation applies to foundations.
- You start with 180 Scrap. Gunner catches leaks and Tesla chains between
  nearby enemies. See [costs and upgrades](../PRD.md#towers-specialisation-and-experience).
  Rough brown ground needs a **Foundation** first. The first costs 20,
  then each additional foundation costs 10 more. They survive a sale.
- Cannon arrives charged. A shot deals double damage after a gap of
  1.5 game seconds. Try a site that only sees the survivors of a first defence.
- Mortar, Laser and Pressure Pump also need a direction. The compass follows
  the tilted grid. Choose a direction and confirm the build. Mortar
  anticipates arrivals in a blast centred three cells ahead. Laser fires
  along a fixed strip. Pump hits the full triangle, pushing lighter enemies
  back along their road. Heavy and Carrier hold their ground. Rotate
  any of the three for free with the compass or **R**.
  A shell in flight lands at the old target even if you turn the tower.
- Click a tower's base for range, stats, specialisation or sale. Cannon
  and Pump have no paid branches in this build. On the others spend 40
  to specialise. For example, a Gunner can choose **Pierce** to hit up to two nearby enemies at half damage, or
  **Shatter** for triple damage against shields. Each choice is permanent
  on its tower. Selling refunds 70% of the investment.
- Launch when ready. Waves start 30 game seconds apart. Kills pay Scrap
  and later waves bring 20 extra each. Build during combat. Pause locks
  purchases. Choose 1× or 2×. Losing the last point of Core health ends
  the battle. Clear the last attackers to win.
- Drag to pan, scroll or pinch to zoom, and press **F** to fit the map.
  **1/2** select Gunner or Foundation. **4** selects Mortar,
  **5** Tesla, **7** Laser, **8** Cannon and **9** Pressure Pump.
  **Esc** cancels placement. **Space** launches, pauses or resumes.
  Open the menu for a retry or a new map. Reloading ends the run.
  Append `?seed=1` to the game URL to reproduce island 1 on this build.

**Menu → Field manual** covers the controls. Escape moves back one screen.
In portrait on tablets, the tools sit below the island and keep the same
height during inspection so looking at a Gunner preserves the camera.

## Reading the Arc battlefield

- Select a build tool to see the site boundaries. A plus marks a free
  pad. A hash marks rough ground that needs a Foundation. Piles and
  hollows follow the same rule, one site at a time.
- At twice the fitted size, the terrain and moving parts gain finer
  detail. Zoom past 3.25× Fit for the closest view. While it loads you
  can keep panning, selecting sites or fighting. Select Fit to check the
  whole route.

## First playtest

[Compare interface lettering and speed on Island 1](https://argarot.github.io/ascii-defense/island-study/).
This separate replay loops wave four. Tap A or B to swap lettering at the same
moment, open Menu to compare longer text, or try 1×, 1.5× and 2×. Full size
lets you pan across the original glyphs on a smaller screen. The comparison
has no purchases and leaves the playable build unchanged.

**2026-12-26 · Daniil's playtest.** The battle was already fun, readable and
almost intuitive. Preserve that clarity as the roster grows. Current 2× felt
closer to the fastest setting he had imagined. He opened the public replay
on iPad and preferred 1.5× for watching the fight.

| Setting in the replay | Real seconds per 30 game seconds | Direction for the next test |
| --- | ---: | --- |
| 1× | 30 | Give the player more time than this. Exact rate open. |
| 1.5× | 20 | Reference for everyday play. Test while building. |
| 2× | 15 | Preserve the fast option for a stable defence. |

Keep three settings for now. The labels and starting speed remain open.
The worker advances 20 ticks per game second regardless of playback speed.
Leave wave timing, damage, income and targeting fixed when comparing rates.
The [lettering study](visual-direction.md#interface-lettering) remains open.

## What to judge

Watching a replay leaves both hands free. In a playable comparison, can the
player recognise a breach, buy a specialisation and see its effect on the
next pack without pausing? Use the same island, loadout and wave. Check
whether the limiting step was spotting the threat, selecting the tower or
waiting for Scrap. Only the first two directly test time to react.

Separately, does changing islands change where the best Gunner goes? Compare
a site covering both roads with a shot at survivors near the Core. Drafting,
active abilities, XP, more towers, multiple difficulties, permanent progression
and persistence remain outside Build 1.

## Where it runs

- The [app entry](../../packages/app/src/crossing/main.ts) handles controls and
  motion. A [worker](../../packages/app/src/crossing/worker.ts) advances
  the headless [battle](../../packages/engine/src/crossing/battle.ts) in
  20 Hz steps. Speed changes wall time per tick.
- The [generator](../../packages/engine/src/crossing/cellIsland.ts) draws
  a connected island and both active roads cell by cell. [Waves](../../packages/engine/src/crossing/waves.ts)
  use a separate seeded draw. Retry reproduces the map and population.
  The player cannot trigger a counter by buying a particular tower.
- The [view](../../packages/view/src/crossing/CrossingView.ts) uses one
  global 4×5 bitmap character grid, cached terrain and ground-cell picking.
  Canvas displays the composed grid. Walker offsets affect the picture only.
  The [HUD](../../packages/app/src/crossing/hud.ts) and [menus](../../packages/app/src/crossing/menus.ts)
  share its atlas for headings, icons and frames. Body text and interactive
  targets use native browser layout. See [interface lettering](visual-direction.md#interface-lettering).

## Checks

Run `npm run gate` with Playwright Chromium installed. Its
`npm run test:interactions` step drives browser input and reports frame
intervals. The original balance bands cover the previous game only.

After building, run `npm run test:devices` and `npm run test:devices:webkit`.
Both engines exercise the six-weapon tray, absence of retired controls,
purchase, menus, launching, pausing and
retrying on phone, tablet and laptop layouts. For public build checks and
hardware coverage follow the [playtest procedure](../workflow/playtest.md).

For historical comparisons see the [arsenal study](../lab/arsenal.md).
For new work start from the [design roster](../PRD.md#design-roster).
Use `node tools/visual-review-browser.mjs` to verify the three art comparisons.
