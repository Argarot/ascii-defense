# Repository owner handoff

This procedure applies only to [Argarot/ascii-defense](https://github.com/Argarot/ascii-defense).
It changes merge policy for the whole repository. Use a trusted copy of
the script and the owner's authenticated GitHub CLI on a trusted machine.
Use the project [Node version](setup.md). No npm install is needed for
this command. Keep credentials in the CLI credential store. Never paste
a token into a command, issue or chat.

## Review and apply

From the repository root on Windows, macOS or Linux, check the plan first.

```sh
node tools/github-settings.mjs
```

This checks admin access, main, the active CI workflow, a successful PR
run in the last seven days on the same CI definition as main with the GitHub Actions `checks` job (app 15368), existing protections
and merge settings. Confirm that the current PR still runs that job.
Resolve conflicting policies with the repository owner. Never bypass a
restriction or weaken an existing rule to make the script succeed.

When authorised to apply this plan, the owner runs one command.

```sh
node tools/github-settings.mjs --apply
```

It creates the missing ruleset, verifies it, changes only differing merge
options and reads back the result. It never replaces or removes a ruleset.
The writes are separate. If either fails, stop and rerun the read-only
command to see what landed. A new rule may take time to appear. A clean
result shows verified protection and an empty repository change object.
A 403 can reflect app permissions or policy even when the user has admin
access. Check the signed-in account and GitHub policy before proceeding.

## Equivalent owner controls

Use these controls only for an authorised change where policy permits it.
If an existing rule or branch protection covers main, inspect it with the
owner before adding anything. Preserve unrelated settings and protections.

1. In [Settings → Rules → Rulesets](https://github.com/Argarot/ascii-defense/settings/rules)
   select **New ruleset → New branch ruleset**. Name it **Protect main**,
   set enforcement to **Active**, and leave the bypass list empty.
2. Under target branches choose **Add target → Include by pattern** and
   enter `main`. Verify the sole target is `refs/heads/main`, with no exclusions.
3. Select **Restrict deletions**, **Block force pushes** and **Require linear
   history**. Require a pull request before merging. Set required approvals
   to zero, require conversation resolution and allow only squash merging.
   Leave code-owner and last-push approvals off. No automatic merge is requested.
4. Select **Require status checks to pass**. Add the exact `checks` job from
   **GitHub Actions**. Set the expected source to GitHub Actions and require
   branches to be up to date before merging. If the check is absent, verify
   a recent successful CI pull request run before selecting it. Save the rule.
5. In [Settings → General](https://github.com/Argarot/ascii-defense/settings)
   under **Pull Requests**, enable squash merging, disable merge commits and
   rebase merging, and enable **Automatically delete head branches**.
6. Run the read-only command again. Inspect the next normal PR for the
   required check and resolved conversations before merging. Do not test
   with a direct push, forced update or deletion of main.
