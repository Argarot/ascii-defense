# ASCII Defense handoff

## Current scope — design discussion and documentation only

Specialists may review the design in parallel and report to the lead.
Keep game changes, bug fixes and prototypes on hold until Daniil approves
what to build and how. The roadmap's NEXT row does not lift this hold.

## Resume with strategic priorities

Start with the [strategic discussion](design/discussion-roadmap.md#strategic-priorities).
The first proposed topic is how much intervention a standard wave should
demand. Free, immediate relic movement is settled. The expected benefit
of continual movement is open.

Follow the [working agreement](../AGENTS.md#collaborate-on-design). The
lead gives one recommendation and its trade-off, then asks one question
at the end of a normal reply. Leave it open for Daniil to answer in chat.

Later, compare [three interface treatments](design/visual-direction.md#separate-activity-screens)
using the same menu and a separate Inventory example. Keep separate
screens for different activities. The menu style remains open.

## Checkpoint

- Verified base `ab1a6cf` after [PR #430](https://github.com/Argarot/ascii-defense/pull/430).
  This update changes the collaboration process and discussion order only.
- [D64–D67](ROADMAP.md#decisions) and the [visual notes](design/visual-direction.md)
  preserve the direction and two reference frames. In-game performance,
  occlusion and smaller-screen usability remain untested.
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
