# ASCII Defense handoff

## Current scope — design discussion and documentation only

Keep implementation, game fixes and prototypes on hold until Daniil
approves what to build and how. The roadmap's NEXT development row stays
paused. Follow the [working agreement](../AGENTS.md#collaborate-on-design).
The lead coordinates specialist reviews. Related questions can go together
at the end of an ordinary reply, with recommendations and trade-offs.

## Resume with range and line of sight

Use [one low road, one ridge and two tower types](design/terrain-and-progression.md#next-discussion)
to explore elevation. Compare reach with actual firing lines at all three
levels. Keep camera visibility separate. Then consider whether foundations
can coexist with sockets and imprints. The 15 px rise and internal corner
sub-tiles are proposals. Neither was tested in the comparison.

## Checkpoint

- Verified base `b1cd21b` after [PR #431](https://github.com/Argarot/ascii-defense/pull/431).
  [D68–D72](ROADMAP.md#decisions) record Core components, Heat, irregular
  islands, heights, foundations and relics. The [reference frames](design/terrain-and-progression.md#what-the-visual-study-measured)
  cover one staged island. No game changes or balance tests this session.
- [Earlier pillars](design/identity-and-relics.md), [minting and sockets](design/tiles-and-ground.md),
  [visual direction](design/visual-direction.md) and the [discussion roadmap](design/discussion-roadmap.md)
  remain relevant. Reconcile the new direction with [PRD §32](PRD.md) before
  development. The existing opt-in prototype still uses digging.
- Earlier local fixes on `fix/terrain-and-run-consistency` (`dd4350e` and
  `210ea70`, exported as `ascii-defense.patch` against `282bce6`) were absent
  from the fresh clone. Pre-wave mining and digging timer fixes remain unverified.
