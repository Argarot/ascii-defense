# Working on ASCII Defense

These instructions apply across the repository. Keep durable project rules here
or in the linked guides. Keep the current stopping point in
[docs/HANDOFF.md](docs/HANDOFF.md).

## Start here

1. Check `git status -sb`, `git log -1 --oneline` and the handoff. Compare its
   reference with the actual checkout and relevant PRs. Preserve existing edits.
   Flag missing work before relying on it.
2. Identify the requested outcome. For a design discussion, keep alternatives
   conceptual. For a bug report, establish the expected behaviour and reproduce
   the failure. A request can contain both.
3. Before development, follow [CONTRIBUTING.md](CONTRIBUTING.md) and the
   [session procedure](.claude/skills/start-session/SKILL.md). Read the full
   contributor guide, the last two sections of the private `POSTMORTEM.md` if
   present, the current and next session sections and NEXT row of the
   [roadmap](docs/ROADMAP.md), and the full [PRD](docs/PRD.md).
   A clean clone lacks the private log. Say so and use the tracked evidence.
4. For a fresh planning session, brief Daniil on the verified state, proposed
   scope and decisions he needs to make, then wait for his go. A continuation
   of an approved plan needs no second go.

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

## Work and verify

- Keep each change reviewable on its own branch. When people or agents work
  concurrently, give each a separate checkout or worktree and agree on file
  ownership. Use the issue or PR for progress. One integrator updates shared
  planning documents.
- Preserve deterministic 20 Hz simulation, named RNG streams and the separation
  of simulation from presentation. Check save and replay compatibility when
  changing state. Record the seed, mode and relevant settings for gameplay bugs.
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

Follow the [wrap procedure](.claude/skills/wrap-session/SKILL.md) for a full
session. When the stopping point changes, replace the handoff with a short
snapshot. Include the verified base or PR, what changed, checks and gaps, any
unresolved decision and one concrete next action. Link to the records above.
Keep transcripts, credentials and private notes out of Git.

Distinguish local, pushed, merged and deployed work. Verify the remote branch
after pushing. If blocked, provide a backup patch or bundle with its base
commit and resume publication once access returns. The agent owns the push.
