#!/bin/bash
# Usage: run.sh <app executable> <genoffice command> [work folder]
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); exe=$1; cli=$2; work=${3:-$(mktemp -d)}
mkdir -p "$work"; py="$here/.venv/bin/python"
[ -x "$py" ] || { python3 -m venv "$here/.venv"; "$here/.venv/bin/pip" -q install --disable-pip-version-check --require-hashes --only-binary :all: -r "$here/requirements.txt"; }
[ -d "$here/node_modules" ] || npm ci --ignore-scripts --no-audit --no-fund --prefix "$here"
"$py" "$here/samples.py" make "$work"
# A home folder of its own: the app writes a command link and settings into it.
mkdir -p "$work/home"; export HOME="$work/home" GENOFFICE_AUDIT_LOG=off
node "$here/smoke.mjs" "$exe" "$work"
"$py" "$here/samples.py" check "$work"
"$cli" sheet read "$work/sample.xlsx" --range D4 --json | grep -q '26' && echo "PASS engine: the total recalculated to 26"
XDG_CONFIG_HOME="$work/profile-cli" "$cli" convert "$work/sample.docx" --to pdf --out "$work/sample.pdf" --json >/dev/null
head -c 5 "$work/sample.pdf" | grep -q '%PDF-' && echo "PASS pdf: exported a document to PDF"
