# Battlefield and interface direction

**Design direction · D64–D67, D95, D98–D99 and D112–D117.** [Phase II](one-battle.md#reading-a-fight)
sets combat priorities. [Build 1](build-one.md) implements the tilted
battlefield and a text interface. The public replay preserves the initial
comparison. The illustrations are study frames.

**For new enemies, start with the [enemy art guide](enemy-art.md).**
Use its model sheet, palette, animation rules and review checklist.
The director approved combining Siege engines and Clockwork. The
[visual agenda](discussion-roadmap.md#visual-review-in-sections) tests
threat recognition in playable battles next.

## One character grid

Every battlefield frame should be reproducible as one sheet of glyphs,
foreground colours and background colours. Terrain, moving parts, enemies,
wires, projectiles and effects all land on this grid. Independent pixel
offsets for objects would break that property.

- **Density.** Use the smaller 4×5 glyphs from the detailed study. Preserve
  roughly the screen area of today's 40×40 pixel ground cell. That gives
  about 80 glyph positions instead of 40. Spend the extra resolution on
  silhouettes, surfaces and motion. Avoid solid block characters.
  [Interface lettering](#interface-lettering) remains under review.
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
The playable view interpolates snapshots and batches glyphs into a
Canvas 2D surface. The studies establish no performance result for
the live game. Measure the same fight at Fit and close range.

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
- **Close-up detail.** Use terrain densities 1 / 2 / 3 and actor
  densities 2 / 4 / 6 on the same projection. Cross over at 2× and
  3.25× Fit. The first step reveals moving mechanisms and joints. At
  the closest view, use the extra space for fittings, hull articulation,
  visible tread marks, facets, bark and stone seams. Check the weapon's
  direction and live hit position again with the same pose at all three
  levels. Keep the body, selection, range and occupancy unchanged.
- **Scale the cues too.** Share the close forecast's models with live
  enemies. Leave room around the pennants. Keep the build markers,
  Foundation, bearing and Core health legible. The HUD has independent
  sizing so that panning and zooming never move a touch target.
- **Interface art.** Standard and compact icons each have an authored
  [dense drawing](../../packages/app/src/crossing/denseMotifs.ts) for
  high-density screens. Match the footprint and dominant stroke. Use the
  same enemy hulls in the forecast and on the road. Hinge shows its open
  bend pose to keep the exposed mechanism visible against the side panel.
  Keep text, headings and touch controls independent of image resolution.
- [Island shape and dimensions](terrain-and-progression.md#the-island)
  belong to generation. With the same seed and run inputs, changing monitors or
  resizing the window should leave the terrain, sites and routes
  intact. This changes the direction of [viewport-based sizing](../../packages/app/src/boardSize.ts).
  Choose the dimensions when reviewing generation and panning together.

## Reading a build

For current mechanics see the [live relic set](../PRD.md#relics-discovery-and-intervention).
Use the earlier image below to discuss inspection. Imprints, sockets
and multiple copies of a relic remain outside the current build.

![Centre tower with two speed links, one damage link and a violet imprint](references/relic-inspection.png)

*Example of inspecting a tower. The amounts, colours and tall foundation
illustrate the discussion. The foundation shown is taller than the current preference.*

Keep active relic connections **always visible** as short ground traces to
affected occupants. On inspection, highlight exact coverage including empty
cells and show the sources and combined bonuses. At the receiving end
the base pins identify individual bonuses even when the machinery
obscures part of a link. Earlier [stacking ideas](identity-and-relics.md)
and [imprint capacity](tiles-and-ground.md) have no bearing on this pass.

## Separate activity screens

Daniil corrected the earlier home screen choice. **Give different activities
their own screens.** The [parked systems](redesign-brief.md#reopened-or-undecided)
do not require screens in the redesign. The menu hierarchy remains open.

## Playable baseline

**D117 · Approved.** The [playable battle](https://argarot.github.io/ascii-defense/?seed=1)
uses the revised Arc direction from [Gunworks](https://argarot.github.io/ascii-defense/visual-review/works/).
Use the study for controlled comparisons and the actual game to judge
how the parts work together. Foundry remains a reference. D125 assigns
the earlier heavy Gunner to Cannon. Keep the starter's simpler silhouette.

- **Read the investment.** Short, exposed mechanisms for Gunner and
  Mortar leave room for the heavy homing rack to feel expensive.
  Cannon scans with a visible charge cue and heavier recoil on the opening shot.
  The Pump's fixed nozzle and expanding jet must agree with its triangular guide.
  Pump, Mortar and Laser show their chosen axis while idle. Tracking mounts
  scan. Tesla and Frost have no privileged direction. A specialisation
  changes the working assembly as well as the base.
- **Find the relic without the inspector.** Preserve the floating
  crystal, turning lens and flywheel at Fit. Give each a deliberate
  idle cycle and occasional local crackle. Keep wires connected at
  rest. A moving or selected relic highlights its recipients. Keep
  the small coloured indicators visible on the receiving tower.
- **Read an attack from muzzle to contact.** Use live shots for firing,
  impact and hit cues. Keep the beam on its axis, arcs bright and
  missiles visibly steering. Show the Mortar footprint through debris
  and dust. Frost snow marks reach, while contact ice marks an attack.
  Trace Pierce fragments and laser contacts to the hits the battle
  recorded. Broken shields split away. A kill sheds plating, while a
  leak leaves no wreck. Reduced motion uses brief fixed contact marks.
  Never delay a shot for an animation.
- **Let terrain recede.** Generated Meadow islands use joined, low
  rubble with occasional pits, grouped mountains and gentler coastal
  relief. Reveal obscured pads during placement. Rough ground keeps
  its foundation cost. Close zoom adds glyphs to the same footprint.
  Other landscape looks remain available for comparison.
- **Open.** The next comparison tests the mass and separation of road
  machines against these weapons. Keep the current seven combat roles
  and the Hinge opening cue. Avoid committing to larger enemies until
  the player can follow a shield break through a real cluster at Fit.
  Measure tablet frame pacing in motion. The approval settles the
  direction, while usability, lettering and performance remain open.

## Review in sections

The [combat test](build-one.md) showed that players can follow the
battle while still missing which enemies matter. Keep the review narrow.
The [study](../../studies/visual-review/review.js) shares the game atlas
and renderer. The comparisons below record how the playable baseline evolved.

1. **Threats under fire.** The director declined Brood, Foundry and
   Cipher in [the first roster](https://argarot.github.io/ascii-defense/visual-review/roster/).
   Colour helped but the drawings lacked identity. Drop the centipede and
   park Hinge. Stone Story RPG illustrates how few marks a distinctive
   character can take. Keep ASCII Defence's perspective, lighting, terrain
   and typeface. Discard the side-view and dimmed scenery draft.
   [Reading the road](https://argarot.github.io/ascii-defense/visual-review/characters/)
   stages six families on island 43 at Fit. Compare current art, a palette
   change alone, and a small set of distinguishing shapes in that palette.
   Check the Drummer's raised sticks, the Guard's shield breaking and the
   Carrier's two Scout marks. Keep only changes that help in a crowd. The
   playable game retains the current seven families and weapon effects.

   The director preferred Colour + shape but still saw blocks of colour.
   [Enemy silhouettes](https://argarot.github.io/ascii-defense/visual-review/characters/?ink)
   reuses that same reel. No fill retains the original glyphs and spacing.
   Compact and Tiny redraw the poses at most five and three characters
   wide respectively. All three let the road show between strokes. Switch
   on Original font to check the island's bitmap letters in place of the
   smoother text on the same grid. Watch the shield before and after
   impact, then compare the two raised sticks with the Carrier's passengers.

   **Enemy level of detail.** The director wants closer views to show more
   information. Freeze on Raised sticks, then toggle 2× Scale and 2× LOD.
   Both frame the same bend. Scale enlarges each glyph. LOD doubles the
   number of character positions along each axis for all enemies. Tiny
   grows into simplified Compact poses. Compact gains six more detailed
   drawings, including two miniature Scouts aboard the Carrier. Check
   whether those extra marks help recognise the family or distract from
   its state. Only enemies have this treatment in the study.

   At 60 samples per second over the 14-second replay at Fit, the earlier drawing
   averaged 10.7 overlapping enemy pairs per frame, Compact 6.5 and Tiny 3.3.
   Count each pair once per frame if its glyphs claim at least one common
   grid position before drawing, including status marks. This measures
   crowding alone. Tiny risks losing the green Courser in motion. Keep
   new families for the biome art discussion. No change approved yet.

   **Road machines.** Compact's size worked. The director found that flat
   poses looked pasted onto a volumetric world and that the 2× drawings
   added little. Prioritise the visual family before deciding which abilities
   and identities to keep. [Compare two approaches](https://argarot.github.io/ascii-defense/visual-review/characters/?volume)
   on the same island. Siege engines gives the existing roster physical
   machinery. Clockwork starts with beetles, wings, crystals and hinged
   petals. Its labels describe forms only. It borrows the earlier paths,
   colours and timing and deliberately omits ability cues.

   Both use the island projection, the same glyph atlas, contact shadows
   and shaded facets. Bodies turn with the road. Compact is the scale
   reference, with room for antennae and limbs to extend beyond the hull.
   Tap a name to pause on a close view, then switch between enlargement
   and added geometry. Only enemy detail changes at 4×. The rest of the
   scene still enlarges the Fit art. Look for a clear difference at Fit
   before relying on the close view to distinguish two relatives.

   Grouping the glyphs into shared patches improved Fit playback from
   12–13 to 23 fps in a short headless WebKit sample. Chromium reached
   58 fps. These were simulated 1180 × 820 touch screens playing from
   Crossfire for 2.5 seconds per set. Check a real iPad before treating
   the 30 fps goal as met.

   **Outcome · D112.** Use both families. Choose a strong silhouette and
   gait for each enemy, then draw its working parts in the island's
   materials. Individual sprite choices are open. When reviewing attacks,
   check how state changes read against the chosen body. A larger shield
   outside the hull and a moving wash of colour over its surface are open
   suggestions. Neither is required. Leave additional roster and biome
   decisions for later.

2. **Ground and edges · direction established.** [Island 43](https://argarot.github.io/ascii-defense/visual-review/terrain/)
   keeps the same generated island, routes and camera in every treatment.
   The [earlier crop](https://argarot.github.io/ascii-defense/visual-review/#terrain)
   looked blurred to the director. Try hiding the square grid until
   construction and using specific transitions at each type of boundary.

   - **Meadow** uses worn tracks, small flowers, windfalls and reed beds.
     **Terraces** puts retaining stones, exposed shelves and dark firs
     along the slopes. **Ruins** uses old paving and broken masonry. Its
     larger landmarks are hand-placed for this island.
   - Pause **Combat** at the junction, change treatment and switch to
     **Quiet**. Compare the low and raised surfaces with **Relief**.
     **Scenery** toggles the extra props. Both switches leave the route
     and costs alone. Current shows the playable ground as a control.
   - Predict where you could build beside the bend. Tap to inspect a
     footprint and check **Build grid** for ready (+) and rough (#)
     sites. The biggest risk is mistaking scenery for an obstacle or
     losing count of adjacent sites. Run `node tools/terrain-study.mjs`
     to verify projected centres, site markers and road clearance.
   - **Director feedback (D113).** Keep all three as biomes. Terraces
     has a strong palette, but the ledges read as fences and the blend
     between grass and rough sites obscures the cost of building. Leave
     the grid hidden by default and let the player reveal it without
     recolouring the land.

   **[Second study · Highlands](https://argarot.github.io/ascii-defense/visual-review/highlands/)** uses the
   same island, camera direction and battle. Change the representation
   of rough ground independently of the biome. Slabs, briars and fissures
   each pair a distinct material with a local shape near the centre of
   each site. All mean the same thing. A foundation is required. Predict
   the cost before tapping or checking the optional stroke-only grid.

   Inspect Ridge with Relief off and on. Look for exposed rock faces,
   upper surfaces and shadows on the ground below. At Peaks, switch
   Fine detail off for plain magnification, then on for twice as many
   glyphs on each axis, including new tree and rock drawings. Test at
   Fit again with Combat active. The ridges, mountain groups and large
   ruins are composed for island 43. These comparisons leave generation,
   mechanical height, biome assignment and adoption open.

   **Outcome · D114.** Slabs were the strongest signal in Highlands.
   A rough site should look uneven enough to require a foundation.
   Use the material of the biome. Carry one feature across neighbouring
   cells when its scale calls for it, especially a mountain range.

   **[Closing study · Ranges and hollows](https://argarot.github.io/ascii-defense/visual-review/highlands/?final).** The director
   found the first version too loud and repetitive. At Ridge, switch
   Joined off to compare those tall, isolated obstacles. Keep the revised
   ground low and uneven. Show grass between fragments, concentrate the
   rubble along shared folds and give a hollow one eroded outer rim.
   Reserve the stronger silhouettes and highlights for mountains and actors.

   Group rough sites that share an edge. On island 43 that gives 38
   patches across 112 sites. Mixed assigns one treatment per patch,
   covering 73 sites with rubble and 39 with hollows. Piles and Pits
   isolate each treatment. Both need one foundation per site. Use
   Grid to see exact boundaries. The mix and grouping are provisional.

   At Peaks and Shore the five central and three southern mountain cells
   form two ranges. Each has a continuous base and a shared skyline.
   The crests can hide buildable ground. Tap a footprint or enable Grid
   to reveal the obscured sites. Keep roads and the Core clear.

   Edge cliffs shifts some relief outwards. Across the three looks on
   island 43, 44 of 68 drops sit in the outer two rows of coastal cells,
   up from 34 of 79 with the old shelves. Count a drop where the next
   site south is at least 0.25 lower in drawing units. This checks the
   effect of the switch on this one island. Leave adoption and the
   generator open. Move to tower art using the same combat replay.

   **Outcome · D115.** Favour piles with occasional pits. Soften the edge
   cliffs. In the weapon study, 94 rough sites carry rubble and 18
   form eight groups of pits. Reduce relief in the first three coastal
   rows to 73% before limiting slopes. Keep the earlier study intact.
   These are art settings for this island. Foundations work as before.

3. **Tower silhouettes and zoom · D115.** [Gunworks](https://argarot.github.io/ascii-defense/visual-review/works/)
   uses the real placement and combat recording on island 43. Start
   at Junction for proportions. The director liked the heavy machinery
   but found the bores enormous against the mountains. Scale the first
   pass to 73.5% before projection. Shorten and narrow the Gunner and
   Mortar barrels a further 9% and 8%. Keep the shot origin on the lip.

   Check [Lineup](https://argarot.github.io/ascii-defense/visual-review/works/?view=lineup&tower=mortar)
   for each base model and its two mutually exclusive upgrades.
   Both branches add a raised carriage and paired lamps. Give each a
   distinct working part visible at rest, such as Siege's recoil
   cylinders or Wide Burst's flared muzzle. Compare brass fittings and
   pipes in Foundry with ceramic covers and angular fins in Arc. Keep
   the directional Mortar and Laser distinct from the tracking Gunner
   and Missile Rack and the radial Tesla and Frost. Compare coarse
   and detailed models at a fixed zoom. The review adds no XP tiers.

4. **Firing and impacts · D115.** Follow a round through the junction
   at normal speed before stepping through Next shot and Impact. The
   Gunner fires a short flying round. Mortar sends a shell up and over,
   then throws a low bank of dust and hot fragments. The rack's rocket
   banks into its target and throws smoke upwards. Tesla uses a stable
   branching channel. Laser opens its rails and sustains a hot core.
   Frost leaves broken gusts and crystals at contacts. Keep continuous
   auras quiet. Reserve intense colour for brief local events.

   Traverse compares instant aim with eased turning before recorded
   Gunner and Missile Rack shots. A live weapon cannot know its next
   target in advance. Requiring alignment to fire would affect target
   acquisition and damage. Test that separately if requested. The
   replay preserves 20 Hz battle events. It does not test turn costs.
   Confirm the scale, motion, visibility of status changes and tablet
   frame rate on the playable build.

5. **Relics and links.** Show overlapping beneficiaries and source totals.
   Revisit the look of permanent wires, hover and placement highlights.
   Imprints are an older visual exploration pending a gameplay decision.
   **Outcome · D116.** The director chose Arc over Foundry for the
   [joint review](https://argarot.github.io/ascii-defense/visual-review/works/). Use the hardware to signal cost. Gunner
   becomes a pintle gun with a short feed and exposed breech. Keep the
   previous heavy design as `reserveGun` for future art. Give Mortar a
   light barrel and bipod. Dust and fragments travel across its actual
   footprint. The large Missile Rack tips and scans. Its seekers steer
   towards recorded targets. Match the Warhead calibre to its sleeve.
   Keep Laser aligned with its lens even on elevated ground. Use a
   bright core and a persistent fork for Tesla. Show Frost's range with
   continuous snow and reserve ice at the feet for actual contacts.
   The underlying slow still applies at the existing attack interval.

   [Ember, Prism and Overclock](https://argarot.github.io/ascii-defense/visual-review/works/?view=lineup&bank=relics)
   should be easier to spot than ordinary weapons. Use a large amber
   crystal between rising jaws, a violet lens inside a moving gimbal
   and a broad turquoise flywheel with a counter-rotating lower ring.
   Stagger short local arcs and sparks. Preserve colour and shape at
   rest without lighting up the surrounding ground in pulses. Keep the
   road readable. Draw wires even when idle and repeat their colours
   as pins on the forward rim of the recipient. Inspect the source to
   highlight neighbouring pads and see every connected tower. Select
   a recipient to see its contributing relics and bonuses.

   The recording includes a genuine overlapping pair. D117 carries the
   revised presentation into play with the same relic rules. Keep enemy scale
   for the next review. Compare larger, vehicle-inspired bodies on
   the same roads before changing spacing or abilities.

6. **Interface and menus.** Revisit lettering with two weapons firing.
   Check the inspector, manual and Forge. Keep incoming groups by the
   flags and timing in the inspector. Preserve the battle view.
7. **Relief and biomes.** Revisit with geography. Check how distinct
   regional materials and enemy families look against the road.

Present one judgement at a time. Record the decision, the rejected
alternative and what should change in the playable game. [Issue #442](https://github.com/Argarot/ascii-defense/issues/442)
tracks the unresolved work.

## Interface lettering

**Direction.** Render the whole game in text, including icons, buttons,
panels and menus. A single global grid is the ideal. Keep the battlefield
rule fixed while comparing how to draw interface text.

The [Island 1 study](https://argarot.github.io/ascii-defense/island-study/)
holds the wave and camera constant. Its outer playback controls belong to
the study. Compare the interface inside the scene.

- **A** builds even individual letters from the same 4×5 glyphs as the terrain.
  The entire frame can be reconstructed from one character sheet.
- **B** keeps headings, icons and borders on that grid. Each body character
  uses a separate font in an aligned 8×15 area, two columns by three rows.
  This permits mixed case but requires a separate text pass.

**Playable pass.** Use B as the starting point. Draw the title, section
headings, [motifs](../../packages/app/src/crossing/motifs.ts) and box frames
with the battlefield's [glyph sheet](../../packages/view/src/crossing/lettering.ts).
Keep body text monospaced and controls native for keyboard and touch.
The responsive layout adapts to the device. It does not enforce a fixed
8×15 text cell or reconstruct the entire interface from the battlefield grid.

Daniil leans towards B and still finds it visually off. In the
[early visuals session](https://github.com/Argarot/ascii-defense/issues/442),
once two distinct weapons fire together,
check whether a player can glance at Scrap during combat and read a longer
menu instruction comfortably on iPad. Judge how well the lettering fits
the battlefield before choosing. Neither treatment has final approval.
