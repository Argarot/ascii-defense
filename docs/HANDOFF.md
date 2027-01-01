# ASCII Defence · Handoff

**Argarot/ascii-defense · Phase V · D140 · REL.0 · Forge Workshop**
[Agreement](../AGENTS.md) · [Workflow](design/workflow.md) · [Single roadmap](ROADMAP.md#the-next-session) · [Product](PRD.md) · [Play](https://argarot.github.io/ascii-defense/)

## Next session

**First action.** Check the [map comparison](lab/map-variety.md) before
the next Forge trial. Daniil reports functionally repetitive maps.
The Crossing is an intermediate QA reference for the projected art and
controls. Test different map generation rules. Check whether reading
the routes changes where to build against the same enemy and draw.
Challenge both the junction opening and the mixed placement that
survived the first comparison. The six-row
[whole-game review](workflow/design-review.md) remains due with Daniil
before choosing a permanent roster.

**Scope.** The D139 correction merged in #507. D140 reopens geography.
Keep the [presentation](PRD.md#interface-art-and-sound), [roster
exclusions](PRD.md#design-roster), wave-one start and old replay links.
The map comparison is a lab result. Release approval covered #507.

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

[4f82f58](https://github.com/Argarot/ascii-defense/commit/4f82f581820ff7925498219cd3614cf842046f93)
is the reference for [PR #507](https://github.com/Argarot/ascii-defense/pull/507)
and its [Pages workflow](https://github.com/Argarot/ascii-defense/actions/runs/53187338487).
It restores the projected island and opening with the Workshop's original
generator. Use `?classic=1` for visual comparisons.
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
| Research | [D134–140](ROADMAP.md#decisions) cover eligibility, presentation and geography. Compare unmodified attacks and earned components. Keep reintroduction studies separate. |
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
