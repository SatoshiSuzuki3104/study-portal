"""Shared marine post-ingest semantic readback, without modifying saved rows."""

from collections import Counter
import json
import os
import re
import urllib.parse
import urllib.request

import collect as c


def verify_saved(expected, actual):
    """Compare the complete semantic payload; idempotent ingest may retain old fetch metadata."""
    ignored = {"fetched_at", "raw_hash", "source_url"}
    wanted = {r["record_id"]: r for r in expected}
    found = {r["record_id"]: r["payload"] for r in actual}
    if len(expected) != len(wanted) or len(actual) != len(found) or set(wanted) != set(found):
        raise ValueError("DB readback identity mismatch")
    for key, row in wanted.items():
        if {k: v for k, v in row.items() if k not in ignored} != {
            k: v for k, v in found[key].items() if k not in ignored
        }:
            raise ValueError("DB readback value or provenance mismatch")
    return len(found)


def readback(rows):
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("DB read credentials not configured")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    count = 0
    for i in range(0, len(rows), 50):
        batch = rows[i : i + 50]
        params = {
            "select": "record_id,payload",
            "record_id": "in.(" + ",".join(r["record_id"] for r in batch) + ")",
        }
        url = root + "/rest/v1/world500_records?" + urllib.parse.urlencode(params)
        req = urllib.request.Request(url, headers=headers)
        with c.OPENER.open(req, timeout=30) as response:
            actual = json.load(response)
        count += verify_saved(batch, actual)
    for source in sorted({r["source_id"] for r in rows}):
        metrics = Counter(r["metric_id"] for r in rows if r["source_id"] == source)
        print("SEA_READBACK_RESULT", json.dumps({"source": source, "metrics": metrics}))
    return count


def audit_marine_rows(rows):
    """Verify only marine records; leave unrelated source families untouched."""
    marine = [r for r in rows if r["metric_id"].startswith("SEA.")]
    if not marine:
        return 0
    count = readback(marine)
    print("DB marine readback verified", count, "metrics", sorted({r["metric_id"] for r in marine}))
    return count
