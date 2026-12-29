# FrankenOffice

An **unofficial** build of [GenOffice](https://github.com/genspark-ai/genoffice), the open-source office suite, for 64-bit ARM Linux: Apple Silicon Macs running Linux, Raspberry Pi and similar computers. GenOffice publishes Linux packages for Intel and AMD only.

This project is not affiliated with, endorsed by or supported by Mainfunc, Inc. or the GenOffice team. **Please report problems with these packages [here](https://github.com/roseate191xx/frankenoffice/issues), not to them.**

## Install

Take the newest file from [Releases](https://github.com/roseate191xx/frankenoffice/releases), then:

| System | Command |
| --- | --- |
| Fedora and relatives | `sudo dnf install ./frankenoffice-*.aarch64.rpm` |
| Debian, Ubuntu and relatives | `sudo apt install ./frankenoffice_*_arm64.deb` |

`sha256sum -c SHA256SUMS --ignore-missing` checks the download. `gh attestation verify <file> --repo roseate191xx/frankenoffice` shows that it was built by this repository's public build.

There are no automatic updates.

## What has been tested

Every release is installed on Ubuntu and Fedora on GitHub's ARM machines, where a script opens, edits, saves and reopens a document, a spreadsheet and a presentation, recalculates a formula and exports a PDF. If any of it fails, nothing is published.

The only real computer it has been tried on is one M4 Mac mini with Aurora Fedora Remix 45, which uses 16K memory pages. The notes of each release say whether that version has been tried there. Much of the testing is done by an AI, Claude. Problems found are in [KNOWN-ISSUES.md](KNOWN-ISSUES.md) and in the release notes.

## How it is built

The name is a nod to GenOffice and to being stitched together from its parts. Four times a day a [GitHub workflow](.github/workflows/build.yml) looks for a new GenOffice release. It builds from that release's tagged source and its lockfile, tests the packages and publishes them. To build one yourself on an ARM computer with Node.js, Rust and `rpmbuild`:

```bash
git clone --branch v0.15.893 https://github.com/genspark-ai/genoffice src
scripts/build.sh src 0.15.893
```

## What is different from GenOffice

- The name, logo and links, because the GenOffice and Genspark names and logos are trademarks of Mainfunc, Inc. and its licence does not cover them.
- The small fixes in [`patches/`](patches). If one no longer fits a new release, the build stops instead of quietly leaving it out.
- No update checks and no usage reporting keys.

Each release includes `MODIFICATIONS.txt`, which lists every changed file.

## Licence

GenOffice is under the [Apache License 2.0](LICENSE), and so are the scripts and artwork here. The packages contain GenOffice's own licence and notices, and those of the components it uses, in `/opt/FrankenOffice/resources`.
