#!/bin/bash
# Replaces the "tried on a real computer" part of a published release's notes.
# Usage: set-findings.sh <tag> <findings.md> [--not-ready]
# --not-ready marks the release as a pre-release, for a serious fault.
set -euo pipefail
repo=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["repo"])' "$(dirname "$0")/../brand.json")
notes=$(mktemp); trap 'rm -f "$notes"' EXIT
if grep -nE "/home/|/Users/|@[A-Za-z0-9-]+\.[a-z]|$(id -un)|$(uname -n)" "$2"; then
  echo "that looks like something personal; nothing was posted" >&2; exit 1
fi
gh release view "$1" --repo "$repo" --json body --jq .body | python3 -c '
import re, sys
body, new = sys.stdin.read(), open(sys.argv[1]).read().strip()
out, n = re.subn(r"(<!-- machine-check:start -->\n).*?(\n<!-- machine-check:end -->)", lambda m: m[1] + new + m[2], body, flags=re.S)
if n != 1: sys.exit("the release notes have no machine-check section")
print(out)' "$2" > "$notes"
gh release edit "$1" --repo "$repo" --notes-file "$notes" ${3:+--prerelease}
