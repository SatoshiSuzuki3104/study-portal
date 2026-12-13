"""Read-only repository metrics at immutable Git commits, not live quality certification."""

import argparse
from collections import Counter
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
GENERATED = {"world500.js", "world500-catalog.js", "world-encyclopedia.js", "portal4.js"}
JS_SUFFIXES = {".js", ".cjs", ".mjs"}


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def parse_tree(raw):
    files = {}
    for entry in raw.split(b"\0"):
        if not entry:
            continue
        metadata, path = entry.split(b"\t", 1)
        mode, kind, _sha, size = metadata.split()
        if kind == b"blob" and mode in (b"100644", b"100755"):
            files[path.decode("utf-8")] = int(size)
    return files


def is_test(path):
    name = Path(path).name
    return name.startswith("test_") and name.endswith(".py") or name.endswith(".test.cjs")


def summarize(sha, files, catalog, registry):
    authored = {
        path: size
        for path, size in files.items()
        if Path(path).suffix in JS_SUFFIXES
        and path not in GENERATED
        and not {"vendor", "assets", "tests"}.intersection(Path(path).parts)
        and not is_test(path)
    }
    workflows = {
        path
        for path in files
        if path.startswith(".github/workflows/") and Path(path).suffix in (".yml", ".yaml")
    }
    registered = {item["workflow"] for item in registry["families"].values()}
    registered.update(registry["direct"])
    workflow_names = {Path(path).name for path in workflows}
    return {
        "commit": sha,
        "tracked_regular_files": len(files),
        "tracked_bytes": sum(files.values()),
        "authored_js_bytes": authored,
        "generated_js_bytes": {path: files[path] for path in sorted(GENERATED & files.keys())},
        "test_files": sum(is_test(path) for path in files),
        "workflow_files": len(workflows),
        "world_workflow_files": sum(Path(path).name.startswith("world") for path in workflows),
        "registered_workflows_present": len(registered & workflow_names),
        "registered_workflows_missing": sorted(registered - workflow_names),
        "setting_aliases": len(registry.get("setting_aliases", {})),
        "catalog_metrics": len(catalog["metrics"]),
        "catalog_groups": len(catalog["groups"]),
        "catalog_stages": dict(sorted(Counter(m["stage"] for m in catalog["metrics"]).items())),
        "scope": "Git metadata only; no execution, storage, source or live authenticity verification",
    }


def snapshot(ref):
    sha = git("rev-parse", "--verify", "--end-of-options", ref + "^{commit}").decode().strip()
    files = parse_tree(git("ls-tree", "-r", "-l", "-z", sha))
    catalog = json.loads(git("show", sha + ":world500_catalog.json"))
    registry = json.loads(git("show", sha + ":world_backend/collector_registry.json"))
    return summarize(sha, files, catalog, registry)


def compare(before, after):
    old, new = before["authored_js_bytes"], after["authored_js_bytes"]
    changes = [
        {"path": path, "before": old.get(path, 0), "after": new.get(path, 0)}
        for path in sorted(old.keys() | new.keys())
        if old.get(path, 0) != new.get(path, 0)
    ]
    for item in changes:
        item["delta"] = item["after"] - item["before"]
    return {
        "before": before["commit"],
        "after": after["commit"],
        "authored_js_changes": sorted(changes, key=lambda item: (-item["delta"], item["path"])),
        "count_deltas": {
            key: after[key] - before[key]
            for key in (
                "tracked_regular_files",
                "tracked_bytes",
                "test_files",
                "workflow_files",
                "registered_workflows_present",
                "setting_aliases",
                "catalog_metrics",
            )
        },
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ref", default="HEAD")
    parser.add_argument("--base", help="Optional comparison commit")
    args = parser.parse_args()
    current = snapshot(args.ref)
    result = {"snapshot": current}
    if args.base:
        result["comparison"] = compare(snapshot(args.base), current)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
