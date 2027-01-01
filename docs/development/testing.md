# Verification

Run from the repository root after [setup](setup.md). Check the command's
exit status. On one machine run heavy tests, simulations and builds serially.
Rerun a timeout in isolation before changing any limit.

| Change | Local evidence |
| --- | --- |
| Documentation | `npm run check:docs` checks drift, local links, referenced scripts, skill headers and the handoff baseline. Verify external destinations separately. Use `node tools/plan-state.mjs --check` for live issue state. |
| Tooling | `npm run test:tools` for offline script tests. `npm run check` includes these, type checking, lint, assets, generated content and docs. |
| Code | Run `npm run gate` on the clean baseline and final change. Run a focused regression such as `npx vitest run --project node packages/harness/src/lab/lab.test.ts`. |
| Towers or combat | Add `npm run test:towers` and [registry and interaction checks](../design/add-tower.md). |
| Arsenal | `npm run test:arsenal` covers the three shops, combat, equipment and replays. Run `npm run test:arsenal:browser` against the built site or add `-- --dev` for development. Run the [paired studies](../../studies/arsenal/README.md) manually outside CI. |
| Field Workshop | `npm run test:field` checks maps, combat, supply, shared parts and replays. After building, `npm run test:field:browser` exercises the production controls on Chromium and WebKit. Keep [comparison studies](../../studies/field/README.md) outside CI. |
| Design experiments | Check [eligibility](../PRD.md#design-roster) before a comparison. Use `npm run test:design` for the removal suite and [overnight investigations](../workflow/overnight.md) for discovery and adversarial panels. |
| Playable release | After the gate run `npm run test:devices` for Chromium, then `npm run test:devices:webkit`. Follow [playable QA](../workflow/playtest.md) and [release](../workflow/release.md). |

The local gate runs static and tooling checks, Node tests, Chromium/WebGL
tests, `npm run test:interactions`, production and study builds, then the
legacy balance bands. The bands cover the previous game. The interaction
suite exercises the development build in Chromium. It checks narrow phone
windows, explicit placement confirmation, boundary taps, stale selection,
pinch without buying a tower, rotation, focus, pause on page hide
and worker recovery. Treat frame timings as diagnostics. Run the device
checks separately against the built site.

For an intentional schema change regenerate with `node tools/build-content-types.mjs`
and review the diff, including obsolete files. Regenerate the catalogue with
`node tools/codex.mjs` when its source changes.

## Device coverage and artifacts

For a manual session follow [preview a candidate](../workflow/playtest.md#preview-a-candidate).
The automated device runner starts and closes its own production preview. To target a public
build, pass the exact signed-out URL, for example
`npm run test:devices -- "https://argarot.github.io/ascii-defense/?seed=1"`.
Use public, credential-free URLs only. Each engine exercises a laptop with
mouse and keyboard and emulates touch on phones and tablets in both orientations.
Record actual hardware results separately, including Windows and Mac laptops,
phones and tablets. Emulation cannot establish physical frame pacing.

Find screenshots in `out/qa/<engine>-<profile>-<width>x<height>.png`.
On an interaction failure, look in `out/qa/<engine>-<profile>/` for
`failure.json`, `failure.png` and `trace.zip`. Check the report's step,
viewport and diagnostics before replaying the trace. Only share redacted
evidence. [Troubleshooting](troubleshooting.md) covers common failures.

## GitHub Actions

[CI](../../.github/workflows/ci.yml) runs one required `checks` job per PR.
A new revision cancels the previous run for that PR. The Ubuntu runner
installs locked dependencies once. Changes confined to
[allowlisted Markdown](../../tools/ci-scope.mjs) run documentation and
tooling tests. All other PRs, including unknown scope, run `npm run check`,
`npm run test:node` and `npm run test:browser` with the runner's Chrome.

[Pages](../../.github/workflows/pages.yml) builds main once and stamps
`site-<sha>` with its revision and entry point. Documentation and CI-only
paths listed in that workflow skip publication. Use manual dispatch on
main to republish. The last successful site remains available if a build
or pre-deployment check fails.

Before publishing, managed Chromium runs the browser and interaction
suites and all nine production layouts. Managed WebKit covers the same
layouts in two groups. Reproduce either group with
`npm run test:devices:webkit -- --group=phone-laptop` or
`npm run test:devices:webkit -- --group=tablet`. Both engines use the
same artifact that Pages packages. Only the deployment job can publish.
After deployment, signed-out Chrome checks the public revision, bundle
and controls on laptop and phone layouts. QA artifacts are uploaded on
failure. Site and QA artifacts are retained for one day.

[Desktop compatibility and balance](../../.github/workflows/maintenance.yml)
runs only from **Actions → Desktop compatibility and balance → Run workflow**.
Choose `desktop` for install, tooling, build and preview checks on Windows
and macOS, `balance` for the legacy simulation, or `all` for both.
These jobs do not gate merges or publication. See
[repository settings](github.md) for protecting main.

## Dependency updates

Declare build tools directly when project scripts import them. The balance
runner and device registry depend on `esbuild` even if Vite stops installing
it. Keep Vitest and its Playwright adapter on matching releases in a single
PR. [Dependabot](../../.github/dependabot.yml) groups this pair before the
general weekly updates, including during a major upgrade. Verify a fresh
install, tooling tests, the gate and both engines before adopting an upgrade.
