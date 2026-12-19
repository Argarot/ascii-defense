# ASCII Defense handoff

## Current scope — design discussion and documentation only

Keep gameplay changes, bug fixes, prototypes and agent assignments on hold
until Daniil approves what to build and how. The roadmap's NEXT row and the
standing experiment rules do not lift this hold.

## Resume with terrain and collectible tiles

Read [the shared agreement](../AGENTS.md) and
[the discovery notes](design/identity-and-relics.md). Start with the
[map comparison](design/identity-and-relics.md#where-to-resume). How much
of the buildable terrain should a collectible tile guarantee when it enters
a generated map? Give a recommendation and its trade-off. Use the question
tool one question at a time and leave it open until Daniil replies.

## Checkpoint

- [D58–D60](ROADMAP.md#decisions) capture the six pillars, the run loop
  and relic design. Preserve Earned Absurdity when discussing rare dense
  clusters. The nine-cell cannon is a possibility worth protecting.
- Documentation only, based on `a7b9130` after [PR #427](https://github.com/Argarot/ascii-defense/pull/427).
  Check the current branch and CI before relying on this snapshot. Design
  examples remain untested. The [PRD](PRD.md) and game are unchanged.
- The baseline `282bce6` contains Rework I behind the off-by-default
  **REWORK PROTOTYPE** switch. Its existing digging system differs from
  the crystal concept in the discovery notes.

Earlier local work on `fix/terrain-and-run-consistency` (`dd4350e` and
`210ea70`, exported as `ascii-defense.patch` against `282bce6`) was absent
from the fresh clone. The reported fixes, including pre-wave mining and
digging timers, remain unverified.
