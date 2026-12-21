# Working on ASCII Defense

These instructions apply across the repository. Keep durable project rules here
or in the linked guides. Keep the current stopping point in
[docs/HANDOFF.md](docs/HANDOFF.md).

## Start here

1. Check `git status -sb`, `git log -1 --oneline` and the handoff. Compare its
   reference with the actual checkout and relevant PRs. Preserve existing edits.
   Flag missing work before relying on it. Check the current scope in the
   handoff before acting on the roadmap or using any standing authority.
2. Identify the requested outcome. For a design discussion, keep alternatives
   conceptual. For a bug report, establish the expected behaviour and reproduce
   the failure. A request can contain both.
3. Before development, follow [CONTRIBUTING.md](CONTRIBUTING.md) and the
   [session procedure](.claude/skills/start-session/SKILL.md). Read the full
   contributor guide, the last two sections of the private `POSTMORTEM.md` if
   present, the current and next session sections and NEXT row of the
   [roadmap](docs/ROADMAP.md), and the full [PRD](docs/PRD.md).
   A clean clone lacks the private log. Say so and use the tracked evidence.
4. For a vague restart in a fresh chat ("go" or "continue"), give a short
   brief on the verified state, proposed next step and unresolved decisions.
   Wait for Daniil's go. For a clear request or an identifiable approved
   plan, verify the checkout and proceed without asking again.

## Where decisions live

| Question | Authoritative record |
| --- | --- |
| What should the game do? | [PRD](docs/PRD.md). Distinguish current rules, opt-in prototypes and future work. |
| What did we decide and why? What comes next? | [Roadmap](docs/ROADMAP.md), its numbered decisions and NEXT row |
| What is still open? | [GitHub Issues](https://github.com/Argarot/ascii-defense/issues), using the labels in CONTRIBUTING §6 |
| What alternatives or measurements informed the choice? | [Design notes](docs/design/) and [lab results](docs/lab/) |
| How is it built? | [Architecture](docs/ARCHITECTURE.md) and [generated catalogue](docs/CATALOGUE.md) |
| What actually shipped? | The merged tree, release or deployed build. Verify the relevant version. |

## Who decides

- Daniil explicitly approves changes to the game's identity, core mechanics
  and progression. A recommendation, silence, a new session or a generic
  "go" cannot settle an open design decision. Continue independent work.
- Agents decide implementation details and fix defects within approved
  scope. Reproduce the problem and cite the expected behaviour. When the
  choice would change what players can do or what the game rewards in a
  substantial way, explain the trade-off and ask first.
- Keep proposed ideas separate from accepted decisions. Record the latter
  in the roadmap and update the PRD when the rules change. Follow
  CONTRIBUTING §6 for triage and decision records.

## Collaborate on design

- Challenge weak proposals, including your own. Cite the relevant design
  pillar, playtest or measurement, explain the cost and suggest an alternative.
  Treat disagreement as a reason to recheck the evidence. Never change your
  assessment just to agree with Daniil. Explain what changed your mind.
- Settle the strategic pillars first. When two goals conflict, illustrate
  the trade-off with a concrete player decision. Keep detailed tuning and
  presentation choices for later unless they affect the strategic choice.
- Ask one question at a time in ordinary chat, at the end of the reply.
  Give a recommendation and its main cost first. Do not use a question
  popup. Daniil can answer when ready. Leave unanswered decisions open.
  Revisit settled decisions only when new evidence or constraints matter.
- The lead agent is Daniil's point of contact. Delegate independent
  subtasks to specialists when useful. Give each a clear question, scope
  and expected result. Specialists report to the lead, who checks the
  evidence, explains material disagreements and owns the recommendation.
  Delegation stays within approved scope. Design review grants no authority
  to change the game.
- During development, agents may initiate small, reversible experiments
  within the current milestone. State the hypothesis, isolate the change
  behind an off-by-default switch and describe how to test and remove it.
  Keep existing saves and the default game intact. Report the result before
  proposing adoption. A request for concept work alone stays conceptual.

## Work and verify

- Keep each change reviewable on its own branch. When people or agents work
  concurrently, give each a separate checkout or worktree and agree on file
  ownership. Use the issue or PR for progress. One integrator updates shared
  planning documents.
- Preserve deterministic 20 Hz simulation, named RNG streams and the separation
  of simulation from presentation. Check save and replay compatibility when
  changing state. Record the seed, mode and relevant settings for gameplay bugs.
- Choose when to test by asking what it would cost to be wrong. For a large
  change with an uncertain premise, test that premise with the smallest
  useful prototype, calculation or playtest before committing to a full
  implementation or simulation. For a cheap, reversible change, implement
  it and try it in play. Explain the choice when it affects scope or timing.
- Own QA. Match the evidence to the claim. A regression test can catch a
  recurring bug, a browser playthrough can reveal confusing feedback, and
  matched map seeds can show whether balance moved. State what you observed,
  what is still uncertain and where Daniil's judgement about feel matters.
- Use Node 22+ and `npm ci` for a fresh development checkout. Run the focused
  regression test and `npm run gate` for code changes. For documentation, run
  `node tools/doc-drift.mjs` and check changed links. Report skipped checks.

## Publish the work

Agents handle GitHub end to end. Push a focused branch and open a PR. Check
that the PR head matches the tested commit and all required checks have passed.
Squash-merge approved work without another prompt. Never push directly to
`main`, bypass failing checks or assume missing checks passed. Verify the
merged files on `origin/main` and the Pages deployment before reporting live
changes. If access fails, preserve the work and identify the permission needed.

An opt-in experiment can ship disabled. Making it the default requires
Daniil's explicit sign-off after playtesting. Approval of a prototype or
praise for one part of it does not authorize that switch.

## Leave a resumable checkpoint

Commit and push the working branch at meaningful milestones and before a
long pause, even if the work is unfinished. Mark incomplete work clearly
on the branch or draft PR. Keep it off `main`. At a pause, leave enough
information to resume from the remote branch without the current chat.
Give Daniil a short summary of the result, verification and next decision.

Follow the [wrap procedure](.claude/skills/wrap-session/SKILL.md) for a full
session. When the stopping point changes, replace the handoff with a short
snapshot. Include the verified base or PR, what changed, checks and gaps, any
unresolved decision and one concrete next action. Link to the records above.
Keep transcripts, credentials and private notes out of Git.

Distinguish local, pushed, merged and deployed work. Verify the remote branch
after pushing. If blocked, provide a backup patch or bundle with its base
commit and resume publication once access returns. The agent owns the push.
