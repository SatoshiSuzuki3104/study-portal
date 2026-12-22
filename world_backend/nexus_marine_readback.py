"""Shared marine post-ingest semantic readback, without modifying saved rows."""

from collections import Counter
import json
import os
import re
import urllib.parse
import urllib.request


def verify_saved(expected, actual):
    """Compare the complete semantic payload; idempotent ingest may retain old fetch metadata."""
    ignored = {"fetched_at", "raw_hash", "source_url"}
    wanted = {r["record_id"]: r for r in expected}
    found = {r["record_id"]: r["payload"] for r in actual}
    if len(expected) != len(wanted) or len(actual) != len(found) or set(wanted) != set(found):
        raise ValueError("DB readback identity mismatch")
    for key, row in wanted.items():
        # The REST request serializes tuples as JSON arrays. Compare wire values,
        # not Python-only container types; do not ignore changed scientific fields.
        wire = json.loads(json.dumps(row, allow_nan=False))
        expected_payload = {k: v for k, v in wire.items() if k not in ignored}
        actual_payload = {k: v for k, v in found[key].items() if k not in ignored}
        if expected_payload != actual_payload:
            fields = sorted(
                k
                for k in expected_payload.keys() | actual_payload.keys()
                if k not in expected_payload
                or k not in actual_payload
                or expected_payload[k] != actual_payload[k]
            )
            raise ValueError("DB readback value or provenance mismatch: " + ", ".join(fields))
    return len(found)


def readback(rows, opener, verify=verify_saved, *, report_source=True):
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
        with opener.open(req, timeout=30) as response:
            actual = json.load(response)
        count += verify(batch, actual)
    if not report_source:
        return count
    for source in sorted({r["source_id"] for r in rows}):
        metrics = Counter(r["metric_id"] for r in rows if r["source_id"] == source)
        print("SEA_READBACK_RESULT", json.dumps({"source": source, "metrics": metrics}))
    return count


def audit_marine_rows(rows, read_rows):
    """Verify only marine records; leave unrelated source families untouched."""
    marine = [r for r in rows if r["metric_id"].startswith("SEA.")]
    if not marine:
        return 0
    count = read_rows(marine)
    print("DB marine readback verified", count, "metrics", sorted({r["metric_id"] for r in marine}))
    return count
