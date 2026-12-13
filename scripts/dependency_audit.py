"""Read-only inventory of dependency declarations and Actions reference policies."""

import argparse
from collections import Counter
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
ACTION = re.compile(r"^\s*(?:-\s*)?uses:\s*['\"]?([\w.-]+/[\w./-]+)@([^\s'\"]+)", re.M)
PIN = re.compile(r"^[A-Za-z0-9_.-]+(?:\[[\w,.-]+\])?==[\w.+!-]+$")
VERSION = re.compile(r"\d+\.\d+\.\d+(?:[-+][\w.-]+)?")


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def action_refs(source):
    result = []
    for match in ACTION.finditer(source):
        action, ref = match.groups()
        if re.fullmatch(r"[a-fA-F0-9]{40}", ref):
            policy = "commit_pinned"
        elif re.fullmatch(r"v?\d+(?:\.\d+){0,2}(?:[-.][\w.-]+)?", ref):
            policy = "version_tag"
        else:
            policy = "other_ref_review"
        result.append({"action": action, "policy": policy})
    return result


def requirement_lines(source):
    result = []
    for number, line in enumerate(source.splitlines(), 1):
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith(("-r ", "--requirement ")):
            kind = "include"
        else:
            declaration = line.split(" --hash=", 1)[0].split(" #", 1)[0].strip()
            kind = "exact_pin" if PIN.fullmatch(declaration) else "manual_review"
        result.append({"line": number, "kind": kind, "hash_declared": "--hash=" in line})
    return result


def npm_declarations(manifest, lock):
    result = []
    packages = lock.get("packages", {})
    for section in ("dependencies", "devDependencies", "optionalDependencies"):
        for name, declared in sorted(manifest.get(section, {}).items()):
            locked = packages.get("node_modules/" + name, {}).get("version")
            exact = bool(VERSION.fullmatch(declared))
            result.append(
                {
                    "name": name,
                    "section": section,
                    "exact_pin": exact,
                    "lock_entry_present": locked is not None,
                    "exact_pin_matches_lock": exact and locked == declared,
                }
            )
    return result


def snapshot(ref):
    sha = git("rev-parse", "--verify", "--end-of-options", ref + "^{commit}").decode().strip()
    paths = git("ls-tree", "-r", "--name-only", "-z", sha).decode().split("\0")
    workflows = {}
    requirements = {}
    for path in sorted(paths):
        if path.startswith(".github/workflows/") and path.endswith((".yml", ".yaml")):
            source = git("show", sha + ":" + path).decode()
            workflows[path] = {
                "action_refs": action_refs(source),
                "top_level_permissions_declared": bool(re.search(r"^permissions:", source, re.M)),
            }
        elif re.fullmatch(r"requirements[^/]*\.txt", Path(path).name):
            requirements[path] = requirement_lines(git("show", sha + ":" + path).decode())
    manifest = json.loads(git("show", sha + ":package.json"))
    lock = json.loads(git("show", sha + ":package-lock.json"))
    return {
        "commit": sha,
        "workflow_count": len(workflows),
        "action_reference_counts": dict(
            Counter(ref["policy"] for entry in workflows.values() for ref in entry["action_refs"])
        ),
        "workflows": workflows,
        "requirements": requirements,
        "npm_direct": npm_declarations(manifest, lock),
        "scope": "Static declarations only; no CVE, effective permission, or live security verdict.",
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ref", default="HEAD")
    args = parser.parse_args()
    print(json.dumps(snapshot(args.ref), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
