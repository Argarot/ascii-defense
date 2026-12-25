# Battlefield and interface direction

**2026-12-20 · Design discussion only · D64–D67.** These are targets for
the redesign. [Phase II](one-battle.md#reading-a-fight) sets combat
priorities. The current [PRD](../PRD.md), [asset pipeline](../ASSETS.md)
and playable build still describe the existing game. Keep working systems
where they serve the design. The two illustrations are study frames.

## One character grid

Every battlefield frame should be reproducible as one sheet of glyphs,
foreground colours and background colours. Terrain, moving parts, enemies,
wires, projectiles and effects all land on this grid. Independent pixel
offsets for objects would break that property.

- **Density.** Use the smaller 4×5 glyphs from the detailed study. Preserve
  roughly the screen area of today's 40×40 pixel ground cell. That gives
  about 80 glyph positions instead of 40. Spend the extra resolution on
  silhouettes, surfaces and motion. Avoid solid block characters. Interface
  text can be sized separately.
- **Motion.** Aim for at least 30 visible animation updates per second in
  motion, retaining the 60 fps display target. Shift ink within a character
  position through intermediate glyphs and brightness changes before
  advancing a row. A slow walker should move smoothly even when it travels
  less than a character per frame. Repainting an identical pose is insufficient.
- **Animation authoring.** Use reusable parts driven by aim, recoil and
  firing cadence, with a few authored poses for distinctive moments. Each
  upgrade choice leaves a visible part on the tower so its full build can
  be read. A speed relic can change timing without requiring another sprite
  sequence. Stone Story RPG is a motion reference.

Keep the deterministic 20 Hz simulation independent of presentation.
Evaluate interpolation and the existing [WebGL2 renderer](../../packages/render/src/GLTerm.ts)
before choosing a rendering implementation. The studies demonstrate the
look. They establish no performance result for the game.

## Camera and map size

![Tilted battlefield with aligned cell edges, traffic and raised towers](references/camera-22.png)

*Reference for angle, depth and occlusion. Shown at 2× for inspection.*

- Start at **22° turn**. A single slider links turn and tilt so successive
  slash glyphs form a continuous cell boundary. For the study's 4×5 grid,
  `cos(tilt from overhead) = 1.25 × tan(turn)`, giving about 59.7° of tilt
  at the starting angle. Preserve alignment when panning.
- Draw visible tops and sides with height and depth ordering as in the
  reference. Keep the same ground coordinates, targeting and game rules.
  A click always selects the ground cell under the pointer. Select a tower
  by its base, even when its barrel extends over a neighbouring cell.
- Use panning for now. Revisit a strategic overhead view after playtesting.
- [Island shape and dimensions](terrain-and-progression.md#the-island)
  belong to generation. With the same seed and run inputs, changing monitors or
  resizing the window should leave the map and minted tile opportunities
  intact. This changes the direction of [viewport-based sizing](../../packages/app/src/boardSize.ts).
  Choose the dimensions when reviewing generation and panning together.

## Reading a build

Keep links and readable upgrades as visual goals. The imprint and socket
examples below illustrate earlier exploration. They are outside the
[first playable proposal](one-battle.md).

![Centre tower with two speed links, one damage link and a violet imprint](references/relic-inspection.png)

*Example of inspecting a tower. The amounts, colours and tall foundation
illustrate the discussion. The foundation shown is taller than the current preference.*

Keep active relic connections **always visible** as short ground traces to
affected occupants. On inspection, highlight exact coverage including empty
cells and show the sources and combined bonuses. For example, two speed
auras and a speed imprint all contribute to the same tower. Keep the
[additive rules](identity-and-relics.md) and [imprint capacity](tiles-and-ground.md).

Make an imprint conspicuous even with a tower on the cell. The study uses
a coloured inlay extending up the foundation and a symbol on its near edge.
Daniil leans towards a modest rise per tier with armoured supports. Leave
the exact silhouette, wire routing and imprint treatment for playtesting.
Check several overlapping links and a busy road at normal size before
spending more time on individual details.

## Separate activity screens

Daniil corrected the earlier home screen choice. **Give different activities
their own screens.** The [parked systems](redesign-brief.md#reopened-or-undecided)
do not require screens in the redesign. The
menu hierarchy and visual language are open. The battlefield grid decision
does not settle the interface style.

When menu design resumes, show the same two activity screens with matching
content and viewport in three treatments. Compare glyph artwork with
flexible text and controls, an all-grid interface with larger characters,
and graphical controls and diagrams. Use a concrete task such as inspecting
a tower upgrade. Judge readability and navigation before
choosing. Continue with [the discussion roadmap](discussion-roadmap.md).
