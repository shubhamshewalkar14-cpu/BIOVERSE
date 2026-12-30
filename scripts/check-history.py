"""Pre-publication review of every reachable tree. Run in a full candidate clone."""
import hashlib
import json
from pathlib import Path
import re
import subprocess


def git(*args):
    return subprocess.check_output(["git", *args])


def require(ok, why):
    if not ok:
        raise SystemExit("History review blocked: " + why)


require(git("rev-parse", "--is-shallow-repository").strip() == b"false", "shallow clone")
require(not git("replace", "-l").strip(), "replacement objects")
manifest = json.loads(Path("staging-assets.json").read_text(encoding="utf8"))
assets = {r["path"]: r["sha256"] for r in manifest["allowedAssets"]}
require(manifest["status"] == "cleared" and len(assets) == len(manifest["allowedAssets"]), "invalid manifest")
commits = git("rev-list", "--all").splitlines()
require(len(git("rev-list", "--all", "--max-parents=0").splitlines()) == 1, "expected one independent root")
seen = set()
models = set()
for commit in commits:
    paths = set()
    for entry in git("ls-tree", "-r", "-z", commit).split(b"\0"):
        if not entry:
            continue
        attrs, raw = entry.split(b"\t", 1)
        mode, kind, oid = attrs.split()
        require(mode in {b"100644", b"100755"} and kind == b"blob", "link or submodule")
        name = raw.decode("utf8")
        if name.startswith("public/"):
            require(name in assets, "non-inventory asset")
            paths.add(name)
        if (oid, name) in seen:
            continue
        seen.add((oid, name))
        data = git("cat-file", "blob", oid)
        if name in assets:
            require(hashlib.sha256(data).hexdigest() == assets[name], "changed historical asset")
            if name.endswith(".glb"):
                require(data[:4] == b"glTF", "invalid GLB")
                models.add(name)
                continue
        require(b"\0" not in data, "unexpected binary")
        data.decode("utf8")
        require(not re.search(r"(?i)(^|/)(\.env([^/]*)?|zCatalog\.json|zOverview\.json)$", name), "private data path")
        require(Path(name).suffix.lower() in {".md", ".css", ".ts", ".tsx", ".mjs", ".json", ".html", ".py", ".txt", ".yaml", ".yml", ".sql"}
                or name in {".gitignore", ".vercelignore", ".gitattributes"}, "unexpected file type")
    require(paths == set(assets), "incomplete historical attribution bundle")
require(len(models) == 19, "unexpected number of models")
print(f"Reviewed {len(commits)} commits, {len(seen)} path/blob pairs, {len(models)} approved GLB files; one root.")
