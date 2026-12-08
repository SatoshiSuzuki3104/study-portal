"""Read-only audit of all 49 earthquake and geophysics metric routes."""

import datetime as dt
import json
import math
import os
from pathlib import Path
import re
import urllib.parse
import urllib.request
from collections import Counter

from collect import OPENER
from nexus_core import JST

ROOT = Path(__file__).resolve().parents[1]
# Actual adapter source IDs; four legacy catalog candidates are inconsistent.
USGS_BASE = {"EQ.01", "EQ.05", "EQ.08", "EQ.09"}
DERIVED = {"EQ.03", "EQ.04", "EQ.06", "EQ.07", "EQ.10", "EQ.11", "EQ.12", "EQ.14"}
TEXT_METRICS = {"EQ.07", "EQ.09", "EQ.11", "EQ.12"}
NOT_APPLICABLE = {"EQ.05", "EQ.08", "EQ.09"}
HOSTS = {
    "usgs": {"earthquake.usgs.gov"},
    "jma": {"www.data.jma.go.jp", "www.jma.go.jp"},
    "iers": {"data.iers.org"},
}


def catalog():
    data = json.loads((ROOT / "world500_catalog.json").read_text(encoding="utf-8"))
    metrics = [item for item in data["metrics"] if item["id"].startswith("EQ.")]
    if sorted(item["id"] for item in metrics) != [f"EQ.{i:02}" for i in range(1, 50)]:
        raise ValueError("EQ catalog must contain exactly EQ.01–EQ.49")
    return metrics


def expected_source(metric):
    return "usgs" if metric["id"] in USGS_BASE else metric["candidate_source"]


def assess(metric, row, today):
    if row is None:
        return "NO_SAVED_RECORD"
    metric_id = metric["id"]
    source = expected_source(metric)
    kind = "DERIVED" if metric_id in DERIVED else "OBS"
    payload = row.get("payload")
    if not isinstance(payload, dict):
        return "INVALID"
    for key in ("record_id", "metric_id", "source_id", "data_type", "location_id", "local_date"):
        if not row.get(key) or row[key] != payload.get(key):
            return "INVALID"
    if row["metric_id"] != metric_id or row["source_id"] != source or row["data_type"] != kind:
        return "INVALID"
    if payload.get("canonical_unit") != metric["unit"]:
        return "INVALID"
    try:
        day = dt.date.fromisoformat(row["local_date"])
        fetched = dt.datetime.fromisoformat(payload["fetched_at"].replace("Z", "+00:00"))
        url = urllib.parse.urlparse(payload["source_url"])
    except (KeyError, TypeError, ValueError, AttributeError):
        return "INVALID"
    if day > today or fetched.tzinfo is None:
        return "INVALID"
    if url.scheme != "https" or url.hostname not in HOSTS.get(source.split("_")[0], set()):
        return "INVALID"
    if not re.fullmatch(r"[0-9a-f]{64}", str(payload.get("raw_hash", ""))):
        return "INVALID"
    value = payload.get("value_numeric")
    text = payload.get("value_text")
    coverage = payload.get("coverage") or {}
    if not isinstance(coverage, dict):
        return "INVALID"
    if payload.get("status") == "NOT_APPLICABLE":
        if metric_id not in NOT_APPLICABLE or value is not None or coverage.get("events") != 0:
            return "INVALID"
        return "NO_EVENT" if coverage.get("complete_time_window") is True else "PARTIAL_NO_EVENT"
    if metric_id in TEXT_METRICS:
        if value is not None or not isinstance(text, str) or not text.strip():
            return "INVALID"
    elif type(value) not in (int, float) or not math.isfinite(value) or text is not None:
        return "INVALID"
    if metric["unit"] == "件" and (value < 0 or value != int(value)):
        return "INVALID"
    if metric_id in {"EQ.11", "EQ.12"}:
        if payload.get("extra", {}).get("not_current_warning_status") is not True:
            return "INVALID"
        return "PUBLISHED_HISTORY"
    if metric_id == "EQ.10":
        if value not in (1, 2, 3, 4):
            return "INVALID"
        return "PUBLISHED_HISTORY"
    if metric_id == "EQ.14":
        return "STATUS_SNAPSHOT" if value in (1, 2, 3, 4, 5) else "INVALID"
    if metric_id == "EQ.15":
        extra = payload.get("extra", {})
        if extra.get("bulletin_a_flag") != "I" or extra.get("not_final") is not True:
            return "INVALID"
        return "PROVISIONAL_UTC"
    return "VALUE" if coverage.get("complete_time_window") is True else "PARTIAL_VALUE"


def latest_row(metric, today, root, headers):
    params = {
        "select": "record_id,metric_id,source_id,data_type,location_id,local_date,payload",
        "metric_id": "eq." + metric["id"],
        "source_id": "eq." + expected_source(metric),
        "local_date": "lte." + today.isoformat(),
        "order": "local_date.desc,fetched_at.desc,record_id.asc",
        "limit": 1,
    }
    request = urllib.request.Request(
        root + "/rest/v1/world500_records?" + urllib.parse.urlencode(params), headers=headers
    )
    with OPENER.open(request, timeout=30) as response:
        rows = json.load(response)
    if not isinstance(rows, list) or len(rows) > 1:
        raise ValueError("unexpected readback response")
    return rows[0] if rows else None


def main():
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("DB read credentials not configured")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    today = dt.datetime.now(JST).date()
    counts = Counter()
    for metric in catalog():
        source = expected_source(metric)
        try:
            row = latest_row(metric, today, root, headers)
            status = assess(metric, row, today)
        except Exception as exc:
            print(metric["id"], "QUERY_OR_VALIDATION_ERROR", type(exc).__name__)
            counts["QUERY_OR_VALIDATION_ERROR"] += 1
            continue
        counts[status] += 1
        day = row["local_date"] if row else "-"
        print(metric["id"], source, day, status)
        if source != metric["candidate_source"]:
            print(metric["id"], "CATALOG_SOURCE_MISMATCH", metric["candidate_source"], source)
    print("EQ inventory (49 routes, no writes):", json.dumps(dict(sorted(counts.items()))))
    if counts["INVALID"] or counts["QUERY_OR_VALIDATION_ERROR"]:
        raise SystemExit("EQ inventory detected invalid records or unresolved queries")


if __name__ == "__main__":
    main()
