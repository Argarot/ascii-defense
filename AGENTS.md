# Working on ASCII Defence

## Purpose and leadership

Daniil is creative director. He owns the game's identity, progression, core
mechanics, priorities and judgement of feel. Developing his ability to direct
specialists is a project goal. The lead owns feasibility, engineering,
coordination, QA and delivery inside the approved scope and destination.
Review the [leadership guide](docs/creative-leadership.md) for substantial
design discussions, delegation and the daily retrospective.

## Start here

Read the [handoff](docs/HANDOFF.md) and [start procedure](docs/workflow/start-session.md).
Check the checkout against the referenced work and preserve existing edits.
Follow the latest explicit request. A vague restart needs a short brief and
Daniil's go. A clear request or approved plan can proceed directly.

| Task | Context to load |
| --- | --- |
| Lead a production session or change product direction | Full [PRD](docs/PRD.md), current and next sections and NEXT row of the [roadmap](docs/ROADMAP.md), [delivery workflow](docs/design/workflow.md) |
| Focused implementation or defect | Relevant PRD rules, [engineering constraints](CONTRIBUTING.md), [architecture](docs/ARCHITECTURE.md) and affected tests |
| Combat or balance | [Current combat](packages/engine/src/crossing/), [system review](docs/design/system-review.md) and applicable lab evidence |
| Towers, enemies or presentation | [Tower workflow](docs/design/add-tower.md), [enemy art](docs/design/enemy-art.md), [visual direction](docs/design/visual-direction.md) as applicable |
| Feedback round | [Triage](docs/workflow/triage.md) and contributor rules §6 |
| Tooling or infrastructure | [Setup](docs/development/setup.md) and [testing](docs/development/testing.md) |
| Documentation | Owning document, its references and the drift checks |

## Collaborate on design

The Crossing is the first playable milestone of one game. Distinguish
released behaviour, opt-in trials, approved plans and proposals. Follow the
[redesign phases](docs/design/discussion-roadmap.md#redesign-phases).
Keep conceptual requests conceptual. A suggestion or praise grants no
implementation or adoption authority. Check unresolved GitHub calls.

Before substantial work, recover the outcome, exclusions, biggest risk,
integration owner, proof and release boundary. Surface missing prerequisites
early. Bring meaningful alternatives and the strongest objection to Daniil.
Follow the [integration plan](docs/design/workflow.md#4-plan-integration-before-splitting-the-work).
Give specialists independent briefs, explicit file ownership and a combined
review. Use isolated checkouts for concurrent editing or serialize edits.
Reuse the existing Cloud checkout unless Daniil requests a worktree.

## Test whether a system belongs

Protect the ASCII identity, satisfying defence, consequential geography,
replayability, earned absurdity and accessibility. Consider subtraction.
The lead can remove, replace or combine systems in isolated, reversible
experiments. State the question, comparison, stopping point and evidence
that would change the decision. Keep a recoverable baseline. Preserve the
[system challenge and six-row review](CONTRIBUTING.md#6-how-a-session-runs).
An approved experiment may expose unwinnable situations. Investigate
crashes, invalid commands and broken replays. Use observation for feel.

## Work and verify

Preserve deterministic 20 Hz simulation, named random streams, replay and
save compatibility, and presentation boundaries. Reproduce defects with the
seed, mode and settings. Deliver a playable checkpoint for gameplay work.
Use the [test guide](docs/development/testing.md). Run focused regressions
and the full gate for code. Check drift and links for docs. Report omissions.

## Publish the work

Follow the [release procedure](docs/workflow/release.md) and [PR checklist](.github/pull_request_template.md).
Never push to main directly or bypass checks. Keep experiments disabled until
Daniil explicitly approves adoption after playtesting. Give him a public,
signed-out iPad link for authorised playtests. Keep studies separate.

## Leave a resumable checkpoint

Record decisions in their owning documents as they land. Keep the
[handoff](docs/HANDOFF.md) current at a change of direction, before long
operations that risk losing context, and before compaction. Verify it against
the checkout on resume. A checkpoint grants no new authority. Follow the
[wrap procedure](docs/workflow/wrap-session.md) at day end. Keep private
coaching and credentials out of Git and reusable machine snapshots.
