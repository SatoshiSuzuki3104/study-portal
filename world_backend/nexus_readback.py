"""Strict readback of public observation payloads after ingestion."""

import json
import os
import re
import urllib.parse
import urllib.request

import collect as c


def read_saved_rows(rows):
    """Read only the expected public observation IDs, never personal tables."""
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("server configuration missing")
    ids = [row["record_id"] for row in rows]
    if not ids or len(ids) > 100 or any(not re.fullmatch(r"[a-f0-9]{64}", i) for i in ids):
        raise ValueError("invalid readback IDs")
    params = urllib.parse.urlencode(
        {
            "select": "record_id,metric_id,source_id,location_id,local_date,data_type,payload",
            "record_id": "in.(" + ",".join(ids) + ")",
            "limit": len(ids),
        }
    )
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    req = urllib.request.Request(root + "/rest/v1/world500_records?" + params, headers=headers)
    with c.OPENER.open(req, timeout=30) as response:
        data = response.read(2_000_001)
        if response.status != 200 or len(data) > 2_000_000:
            raise ValueError("invalid readback response")
    return json.loads(data)


def verify_saved_rows(expected, saved):
    """Compare the original parsed payload with persisted values, not write counts."""
    if not isinstance(saved, list) or len(saved) != len(expected):
        raise ValueError("readback record count mismatch")
    by_id = {row["record_id"]: row for row in saved}
    if len(by_id) != len(expected):
        raise ValueError("duplicate readback IDs")
    keys = ("record_id", "metric_id", "source_id", "location_id", "local_date", "data_type")
    for row in expected:
        actual = by_id.get(row["record_id"])
        if actual is None or any(actual.get(k) != row[k] for k in keys):
            raise ValueError("readback identity mismatch")
        payload = actual.get("payload")
        if not isinstance(payload, dict):
            raise ValueError("readback payload absent")
        # An identical existing record retains the previous fetch timestamp.
        # Every other field, including original source URL and hash, must agree.
        if {k: v for k, v in payload.items() if k != "fetched_at"} != {
            k: v for k, v in row.items() if k != "fetched_at"
        }:
            raise ValueError("readback payload mismatch")
    return len(expected)


def ingest_verified(rows):
    changed = json.loads(c.db_request("rpc/world500_ingest", {"p_rows": rows}))
    if type(changed) is not int or not 0 <= changed <= len(rows):
        raise ValueError("invalid ingest count")
    return changed, verify_saved_rows(rows, read_saved_rows(rows))
