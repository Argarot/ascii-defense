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
| Design experiments | Choose the smallest informative comparison. Use `npm run test:design` for the removal suite. |
| Playable release | After the gate run `npm run test:devices` for Chromium, then `npm run test:devices:webkit`. Follow [playable QA](../workflow/playtest.md) and [release](../workflow/release.md). |

The local gate runs static and tooling checks, Node tests, Chromium/WebGL
tests, `npm run test:interactions`, production and study builds, then the
legacy balance bands. The bands cover the previous game. The interaction
suite exercises the development build in Chromium. It checks narrow phone
windows, pinch without buying a tower, rotation, focus, pause on page hide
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

[CI](../../.github/workflows/ci.yml) reports one stable `checks` result.
Only PRs confined to [allowlisted Markdown](../../tools/ci-scope.mjs)
run the shorter docs and tooling checks. Unknown scope takes the full path.
Full runs split quality and the build, Node tests, legacy balance and browser
tests across runners. Chromium runs the WebGL and interaction suites.
Both engines exercise the same production artifact, `site-<sha>`. Chromium
covers all nine layouts in one job. WebKit checks the same cases on two
runners. Reproduce either group with `npm run test:devices:webkit -- --group=phone-laptop`
or `npm run test:devices:webkit -- --group=tablet`. Omitting the group runs both.

Changes to dependencies, build configuration, root tools or workflows also
run a clean install, tooling tests, build and `npm run smoke:setup` on
Windows and macOS. Manual dispatch includes both. The final job checks
for missing results, failures and unexpected skips.

[Pages](../../.github/workflows/pages.yml) runs full CI on main, packages
that same tested build and deploys it. A signed-out Chromium run checks
the live `build-info.json`, entry bundle and controls. Inspect the Actions
run's artifacts for `qa-<engine>-<group>-<attempt>` before deployment and
`deployed-qa-<attempt>` afterwards. QA and site artifacts have seven-day
retention. See [repository settings](github.md) for protecting main.

## Dependency updates

Declare build tools directly when project scripts import them. The balance
runner and device registry depend on `esbuild` even if Vite stops installing
it. Keep Vitest and its Playwright adapter on matching releases in a single
PR. [Dependabot](../../.github/dependabot.yml) groups this pair before the
general weekly updates, including during a major upgrade. Verify a fresh
install, tooling tests, the gate and both engines before adopting an upgrade.
