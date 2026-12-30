# Development setup

## Local development

From the repository root use the Node version in [`.nvmrc`](../../.nvmrc)
with npm 10 and Git. For example, with nvm run `nvm install` then `nvm use`.
The game needs no backend, account or application secrets.

```sh
npm run setup
npm run setup:browser
npm run doctor
npm run dev
```

- **Setup** runs `npm ci` from the lockfile. Repeat after lockfile changes.
- **Browser setup** installs Playwright Chromium and WebKit for testing.
  Repeat after Playwright upgrades. On Linux use
  `npm run setup:browser -- --with-deps` if system libraries are missing
  and you have package installation rights.
- **Doctor** checks Git, Node against `.nvmrc`, npm, locked packages,
  Vite's development and production paths, real Chromium launch with WebGL2,
  WebKit launch with a 2D canvas and GitHub CLI read access. Version mismatches, browser
  issues and unavailable GitHub access normally produce warnings. Run
  `npm run doctor -- --strict` to require the matching toolchain, both
  managed browsers and GitHub access. For a local check without GitHub
  use `npm run doctor -- --offline`.
- **Dev** prints the address, normally `http://localhost:5173/`. Restart
  after adding globbed assets. For a production preview run `npm run build`
  then `npm run preview` and open the printed `/ascii-defense/` path.

Run `npm run session` for a read-only comparison of the checkout, gameplay
baseline, roadmap, GitHub main, Pages runs, open PRs and decisions. Use
`npm run session -- --offline` to omit GitHub queries. Authenticate `gh`
for live repository information. [Owner settings](github.md) are a separate
administrative task. See [verification](testing.md) before delivery.

## Cloud

In the Linux x86-64 project environment run this once or after a toolchain
or lockfile change.

```sh
cd /workspace/ascii-defense && sh tools/cloud.sh setup
```

Setup installs the pinned Node release and npm 10.9.4 under
`/workspace/.ascii-tools`, installs locked dependencies and attempts each
official Playwright download. If managed Chromium is absent, the wrapper
can use system Chromium. Setup finishes with an offline readiness check
that requires working Chromium with WebGL2 and reports WebKit availability.
Use the wrapper for subsequent commands, including after a snapshot restore.

```sh
sh tools/cloud.sh npm run doctor
sh tools/cloud.sh npm run session
sh tools/cloud.sh npm run gate
```

Allow only the necessary package and browser downloads. Keep credentials
in the provider and private notes out of snapshots. A fallback browser
leaves [coverage limits](troubleshooting.md#browser-and-environment-checks)
to report.
