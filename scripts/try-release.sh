#!/bin/bash
# Tries a published release on this computer without installing it: downloads
# the rpm, checks it, unpacks it into a work folder and runs the same tests.
# Usage: try-release.sh <tag> <work folder>
set -euo pipefail
here=$(cd "$(dirname "$0")/.." && pwd); tag=$1; mkdir -p "$2"; work=$(cd "$2" && pwd)
repo=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["repo"])' "$here/brand.json")
gh release download "$tag" --repo "$repo" --dir "$work/download" --pattern '*.rpm' --pattern SHA256SUMS --clobber
(cd "$work/download" && sha256sum -c SHA256SUMS --ignore-missing)
if [ "$(gh repo view "$repo" --json visibility --jq .visibility)" = PUBLIC ]; then
  gh attestation verify "$work"/download/*.rpm --repo "$repo" --signer-workflow "$repo/.github/workflows/build.yml"
fi
rm -rf "$work/unpacked"; mkdir "$work/unpacked"
(cd "$work/unpacked" && rpm2cpio ../download/*.rpm | cpio -idm --quiet)
app="$work/unpacked/opt/FrankenOffice"
rm -rf "$work/test"
"$here/tests/run.sh" "$app/frankenoffice" "$app/resources/cli/genoffice" "$work/test"
echo "tried $tag on $(. /etc/os-release; echo "$PRETTY_NAME"), $(uname -m), $(getconf PAGESIZE) byte pages"
