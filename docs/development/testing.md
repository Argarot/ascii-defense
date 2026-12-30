# Verification

Work at the repository root after [setup](setup.md). Use the exit status
of the command itself. Capture output without hiding failures behind pipes.

| Change | Evidence |
| --- | --- |
| Documentation | `npm run check:docs` and verify changed links. For issue state use `node tools/plan-state.mjs --check` with GitHub access. |
| Focused development | `npm run check` for types, lint, asset and generated content checks, catalogue and docs. Run the relevant regression, e.g. `npx vitest run --project node packages/harness/src/lab/lab.test.ts`. |
| Code integration | Run `npm run gate` on the clean baseline and final change. Every PR and Pages release runs this command in CI. |
| Towers or combat | Also run `npm run test:towers`, check registry coverage and exercise tablet controls. |
| Design experiments | Choose the smallest test that can resolve the question. Use `npm run test:design` for the removal suite. |
| Playable release | After the gate, run `npm run test:tablet`, then `WEBKIT=1 npm run test:tablet` in a POSIX shell with WebKit installed. See [release](../workflow/release.md). |

The gate runs static checks, Node tests, Chromium/WebGL tests, the production
and study builds, and the legacy balance bands. It runs the two test projects
serially to keep browser rendering from competing with simulation tests.
Run standalone browser, build and simulation jobs separately. Diagnose a
timeout with a focused rerun before considering any change to a limit.

The content checks compare generated types without writing them. After an
intentional schema change run `node tools/build-content-types.mjs`, remove
obsolete generated types after review, and commit the diff. Regenerate a
changed catalogue with `node tools/codex.mjs`. The doc drift check already
checks the catalogue. GitHub metadata warnings require local CLI access.

The tablet runner starts and closes its own production preview. Pass an
exact deployed URL with `npm run test:tablet -- "<url>"` to check the
public route instead. Record engine, orientation, seed and remaining
device uncertainty. Legacy balance results cannot establish current game feel.
