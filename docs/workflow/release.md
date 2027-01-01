# Release and recovery

Stop at the agreed destination. A review grants no publication authority.
One approval covers the agreed delivery stages. [D138](../ROADMAP.md#decisions)
covered the [Workshop](../lab/workshop.md) delivery in [#506](https://github.com/Argarot/ascii-defense/pull/506).
Check the current delivery scope for subsequent corrections. Preserve the
Crossing presentation under D139. Adopting a trial permanently requires
Daniil's explicit approval after playtesting.

1. **Prepare.** Check repository, remote, base and branch before committing.
   Use a focused branch. Never commit or push directly to main. Inspect
   the diff and stage only owned paths. Exclude
   secrets, local notes and unrelated edits. Identify the recovery revision.
2. **Verify.** Run the [applicable checks](../development/testing.md)
   serially. Use `npm run check:docs` for documentation. For code run the
   focused regression and `npm run gate`. For playable releases add the
   [device checks](playtest.md). For approved cuts,
   compare the [decision record](../ROADMAP.md#decisions) with both test
   expectations and actual controls. Check rejected old inputs, retained
   actions, fresh start and retry. Have an independent reviewer challenge
   substantial integrated changes. Recheck corrections on the final revision.
3. **Publish for review.** Push the branch and verify the remote tip. Open
   a PR using the [checklist](../../.github/pull_request_template.md). Keep
   incomplete work clearly marked on a branch or draft PR.
4. **Merge.** Verify `gh pr checks NUMBER --watch` succeeds, no required
   checks are missing, pending or failing, and `gh pr view NUMBER --json headRefOid`
   matches the tested commit. Use equivalent verified GitHub results when
   needed. Squash-merge approved work using `--match-head-commit` with that
   SHA. Never bypass protection. Fetch and verify merged files on origin/main.
   Close only issues the merged work answers.
5. **Verify live changes.** Check Pages for the merged SHA and the deployed
   bundle. Exercise changed behaviour on the exact public URL in a fresh
   signed-out browser with a cache-busting query. For removals,
   repeat the absence and surviving-action checks there before marking
   the decision delivered. Check the device matrix for playable changes. Give a direct link requiring no account or download
   for authorised playtests. Distinguish hardware from emulation. For a
   docs-only merge report the verified documentation destination.

On access failure preserve a patch or bundle of the owned work with its
base SHA and report what remains local. For a failed release identify the
affected revision, preserve evidence and recover through a reviewed revert
within authority. Never force-reset a contributor's branch to synchronize it.
