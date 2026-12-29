#!/bin/bash
# Builds the ARM64 packages from an upstream checkout.
# Usage: build.sh <upstream checkout> <version> [electron-builder targets, default "deb rpm"]
set -euo pipefail
here=$(cd "$(dirname "$0")/.." && pwd)
src=$(cd "$1" && pwd); version=$2; targets=${3:-deb rpm}
cd "$src"
if [ ! -f MODIFICATIONS.txt ]; then
  "$here/scripts/apply-patches.sh" .
  node "$here/scripts/rebrand.mjs" .
fi
# Exact versions from upstream's lockfile. Install scripts are skipped, except
# Electron's own, which downloads Electron and checks it against a fixed hash.
[ -d node_modules ] || npm ci --ignore-scripts --no-audit --no-fund
node node_modules/electron/install.js
npm run licenses
npm run notices
export CARGO_BUILD_JOBS="${CARGO_BUILD_JOBS:-$(nproc)}"
(cd apps/sheets/native/xlsx-engine && cargo build --release --locked --config .cargo/config.toml)
python3 "$here/scripts/licenses.py" .
# Upstream uses the same setting in its own checks: the build needs more memory
# than Node.js allows itself on a machine with 8 GB.
NODE_OPTIONS=--max-old-space-size=4096 npm run build:all
cd apps/shell
rm -rf release
GENOFFICE_LINUX_ARM64=1 npx --no-install electron-builder --linux $targets --arm64 --publish never \
  "-c.extraMetadata.version=$version"
app=release/linux-arm64-unpacked
file "$app/frankenoffice" "$app/resources/native/xlsx-sidecar" | tee /dev/stderr | grep -c 'ARM aarch64' | grep -qx 2
for f in LICENSE NOTICE MODIFICATIONS.txt RUST-CRATES.txt LICENSE-OFL.txt; do test -s "$app/resources/licenses/$f"; done
test -s "$app/resources/THIRD-PARTY-NOTICES.txt"
# Nothing from upstream's enterprise folder, no analytics keys, no updater feed.
node - "$app" ../../node_modules/@electron/asar <<'JS'
const { existsSync } = require('node:fs'), { join, resolve } = require('node:path')
const [app, asarPath] = process.argv.slice(2)
const fail = (m) => { console.error('package check failed: ' + m); process.exit(1) }
import(require('node:url').pathToFileURL(require.resolve(resolve(asarPath)))).then((m) => {
  const asar = m.default ?? m, archive = join(app, 'resources/app.asar')
  const files = asar.listPackage(archive, {})
  if (files.length < 10) fail('app.asar looks empty')
  if (files.some((f) => /^\/ee(\/|$)/.test(f))) fail('enterprise files are included')
  const pkg = JSON.parse(asar.extractFile(archive, 'package.json'))
  if (pkg.genofficeAnalytics || pkg.genofficeGskApp) fail('upstream service keys are included')
  if (existsSync(join(app, 'resources/app-update.yml'))) fail('an update feed is included')
  console.log(`package checks passed: ${files.length} files, version ${pkg.version}`)
})
JS
