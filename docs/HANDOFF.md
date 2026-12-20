# ASCII Defense handoff

## Current scope — design discussion and documentation only

Keep gameplay changes, bug fixes, prototypes and agent assignments on hold
until Daniil approves what to build and how. The roadmap's NEXT row and the
standing experiment rules do not lift this hold.

## Resume with visual identity and rendering

Start with [the discussion roadmap](design/discussion-roadmap.md). Review the
existing game before proposing changes. Explore smooth motion at 30 fps or
better, reusable animation, smaller glyphs and detail without block characters.
Use Stone Story RPG as a reference for motion. No rendering technology has been
selected for the redesign.

Use the question tool one decision at a time, with a recommendation and
trade-off. Leave the question open until Daniil answers or asks to move on.

## Checkpoint

- [D58–D63](ROADMAP.md#decisions) cover [identity and relics](design/identity-and-relics.md)
  and [the Tilesmith and ground](design/tiles-and-ground.md). D62 supersedes
  guaranteed custom tiles. D63 sets the two imprint routes and capacity.
- Documentation only, based on `16f5d17` after [PR #428](https://github.com/Argarot/ascii-defense/pull/428).
  The [PRD](PRD.md), game and release defaults are unchanged. The discussion
  plan is separate from the implementation ledger.
- The baseline `282bce6` contains Rework I behind the off-by-default
  **REWORK PROTOTYPE** switch. Its existing digging system differs from
  the crystal concept in the discovery notes.

Earlier local work on `fix/terrain-and-run-consistency` (`dd4350e` and
`210ea70`, exported as `ascii-defense.patch` against `282bce6`) was absent
from the fresh clone. The reported fixes, including pre-wave mining and
digging timers, remain unverified.
