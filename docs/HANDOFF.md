# ASCII Defence · Handoff

**Argarot/ascii-defense · Phase V · D138 · REL.0 · Forge Workshop**
[Agreement](../AGENTS.md) · [Workflow](design/workflow.md) · [Single roadmap](ROADMAP.md#the-next-session) · [Product](PRD.md) · [Play](https://argarot.github.io/ascii-defense/)

## Next session

**First action.** Check the [Workshop log](lab/workshop.md) and current
branch against the latest GitHub revision. D138 approves the Forge Workshop
as the default playtest. Preserve the secondary Crossing and the
[four earlier trials](https://argarot.github.io/ascii-defense/rosters/).
The six-row [whole-game review](workflow/design-review.md) with Daniil
remains due before choosing a permanent roster.

**Authority.** Develop and test new families, enemies, terrain and Forge
mechanics together. Compare informed play with retrained repetitive play
and try to break the interactions. Use the [design roster](PRD.md#design-roster).
Delivery authority covers one Workshop PR, merge after checks and
signed-out verification at the existing Pages root. Check its actual
status before resuming. Keep studies and evidence in GitHub. No settings
changes. Further releases need their own scope.

**Current question.** Try the [wire rescue](https://argarot.github.io/ascii-defense/#try/switchboard)
and [Lantern convoy](https://argarot.github.io/ascii-defense/#try/lanterns).
Observe whether a player can explain what a wire did and choose a fitting
to change. The fixed list won 47/48 with strong supply and 17/48 with
limited supply in the [matched study](../studies/workshop/lab/stock.md).
Keep the existing results and test the next specific uncertainty.

**Decided.** A run can go badly and end in defeat. A player can commit
and never need to pivot. Protect the pleasure of a new purchase visibly
turning back a near breach. A rare drop can earn a change of plan.
A high win rate on a selected hand cannot establish a balance problem.

**Open.** Daniil leans toward dropping permanent specialisations entirely.
The Workshop tests earned changes without fixed upgrade branches.
The lead can explore real reworks of any family in isolation. Require a
new role before considering a return. The paid branches of the four retained families remain
playable in The Crossing. Daniil decides on their replacement after the comparison.

**Earlier evidence.** [The overnight study](lab/overnight.md) used a
historical roster and scripted offers. Retain the traces and interaction
bugs. Do not use those panels as the default for another investigation.
For a new pass use [`$overnight`](../.agents/skills/overnight/SKILL.md).

## Verify before resuming

[01aa7ef](https://github.com/Argarot/ascii-defense/commit/01aa7ef75870bbd87e704e4547292636f0357c99)
is the recovery baseline after [PR #505](https://github.com/Argarot/ascii-defense/pull/505)
and its [Pages release](https://github.com/Argarot/ascii-defense/actions/runs/53012061540).
[PR #504](https://github.com/Argarot/ascii-defense/pull/504) removed the
parked weapons and relics from The Crossing. Keep their exclusion in
both experiences and review each default separately.

Run `npm run session` for the checkout, current main, latest Pages run,
last successful Pages revision, PRs and issues. The deployed build can
advance independently of the comparison baseline. Verify live claims
against the [public build](workflow/release.md). Record [device coverage](workflow/playtest.md)
for phones, tablets and Windows and Mac laptops. Physical performance
remains unverified. Preserve edits. No private postmortem or chat is needed.

| State | Consequence for the next team |
| --- | --- |
| Workshop | Default playtest with 20 prepared pairs, individual fitting and six-wave Discovery runs. See the [evidence](lab/workshop.md). |
| The Crossing | Six weapons, eight paid branches, seven enemy roles and three armies. No relics, Forge preview or earned crafting loop. |
| Removed | [#487](https://github.com/Argarot/ascii-defense/issues/487) and D136 retire all three relics. D134 parks Frost and Missile Rack. Archived art is separate. Check the game and the actual study inputs. |
| Research | [D134–138](ROADMAP.md#decisions) govern eligibility. Compare unmodified attacks and earned components. Keep reintroduction studies separate. |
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
