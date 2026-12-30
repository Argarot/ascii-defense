# Start or resume work

1. Read [AGENTS.md](../../AGENTS.md) and [HANDOFF](../HANDOFF.md).
   Check `git status -sb`, `git log -1 --oneline`, the remote base and
   relevant PRs. A Cloud task branch can have the same commit as main.
   Preserve existing edits. Flag missing work before relying on it.
2. Recover outcome, exclusions, destination, open decisions and next action.
   For production leadership, read the full [PRD](../PRD.md), current and
   next [roadmap](../ROADMAP.md) sections and NEXT row. Check the six-row
   review count and early triggers in [§6](../../CONTRIBUTING.md#6-how-a-session-runs).
   For specialist and maintenance work use the task table in AGENTS.
3. Review relevant calls with `gh issue list --label call --state open`
   and read replies. Check commissioned state with `node tools/plan-state.mjs --check`.
   An unavailable private log is normal. Use tracked records. Keep dependent
   work on hold until explicit decisions arrive.
4. For a vague fresh restart, give the verified state, proposed next step,
   risk and test, then wait for Daniil. For a clear task or continuation,
   recheck scope and proceed. [Triage](triage.md) numbered feedback first.
   A scheduled [design review](design-review.md) requires Daniil.
5. Follow [testing](../development/testing.md) before implementation.
   Reuse a recent verified baseline only for the same commit and toolchain.
   Report pre-existing failures separately. Keep reviews conceptual.
   Use the [delivery workflow](../design/workflow.md) for substantial work.
