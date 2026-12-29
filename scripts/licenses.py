"""Collects every licence that must travel with the package into build/licenses.

Upstream generates notices for its npm parts. This adds upstream's own licence
files, the list of our changes, and the Rust crates in the spreadsheet engine.
Usage: licenses.py <upstream checkout>
"""
import json, pathlib, shutil, subprocess, sys

src = pathlib.Path(sys.argv[1]).resolve()
out = src / "apps/shell/build/licenses"
shutil.rmtree(out, ignore_errors=True)
out.mkdir(parents=True)
files = [src / "LICENSE", src / "NOTICE", src / "MODIFICATIONS.txt",
         src / "apps/docs/src/renderer/fonts/LICENSE-OFL.txt", *sorted(src.glob("LICENSE-*.txt"))]
for f in files:
    shutil.copy(f, out / f.name)

manifest = src / "apps/sheets/native/xlsx-engine/Cargo.toml"
host = next(l.split()[1] for l in subprocess.check_output(["rustc", "-vV"], text=True).splitlines() if l.startswith("host:"))
meta = json.loads(subprocess.check_output(
    ["cargo", "metadata", "--locked", "--format-version", "1", "--filter-platform", host, "--manifest-path", str(manifest)]))
used = {n["id"] for n in meta["resolve"]["nodes"]}
shared, parts, bare = {}, [], []
for p in sorted(meta["packages"], key=lambda p: p["name"]):
    if p["id"] not in used or p["source"] is None:
        continue
    root = pathlib.Path(p["manifest_path"]).parent
    texts = [f for f in sorted(root.iterdir()) if f.is_file() and f.name.upper().startswith(("LICEN", "COPYING", "NOTICE", "UNLICENSE", "COPYRIGHT"))]
    head = f"{p['name']} {p['version']} - {p['license'] or 'see licence file'}\n{p['repository'] or ''}\nAuthors: {', '.join(p['authors']) or 'not stated'}\n"
    if not texts:
        bare.append(f"{p['name']} ({p['license']})")
        if not p["license"]:
            sys.exit(f"{p['name']} states no licence")
    parts.append("=" * 72 + "\n" + head + "".join(f"\n--- {t.name}\n{t.read_text(errors='replace')}\n" for t in texts))
if len(parts) < 20:
    sys.exit("too few Rust crates found")
intro = "Rust crates compiled into resources/native/xlsx-sidecar, with the Rust standard library\n(MIT OR Apache-2.0, https://github.com/rust-lang/rust).\n"
if bare:
    intro += "These publish no licence file of their own; their stated licence applies: " + ", ".join(bare) + "\n"
(out / "RUST-CRATES.txt").write_text(intro + "\n" + "\n".join(parts))
print(f"{len(files)} licence files, {len(parts)} Rust crates, {len(bare)} without a licence file: {bare}")
