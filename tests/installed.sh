#!/bin/bash
# Checks what installing the package did to the system. Run after installing it.
set -euo pipefail
mime=/usr/share/mime/packages/frankenoffice.xml
test -s "$mime"
if grep -q 'x-office-document' "$mime"; then echo "FAIL install: document icons would all be replaced by a generic one"; exit 1; fi
test "$(readlink -f /usr/bin/genoffice)" = /opt/FrankenOffice/resources/cli/genoffice
test -s /usr/share/applications/frankenoffice.desktop
test -s /opt/FrankenOffice/resources/licenses/NOTICE
echo "PASS install: menu entry, file types, command and licences are in place"
