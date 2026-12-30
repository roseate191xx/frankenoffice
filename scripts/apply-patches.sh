#!/bin/bash
# Applies patches/*.patch, in order, to an upstream checkout. A patch that no
# longer fits stops the build, so somebody has to look: upstream may have fixed
# the problem its own way (delete the patch) or moved the code (redo the patch).
# A patch that upstream has taken over word for word is skipped. The names of the
# patches used go into APPLIED-PATCHES, for MODIFICATIONS.txt and the notes.
set -euo pipefail
here=$(cd "$(dirname "$0")/.." && pwd); cd "$1"
shopt -s nullglob
: > APPLIED-PATCHES
for p in "$here"/patches/*.patch; do
  if git apply --reverse --check --whitespace=nowarn "$p" 2>/dev/null; then
    echo "::notice::$(basename "$p") is part of this GenOffice release now, so it was skipped and can be deleted."
    continue
  fi
  if ! git apply --index --whitespace=nowarn "$p"; then
    echo "::error::$(basename "$p") no longer applies to this GenOffice release. See patches/README.md."
    exit 1
  fi
  basename "$p" >> APPLIED-PATCHES
  echo "applied $(basename "$p"): $(head -1 "$p")"
done
