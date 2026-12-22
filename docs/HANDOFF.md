# ASCII Defense handoff

## Design discussion and documentation only

Keep implementation, fixes and playable prototypes on hold until Daniil
approves what to build and how. The development ledger stays paused.
Follow [AGENTS.md](../AGENTS.md#collaborate-on-design). Coordinate specialist
reviews, challenge assumptions and put questions at the end of ordinary
replies with recommendations. No question popups.

## Next session

Read the [redesign brief](design/redesign-brief.md) first. Compare Tower
Dominion and Infinitode 2 through one tense wave, the recovery and the
next run. Recommend what makes ASCII Defence distinct and how the
[graphical overhaul](design/visual-direction.md) communicates it. Keep the
discussion strategic. Existing balance is background evidence. Leave
terrain percentages, individual towers and recipe details for later.

## Checkpoint

- Base `b84bdb6` after [PR #432](https://github.com/Argarot/ascii-defense/pull/432).
  [D73–D76](ROADMAP.md#decisions) update the direction. Cosmetic height
  replaces mechanical elevation. Relics and doctrines are reopened.
  [Discussion roadmap](design/discussion-roadmap.md) and [PRD §32](PRD.md)
  need reconciliation before development.
- Documentation only. Checked document drift and changed links.
  No game changes or new human playtest. The brief records the limits of
  the scripted studies and the unresolved design questions.
- Earlier local fixes on `fix/terrain-and-run-consistency` (`dd4350e` and
  `210ea70`, exported as `ascii-defense.patch` against `282bce6`) were absent
  from the fresh clone. Pre-wave mining and digging timer fixes remain unverified.
