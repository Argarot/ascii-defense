# ASCII Defence · Handoff

**Argarot/ascii-defense · Phase V · D133 · REL.0 · discovery study and playable fixes**
[Agreement](../AGENTS.md) · [Workflow](design/workflow.md) · [Single roadmap](ROADMAP.md#the-next-session) · [Product](PRD.md) · [Play](https://argarot.github.io/ascii-defense/)

## Next session

**First action.** Review the [overnight comparison](lab/overnight.md)
with Daniil. Decide whether to try finished offers against a parts layout
in a small observed test for [#493](https://github.com/Argarot/ascii-defense/issues/493).
The independent brief, same-opening examples and repetitive strategy
challenge have been done. Do not repeat the panel to settle a question
about player attention. No discovery system, roster cut, price or balance
change has been adopted.

**Delivery.** The overnight work branches from `158194b` on
`game/overnight-discovery-and-controls`. The lead owns verification and
publication for review. Check the PR before assuming any release. The
playable changes cover explicit placement confirmation, combat cues,
terrain, menu sprites and worker clock validation. For another unattended
pass use [`$overnight`](../.agents/skills/overnight/SKILL.md).

**What to preserve.** A near breach followed by a purchase that visibly
pushes enemies back. A surprising discovery can make a basic weapon
extraordinary. Many copies of one earned invention can be the payoff.
The same evolution winning every battle is the risk. Use a familiar
player as the reference, without assuming a completed progression tree.

**Starting direction.** Earn discoveries in battle. Enemy composition
can bias the offer. A family remembers an invention for the run, and the
player chooses which copies to equip. Acquisition, crafting, the place
of paid branches and investment in an existing effect are open. Protect
base weapon identities. Small illustrations are fine. A narrow pool
cannot demonstrate the intended playable variety. See [the PRD](PRD.md#relics-discovery-and-intervention).

## Verify before resuming

The gameplay comparison baseline is [9d3401b](https://github.com/Argarot/ascii-defense/commit/9d3401bed701ba06ebe4cd49c9d0453d90fd301b)
on `main`. [Pages](https://github.com/Argarot/ascii-defense/actions/runs/52736722367)
and emulated Chromium and WebKit touch checks passed for that revision.
The former game stays on `pre-redesign`.

Run `npm run session` for the checkout, current main, latest Pages run,
last successful Pages revision, PRs and issues. The deployed build can
advance independently of the comparison baseline. Verify live claims
against the [public build](workflow/release.md). Record [device coverage](workflow/playtest.md)
for phones, tablets and Windows and Mac laptops. Physical performance
remains unverified. Preserve edits. No private postmortem or chat is needed.

| State | Consequence for the next team |
| --- | --- |
| Live | Cell-generated islands, eight weapons, twelve branches, seven enemy roles, three armies. The Forge previews existing links. No earned crafting loop. |
| Parked but live | [#487](https://github.com/Argarot/ascii-defense/issues/487) tracks removing the three starting gifts at integration. Preserve the art. Leave free links out of new designs. |
| Challenged | [#489](https://github.com/Argarot/ascii-defense/issues/489) keeps Frost and Relay slow under review. No new dependencies. Pump, foundations and branches remain provisional. The [junction shortcut](lab/removal.md) is a later benchmark. Discovery can proceed independently. |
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
