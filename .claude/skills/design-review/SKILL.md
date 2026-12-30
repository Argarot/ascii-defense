---
name: design-review
description: Run the pre-planned design review - back to first principles, no code. Use when the ledger's NEXT row is a design review, when doc-drift says one is overdue, or when Daniil asks to revisit what the game is.
---

# The design review

This procedure covers the scheduled whole-game review and an explicit
return to first principles. For a focused feature comparison use the
[delivery workflow](../../../docs/design/workflow.md). Such a comparison
does not reset the review count.

A working session in which **no code is written**. Its question is not "does
the build do what the plan says" but **"is the plan still the right game?"**
It exists because the project went from 2026-08-16 to 2026-09-19 without one:
forty sessions of balance work sat on two decisions that each had one answer
(`docs/design/rework-2026-09-19.md`), and the evidence was in the project's own
lab the whole time, in a rung the dev had named "placement learned".

**It needs Daniil in the conversation.** It cannot run overnight, cannot be
delegated, and a "go" does not start it. If he is not there, do the reading
(steps 1–3), write what you found, and stop.

**[CONTRIBUTING.md §6 rule 8](../../../CONTRIBUTING.md) governs this skill** —
when a review is due and what pulls one forward.

## 1. Read the design whole

Read the [current PRD](../../../docs/PRD.md) and check its labels against
the reviewed release. Distinguish live rules, approved direction, proposals
and parked work. Record conflicts between promises and implementation.
Challenge features that survive only through prior investment.

## 2. Hold every pillar to evidence

For each [player priority](../../../docs/PRD.md#players-and-design-priorities)
identify a moment in the current game where the player can experience it.
Bring a contrary observation and identify missing evidence. Match the
method to the claim using the [workflow](../../../docs/design/workflow.md).
Legacy data and simulations of other builds cannot settle current play.

## 3. Audit player decisions

List decisions available in the build being reviewed. Trace each from
the signal a player can see to the action and its consequence.

- Which choices reward learning once and then become automatic?
- Does the answer change on a familiar map or within the same army?
  Can a committed player rescue a build after a poor opening?
- What can a player ignore, repeat blindly or choose at random?
  What useful experience would disappear if we removed it?

Check open `design-signal` issues for recurring themes. Use isolated
comparisons where they could change an actual decision. Avoid assuming
that an existing or parked feature must deliver the desired experience.

## 4. He plays; you watch

One run at least, on the live build, **while he says what he is thinking**.
Note where he always builds, what he never uses, what he reads and what he
ignores, when he reaches for fast-forward. Twenty minutes of this would have
found the kill zone in August.

## 5. The outside view

One or two research questions, no more, chosen from what steps 1–4 turned up.
Research agents with the instruction *"every claim needs a URL you opened;
list what you could not verify"*. Third-party facts are never stated from
memory, in this role as in any other.

## 6. The subtraction list

What should be **cut**? This project adds readily and removes rarely; the
first review's most valuable outputs were removals (the tile shop, random
chests, Automation, the flat-stat relics). A review that proposes only
additions has not finished.

## 7. Rewrite the PRD clean

The PRD is the source of truth and is read whole at every session's start, so
it states **what the game is now, once, with no strata**. Fold the review's
decisions in *in place*; move what they replace to `docs/history/` verbatim;
the why lives in ROADMAP's decision table and in `docs/design/`. Lower the
amendment budget in `tools/doc-drift.mjs` to the new count.

## 8. The process retro

Which of CONTRIBUTING §6's rules fired since the last review, which should
have and did not, and why. What cost time on either side. Ask him for his
half. Findings go to `POSTMORTEM.md`, each installed or marked `(narrative)`.

## 9. Output

- decisions in ROADMAP's table, or **an explicit "no change"** — a review
  that confirms the direction is a result, not a wasted session;
- `docs/design/review-<date>.md`: the findings, the sources, what he said,
  what was dropped;
- **ROADMAP's `Last design review:` line updated** — the date and the highest
  done row — which is what resets the counter `doc-drift` enforces;
- the next session's plan, as at any wrap.
