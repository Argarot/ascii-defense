#!/bin/sh
# Linux Cloud entry point, run from the repository root. Keep installs outside Git.
set -eu
tools=${ASCII_CLOUD_TOOLS:-/workspace/.ascii-tools}
case "$tools" in
  /*) ;;
  *) echo 'ASCII_CLOUD_TOOLS must be an absolute directory.' >&2; exit 1 ;;
esac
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

# Only the affected Cloud image needs these compatibility settings.
unset ASCII_CLOUD_WEBKIT
if [ "$(uname -sm)" = "Linux x86_64" ] && grep -qs '^13\.' /etc/debian_version &&
   grep -qs '^ID=debian$' /etc/os-release; then
  export ASCII_CLOUD_WEBKIT=1
  # Preserve a caller's own font configuration. Match the CSS monospace fallback.
  if [ -z "${FONTCONFIG_FILE:-}" ] && command -v fc-match >/dev/null &&
     [ "$(fc-match -f '%{family}' 'ui\-monospace')" = 'OpenAI Sans' ]; then
    export FONTCONFIG_FILE="$PWD/tools/cloud-fonts.conf"
  fi
fi

if [ "${1:-}" = setup ]; then
  npm run setup
  set -- npm run doctor -- --offline --require-chromium
  # Try both independently. A blocked download must never masquerade as a pass.
  for browser in chromium webkit; do
    if ! node node_modules/playwright/cli.js install "$browser"; then
      echo "Could not install managed $browser. Check browser download access." >&2
    elif [ "$browser" = webkit ] && [ "${ASCII_CLOUD_WEBKIT:-}" = 1 ]; then
      node tools/cloud-webkit.mjs
      set -- "$@" --require-webkit
    fi
  done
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
