"""Check or regenerate only the browser projection of the canonical catalog.

Does not call build_catalog.py, which contains historical migration assumptions.
"""

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "world_backend"))
from nexus_catalog import load_catalog

PROJECTION = ROOT / "world500-catalog.js"
PATTERN = re.compile(
    r"\s*const WORLD500_GROUPS\s*=\s*(.*?);\s*"
    r"const WORLD500_CATALOG\s*=\s*(.*?);\s*",
    re.S,
)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    master = load_catalog()
    groups, metrics = master["groups"], master["metrics"]
    ids = [item["id"] for item in metrics]
    if len(ids) != len(set(ids)):
        raise SystemExit("Duplicate metric IDs")
    if any(item["category"] not in groups for item in metrics):
        raise SystemExit("Unknown metric category")
    if args.write:
        projection = (
            "const WORLD500_GROUPS="
            + json.dumps(groups, ensure_ascii=False)
            + ";\nconst WORLD500_CATALOG="
            + json.dumps(metrics, ensure_ascii=False)
            + ";\n"
        )
        PROJECTION.write_text(projection, encoding="utf-8")
    match = PATTERN.fullmatch(PROJECTION.read_text(encoding="utf-8"))
    if not match or json.loads(match[1]) != groups or json.loads(match[2]) != metrics:
        raise SystemExit("Catalog mismatch; inspect master and run --write")
    print(f"Catalog projection agrees with master: {len(ids)} metrics")


if __name__ == "__main__":
    main()
