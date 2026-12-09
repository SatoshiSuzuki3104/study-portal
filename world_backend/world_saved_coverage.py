"""Read-only catalog-wide saved-record presence, independent of collection logs."""

import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import datetime as dt
import json
import os
from pathlib import Path
import re
import time
import urllib.parse
import urllib.request

from nexus_catalog import load_catalog, validate_catalog
from world_operations_audit import catalog_consistency

JST = dt.timezone(dt.timedelta(hours=9))
AUDIT_BUDGET_SECONDS = 300
MAX_RESPONSE_BYTES = 16_384
KINDS = {"OBS", "FCST", "CALC", "ANALYSIS", "DERIVED"}
LEDGER_PATH = Path(__file__).resolve().parents[1] / "world502_ledger.json"
EVENT_METRICS = {
    "BIO.01",
    "BIO.02",
    "BIO.03",
    "BIO.04",
    "BIO.05",
    "EQ.10",
    "EQ.11",
    "EQ.12",
}
OBSERVATION_TIME_RESOLUTIONS = {
    "採水時刻別",
    "観測時刻別",
    "緯度2.5度・経度5度・瞬時値",
    "時別・日内最新",
}


def cadence(item, entry):
    resolution = entry.get("resolution", "")
    if item.get("period_type") == "year":
        return "annual"
    if item.get("period_type") == "month":
        return "monthly"
    if item["id"] in EVENT_METRICS:
        return "event_based"
    if resolution == "月次採水":
        return "monthly_sampling"
    if resolution in OBSERVATION_TIME_RESOLUTIONS:
        return "observation_time"
    if resolution == "観測日・日次掲載範囲・JST正午計算":
        return "mixed"
    if "日次" in resolution or resolution.startswith("日単位") or resolution == "日別流域平均":
        return "daily_basis"
    return "unknown"


def assess_period(item, entry, record, cutoff):
    # Calendar distance is a descriptive comparison, not a provider publication deadline.
    frequency = cadence(item, entry)
    result = {
        "cadence": frequency,
        "resolution": entry.get("resolution"),
        "publication_rule": entry.get("publication_rule"),
        "reference_period_end": None,
        "period_relation": "not_applicable",
        "publication_deadline_status": "not_verified",
    }
    if frequency == "annual":
        reference = dt.date(cutoff.year, 1, 1) - dt.timedelta(days=1)
    elif frequency == "monthly":
        reference = cutoff.replace(day=1) - dt.timedelta(days=1)
    else:
        return result
    result["reference_period_end"] = reference.isoformat()
    if record is None:
        result["period_relation"] = "no_record_checked"
        return result
    day = dt.date.fromisoformat(record["local_date"])
    result["period_relation"] = (
        "at_or_after_reference" if day >= reference else "earlier_than_reference"
    )
    return result


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class AuditBudgetExceededError(TimeoutError):
    pass


OPENER = urllib.request.build_opener(NoRedirect())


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
    with OPENER.open(request, timeout=12) as response:
        raw = response.read(MAX_RESPONSE_BYTES + 1)
        if response.status != 200 or len(raw) > MAX_RESPONSE_BYTES:
            raise ValueError("invalid metadata response")
        return json.loads(raw)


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


def coverage(catalog, cutoff, fetch=fetch_latest, ledger=None, *, clock=time.monotonic):
    index = validate_catalog(catalog)
    if ledger is None:
        ledger = json.loads(LEDGER_PATH.read_text(encoding="utf-8"))
    consistency = catalog_consistency(catalog, ledger)
    if consistency["issues"]:
        raise ValueError("catalog and operation ledger mismatch")
    entries = {item["metric_id"]: item for item in ledger}
    started = clock()

    def bounded_fetch(metric_id, date):
        if clock() - started >= AUDIT_BUDGET_SECONDS:
            raise AuditBudgetExceededError("audit request-start budget exhausted")
        return fetch(metric_id, date)

    with ThreadPoolExecutor(max_workers=4) as pool:
        metrics = list(
            pool.map(lambda item: inspect_metric(item, cutoff, bounded_fetch), index.values())
        )
    categories = {}
    for item in metrics:
        mid = item["metric_id"]
        item["period_assessment"] = assess_period(
            index[mid], entries[mid], item["latest_record"], cutoff
        )
        if item["status"] == "query_error":
            item["period_assessment"]["period_relation"] = "query_error"
        counts = categories.setdefault(item["category"], Counter())
        counts[item["status"]] += 1
        counts["total"] += 1
    return {
        "as_of_date": cutoff.isoformat(),
        "scope": "record metadata on or before cutoff; not numeric validity, freshness or completeness",
        "metric_count": len(metrics),
        "request_start_budget_seconds": AUDIT_BUDGET_SECONDS,
        "budget_exhausted_count": sum(
            item.get("reason") == "AuditBudgetExceededError" for item in metrics
        ),
        "status_counts": dict(Counter(item["status"] for item in metrics)),
        "categories": {category: dict(counts) for category, counts in categories.items()},
        "cadence_counts": dict(Counter(item["period_assessment"]["cadence"] for item in metrics)),
        "period_relation_counts": dict(
            Counter(item["period_assessment"]["period_relation"] for item in metrics)
        ),
        "metrics": metrics,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", default="world-saved-coverage.json")
    args = parser.parse_args()
    report = coverage(load_catalog(), dt.datetime.now(JST).date())
    Path(args.output).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print("metric count:", report["metric_count"])
    print("budget exhausted:", report["budget_exhausted_count"])
    print(json.dumps(report["status_counts"], ensure_ascii=False))
    print("cadence:", json.dumps(report["cadence_counts"], ensure_ascii=False))
    print("period relation:", json.dumps(report["period_relation_counts"], ensure_ascii=False))
    for category, counts in report["categories"].items():
        print(category, json.dumps(counts, ensure_ascii=False))
    if report["status_counts"].get("query_error"):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
