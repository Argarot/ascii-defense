# ASCII Defense handoff

## Design discussion and documentation only

Keep implementation, fixes and playable prototypes on hold until Daniil
approves what to build and how. The development ledger stays paused.
Follow [AGENTS.md](../AGENTS.md#collaborate-on-design). Coordinate specialist
reviews, challenge assumptions and put questions at the end of ordinary
replies with recommendations. No question popups.

## Next session · Phase I

Use the [creative leadership guide](creative-leadership.md). Learning to
direct specialists is a project goal. Make one real trade-off visible,
teach the design principle behind it and identify what to delegate.
Keep substantive disagreement visible in the lead's recommendation.

Read the [redesign brief](design/redesign-brief.md) first. Compare Tower
Dominion and Infinitode 2 through one tense wave, the recovery and the
next run. Recommend what makes ASCII Defence distinct and how the
[graphical overhaul](design/visual-direction.md) communicates it. Keep the
discussion strategic. Existing balance is background evidence. Leave
terrain percentages, individual towers and recipe details for later.

## Checkpoint

- Base `cd11bdc` after [PR #433](https://github.com/Argarot/ascii-defense/pull/433).
  [D77](ROADMAP.md#decisions) records the collaboration agreement and
  [redesign phases](design/discussion-roadmap.md#redesign-phases). Document drift and
  changed links checked. No gameplay changes.
- D73–D76 remain in effect. Cosmetic height replaces mechanical elevation.
  Relics and doctrines are open. Reconcile [PRD §32](PRD.md) before
  development. No prototype or production work is approved.
- Earlier local fixes on `fix/terrain-and-run-consistency` (`dd4350e` and
  `210ea70`, exported as `ascii-defense.patch` against `282bce6`) were absent
  from the fresh clone. Pre-wave mining and digging timer fixes remain unverified.
