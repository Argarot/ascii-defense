# ASCII Defence · Handoff

**Argarot/ascii-defense · Phase V · D143 · REL.0 · Weapons and enemy equipment**
[Agreement](../AGENTS.md) · [Workflow](design/workflow.md) · [Single roadmap](ROADMAP.md#the-next-session) · [Product](PRD.md) · [Play](https://argarot.github.io/ascii-defense/)

## Next session

**First action.** Verify the public revision, then start a fresh
[Arsenal run](https://argarot.github.io/ascii-defense/). Daniil found
Field intuitive and wants more variety without losing that clarity.
Watch the first choice that shows enemy gear in the two-wave forecast.
Can a player predict what changes, identify another use for the same
part and explain why they would stick or switch? Record the prediction
before offering advice. The six-row [whole-game review](workflow/design-review.md)
remains due with Daniil before choosing a permanent roster.

**Delivery default · [D142](ROADMAP.md#decisions).** A request to implement
a playable game change includes a checked PR, merge, normal Pages deployment,
live verification and a play link in the same task. Follow the
[release procedure](workflow/release.md) without waiting for a second prompt.
Respect any narrower instructions. Permanent adoption remains separate.

**D143 trial.** Compare [Rotating](https://argarot.github.io/ascii-defense/?arsenal=rotating&field=1),
[Full](https://argarot.github.io/ascii-defense/?arsenal=full&field=1) and
[Discovery](https://argarot.github.io/ascii-defense/?arsenal=discovery&field=1)
on island 1. All three start empty at wave one and last up to 15 waves.
The [pool](PRD.md#design-roster) includes 16 weapons, 24 shared parts,
seven enemy types and ten pieces of equipment. Enemy orders never read
the player's purchases. Keep [presentation and controls](PRD.md#interface-art-and-sound),
open construction and old replays. Older sprites can serve new roles.

**Next decision.** Which arsenal gives a different plan room to work
without dictating it? Read the [paired runs](../studies/arsenal/lab/campaign.md),
[repetitive strategy](../studies/arsenal/lab/spam.md),
[equipment tests](../studies/arsenal/lab/counters.md) and
[saving comparison](../studies/arsenal/lab/economy.md) together. Check a
loss as well as a win on the same draws. A particularly strong heavy
weapon can be worth the risk of waiting. The lead owns the comparison.
Daniil decides whether any approach earns a permanent place.

**Decided.** A run can go badly and end in defeat. A player can commit
and never need to pivot. Protect the pleasure of a new purchase visibly
turning back a near breach. A rare drop can earn a change of plan.
A high win rate on a selected hand cannot establish a balance problem.

**Open.** Daniil leans toward dropping permanent specialisations entirely.
Arsenal tests earned changes without fixed upgrade branches. The paid
branches of four families remain playable in The Crossing. Explore
reworks in isolation and require a new role before considering a return.

**Earlier evidence.** In six-wave Field, [repeated Rifle purchases](../studies/field/lab/adversary.md)
won 14/15 with selected parts, 13/15 with the first parts that fit and
0/15 bare. [Fixed sites](../studies/field/lab/placement.md) helped blind
stacking but cost coverage choices. Those numbers apply only to Field.
[The overnight study](lab/overnight.md) used a
historical roster and scripted offers. Retain the traces and interaction
bugs. Do not use those panels as the default for another investigation.
For a new pass use [`$overnight`](../.agents/skills/overnight/SKILL.md).

## Verify before resuming

The recovery baseline is [c30e9fb](https://github.com/Argarot/ascii-defense/commit/c30e9fb1f75751f0b42d54a0bade684634f9ad7c)
from [PR #509](https://github.com/Argarot/ascii-defense/pull/509)
and its [Pages workflow](https://github.com/Argarot/ascii-defense/actions/runs/53200302956).
Compare [Gas and fire](https://argarot.github.io/ascii-defense/#field/fire)
and [Gas and grenades](https://argarot.github.io/ascii-defense/#field/grenade).
Use [Workshop](https://argarot.github.io/ascii-defense/?workshop=1)
and [The Crossing](https://argarot.github.io/ascii-defense/?classic=1)
for the earlier versions.
[PR #504](https://github.com/Argarot/ascii-defense/pull/504) removed the
parked weapons and relics from The Crossing. Keep their exclusion in
all experiences and review each default separately.

Run `npm run session` for the checkout, current main, latest Pages run,
last successful Pages revision, PRs and issues. The deployed build can
advance independently of the comparison baseline. Verify live claims
against the [public build](workflow/release.md). Record [device coverage](workflow/playtest.md)
for phones, tablets and Windows and Mac laptops. Physical performance
remains unverified. Preserve edits. No private postmortem or chat is needed.

| State | Consequence for the next team |
| --- | --- |
| Arsenal · D143 | The game root opens Rotating. [Weapon pool](../studies/arsenal/catalog.mjs), [enemy gear](../studies/arsenal/enemies.mjs), [versioned replay](../studies/arsenal/replay.mjs). Verify the deployed revision independently. |
| Field · D141 | [Six-wave comparison](https://argarot.github.io/ascii-defense/?field=1). Preserve `#field1.` links and the [open islands](../studies/field/islands.mjs) shared with Arsenal. |
| Workshop | Preserve its 20 prepared pairs, individual fitting and six-wave Discovery runs. See the [evidence](lab/workshop.md). |
| The Crossing | Six weapons, eight paid branches, seven enemy roles and three armies. No relics, Forge preview or earned crafting loop. |
| Removed | [#487](https://github.com/Argarot/ascii-defense/issues/487) and D136 retire all three relics. D134 parks Frost and Missile Rack. Archived art is separate. Check the game and the actual study inputs. |
| Research | [D134–143](ROADMAP.md#decisions) cover eligibility, presentation, geography and equipment. Compare new base attacks and earned parts. A familiar role does not authorise reuse of legacy weapons. Keep reintroduction studies separate. |
| Deferred | [#488](https://github.com/Argarot/ascii-defense/issues/488) is the missing detail step **between Fit and 2×**. Keep 3.25×. [Enemy art](design/enemy-art.md), [controls](design/build-one.md) and [speed](https://github.com/Argarot/ascii-defense/issues/441) remain separate. |

## How to continue

Daniil sets creative direction. The lead may decline or park any proposal
with reasons and owns integration, order of work, QA and delivery within
explicit approval. For autonomous experiments explain the problem and
reason for deviating first, then show how the simplest rule works in play.
Separate observations from hypotheses. Keep visual changes for a dedicated
session. If the request is unclear or contradictory, ask before acting.
Follow [the workflow](design/workflow.md). For a bare
“continue” in a new chat, briefly verify the state and wait. For a clear
request, proceed within scope. Give concise advice in chat, put necessary
questions at the end, skip popups and PDFs, and reserve the detailed
[retrospective](creative-leadership.md#end-of-day-retrospective) for the daily wrap.
Update this handoff when scope changes. Record the next owner, evidence
and any outstanding branch or release boundary.
