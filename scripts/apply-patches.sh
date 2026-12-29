#!/bin/bash
# Applies patches/*.patch, in order, to an upstream checkout. A patch that no
# longer fits stops the build, so somebody has to look: upstream may have fixed
# the problem (delete the patch) or moved the code (redo the patch).
set -euo pipefail
here=$(cd "$(dirname "$0")/.." && pwd); cd "$1"
shopt -s nullglob
for p in "$here"/patches/*.patch; do
  if ! git apply --index --whitespace=nowarn "$p"; then
    echo "::error::$(basename "$p") no longer applies to this GenOffice release. See patches/README.md."
    exit 1
  fi
  echo "applied $(basename "$p"): $(head -1 "$p")"
done
