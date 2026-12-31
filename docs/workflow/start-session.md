# Start or resume work

The lead runs this once. Specialists use [their assignment](../../AGENTS.md#start-here).
Inspect untrusted checkouts before running scripts under the
[trust rules](../../CONTRIBUTING.md#2-environment).

1. Use `npm run session` for local and GitHub status. For local data only,
   run `npm run session -- --offline` and skip remote queries below. Read [AGENTS.md](../../AGENTS.md) and [HANDOFF](../HANDOFF.md).
   Check `git status -sb`, `git log -1 --oneline`, the remote base and
   relevant PRs. A Cloud task branch can have the same commit as main.
   Preserve existing edits. Flag missing work before relying on it.
2. Recover outcome, exclusions, destination, open decisions and next action.
   For production leadership, read the full [PRD](../PRD.md), current and
   next [roadmap](../ROADMAP.md) sections and NEXT row. Check the six-row
   review count and early triggers in [§6](../../CONTRIBUTING.md#6-how-a-session-runs).
   For maintenance work use the task table in AGENTS.
   Before research check the [design roster](../PRD.md#design-roster)
   and the latest [decisions](../ROADMAP.md#decisions). A prior playtest,
   old experiment or pending issue may describe a superseded direction.
3. Review relevant calls with `gh issue list --label call --state open`
   and read replies. Check commissioned state with `node tools/plan-state.mjs --check`.
   If GitHub is unavailable, report what remains unverified. Use trusted
   tracked evidence for independent work. No private log is needed. Keep
   dependent work on hold until explicit decisions arrive.
4. For a vague fresh restart, give the verified state, proposed next step,
   risk and test, then wait for Daniil. For a clear task or continuation,
   recheck scope and proceed. [Triage](triage.md) numbered feedback first.
   A scheduled [design review](design-review.md) requires Daniil.
5. For development run `npm run doctor` (add `-- --offline` for local checks) and follow [testing](../development/testing.md) before implementation.
   Reuse a recent verified baseline only for the same commit and toolchain.
   Report pre-existing failures separately. Keep the scheduled review
   separate from requests for a working trial or recorded run.
   Use the [delivery workflow](../design/workflow.md) for substantial work.
