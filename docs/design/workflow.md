# From an idea to a playable change

Daniil describes the experience and approves consequential choices. The lead
turns that into a coherent proposal and owns delivery. A specialist can
finish a brief without the conversation that produced it. Use the current
[agreement](../../AGENTS.md), [product rules](../PRD.md) and [handoff](../HANDOFF.md).

## Choose the starting point

| What arrived | Lead action | Stop when |
| --- | --- | --- |
| Thought, preference or reference | Interpret the intent. Decline, park, redirect or explore it. Give the reason. | No useful player outcome, a recorded reason to revisit, or a brief worth pursuing. |
| Design discussion | Compare credible ways to achieve the outcome. Respect a conceptual-only request. | A recommendation and the decision or observation still needed. |
| Develop, test or show an actual run | Follow the [mechanic comparison](system-review.md#before-running-a-design-study). Supply provisional rules and run the new interactions together. | A playable trial, replayable result and counterexample answer the question or expose a specific limit. |
| Isolated experiment | State what could change the decision. Remove, replace or combine freely on a recoverable baseline. | The stated question is answered or the method cannot distinguish alternatives. Keep it off the live path. |
| Explicitly approved implementation | Recover the agreed scope and destination. Fill in engineering details and deliver. | The integrated change and its release have passed the applicable checks, or a genuine exception needs a decision. |
| Defect, routine maintenance or docs | Reproduce the broken promise or identify the documentation gap. Fix and verify within scope. | The issue is resolved at its source and the relevant checks pass. Skip feature discovery. |

A suggestion can contain several of these. Keep the observation even when
we drop the proposed fix. The lead can decline **any proposal**, including
Daniil's or the lead's own, explain why and recommend a replacement.
Reopening an approved direction requires material evidence. Honour an
explicit decision and surface any conflict before changing its scope.

## 1. Describe the decision before designing the feature

The lead writes a brief in the existing discussion or issue. Five lines
usually suffice. Do not ask Daniil to fill out a form.

- **Moment** — What does the player see, decide or feel? What is wrong today?
- **Priority** — What must survive? Which constraint could give way?
- **Alternatives** — What could we reuse, remove or replace?
- **Risk** — Which assumption would waste the most work if wrong?
- **Exit** — What observation would justify proceeding, changing or stopping?

For example, an enemy that destroys towers might address an uneventful
late battle. It could also punish a carefully built favourite. Preserve
the tension question even if destruction is rejected. Ask one designer
for a late decision using existing threats and another for the strongest
destruction proposal. Compare the warning, the response and the cost of a
mistake before designing repairs or inventories.

## 2. Explore independently and select evidence

For a substantial decision, give one designer only the experience and
constraints. Another develops the strongest version of the suggestion.
Ask separately what could be removed or combined and how a player could
ignore the entire idea. Add encounter, UX, art, engineering or comparative
research when each brings a different judgement. Obtain independent first
answers before sharing a preferred solution. Reuse specialists or run
assignments in waves when capacity is limited. Reserve roughly 20–30% of
design effort for independent alternatives under [D131](../ROADMAP.md#decisions).

For a blind first pass, start a fresh worker without inherited conversation
or a previous assignment on the proposal. Supply only a neutral outcome,
constraints and observations. Omit revealing filenames, issue links and
favoured mechanisms. Ask for a first answer without repository lookup.
Then reveal the alternatives and test them against the same evidence.
If context isolation is unavailable, disclose exposure and use an explicit
counterexample exercise. Do not claim a blind comparison.

The lead compares the survivors in the **same player situation**. Show
the choice, observable consequence, counterexample and cost of learning,
building and extending each. Include a case where the player misses a
favourite. Keep expression, accessibility and visual identity in view.
Explain why the recommendation beats the best competing proposal and
what it would displace. No vote or weighted score decides the design.

| Uncertainty | Start with |
| --- | --- |
| Does the choice add anything? | Work through the same decision with it removed, replaced and combined with an existing rule. |
| Can someone predict it or enjoy making it? | A sketch, interaction trial or observed play. Ask for a prediction before revealing the result. |
| Can we integrate it safely? | Trace the real code. Isolate the hardest interaction and test a representative failure. |
| Is a shortcut widespread or robust? | Reproduce it once. Use the [system review](system-review.md) and matched simulations only if prevalence or transfer would change the decision. |

Before a substantial experiment record **the decision, competing explanations,
the cheapest comparison, how different outcomes change our action and when
to stop**. If both outcomes lead to the same action, skip it. For conceptual work, escalate
from a worked example to a prototype or larger sample only when the cheaper
evidence leaves a specific uncertainty. Mandatory regression checks protect
the implementation. They cannot settle design value.

## 3. Turn a recommendation into a commission

Bring Daniil the recommendation, strongest objection, what comes out,
first playable outcome and material technical risk. Include the delivery
route and how the player will judge it. Bundle consequential design and
technical choices into **one implementation decision** where possible.

Record the explicit decision, accepted boundaries, exclusions, destination
and any reserved playtest decision in the roadmap or the linked issue.
A direction, a study, a build and enabling an experiment by default have
different scopes. Once approved, continue through the agreed destination
without asking again. For requested playable changes the default destination
is the verified public game under [D142](../workflow/release.md). Follow
a narrower instruction when given. Permanent adoption of experimental
rules needs his sign-off after playtesting. Escalate changed player promises,
unapproved trade-offs, a blocked prerequisite or a release outside scope.
Bring a recommendation, its cost and what can proceed independently.

## 4. Plan integration before splitting the work

The lead traces one success and one failure from player input to visible
result and retry. Check the live registry and actual callers. For each
affected area record **reuse, change or retire · owner · dependency ·
proof** in the issue or PR. Skip irrelevant areas. Pay particular attention
to neighbours competing for the same decision, attention, space or currency.

| Area to inspect | What must agree |
| --- | --- |
| Player rules and content | Base value, combinations, conflicts, availability, existing choices displaced, edge cases and any future content cost. Check parked and challenged dependencies. |
| Simulation and data | [Commands and frames](../../packages/engine/src/crossing/types.ts), [Battle](../../packages/engine/src/crossing/battle.ts), cost, tick order, eligibility, ownership, stacking, rejection, sale, expiry and deterministic replay. |
| Controls and explanation | [Worker](../../packages/app/src/crossing/worker.ts), [app](../../packages/app/src/crossing/main.ts), keyboard and touch, forecast, preview, inspector, held actions, menus and manual. Derive the preview from the same rule as combat. |
| Artwork and performance | Glyph grid, silhouettes, icons, all supported detail levels, motion, hit feedback, depth and legibility on a crowded road. Check pause, pan and zoom. |
| Lifecycle and compatibility | Restart, in-flight actions, stale selections, recording, existing data if affected, removal path and rollback revision. |
| Evidence and release | Test registry and fixtures, decisive counterexample, browser route, documentation, migration or cleanup obligations and who verifies the combined build. |

Agree shared names, event timing, inputs, outputs and file ownership first.
Keep rules in the layer that owns them. Isolate changes behind the smallest
useful interface. Avoid building a generic framework for a hypothetical future.
Use the [tower guide](add-tower.md) for its specific checks.

**Reusable specialist brief** — Copy the applicable fields into an assignment.

```text
Outcome and observable success or failure
Baseline revision, decision or issue, constraints and exclusions
Own these files or judgement. Coordinate this interface with this owner.
Inputs needed first. Decisions you may make. Stop and escalate if …
Return a finding or commit, reproduction, checks, strongest objection and remaining risk.
```

## 5. Build, challenge and release

1. **Prove the path.** One integrator owns the combined revision. Connect a
   representative case through the actual game early. Check failure and
   recovery before replicating content. A technical example cannot satisfy
   a broader playable brief.
2. **Complete the increment.** Agree interfaces before distributing content,
   simulation, presentation and tests. Follow the [checkout and ownership
   rules](../../AGENTS.md#collaborate-on-design).
   Owners fix routine omissions and supply evidence. Reconcile differences
   on the same revision. Deliver the approved breadth and a playable result.
3. **Challenge the result.** Give an independent reviewer the intended
   outcome, acceptance criteria and access to the integrated build. Try
   invalid input, a conflicting system, an ignored feature and a genuine
   failure. Verify player feedback matches state. Repair and rerun failed
   checks. Distinguish a bug from an intended loss of an old strategy.
4. **Publish within scope.** The lead uses the [PR checklist](../../.github/pull_request_template.md)
   and [release rules](../../AGENTS.md#publish-the-work). Check the exact
   merged tree and delivery route. Record what was actually tried, skipped
   or left uncertain. Bring Daniil one question about feel only if needed.

## 6. Retire deliberately and leave a restart point

For each approved cut assign a removal owner and a verification owner.
Trace entry points, rewards, eligibility, data, simulation, art, help,
tests and defaults. Remove obsolete dependencies and assertions. Preserve
useful art and historical evidence separately. Test both absence and
surviving alternatives in a fresh game and after retry. Confirm the live
route. Keep an outstanding task when removal is deferred. A parked feature
can still be present on Pages. Report both states until reconciled.

At a checkpoint update the [handoff](../HANDOFF.md) with the base or PR,
active decision, approved scope and limits, completed evidence, remaining
owner and **one next action**. Link the authoritative records. For parallel
work include unfinished branches and integration order. A new reader should
be able to identify what they can do now, what would stop them and how
they will verify success. If they cannot, fix the instruction or example
that failed before relying on the next chat.

**Test the handoff when this process changes.** Ask a reader with only
the tracked tree to handle a vague restart, a clear next assignment and
an approved build with an attractive out-of-scope suggestion. Ask what
they would remove after a retirement and how they would prove it is gone.
Check their answers against the recorded boundaries before giving hints.
This tests whether the instructions travel. Verify real delivery on the
next comparable increment.
