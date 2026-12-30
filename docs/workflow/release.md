# Release and recovery

1. Confirm the authorised scope and destination. Keep proposed changes off
   the live path. Making a trial the default needs explicit approval after
   playtesting. Use a focused branch. Check the branch before committing.
2. Inspect the diff and stage only owned paths. Run the [applicable checks](../development/testing.md)
   serially. Have an independent reviewer challenge integrated changes.
   Push the branch and open a PR using the [checklist](../../.github/pull_request_template.md).
3. Check `gh pr checks NUMBER --watch` succeeds, no checks are missing or
   pending, and `gh pr view NUMBER --json headRefOid` matches the tested
   commit. Squash-merge approved work using `--match-head-commit` with that
   SHA. Never bypass protection. Close only issues the merged work answers.
4. Fetch and check the merged files on origin/main. Verify the Pages run
   for the merged SHA, including the signed-out tablet playtest. Check the
   deployed bundle and changed behaviour on the exact public URL. Use a
   cache-busting query for verification. For authorised playtests supply
   the direct public iPad Safari link, with no account or download required.
   Check touch controls in both orientations. Label emulation and actual
   hardware separately. Measure displayed frames for motion claims.
5. Keep unfinished work on a branch. Verify the remote tip. On access
   failure preserve a patch or bundle with the base SHA and report what
   remains local. Preserve private notes and unrelated edits. For recovery
   revert the affected change through a reviewed PR. Never force-reset a
   contributor's branch to synchronize it.
