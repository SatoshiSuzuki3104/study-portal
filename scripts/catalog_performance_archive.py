"""Local append-only catalog performance archive with checksum verification."""

import argparse
import hashlib
import json
import sqlite3
from pathlib import Path

if __package__:
    from .catalog_performance_history import normalize, summarize
else:
    from catalog_performance_history import normalize, summarize


def encode(record):
    payload = json.dumps(
        normalize(record), sort_keys=True, separators=(",", ":"), allow_nan=False
    )
    return payload, hashlib.sha256(payload.encode("utf-8")).hexdigest()


def append_records(path, records):
    prepared = []
    for record in records:
        payload, digest = encode(record)
        prepared.append((record["runId"], record["attempt"], payload, digest))
    with sqlite3.connect(path) as conn:
        conn.execute(
            "CREATE TABLE IF NOT EXISTS performance_runs ("
            "run_id INTEGER NOT NULL, attempt INTEGER NOT NULL, "
            "payload TEXT NOT NULL, digest TEXT NOT NULL, PRIMARY KEY (run_id, attempt))"
        )
        conn.execute("BEGIN IMMEDIATE")
        inserted = 0
        for run_id, attempt, payload, digest in prepared:
            existing = conn.execute(
                "SELECT payload, digest FROM performance_runs WHERE run_id=? AND attempt=?",
                (run_id, attempt),
            ).fetchone()
            if existing is not None:
                if existing != (payload, digest):
                    raise ValueError("conflicting or damaged run attempt")
                continue
            conn.execute(
                "INSERT INTO performance_runs VALUES (?, ?, ?, ?)",
                (run_id, attempt, payload, digest),
            )
            inserted += 1
        return inserted


def read_records(path):
    uri = Path(path).resolve().as_uri() + "?mode=ro"
    with sqlite3.connect(uri, uri=True) as conn:
        records = []
        for run_id, attempt, payload, digest in conn.execute(
            "SELECT run_id, attempt, payload, digest FROM performance_runs ORDER BY run_id, attempt"
        ):
            if hashlib.sha256(payload.encode("utf-8")).hexdigest() != digest:
                raise ValueError("archive checksum mismatch")
            record = json.loads(payload)
            if (record["runId"], record["attempt"]) != (run_id, attempt):
                raise ValueError("archive key mismatch")
            normalize(record)
            records.append(record)
        return records


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("database", type=Path)
    parser.add_argument("--import-json", type=Path)
    args = parser.parse_args()
    try:
        if args.import_json:
            records = json.loads(args.import_json.read_text(encoding="utf-8"))
            if not isinstance(records, list):
                raise ValueError("expected JSON array")
            count = append_records(args.database, records)
            print(json.dumps({"inserted": count}))
        else:
            print(json.dumps(summarize(read_records(args.database)), indent=2, allow_nan=False))
    except (OSError, sqlite3.Error, ValueError, TypeError, KeyError, OverflowError) as error:
        print(json.dumps({"status": "invalid", "reason": str(error)}))
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
