"""Redacted local Gitleaks checks. Run at the repository root; no reports are uploaded."""
import os
from pathlib import Path
import subprocess
import tempfile

scanner = os.getenv("GITLEAKS_BINARY", "gitleaks")


def git(*args):
    return subprocess.check_output(["git", *args]).decode().strip("\0\n")


def scan(kind, *args):
    # Even with redaction, avoid logging a match, filename or commit message.
    result = subprocess.run([scanner, kind, "--redact=100", "--no-banner", *args],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(kind, "clean" if result.returncode == 0 else "review required; exit " + str(result.returncode))
    return result.returncode


paths = set(git("ls-files", "-co", "--exclude-standard", "-z").split("\0"))
for root in (Path("."), Path("backend")):
    paths.update(p.as_posix() for p in root.glob(".env*") if p.is_file())
Path(".work").mkdir(exist_ok=True)
# Hard links avoid copying private files or anatomy. Keep transient names on
# the same local volume. Ignore build output, virtualenvs and package caches.
with tempfile.TemporaryDirectory(dir=".work") as tmp:
    count = 0
    for name in paths:
        source = Path(name)
        if source.is_symlink():
            raise SystemExit("Unreviewed symlink in worktree")
        if not source.is_file():
            continue
        target = Path(tmp) / name
        target.parent.mkdir(parents=True, exist_ok=True)
        os.link(source, target)
        count += 1
    print("Working files presented:", count)
    tree = scan("dir", tmp)
print("Reachable commits:", git("rev-list", "--count", "--all"))
history = scan("git", "--log-opts=--all --full-history", ".")
raise SystemExit(tree or history)
