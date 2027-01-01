# ASCII Defence · Handoff

**Argarot/ascii-defense · Phase V · D142 · REL.0 · Shared components and islands**
[Agreement](../AGENTS.md) · [Workflow](design/workflow.md) · [Single roadmap](ROADMAP.md#the-next-session) · [Product](PRD.md) · [Play](https://argarot.github.io/ascii-defense/)

## Next session

**First action.** Verify the revision below. In the [D141 playtest](PRD.md#design-roster)
start a fresh game at the root. Daniil liked the variety in #507 but
could not predict weapon roles, enemy weaknesses or component effects.
Before offering advice, see whether a player can pick a defence for
motorcycles, explain what changes against tanks and recognise a second
weapon that could use a discovery. Record what they expected and saw.
The six-row [whole-game review](workflow/design-review.md) remains due
with Daniil before choosing a permanent roster.

**Delivery default · [D142](ROADMAP.md#decisions).** A request to implement
a playable game change includes a checked PR, merge, normal Pages deployment,
live verification and a play link in the same task. Follow the
[release procedure](workflow/release.md) without waiting for a second prompt.
Respect any narrower instructions. Permanent adoption remains separate.

**Scope.** [#509](https://github.com/Argarot/ascii-defense/pull/509)
brings the Field Workshop to the root and includes the
[map comparison](lab/map-variety.md) from #508.
Preserve the [presentation and controls](PRD.md#interface-art-and-sound),
[roster exclusions](PRD.md#design-roster), wave-one start and old replay links.

**Current question.** Does a shared part change a purchase or placement
in a way a player can anticipate? Vary the island with the army, offers
and budget fixed. Challenge a junction opening and a mixed defence.
Require evidence before limiting construction to fixed sites. Compare
both placement rules on the same terrain and keep counterexamples.

**Playtest evidence.** Open
[the Field Workshop](../studies/field/README.md). Twelve fixed sites
[helped blind stacking](../studies/field/lab/placement.md) but cost
coverage choices. [Gas and fire](../studies/field/lab/ignition.md) kept
12 HP against 6 with grenades and 0 without gas. On the same map, seven
identically equipped rifles saved all 15. [Repeated Rifle purchases](../studies/field/lab/adversary.md)
won 14/15 with selected parts, 13/15 with the first parts that fit and
0/15 bare. Try one alternative support purchase on
fresh draws. Avoid a global damage reduction before checking what it
does to Sniper. Human comprehension and real device feel are unverified.

**Decided.** A run can go badly and end in defeat. A player can commit
and never need to pivot. Protect the pleasure of a new purchase visibly
turning back a near breach. A rare drop can earn a change of plan.
A high win rate on a selected hand cannot establish a balance problem.

**Open.** Daniil leans toward dropping permanent specialisations entirely.
The Workshop tests earned changes without fixed upgrade branches.
The lead can explore real reworks of any family in isolation. Require a
new role before considering a return. The paid branches of the four retained families remain
playable in The Crossing. Daniil decides on their replacement after the comparison.

**Earlier evidence.** The Workshop's [matched study](../studies/workshop/lab/stock.md)
found a fixed list won 47/48 with strong supply and 17/48 with limited
supply. Those numbers apply only to that trial.
[The overnight study](lab/overnight.md) used a
historical roster and scripted offers. Retain the traces and interaction
bugs. Do not use those panels as the default for another investigation.
For a new pass use [`$overnight`](../.agents/skills/overnight/SKILL.md).

## Verify before resuming

[c30e9fb](https://github.com/Argarot/ascii-defense/commit/c30e9fb1f75751f0b42d54a0bade684634f9ad7c)
is the gameplay baseline for [PR #509](https://github.com/Argarot/ascii-defense/pull/509)
and its [Pages workflow](https://github.com/Argarot/ascii-defense/actions/runs/53200302956).
Compare [Gas and fire](https://argarot.github.io/ascii-defense/#field/fire)
and [Gas and grenades](https://argarot.github.io/ascii-defense/#field/grenade).
Use `?workshop=1` for the previous Workshop and `?classic=1` for The Crossing.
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
| D141 playtest | Game root. [New weapons and shared parts](../studies/field/catalog.mjs), [enemies](../studies/field/enemies.mjs) and [open islands](../studies/field/islands.mjs). Check the deployed revision independently. |
| Workshop | Default in #507. Use `?workshop=1` after #509. Preserve its 20 prepared pairs, individual fitting and six-wave Discovery runs. See the [evidence](lab/workshop.md). |
| The Crossing | Six weapons, eight paid branches, seven enemy roles and three armies. No relics, Forge preview or earned crafting loop. |
| Removed | [#487](https://github.com/Argarot/ascii-defense/issues/487) and D136 retire all three relics. D134 parks Frost and Missile Rack. Archived art is separate. Check the game and the actual study inputs. |
| Research | [D134–141](ROADMAP.md#decisions) cover eligibility, presentation and geography. Compare new base attacks and earned parts. A familiar role does not authorise reuse of legacy weapons. Keep reintroduction studies separate. |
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
