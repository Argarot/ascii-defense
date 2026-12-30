#!/bin/sh
# Linux Cloud entry point, run from the repository root. Keep installs outside Git.
set -eu
tools=/workspace/.ascii-tools
export npm_config_cache="$tools/npm-cache"
export PLAYWRIGHT_BROWSERS_PATH="$tools/browsers"
version=$(cat .nvmrc)
if ! printf '%s\n' "$version" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+$'; then
  echo "Invalid Node version in .nvmrc" >&2
  exit 1
fi

if [ "${1:-}" = setup ]; then
  test "$(uname -sm)" = "Linux x86_64"
  if [ ! -x "$tools/node_modules/.bin/node" ] ||
    [ "$("$tools/node_modules/.bin/node" -v)" != "v$version" ] ||
    [ "$(PATH="$tools/node_modules/.bin:$PATH" npm -v)" != 10.9.4 ]; then
    npm install --prefix "$tools" --ignore-scripts --no-audit --no-fund "node-linux-x64@$version" npm@10.9.4
  fi
fi
export PATH="$tools/node_modules/.bin:$PATH"
if [ "$(node -v)" != "v$version" ] || [ "$(npm -v)" != 10.9.4 ]; then
  echo 'Run sh tools/cloud.sh setup to refresh the Cloud toolchain.' >&2
  exit 1
fi

if [ "${1:-}" = setup ]; then
  npm run setup
  # Try both independently. A blocked download must never masquerade as a pass.
  for browser in chromium webkit; do
    node node_modules/playwright/cli.js install "$browser" ||
      echo "Could not install managed $browser. Check browser download access." >&2
  done
  set -- npm run doctor -- --offline --require-chromium
fi

# Playwright downloads Chromium and its headless shell separately. A partial
# download can leave chromium.executablePath() present but launch unusable.
if [ -z "${CHROMIUM_EXECUTABLE_PATH:-}" ] && [ -f node_modules/playwright/package.json ] &&
   command -v chromium >/dev/null; then
  if ! node -e 'require("playwright").chromium.launch({ timeout: 10000 })
      .then(browser => browser.close()).catch(() => { process.exitCode = 1; })'; then
    export CHROMIUM_EXECUTABLE_PATH="$(command -v chromium)"
    echo "Managed Chromium unavailable. Using system Chromium at $CHROMIUM_EXECUTABLE_PATH" >&2
  fi
fi
exec "$@"
