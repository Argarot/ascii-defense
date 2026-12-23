# Discussion roadmap

**2026-12-23 · Planning only** · [Current handoff](../HANDOFF.md)

## Strategic priorities

**Phase I is complete.** The [creative brief](redesign-brief.md) records
the identity, visual direction and boundaries. Phase II starts with the
experience of one battle. Keep [parked proposals](redesign-brief.md#reopened-or-undecided)
out of the baseline, including assumptions in older design notes.

Coordinate specialists under the [working agreement](../../AGENTS.md#collaborate-on-design).
Implementation remains on hold.

## Redesign phases

The lead coordinates the [specialist briefs](../creative-leadership.md#give-specialists-room-to-disagree).
For each phase, bring Daniil the priority that needs his judgement, a
recommendation and the strongest reason to choose differently. The team
owns the supporting work. Keep the current phase in the [handoff](../HANDOFF.md).

| Phase | Work and expected result |
| --- | --- |
| I · Creative direction · complete | [D78–D81](../ROADMAP.md#decisions) settle the creative brief, constraints and scope. |
| II · Gameplay and visual identity · next | Establish what a player notices, decides and sees in one battle. Develop combat and visual feedback together before revisiting surrounding systems. |
| III · System interactions | Trace the agreed design from first build to replay. Reconcile the systems that earned a place. Produce a coherent specification with uncertainties and explicit cuts. |
| IV · Technical strategy | Identify what to reuse, extend, replace or migrate. Cover renderer, simulation, data boundaries and saves. Recommend a staged architecture and implementation plan with major risks and acceptance criteria. |
| V · Playable vertical slice | With explicit approval, build one small, representative experience. Evaluate the intended visual quality, distinct strategies, terrain and a surprising discovery. Decide what needs rework before expanding. |
| VI · Production and expansion | After design, technical strategy and production approval, build the approved scope, complete the UI and art, balance and test with players. |

A phase can send us back to an earlier decision. After agreeing on creative
direction, ask for a narrow disposable prototype only when it could resolve
an important uncertainty. State the question, limits, success criterion and
when to stop. Prototype approval covers only that experiment. Check the
[working agreement](../../AGENTS.md#collaborate-on-design) before building.

## Phase II opening review

**What would make someone replay a single battle with nothing left to
unlock?** Work conceptually. Use the current game and reference experiences
as evidence. Leave the roster and balance open.

1. **Combat and enemies.** Trace a near breach with enough Scrap for one
   purchase. Compare two defences on the same island. Follow the decision
   through the final wave, including the cost of a late pivot.
2. **Battlefield and discovery.** Identify where geography or a surprising
   interaction changes a purchase. Explain how an experienced player could
   recognise and exploit it. Separate tactical variety from different damage
   numbers or artwork.
3. **Art and player experience.** Describe how the player reads the danger,
   the intervention and the relief at typical speed. Decide what should
   quiet down when many machines fire at once. Use the
   [existing studies](visual-direction.md) as references.
4. **Independent challenge.** Try to win both ways with the same purchases.
   Identify what can be removed and what existing rule already suffices.
   Keep a credible counterexample in the lead's recommendation.

**Bring back** a single comparison of what the player watches, fears and
does differently. Daniil judges whether those choices feel distinct enough
to build the rest of the design around. If the two plans converge, revisit
combat before adding progression. No build or playtest is authorised.

## Later reviews

- Explore terrain, in-run discoveries and their visual treatment in more
  depth once the combat direction is clear. Reuse working systems where
  they help. Keep precise camera tuning and individual recipes for later.
- Test any proposed economy, progression or cycle against a demonstrated
  need. Compare with leaving it out. Trace both a fresh profile and one
  with everything unlocked. Preserve a quick return to battle after a loss.
- For [separate activity screens](visual-direction.md#separate-activity-screens),
  show visual alternatives before settling how far the glyph constraint
  extends. Review accessibility, controls and information density.
- Before implementation reconcile [PRD §32](../PRD.md) with agreed scope,
  document accepted cuts and review renderer performance, seeded generation,
  [persistence](../../packages/app/src/persistence.ts), saves and replays.
  Agree on the technical strategy, acceptance criteria and what to build.
