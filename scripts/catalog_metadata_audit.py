"""Read-only catalog metadata change report; not a live data audit."""

import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path
import sys
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from scripts.repository_health import git
from world_backend.nexus_catalog import validate_catalog


def audit(data):
    index = validate_catalog(data)
    groups = {}
    names = defaultdict(list)
    for category in data["groups"]:
        metrics = [item for item in index.values() if item["category"] == category]
        groups[category] = {
            "total": len(metrics),
            "stages": dict(Counter(item["stage"] for item in metrics)),
            "unit_unset_ids": [item["id"] for item in metrics if item["unit"] == "未設定"],
        }
        for item in metrics:
            name = " ".join(unicodedata.normalize("NFKC", item["name"]).split())
            names[(category, name)].append(item["id"])
    return {
        "total": len(index),
        "groups": groups,
        "unit_unset_ids": [mid for mid, item in index.items() if item["unit"] == "未設定"],
        "blank_unit_ids": [mid for mid, item in index.items() if not item["unit"].strip()],
        "supported_unit_unset_ids": [
            mid for mid, item in index.items() if item["supported"] and item["unit"] == "未設定"
        ],
        "same_category_name_candidates": [ids for ids in names.values() if len(ids) > 1],
        "scope": "Catalog metadata only; blank units and name candidates require review.",
    }


def compare_catalogs(before, after):
    old, new = validate_catalog(before), validate_catalog(after)
    changes = []
    for mid in sorted(old.keys() & new.keys()):
        fields = sorted(
            key
            for key in old[mid].keys() | new[mid].keys()
            if key not in old[mid] or key not in new[mid] or old[mid][key] != new[mid][key]
        )
        if fields:
            changes.append({"id": mid, "fields": fields})
    return {
        "added_ids": sorted(new.keys() - old.keys()),
        "removed_ids": sorted(old.keys() - new.keys()),
        "changed_metrics": changes,
        "changed_fields": dict(Counter(key for item in changes for key in item["fields"])),
        "unit_changes": [
            {"id": mid, "before": old[mid]["unit"], "after": new[mid]["unit"]}
            for mid in sorted(old.keys() & new.keys())
            if old[mid]["unit"] != new[mid]["unit"]
        ],
    }


def load_at(ref):
    sha = git("rev-parse", "--verify", "--end-of-options", ref + "^{commit}").decode().strip()
    return sha, json.loads(git("show", sha + ":world500_catalog.json"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ref", default="HEAD")
    parser.add_argument("--base")
    args = parser.parse_args()
    sha, data = load_at(args.ref)
    result = {"commit": sha, "audit": audit(data)}
    if args.base:
        old_sha, old_data = load_at(args.base)
        result["comparison"] = {"base": old_sha, **compare_catalogs(old_data, data)}
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
