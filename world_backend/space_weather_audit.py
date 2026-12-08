"""Read-only daily audit of stored SW.01–41 records; never ingest or repair data."""

import argparse
import datetime as dt
import json
import math
import os
from pathlib import Path
import re
import urllib.parse
import urllib.request

from nexus_core import JST, UTC

ROOT = Path(__file__).resolve().parents[1]
IDS = tuple(f"SW.{i:02d}" for i in range(1, 42))
# These classifications require a separate migration of historic record identities.
KIND_REVIEW = {
    "SW.11": "DERIVED: proton pressure calculated from speed and density",
    "SW.12": "ANALYSIS: NOAA estimated Kp, not definitive Kp",
    "SW.13": "DERIVED/ANALYSIS: maximum of estimated Kp intervals",
    "SW.15": "DERIVED: G class calculated from estimated Kp",
    "SW.26": "DERIVED: mean calculated proton pressure",
    "SW.32": "DERIVED: fraction of valid southward Bz samples",
}
UTC_DAILY = {"SW.01", "SW.02", "SW.05", *IDS[32:]}


def manifest():
    ledger = json.loads((ROOT / "world502_ledger.json").read_text(encoding="utf-8"))
    routes = {item["metric_id"]: item["routes"] for item in ledger if item["category"] == "SW"}
    if set(routes) != set(IDS) or any(not route for route in routes.values()):
        raise ValueError("SW manifest is incomplete")
    return routes


def date_of(value):
    return dt.date.fromisoformat(value)


def timestamp(value):
    parsed = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        raise ValueError("Timezone missing")
    return parsed.astimezone(UTC)


def inspect_record(row, metric, routes, now):
    p = row.get("payload")
    if not isinstance(p, dict):
        return "missing payload"
    for key in ("record_id", "metric_id", "source_id", "location_id", "data_type", "local_date"):
        if not row.get(key) or row[key] != p.get(key):
            return "identity mismatch: " + key
    if row["metric_id"] != metric:
        return "wrong metric"
    if not any(
        r["source_id"] == row["source_id"]
        and r["data_kind"] == row["data_type"]
        and r["unit"] == p.get("canonical_unit")
        for r in routes
    ):
        return "route, type or unit mismatch"
    try:
        day = date_of(row["local_date"])
        start, end = timestamp(p["valid_from"]), timestamp(p["valid_to"])
        fetched = timestamp(p["fetched_at"])
        if day > now.astimezone(JST).date() or start > now or end < start or fetched > now:
            return "invalid or future timestamps"
        if timestamp(row["fetched_at"]) != fetched:
            return "fetch timestamp mismatch"
    except (KeyError, TypeError, ValueError, AttributeError):
        return "invalid timestamps"
    value = p.get("value_numeric")
    if value is None:
        value = p.get("value_text")
        if not isinstance(value, str) or not value.strip():
            return "missing value"
    elif isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        return "invalid numeric value"
    url = p.get("source_url")
    if not isinstance(url, str) or not url.startswith(("https://", "http://")):
        return "missing source URL"
    if not re.fullmatch(r"[0-9a-f]{64}", str(p.get("raw_hash", ""))):
        return "missing raw SHA256"
    if re.search(r"欠測|INVALID|MISSING|REJECTED", str(p.get("quality_flag", "")), re.I):
        return "rejected quality"
    return None


def assess(metric, rows, routes, now, limit=100):
    result = {"metric_id": metric, "status": "missing", "examined": len(rows)}
    if metric in KIND_REVIEW:
        result["kind_review"] = KIND_REVIEW[metric]
    if not rows:
        return result
    latest = rows[0]
    problem = inspect_record(latest, metric, routes, now)
    if problem:
        result.update(status="invalid", reason=problem)
        return result
    p = latest["payload"]
    # Compare the provider's UTC day for UTC daily products; allow two days of
    # publication latency. Other records use their existing JST storage day.
    base = now.astimezone(UTC if metric in UTC_DAILY else JST).date()
    age = (base - date_of(latest["local_date"])).days
    result.update(
        status="stale" if age > 2 else "stored",
        local_date=latest["local_date"],
        age_days=age,
        source_id=latest["source_id"],
        data_type=latest["data_type"],
        unit=p["canonical_unit"],
        value=p.get("value_numeric") if p.get("value_numeric") is not None else p["value_text"],
        valid_from=p["valid_from"],
        fetched_at=p["fetched_at"],
        source_url=p["source_url"],
        raw_hash=p["raw_hash"],
        record_id=latest["record_id"],
        truncated=len(rows) >= limit,
    )
    if metric == "SW.20":
        elapsed = now - timestamp(p["valid_from"])
        result["snapshot_age_hours"] = round(elapsed.total_seconds() / 3600, 2)
        if elapsed > dt.timedelta(hours=30):
            result["status"] = "stale"
    return result


def fetch_records(metric, now):
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("server configuration missing")
    if metric not in IDS:
        raise ValueError("unknown metric")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    day = now.astimezone(JST).date()
    query = urllib.parse.urlencode(
        {
            "metric_id": "eq." + metric,
            "local_date": "gte." + (day - dt.timedelta(days=30)).isoformat(),
            "and": "(local_date.lte." + day.isoformat() + ")",
            "select": "record_id,metric_id,source_id,location_id,data_type,local_date,fetched_at,payload",
            "order": "local_date.desc,fetched_at.desc,record_id.asc",
            "limit": 100,
        }
    )
    request = urllib.request.Request(root + "/rest/v1/world500_records?" + query, headers=headers)
    with urllib.request.urlopen(request, timeout=20) as response:
        rows = json.load(response)
    if not isinstance(rows, list):
        raise ValueError("invalid database response")
    return rows


def audit(now, fetch=fetch_records):
    routes = manifest()
    results = []
    for metric in IDS:
        try:
            result = assess(metric, fetch(metric, now), routes[metric], now)
        except Exception as exc:
            # Do not include request URLs, headers or secrets in error output.
            result = {"metric_id": metric, "status": "query_error", "reason": type(exc).__name__}
        results.append(result)
    counts = {
        status: sum(row["status"] == status for row in results)
        for status in ("stored", "stale", "missing", "invalid", "query_error")
    }
    return {
        "checked_at": now.isoformat(),
        "scope": "latest stored record per SW metric; 30-day window; not raw-source revalidation",
        "counts": counts,
        "metrics": results,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", default="space-weather-audit.json")
    args = parser.parse_args()
    report = audit(dt.datetime.now(UTC))
    Path(args.output).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report["counts"], ensure_ascii=False))
    for row in report["metrics"]:
        print(row["metric_id"], row["status"], row.get("local_date", ""), row.get("reason", ""))
    if report["counts"]["stored"] != len(IDS):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
