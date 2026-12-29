# Enemy art guide

**Approved direction · D112.** Build small, articulated machines that belong
beside the island's towers. Use **Siege engines** for weight, clear working
parts and readable mass. Use **Clockwork** for anatomy, characteristic motion
and organic forms. Both share one material palette, perspective and glyph
language. A family can lean either way. Different biomes can favour different
families. There is no required mix within one sprite.

The director approved this combination after [Road machines, PR #458](https://github.com/Argarot/ascii-defense/pull/458).
Individual designs, names, abilities, shield treatments and biome assignments
remain open. The study uses six recorded traffic types to show twelve designs.
Matching rows share a path and colour for comparison. They imply no gameplay
equivalence. The playable roster remains as described in the [PRD](../PRD.md#enemies-and-encounter-design).

## Start with the pictures

[Replay the study on island 43](https://argarot.github.io/ascii-defense/visual-review/characters/?volume)
or [open the reference sheet at full resolution](references/road-machines.png).
The chart uses the actual glyph renderer. The first column is native scale.
Compare the two middle columns to see what closer inspection should add.
The final column shows a different heading and may show another state.

![Twelve Siege engines and Clockwork models at native size, enlarged, with close detail and from a different angle](references/road-machines.png)

**Judge the moving road first.** In the replay select **Crossfire**, change
families without advancing time, then press Play. Cover the legend. Look at
the turn beside Frost. A player should see which body is moving, where it
touches the road and what changed when it was hit. Tap a model's name to
inspect its construction. The [tablet frame at Fit](references/road-machines-fit.png)
records the scale against the towers. Compact remains useful for size alone.
Its upright symbols clashed with the island.

## Build a new body

1. **Pick one recognisable gesture.** Sketch the moving outline at Fit. Try
   a low wedge on two tracks, a high shell on quick feet or two wings that
   fold against a spine. Give close relatives different proportions or gaits.
   A spiral only visible at 4× cannot carry the identity of a new unit.
2. **Give it weight.** Place the contact shadow on the road. Build from
   the far legs or track through a dark underframe to the near supports.
   Leave road visible between the limbs. For hovering bodies, vary the gap
   to the shadow. Keep a substantial body behind a fast point so it cannot
   pass for ammunition.
3. **Turn it in the world.** Author parts in forward, sideways and up
   coordinates. Use the island's orthographic projection and depth ordering.
   Light the upper face, distinguish the two side planes and catch one
   rim. The side nearest the viewer changes at a bend. The light stays put.
4. **Make the type do structural work.** Use slashes for struts, `O` or
   `o` for bearings, `=` for vents and `*` for a bright event. Use coloured
   backgrounds inside projected faces and recesses. Keep gaps transparent
   and outlines open. Avoid a rectangular backing, a uniform halo or a
   front-facing badge pasted over a walking body.
5. **Animate the mechanism.** Drive gait and tread travel from distance.
   Phase repeated bodies individually. Drive idle motion from display time
   and a real state change from the encounter. Keep the time between a
   wind-up and a strike readable. A brief flash can underline the change.
   The resulting pose must still communicate it after the flash.
6. **Spend zoom on construction.** Preserve the same contact, proportions,
   facing and hit location. Add the joint behind the claw, a turning hub,
   recessed passenger seats or a flexing wing hinge. Retain the silhouette
   across both zoom transitions. Use the closest level for parts
   inside the silhouette. The live actor densities are 2, 4 and 6.
   Keep the running light clear when other units overlap. Check that the
   [forecast portrait](../../packages/view/src/crossing/arc/portrait.js)
   still matches the live body and fits beside each entry flag.

### How to combine the families

| Reference | Read at Fit | Discover at close range |
| --- | --- | --- |
| Heavy | Low red wedge between broad tracks | Moving tread bars, hubs and vents |
| Carrier | Gold pair above a purple deck | Small passengers seated in separate mounts |
| Nautilus | High shell over small stepping feet | Spiral armour with a brass hub |
| Skimmer | Swept wings and a gap above its shadow | Two pairs of moving wing surfaces |

**Worked design exercise.** Start with the Heavy's low wedge. Replace the
outer prow with the Stag's hinged mandibles. Keep the tracks, one red upper
mass and a gap between the tips. Show the brass pivots at close range.
Compare it beside both parents as it turns. If it only stands out at 4×,
change the fork or gait before adding ornament. This example
illustrates a method and carries no roster or ability commitment.

### Colour and materials

Use family colour for fast recognition, with silhouette and motion as a
second cue. Keep at least one identifiable surface through chill, boosts
and impacts. When exploring a biome, vary the body plan, finish or patina
while keeping the family recognisable against the local road. Check the
same threat on a second ground colour before changing its established hue.

These are the study's paint values in `World.prism` order. Use them as a
starting palette. The last two columns apply to different edges.

| Surface | Top | Lit side | Dark side | Top rim | Upright seam |
| --- | --- | --- | --- | --- | --- |
| Iron | `#436477` | `#274657` | `#101E31` | `#91B8C7` | `#43637D` |
| Amber | `#FFC21C` | `#B66417` | `#6B331F` | `#FFEF84` | `#FFB72C` |
| Cyan | `#16C8FC` | `#127BAE` | `#104578` | `#99FFFF` | `#19BBF4` |
| Red | `#FF5730` | `#B53B2B` | `#692138` | `#FFB36F` | `#FC4424` |
| Violet | `#B076FF` | `#8140CD` | `#442377` | `#E0BEFF` | `#B278FF` |
| Green | `#1AEC8B` | `#07876B` | `#055047` | `#B2FFBA` | `#50FFC0` |
| Rose | `#F73687` | `#B62263` | `#671E4A` | `#FFB1CF` | `#FF63AB` |

Clockwork adds brass `#F5BA62`, ivory `#FFEFF0` and ink `#111D2E`. Use
these sparingly on exposed hardware. The road in the sheet is `#806A60`.

## Reproduce the reference

The [source snapshot](https://github.com/Argarot/ascii-defense/tree/dc856611e6f98fb498077595d7e3fdb102725efe/studies/visual-review/characters)
pins the approved look. These measurements describe that study. Tune them
against the reference at the actual camera size.

| Part | Starting point | Source |
| --- | --- | --- |
| Projection | 22° turn, tilted orthographic camera. Use the existing `ring`, `plate`, `prism`, `line` and `token` helpers. | [World](../../packages/view/src/crossing/projection.ts) |
| Body | Compact's apparent width of roughly three to five base glyphs. Appendages may extend farther. Clockwork frame radii are 0.071, 0.101 and 0.127 ground cells. | [Clockwork](../../studies/visual-review/characters/shell.js) |
| Contact | Offset the dark `#382F32` octagon by (+0.019, +0.022) at road height zero. Longitudinal radius 0.094–0.17 cells, transverse radius 84% of that. Draw shadows before bodies. | [Siege engines and shadows](../../studies/visual-review/characters/machine.js) |
| Movement | Sample the route 0.19 cells either side of the centre to smooth facing. Snap the contact once. Use `distance × 15 + id` as a starting gait phase. | [Facing and grid](../../studies/visual-review/characters/relief.js) |
| Detail | The study subdivides the base grid twice per axis at Fit and four times at 4× LOD. Scale magnifies Fit. Both use the original 4×5 masks. | [Glyph atlas](../../packages/view/src/crossing/glyphs.ts) and [study camera](../../studies/visual-review/characters/render.js) |
| Poses | Use the named `shots` pairs of tick and actor ID from island 43. Freeze at tick 340 for crossfire. | [Controls](../../studies/visual-review/characters/study.js) and [replay](../../studies/visual-review/characters/reel.js) |

**Production boundary.** Keep the [one-sheet rule](visual-direction.md#one-character-grid).
The study composites a denser enemy layer over the island for comparison.
Production rendering still needs a common grid solution for every layer.
Preserve simulation positions, timing, targeting and ground picking.
The study's batching, subdivision counts and zoom switch remain examples.

## Compare against the live silhouettes

D117 uses Siege engines for the six comparison roles in the first Arc
battle. Hinge keeps an opening pair of plates. This gives the next review
a reference scale. Keep the towers, relics, camera, spacing and shot
times fixed when comparing heavier vehicles. Revisit the mixture with
Clockwork once a threat is recognisable among its neighbours. Reserve
the strongest colour changes for a shield break or another state that
changes a decision.

## Review before adopting a sprite

- At Fit, follow it through a straight, a turn and a crowded merge with
  towers firing. Compare against a similar family and against a projectile.
  Check a muted replay with colour reduced. Record the confusing pair.
- Compare a quiet pose, moving pose and any relevant state change on the
  same road. Clockwork demonstrates form alone. Test gameplay cues separately
  once a role is assigned. Watch for shields hiding a neighbour and for
  temporary effects erasing the family colour.
- Switch between Scale and LOD on the same frame. Identify the part that
  becomes easier to understand. Confirm the body stays planted and the
  pointer still selects the intended ground cell in the playable build.
- Verify motion at ordinary speed on tablet and desktop. Aim for 60 fps
  and at least 30 distinct visible updates per second. See the
  [study measurements](visual-direction.md#review-in-sections) for the
  unresolved WebKit performance issue. Record device, viewport, camera,
  seed, moment and any trade-off for the director.
