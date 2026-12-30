# ASCII Defence · Handoff

**Phase V · D131 · COM.3 / REL.1 / ART.1** · [Play](https://argarot.github.io/ascii-defense/)
· [PRD](PRD.md) · [Schedule](ROADMAP.md#the-next-session) · [Agreement](../AGENTS.md)

**Latest review.** [Test what belongs](design/system-review.md) before
extending a challenged feature. The [removal suite](lab/removal.md) ran
against `36a1bc6`. Gameplay unchanged. The lead may try whole-system
cuts in isolation. Keep a recoverable baseline. Daniil approves adoption.

| System | Design status | Available now | Follow-through |
| --- | --- | --- | --- |
| Starting relics and links | Parked | Yes | [#487](https://github.com/Argarot/ascii-defense/issues/487). Leave out of new work. Lead to remove the grants at integration. |
| Frost, Relay slow and junction defence | Challenged | Yes | [#489](https://github.com/Argarot/ascii-defense/issues/489). Lead to test within-army variation and the cost of universal coverage before tuning. |
| Pump, foundations and paid branches | Provisional | Yes | Keep the [rescue examples](lab/removal.md). Compare upgrades against inventions before extending either. |
| Earned family inventions | Experimental | Lab only | Resolve which commitments need a different answer. No tiny Forge. |
| Intermediate detail | Proposed placement of requested step | No | [#488](https://github.com/Argarot/ascii-defense/issues/488). Between Fit and 2×. Keep 3.25×. |

[Close-up detail](design/visual-direction.md#camera-and-map-size) now
covers the three battlefield densities. Try 2× and 3.25× Fit on
[island 1](https://argarot.github.io/ascii-defense/?seed=1). Check the
same base before and after the art resolves. Run
`node tools/crossing-detail.mjs 1` for a repeatable local render sample.
The sample measures CPU-side submission cost on its host. The actual
iPad and worst-case late battles still need review.

The build tray, Forge and forecast now have higher-density glyphs. Use
[the browser checks](../tools/crossing-browser.mjs) to cover holding a
purchase across income and opening the Manual immediately after launch.
The Missile fix follows targets through kills and Pump pushes. The fresh
mirror matched 576 ordinary battles. Replaying the [spending sweep](lab/commitments.md)
for Missile alone changed 12 of 1,728 list outcomes. Overall medians
and solo counts were unchanged. Keep pre-fix tests pinned to their revision.

[PR #478](https://github.com/Argarot/ascii-defense/pull/478) shipped Cannon
and Pressure Pump on `main`. The director confirmed this build as the default.
Use game revision `7f4fb91` for comparisons. Both are base weapons
with the existing three links. Keep all twelve existing branches. Compare
Pump's short aimed push with Frost's radial slow before retiring either.
Use the [tower workflow](design/add-tower.md) for future additions.
The next handoff test is whether a fresh team can deliver an agreed family
from its function alone, including the visual and tablet checks.
The archive stays on `pre-redesign`. [Pages checks](https://github.com/Argarot/ascii-defense/actions/runs/52590634323)
passed on the game revision. The unseeded public URL also passed the
WebKit touch checks in both orientations. Check the current run when resuming.

- [Art rules](design/visual-direction.md#playable-baseline) cover the
  eight families, visible specialisations, three animated relics,
  links, effects and generated Meadow terrain. Cannon now uses the parked
  heavy Gunner. [Technical notes](ARCHITECTURE.md) distinguish
  the recording from [live fire](../packages/view/src/crossing/arc/live-fire.js).
  Animation follows real shots. There is no turn cost.
- [Controls](design/build-one.md) include the placement grid, forecasts
  and close detail. The game still has seven enemy roles. Hinge opens at
  bends. Further Hinge design and Capacitor remain parked.
- [PR #471](https://github.com/Argarot/ascii-defense/pull/471) corrected
  depth ordering, exact combat boundaries, clock and gesture handling.
  Keep [enemy priority](ARCHITECTURE.md) and ground-based picking. The
  [tablet check](../tools/crossing-tablet.mjs) now buys, aims, specialises
  and sells. Chromium and WebKit emulation passed locally. The 30 fps
  target on a physical iPad remains unverified.

## Next session

**Break the junction strategy.** See [the next session](ROADMAP.md#the-next-session).
Run `node tools/crossing-blind.mjs transfer`. On 256 fresh islands,
alternating Tesla and Cannon against Convoy and buying only Tesla
otherwise won 754 of 768 fights. This already skips both control towers.
Look for a legible reason to change plans *within* one army. The lead
owns the comparison. A roster cut or player-facing trial needs review.

**Forge after review.** [D122–125](ROADMAP.md#decisions)
settle the scope. Reward building many copies of a hard-earned weapon.
Watch for the same solution repeatedly winning different battles. The
family keeps an invention until battle end. Fit each tower individually.
Start with [the six-tower order and screenshot](lab/commitments.md#can-one-shopping-list-ignore-every-army).
Three alternating pairs won even without reading the army or choosing a
discovery. We played [927000](https://argarot.github.io/ascii-defense/?seed=927000)
to victory in the browser without links. [Ordinary weapons alone](lab/brute.md)
also performed well. The [joint study](lab/forge-joint.md) and
[candidate catalogue](lab/forge-roster.md) are offline. No recipe,
roster change or balance adjustment has approval.

The Forge review should use [two approaches to the same late Convoy](lab/late-pressure.md)
and [two offers on the same island](lab/favourites.md). Placement had a
clearer effect on survival than changing families. Use [scheduled recovery](lab/salvage.md)
to hold timing constant while comparing the inventions. Start without
free links. Compare exact offers with what a player can adapt to.
Compare against [both repeated builds](lab/forge-pacing.md#eight-weapon-controls).
The travel trigger in those notes only measured possible activations.
The [pacing study](lab/forge-pacing.md) measured opportunities to fire
and estimated workload. It could not measure replay value.

The director
favours physical assembly, with a preview to explain the result. Do
not build the tiny Forge or copy Tesla jumps into a generic component.
Review a broad set against both live and proposed weapons, and test
whether paid upgrades still add a separate choice. See the
[matched branch comparison](lab/forge-pacing.md#does-the-branch-change-the-outcome).
Extra slots and conditions are ideas to validate. The component pool,
recipe, acquisition rule, implementation and release remain open. The live
Forge is a preview and starting relics were for visual review.

The [matched army experiments](lab/armies.md) are headless only.
The encounter reviewer challenged the Press before seeing branches.
It earned a conditional role upstream in the model. Whether a player
can see it remains open under [COM.3](https://github.com/Argarot/ascii-defense/issues/469).
No roster, shield or economy decision follows from those trials.
Keep reviews concise and in chat. No PDFs.

Next visual comparison, subject to that review, is heavier vehicle-like
enemies on the same crowded bend against fixed Arc hardware. Check
overlap, shields and frame pacing before expanding the set. Use the
[enemy guide](design/enemy-art.md). Lettering and inspection follow.
[ART.1](https://github.com/Argarot/ascii-defense/issues/442) stays open.
Track [speed](https://github.com/Argarot/ascii-defense/issues/441) separately.
