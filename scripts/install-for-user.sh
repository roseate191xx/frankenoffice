#!/bin/bash
# Installs a release unpacked by try-release.sh for the current user only,
# without root. The copy it replaces is kept as FrankenOffice.previous.
# Usage: install-for-user.sh <work folder given to try-release.sh>
set -euo pipefail
new=$(cd "$1/unpacked" && pwd); opt="$HOME/.local/opt"; app="$opt/FrankenOffice"
share="$HOME/.local/share"
test -x "$new/opt/FrankenOffice/frankenoffice"
if [ -n "$(pgrep -u "$(id -u)" -f "^$app/frankenoffice( |$)" || true)" ]; then
  echo "FrankenOffice is open; nothing was changed" >&2; exit 2
fi
mkdir -p "$opt" "$share/applications" "$HOME/.local/bin"
rm -rf "$app.new"; cp -a "$new/opt/FrankenOffice" "$app.new"
if [ -d "$app" ]; then rm -rf "$app.previous"; mv "$app" "$app.previous"; fi
mv "$app.new" "$app"
for i in "$new"/usr/share/icons/hicolor/*/apps/frankenoffice.png; do
  size=$(basename "$(dirname "$(dirname "$i")")")
  install -Dm644 "$i" "$share/icons/hicolor/$size/apps/frankenoffice.png"
done
# Documents, spreadsheets and presentations only: PDFs, web pages and text
# files keep the programs they already open in.
cat > "$share/applications/frankenoffice.desktop" <<D
[Desktop Entry]
Type=Application
Name=FrankenOffice
GenericName=Office Suite
Comment=Documents, spreadsheets and presentations (unofficial GenOffice build)
Exec="$app/frankenoffice" %U
Icon=frankenoffice
Terminal=false
Categories=Office;WordProcessor;Spreadsheet;Presentation;
Keywords=Word;Excel;PowerPoint;docx;xlsx;pptx;
StartupWMClass=frankenoffice
MimeType=application/vnd.openxmlformats-officedocument.wordprocessingml.document;application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;application/vnd.openxmlformats-officedocument.presentationml.presentation;application/vnd.ms-excel.sheet.macroEnabled.12;application/msword;application/vnd.ms-excel;application/vnd.ms-powerpoint;application/vnd.oasis.opendocument.text;application/vnd.oasis.opendocument.spreadsheet;application/vnd.oasis.opendocument.presentation;
D
ln -sfn "$app/resources/cli/genoffice" "$HOME/.local/bin/genoffice"
update-desktop-database "$share/applications" 2>/dev/null || true
echo "installed $("$app/resources/cli/genoffice" --version 2>/dev/null | head -1) in $app"
