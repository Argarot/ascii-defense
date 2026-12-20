# ASCII Defense handoff

## Current scope — design discussion and documentation only

Keep gameplay changes, bug fixes, prototypes and agent assignments on hold
until Daniil approves what to build and how. The roadmap's NEXT row and the
standing experiment rules do not lift this hold.

## Resume with interface and menus

Start with [the discussion roadmap](design/discussion-roadmap.md) §2.
Daniil wants **separate screens for different activities**. This corrects
the earlier combined home screen answer. The menu hierarchy and visual
style remain open. Show the same menu and a separate Inventory example in
[three visual treatments](design/visual-direction.md#separate-activity-screens)
before asking for a choice. Keep the discussion at the level of major
decisions. Leave fine art tuning for playtesting.

Use the question tool one decision at a time, with a recommendation and
trade-off. Leave it open until Daniil answers or asks to move on.

## Checkpoint

- Based on `5a14f46` after [PR #429](https://github.com/Argarot/ascii-defense/pull/429).
  [D64–D67](ROADMAP.md#decisions) and the [visual notes](design/visual-direction.md)
  preserve the direction and two reference frames. The studies were separate
  from the game. No renderer, PRD or release defaults changed.
- Check documentation drift, links and PR checks for this checkpoint.
  In-game performance, occlusion and smaller-screen usability remain untested.
- D58–D63 cover [identity and relics](design/identity-and-relics.md) and
  [tiles and ground](design/tiles-and-ground.md). D62 supersedes guaranteed
  custom tiles. D63 sets both imprint routes and capacity.
- The baseline `282bce6` contains Rework I behind the off-by-default
  **REWORK PROTOTYPE** switch. Its existing digging system differs from
  the crystal concept in the discovery notes.

Earlier local work on `fix/terrain-and-run-consistency` (`dd4350e` and
`210ea70`, exported as `ascii-defense.patch` against `282bce6`) was absent
from the fresh clone. The reported fixes, including pre-wave mining and
digging timers, remain unverified.
