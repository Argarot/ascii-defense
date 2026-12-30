# Development setup

## Local development

Install Git and open a terminal at the repository root. Use the Node version
in [`.nvmrc`](../../.nvmrc) with npm 10. The game needs no backend, account
or application secrets.

### Windows PowerShell

With [nvm-windows](https://github.com/coreybutler/nvm-windows), pass the
version explicitly. Switching Node updates a shared symlink and may need
an elevated terminal. Run project commands as your normal user.

```powershell
$version = (Get-Content -Raw .nvmrc).Trim()
nvm install $version
nvm use $version
node --version
npm.cmd --version
npm.cmd run setup
npm.cmd run setup:browser
npm.cmd run doctor
npm.cmd run dev
```

Use `npm.cmd` in place of `npm` throughout this guide if PowerShell blocks
the npm script. No execution policy change is needed.

### macOS and Linux

With [nvm](https://github.com/nvm-sh/nvm) loaded in your shell, these
commands read `.nvmrc` directly. Run `nvm use` again in a new terminal.

```sh
nvm install
nvm use
node --version
npm --version
npm run setup
npm run setup:browser
npm run doctor
npm run dev
```

### What the commands check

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

### Check a production build

After setup, stop the dev server with Ctrl+C. Use these commands to check
the toolchain and preview without installing browsers.

```sh
npm run test:tools
npm run build
npm run smoke:setup
```

The smoke test requires the pinned Node release and npm 10. It starts a
temporary local Vite preview, checks the HTML, game module and glyph atlas
under `/ascii-defense/` against the built files, then closes the server.
This catches a missing asset even when the server returns HTML with HTTP
200. Run the [device checks](../workflow/playtest.md) for browser behaviour.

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
can use system Chromium. Use the wrapper for subsequent commands, including
after a snapshot restore. The offline setup check requires Chromium with
WebGL2. On Debian 13 it also requires the WebKit canvas check after a
successful WebKit download. A blocked browser download is reported separately.
Use the strict doctor to require both managed engines and GitHub access.

```sh
sh tools/cloud.sh npm run doctor -- --strict
sh tools/cloud.sh npm run session
sh tools/cloud.sh npm run gate
```

### WebKit on Debian 13 Cloud

On x86-64 Debian 13, setup can supply missing WebKit libraries without
administrator access. Allow HTTPS to `deb.debian.org` along with npm and
the Playwright download hosts. The image needs `curl`, `dpkg-deb`, GNU
`tar`, `ldconfig`, `ldd` and Python 3. If Fontconfig resolves
`ui-monospace` to OpenAI Sans, the wrapper selects Liberation Mono for
that family unless you already set `FONTCONFIG_FILE`.

The [Cloud helper](../../tools/cloud-webkit.mjs) checks the
[pinned hashes](../../tools/cloud-webkit.json) of each Debian package and
shared library. Only setup downloads files. They stay inside the managed
WebKit bundle. No system packages, fonts or linker settings change.
Playwright may warn about missing host libraries before the repair runs.
Check the final doctor result.

For an isolated install, use a fresh checkout and set `ASCII_CLOUD_TOOLS`
to a new absolute directory outside the checkout for both commands.

```sh
export ASCII_CLOUD_TOOLS="$(mktemp -d)"
sh tools/cloud.sh setup
sh tools/cloud.sh npm run doctor -- --strict
```

Allow only the necessary package and browser downloads. Keep credentials
in the provider and private notes out of snapshots. A fallback browser
leaves [coverage limits](troubleshooting.md#browser-and-environment-checks)
to report.
