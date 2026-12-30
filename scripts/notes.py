"""Prints the release notes.
Usage: notes.py <version> <tag> <upstream commit> <MODIFICATIONS.txt of that build>

The part between the two "machine-check" marks is replaced after the release has
been tried on a real machine; see scripts/set-findings.sh.
"""
import json, pathlib, re, sys

version, tag, sha, modifications = sys.argv[1:]
used = pathlib.Path(modifications).read_text()
root = pathlib.Path(__file__).resolve().parent.parent
brand = json.loads((root / "brand.json").read_text())
name, ident, repo, up = brand["name"], brand["id"], brand["repo"], brand["upstream"]
known = (root / "KNOWN-ISSUES.md").read_text().split("<!-- list -->", 1)[1].strip()
known = re.sub(r"^## ", "### ", known, flags=re.M)
fixes = [f"- {p.read_text().splitlines()[0]} ([patch](https://github.com/{repo}/blob/{tag}/patches/{p.name}))"
         for p in sorted((root / "patches").glob("*.patch")) if f"({p.name}:" in used]
print(f"""An **unofficial** build of [GenOffice {version}](https://github.com/{up}/releases/tag/v{version}) for 64-bit ARM Linux. It is not made, checked or supported by the GenOffice team. Please report problems with it [here](https://github.com/{repo}/issues), not to them.

## Install

Fedora and relatives: `sudo dnf install ./{ident}-{version}.aarch64.rpm`
Debian, Ubuntu and relatives: `sudo apt install ./{ident}_{version}_arm64.deb`

Check a download first with `sha256sum -c SHA256SUMS --ignore-missing`. There are no automatic updates: come back here for new versions.

## How it was tested

Before publishing, GitHub's ARM machines installed the deb on Ubuntu and the rpm on Fedora, then opened, edited, saved and reopened a document, a spreadsheet and a presentation, recalculated a formula and exported a PDF. All of it passed. Nobody has compared every feature with the official versions.

<!-- machine-check:start -->
**Not yet tried on a real computer.** This section is updated once it has been.
<!-- machine-check:end -->

## Known issues

{known}

## Changes from GenOffice

The name, logo and links are different, because the GenOffice name and logo are trademarks of Mainfunc, Inc. `MODIFICATIONS.txt` lists every changed file. Fixes added in this build:

{chr(10).join(fixes) or "None."}

Built from GenOffice commit [`{sha[:12]}`](https://github.com/{up}/tree/{sha}) with the scripts in this repository. Apache-2.0; all licences are inside the package, in `resources/licenses`.""")
