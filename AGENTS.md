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

Apply the defect, call and scope rules in CONTRIBUTING §6. Fix contradictions
with written rules. Bring questions of taste to Daniil. Keep exploratory ideas
out of the committed plan. Only apply a decision default when the specific
question, default and deadline were communicated under §6. A playtest remark
or brainstorm alone never meets that test.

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

## Leave a resumable checkpoint

Follow the [wrap procedure](.claude/skills/wrap-session/SKILL.md) for a full
session. When the stopping point changes, replace the handoff with a short
snapshot. Include the verified base or PR, what changed, checks and gaps, any
unresolved decision and one concrete next action. Link to the records above.
Keep transcripts, credentials and private notes out of Git.

Distinguish local, pushed, merged and deployed work. Verify the remote reference
after an authorized push. For local-only work, provide a patch or bundle with
its base commit. A new workspace can only recover what it can access.
