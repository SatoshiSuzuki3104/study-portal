"""Read-only inventory of root-level legacy artifacts; never proves a file is unused."""

import argparse
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
CANDIDATES = (
    "AIR.json",
    "FIN.json",
    "SEA.json",
    "SW.json",
    "WX.json",
    "manifest.json",
    "CHANGELOG_append.txt",
    "TEST_REPORT.txt",
    "apply.py",
    "nexus_live529.patch",
    "world502_ledger.csv",
    "world502_ledger.json",
    "world_encyclopedia_references.csv",
    "world_encyclopedia_status.csv",
)
TEXT_SUFFIXES = {
    ".html",
    ".js",
    ".cjs",
    ".mjs",
    ".py",
    ".css",
    ".json",
    ".md",
    ".txt",
    ".yaml",
    ".yml",
    ".webmanifest",
    ".sql",
    ".sh",
    ".patch",
    ".csv",
}


def tracked_files():
    raw = subprocess.check_output(["git", "ls-files", "-z"], cwd=ROOT)
    return sorted(p for p in raw.decode("utf-8").split("\0") if p)


def scan(paths):
    result = {
        name: {"path": name, "bytes": (ROOT / name).stat().st_size, "references": []}
        for name in CANDIDATES
        if name in paths and (ROOT / name).is_file()
    }
    patterns = {}
    for name in result:
        patterns[name] = re.compile(r"(?<![\w.-])" + re.escape(name) + r"(?![\w.-])")
    for path in paths:
        if path == "scripts/legacy_inventory.py" or Path(path).suffix not in TEXT_SUFFIXES:
            continue
        source = ROOT / path
        if not source.is_file():
            continue
        content = source.read_text(encoding="utf-8", errors="replace")
        for name, pattern in patterns.items():
            if path != name and pattern.search(content):
                result[name]["references"].append(path)
    for entry in result.values():
        if entry["references"]:
            entry["status"] = "literal reference found"
        else:
            entry["status"] = "manual review required"
    return list(result.values())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    entries = scan(tracked_files())
    if args.json:
        print(json.dumps(entries, ensure_ascii=False, indent=2))
    else:
        for item in entries:
            print(
                f"{item['path']}: {item['bytes']:,} bytes, {len(item['references'])} referring files"
            )
        print(
            "No automatic deletion. Dynamic URLs, external links and public consumers are unverified."
        )


if __name__ == "__main__":
    main()
