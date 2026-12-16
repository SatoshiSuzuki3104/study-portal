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
from saved_series_routes import ADAPTER_ROUTES
from sea_quality_audit import POLICY as MARINE_POLICY
from space_weather_audit import UTC_DAILY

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


def saved_freshness(item, entry, cutoff):
    """Assess the returned series only. A metric-wide maximum cannot certify other routes."""
    row = item["latest_record"]
    if row is None:
        return {
            "state": item["status"]
            if item["supported"] or item["status"] == "query_error"
            else "unrouted"
        }
    source, kind = row["source_id"], row["data_type"]
    age = (cutoff - dt.date.fromisoformat(row["local_date"])).days
    result = {"age_days": age, "state": "policy_unknown"}
    routes = [route for route in entry["routes"] if route["source_id"] == source]
    metric = item.get("metric_id")
    evidence = ADAPTER_ROUTES.get((metric, source))
    if not routes and evidence:
        expected_kind, url = evidence
        routes = [{"data_kind": expected_kind}]
        result.update(route_evidence="adapter", source_document=url)
    if not routes:
        result["state"] = "unlisted_source"
    elif not any(route["data_kind"] == kind for route in routes):
        result["state"] = "unlisted_kind"
    elif source == "era5_climate510" and kind == "DERIVED":
        # Same JST release window as extra510.climate. Earlier dates warrant provenance review.
        result["expected_through"] = (cutoff - dt.timedelta(days=6)).isoformat()
        result["state"] = {5: "current", 6: "publication_window"}.get(
            age, "overdue" if age > 6 else "early_review"
        )
    elif source in {"usgs_world520", "usgs_japan520", "usgs_regions521"} and kind == "OBS":
        # Counts cover completed JST days. Maxima and medians can be undefined without events.
        if entry["unit"] == "件":
            result["expected_through"] = (cutoff - dt.timedelta(days=1)).isoformat()
            result["state"] = {0: "incomplete_day_review", 1: "current"}.get(
                age, "previous_day_pending" if age == 2 else "overdue"
            )
        else:
            result["state"] = "event_dependent"
    elif kind in {"FCST", "CALC"}:
        # Only target-date coverage is known, never forecast issue time or model freshness.
        result["state"] = kind.lower() + ("_covers_date" if age == 0 else "_earlier_date")
    elif metric in EVENT_METRICS:
        result["state"] = "event_dependent"
    elif source in MARINE_POLICY and MARINE_POLICY[source][0] == kind:
        apply_age_limit(result, MARINE_POLICY[source][2])
    elif source in {
        "jma_osaka_temp_live",
        "jma_osaka_daily",
        "jma_upper_air",
        "osaka_air_all_obs",
        "nra_air_dose_obs",
    }:
        # Operational thresholds, not provider guarantees. AIR follows air_quality_audit.
        apply_age_limit(result, 7 if source == "nra_air_dose_obs" else 2)
    elif metric and metric.startswith("SW."):
        # Date-only cutoff spans two UTC dates. Flag the ambiguous boundary for review.
        apply_age_limit(result, 2)
        if metric in UTC_DAILY and age == 3:
            result["state"] = "utc_boundary_review"
    return result


def apply_age_limit(result, days):
    result["review_after_days"] = days
    result["state"] = "age_review" if result["age_days"] > days else "within_age_limit"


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
        item["saved_freshness"] = saved_freshness(item, entries[mid], cutoff)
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
        "freshness_counts": dict(Counter(item["saved_freshness"]["state"] for item in metrics)),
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
    print("Saved series:", report["freshness_counts"])
    overdue = [
        item["metric_id"]
        for item in report["metrics"]
        if item["saved_freshness"]["state"] == "overdue"
    ]
    if overdue:
        print(
            "::warning::Saved dates overdue, check publication and collection: "
            + ", ".join(overdue)
        )
    review = [
        item["metric_id"]
        for item in report["metrics"]
        if item["saved_freshness"]["state"] in {"age_review", "unlisted_kind", "unlisted_source"}
    ]
    if review:
        print("::warning::Check stored dates or source identity: " + ", ".join(review))
    print("cadence:", json.dumps(report["cadence_counts"], ensure_ascii=False))
    print("period relation:", json.dumps(report["period_relation_counts"], ensure_ascii=False))
    for category, counts in report["categories"].items():
        print(category, json.dumps(counts, ensure_ascii=False))
    if report["status_counts"].get("query_error"):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
