"""Read-only catalog-wide saved-record presence, independent of collection logs."""

import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import datetime as dt
import json
import os
from pathlib import Path
import re
import urllib.parse
import urllib.request

from nexus_catalog import load_catalog, validate_catalog

JST = dt.timezone(dt.timedelta(hours=9))
KINDS = {"OBS", "FCST", "CALC", "ANALYSIS", "DERIVED"}


def fetch_latest(metric_id, cutoff):
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("server configuration missing")
    if not re.fullmatch(r"[A-Z]+\.\d+", metric_id):
        raise ValueError("invalid metric ID")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    params = {
        "select": "metric_id,local_date,source_id,data_type",
        "metric_id": "eq." + metric_id,
        "local_date": "lte." + cutoff.isoformat(),
        "order": "local_date.desc,record_id.asc",
        "limit": 1,
    }
    request = urllib.request.Request(
        root + "/rest/v1/world500_records?" + urllib.parse.urlencode(params),
        headers=headers,
    )
    with urllib.request.urlopen(request, timeout=12) as response:
        return json.load(response)


def inspect_metric(item, cutoff, fetch):
    mid = item["id"]
    result = {
        "metric_id": mid,
        "category": item["category"],
        "period_type": item.get("period_type"),
        "supported": item["supported"],
        "latest_record": None,
        "publication_deadline_status": "not_verified",
    }
    try:
        rows = fetch(mid, cutoff)
        if not isinstance(rows, list) or len(rows) > 1:
            raise ValueError("invalid query response")
        if not rows:
            result["status"] = "no_record_as_of"
            return result
        row = rows[0]
        day = dt.date.fromisoformat(row["local_date"])
        if (
            row["metric_id"] != mid
            or day > cutoff
            or day.isoformat() != row["local_date"]
            or row["data_type"] not in KINDS
            or not re.fullmatch(r"[a-zA-Z0-9_-]+", row["source_id"])
        ):
            raise ValueError("invalid record metadata")
        result["latest_record"] = {
            field: row[field] for field in ("local_date", "source_id", "data_type")
        }
        result["status"] = "record_present"
    except Exception as exc:
        result.update(status="query_error", reason=type(exc).__name__)
    return result


def coverage(catalog, cutoff, fetch=fetch_latest):
    index = validate_catalog(catalog)
    with ThreadPoolExecutor(max_workers=4) as pool:
        metrics = list(pool.map(lambda item: inspect_metric(item, cutoff, fetch), index.values()))
    categories = {}
    for item in metrics:
        counts = categories.setdefault(item["category"], Counter())
        counts[item["status"]] += 1
        counts["total"] += 1
    return {
        "as_of_date": cutoff.isoformat(),
        "scope": "record metadata on or before cutoff; not numeric validity, freshness or completeness",
        "metric_count": len(metrics),
        "status_counts": dict(Counter(item["status"] for item in metrics)),
        "categories": {category: dict(counts) for category, counts in categories.items()},
        "metrics": metrics,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", default="world-saved-coverage.json")
    args = parser.parse_args()
    report = coverage(load_catalog(), dt.datetime.now(JST).date())
    Path(args.output).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print("metric count:", report["metric_count"])
    print(json.dumps(report["status_counts"], ensure_ascii=False))
    for category, counts in report["categories"].items():
        print(category, json.dumps(counts, ensure_ascii=False))
    if report["status_counts"].get("query_error"):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
