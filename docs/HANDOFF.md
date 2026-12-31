# ASCII Defence · Handoff

**Argarot/ascii-defense · Phase V · D136 · REL.0 · component-driven growth under discussion**
[Agreement](../AGENTS.md) · [Workflow](design/workflow.md) · [Single roadmap](ROADMAP.md#the-next-session) · [Product](PRD.md) · [Play](https://argarot.github.io/ascii-defense/)

## Next session

**First action.** Six of six rows are complete since the last
[whole-game review](workflow/design-review.md). Review the current game
with Daniil before expanding it. Use REL.0 as a paper question for that
conversation. Discuss one earned component that changes how a shot
behaves. Show what it buys a committed player and what could occasionally
make a pivot appealing. Start with [the design roster](PRD.md#design-roster)
and [the current comparison](ROADMAP.md#the-next-session). Leave out the
old Frost, Missile Rack, starting gifts and fixed branches. The earlier
briefs in [#489](https://github.com/Argarot/ascii-defense/issues/489) and
[#493](https://github.com/Argarot/ascii-defense/issues/493) predate D134–136.

**Decided.** A run can go badly and end in defeat. A player can commit
and never need to pivot. Protect the pleasure of a new purchase visibly
turning back a near breach. A rare drop can earn a change of plan.
A high win rate on a selected hand cannot establish a balance problem.

**Open.** Daniil leans toward dropping permanent specialisations entirely.
The lead should compare a base-only defence to one evolved through drops.
The lead can explore real reworks of any family in isolation. Require a
new role before considering a return. The paid branches of the four retained families remain
playable. Daniil decides on their replacement after the comparison.

**Earlier evidence.** [The overnight study](lab/overnight.md) used a
historical roster and scripted offers. Retain the traces and interaction
bugs. Do not use those panels as the default for another investigation.
For a new pass use [`$overnight`](../.agents/skills/overnight/SKILL.md).

## Verify before resuming

[81865dc](https://github.com/Argarot/ascii-defense/commit/81865dcb64abc9165a713fe3f6b83f8d4e9558f0)
is the recovery point before the cut. [PR #503](https://github.com/Argarot/ascii-defense/pull/503)
[deployed](https://github.com/Argarot/ascii-defense/actions/runs/52940757676)
with explicit placement confirmation, shot feedback and menu art.
It still exposed all three relics and both parked weapons.

[PR #504](https://github.com/Argarot/ascii-defense/pull/504) implements D134 and D136.
Daniil approved its merge and automatic Pages release after checks. The release owner verifies the [public revision](https://argarot.github.io/ascii-defense/build-info.json)
against the merged commit and checks that a new battle and a retry expose
six towers and Foundation. Until then, keep the last verified Pages
revision distinct from this tree. No changes to costs or wave strength.
The former game stays on `pre-redesign`.

Run `npm run session` for the checkout, current main, latest Pages run,
last successful Pages revision, PRs and issues. The deployed build can
advance independently of the comparison baseline. Verify live claims
against the [public build](workflow/release.md). Record [device coverage](workflow/playtest.md)
for phones, tablets and Windows and Mac laptops. Physical performance
remains unverified. Preserve edits. No private postmortem or chat is needed.

| State | Consequence for the next team |
| --- | --- |
| This tree | Six weapons, eight paid branches, seven enemy roles and three armies. No relics, Forge preview or earned crafting loop. |
| Removed | [#487](https://github.com/Argarot/ascii-defense/issues/487) and D136 retire all three relics. D134 parks Frost and Missile Rack. Archived art is separate. Check the game and the actual study inputs. |
| Research | [D134–136](ROADMAP.md#decisions) govern eligibility. Compare unmodified attacks and earned components. Keep reintroduction studies separate. |
| Deferred | [#488](https://github.com/Argarot/ascii-defense/issues/488) is the missing detail step **between Fit and 2×**. Keep 3.25×. [Enemy art](design/enemy-art.md), [controls](design/build-one.md) and [speed](https://github.com/Argarot/ascii-defense/issues/441) remain separate. |

## How to continue

Daniil sets creative direction. The lead may decline or park any proposal
with reasons and owns integration, order of work, QA and delivery within
explicit approval. Follow [the workflow](design/workflow.md). For a bare
“continue” in a new chat, briefly verify the state and wait. For a clear
request, proceed within scope. Give concise advice in chat, put necessary
questions at the end, skip popups and PDFs, and reserve the detailed
[retrospective](creative-leadership.md#end-of-day-retrospective) for the daily wrap.
Update this handoff when scope changes. Record the next owner, evidence
and any outstanding branch or release boundary.
