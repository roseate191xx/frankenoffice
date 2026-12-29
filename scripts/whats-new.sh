#!/bin/bash
# Says whether there is anything for the nightly check to do. Prints one line:
# "nothing to do", "check <tag>" or "failed <issue title>". Also switches the
# timed build back on, because GitHub stops it after 60 quiet days.
set -euo pipefail
repo=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["repo"])' "$(dirname "$0")/../brand.json")
[ "$(gh api "repos/$repo/actions/workflows/build.yml" --jq .state)" = active ] || gh workflow enable build.yml --repo "$repo" >&2
failed=$(gh issue list --repo "$repo" --state open --search 'in:title "Build of"' --json title,labels \
  --jq '[.[] | select(.title | test("^Build of .* failed$")) | select(any(.labels[]; .name == "looked-at") | not)][0].title // ""')
[ -z "$failed" ] || { echo "failed $failed"; exit 0; }
tag=$(gh release list --repo "$repo" --limit 1 --json tagName --jq '.[0].tagName // ""')
[ -n "$tag" ] || { echo "nothing to do"; exit 0; }
if gh release view "$tag" --repo "$repo" --json body --jq .body | grep -q '^\*\*Not yet tried on a real computer'; then
  echo "check $tag"
else
  echo "nothing to do"
fi
