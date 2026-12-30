# Development setup

Use a clean checkout of Argarot/ascii-defense. From the repository root,
select the Node release in `.nvmrc` (for example, `nvm install` followed
by `nvm use`). CI and Pages read the same file. The engine range in
package.json allows compatible alternatives. Use npm 10 with
that Node release and the committed lockfile.

```sh
npm ci
npx playwright install chromium
npm run dev
```

On Linux machines missing system libraries, use Playwright's
`install --with-deps chromium` with system package permissions.
For additional tablet coverage install WebKit with its system dependencies.
This app needs no backend or application secrets. GitHub CLI access is
needed for issue, PR and roadmap state operations.

Vite prints the dev server address (usually port 5173, path `/`).
Restart for new globbed assets. For production run `npm run build`
then `npm run preview` (normally port 4173, path `/ascii-defense/`).
See [testing](testing.md) for automated checks.

## Cloud

Keep one environment for the project. The setup machine needs npm registry
access. Playwright uses cdn.playwright.dev, storage.googleapis.com and
playwright.download.prss.microsoft.com. Use narrowly scoped download
permissions. Keep Git credentials in the provider and private notes outside
snapshots. Refresh dependencies after lockfile changes, reinstall browsers
after Playwright updates and refresh the toolchain when .nvmrc changes.

When downloads are blocked, set `CHROMIUM_EXECUTABLE_PATH` to the absolute
path of a trusted local Chromium for this shell. Leave it unset to use
Playwright's matching browser. Report browser version differences.
WebKit requires its own install. Never substitute Chromium for WebKit.
Use a fresh browser cache if an older setup linked a system binary into
Playwright's versioned cache. Run a smoke check in a newly restored task.
