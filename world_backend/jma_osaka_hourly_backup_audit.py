"""Audit local evidence copies against an externally retained manifest, without repair."""

import argparse
import hashlib
import json
import re
import time
import zlib
from pathlib import Path

import jma_osaka_hourly_archive_capacity as archive
import jma_osaka_hourly_evidence as evidence

MAX_COMPRESSED = evidence.MAX_BUNDLE_BYTES + 65536
NAME = re.compile(r"[0-9a-f]{64}\.json\.gz")


def inspect(path):
    if path.is_symlink() or not path.is_file():
        raise ValueError("missing or unsafe evidence file")
    with path.open("rb") as handle:
        raw = handle.read(MAX_COMPRESSED + 1)
    bundle = archive.restore(raw)
    return {
        "sha256": hashlib.sha256(raw).hexdigest(),
        "bytes": len(raw),
        "date": bundle["snapshot"]["date"],
        "original_sha256": bundle["snapshot"]["raw_sha256"],
    }


def inventory(directory):
    if not directory.is_dir() or directory.is_symlink():
        raise ValueError("invalid archive directory")
    entries = {}
    for path in sorted(directory.iterdir()):
        if not NAME.fullmatch(path.name):
            raise ValueError("unexpected archive entry")
        item = inspect(path)
        if path.name != item["sha256"] + ".json.gz":
            raise ValueError("content-addressed filename mismatch")
        entries[path.name] = item
    if not entries:
        raise ValueError("empty evidence archive")
    return {"schema": "jma-hourly-backup-manifest-v1", "entries": entries}


def audit(primary, backup, manifest, budget_bytes=None):
    if budget_bytes is not None and (type(budget_bytes) is not int or budget_bytes <= 0):
        raise ValueError("positive byte budget required")
    if manifest.get("schema") != "jma-hourly-backup-manifest-v1":
        raise ValueError("invalid manifest schema")
    entries = manifest["entries"]
    if not entries or any(not NAME.fullmatch(name) for name in entries):
        raise ValueError("empty or invalid manifest entries")
    if primary.resolve() == backup.resolve():
        raise ValueError("primary and backup must be distinct directories")
    if any(root.is_symlink() or not root.is_dir() for root in (primary, backup)):
        raise ValueError("invalid archive directory")
    results = {}
    for label, root in (("primary", primary), ("backup", backup)):
        started = time.perf_counter()
        records = {}
        verified_bytes = 0
        for name, expected in entries.items():
            try:
                observed = inspect(root / name)
                if observed != expected or name != observed["sha256"] + ".json.gz":
                    raise ValueError("manifest mismatch")
                records[name] = "VERIFIED"
                verified_bytes += observed["bytes"]
            except (ValueError, OSError, EOFError, TypeError, KeyError, zlib.error):
                records[name] = "MISSING_OR_INVALID"
        unexpected = sorted(path.name for path in root.iterdir() if path.name not in entries)
        results[label] = {
            "records": records,
            "unexpected": unexpected,
            "verified_bytes": verified_bytes,
            "verification_seconds": round(time.perf_counter() - started, 6),
        }
    restorable = sum(results["backup"]["records"][name] == "VERIFIED" for name in entries)
    complete = all(
        not item["unexpected"] and all(s == "VERIFIED" for s in item["records"].values())
        for item in results.values()
    )
    total = sum(item["verified_bytes"] for item in results.values())
    capacity_status = "UNCONFIGURED"
    if budget_bytes is not None:
        capacity_status = "REVIEW" if total > budget_bytes else "WITHIN_BUDGET"
        if not complete and capacity_status == "WITHIN_BUDGET":
            capacity_status = "INCOMPLETE"
    return {
        "status": "VERIFIED" if complete and capacity_status != "REVIEW" else "REVIEW",
        "verified_compressed_bytes": total,
        "budget_bytes": budget_bytes,
        "capacity_status": capacity_status,
        "capacity_excludes_unverified_files_and_storage_overhead": True,
        "verification_time_is_not_disaster_recovery_time": True,
        "expected_bundles": len(entries),
        "verified_backup_bundles": restorable,
        "copies": results,
        "production_write": False,
        "manifest_external_trust_required": True,
        "independent_failure_domain_not_verified": True,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    build = sub.add_parser("inventory")
    build.add_argument("directory", type=Path)
    check = sub.add_parser("audit")
    check.add_argument("primary", type=Path)
    check.add_argument("backup", type=Path)
    check.add_argument("manifest", type=Path)
    check.add_argument("--budget-bytes", type=int)
    args = parser.parse_args()
    if args.command == "inventory":
        result = inventory(args.directory)
    else:
        manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
        result = audit(args.primary, args.backup, manifest, args.budget_bytes)
    print(json.dumps(result, ensure_ascii=False))
    if result.get("status") == "REVIEW":
        raise SystemExit("archive verification failed")


if __name__ == "__main__":
    main()
