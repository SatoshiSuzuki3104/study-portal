"""Read-only operational evidence for the existing world observation ledger."""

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
from nexus_core import UTC

ROOT = Path(__file__).resolve().parents[1]
BACKFILL_SOURCES = {"om_archive", "om_hourly_archive", "om_cities_archive", "usgs"}


def timestamp(value):
    parsed = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        raise ValueError("timezone missing")
    return parsed.astimezone(UTC)


def diagnostic_signals(message):
    """Return only allowlisted labels; never persist arbitrary provider error text."""
    if message is None or message == "":
        return []
    if not isinstance(message, str):
        raise ValueError("invalid log error field")
    signals = []
    http = r"\b(?:HTTPError[: ]+HTTP Error |HTTP_)"
    checks = (
        ("provider_dates_unavailable", r"CPC CDAS dates not yet available:"),
        ("provider_invalid_or_missing", r"CPC CDAS missing/invalid values:"),
        ("license_hold", r"license hold; not saved"),
        (
            "no_values_in_window",
            r"no values in window:|no valid annual values|no valid records",
        ),
        ("invalid_numeric", r"invalid numeric value"),
        ("http_rate_limit", http + r"429\b"),
        ("http_access", http + r"(401|403)\b"),
        ("http_not_found", http + r"404\b"),
        ("http_server", http + r"5[0-9]{2}\b"),
        ("transport_error", r"\b(URLError|TimeoutError|ConnectionError|TIMEOUT|NETWORK_ERROR)\b"),
        ("readback_payload_mismatch", r"\bREADBACK_PAYLOAD_MISMATCH\b"),
    )
    for label, pattern in checks:
        if re.search(pattern, message, re.IGNORECASE):
            signals.append(label)
    return signals or ["unclassified_message"]


def source_diagnostics(result, now):
    latest = result.get("latest")
    if result["status"] == "query_error":
        state = "audit_query_failed"
    elif latest is None:
        state = "no_log"
    elif latest["status"] == "success":
        state = "success_positive" if latest["accepted"] > 0 else "success_zero"
    elif latest["status"] in {"partial", "failed"}:
        state = latest["status"] + ("_positive" if latest["accepted"] > 0 else "_zero")
    else:
        state = "unknown"
    return {
        "state": state,
        "signals": latest.get("diagnostic_signals", []) if latest else [],
        "hours_since_attempt": (
            int((now - timestamp(latest["end_at"])).total_seconds() // 3600) if latest else None
        ),
        "publication_deadline_status": "not_verified",
    }


def check_log(rows, source, now, accepted_only=False):
    if not isinstance(rows, list) or len(rows) > 1:
        raise ValueError("invalid query response")
    if not rows:
        return None
    row = rows[0]
    if row["source_id"] != source or timestamp(row["end_at"]) > now:
        raise ValueError("source or timestamp mismatch")
    if type(row["accepted"]) is not int or row["accepted"] < 0:
        raise ValueError("invalid accepted count")
    if accepted_only and (row["status"] != "success" or row["accepted"] == 0):
        raise ValueError("invalid accepted success")
    return {
        "end_at": row["end_at"],
        "status": row["status"],
        "accepted": row["accepted"],
        "diagnostic_signals": diagnostic_signals(row.get("error")),
    }


def fetch_log(source, accepted_only, now):
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("server configuration missing")
    if not re.fullmatch(r"[a-zA-Z0-9_-]+", source):
        raise ValueError("invalid source ID")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    params = {
        "select": "source_id,end_at,status,accepted,error",
        "source_id": "eq." + source,
        "end_at": "lte." + now.isoformat(),
        "order": "end_at.desc,run_id.asc",
        "limit": 1,
    }
    if accepted_only:
        params.update(status="eq.success", accepted="gt.0")
    url = root + "/rest/v1/world500_runs?" + urllib.parse.urlencode(params)
    request = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(request, timeout=12) as response:
        return json.load(response)


def inspect_source(source, now, fetch):
    result = {"source_id": source}
    try:
        latest = check_log(fetch(source, False), source, now)
        accepted = check_log(fetch(source, True), source, now, accepted_only=True)
        if accepted and (not latest or timestamp(accepted["end_at"]) > timestamp(latest["end_at"])):
            raise ValueError("inconsistent log snapshots")
        result.update(latest=latest, last_accepted=accepted)
        result["status"] = (
            "no_log"
            if latest is None
            else latest["status"]
            if latest["status"] in {"success", "partial", "failed"}
            else "unknown"
        )
        result["hours_since_accepted"] = (
            int((now - timestamp(accepted["end_at"])).total_seconds() // 3600) if accepted else None
        )
    except Exception as exc:
        result.update(status="query_error", reason=type(exc).__name__)
    result["diagnostics"] = source_diagnostics(result, now)
    return result


def metric_metadata(item):
    routes = item["routes"]
    groups = {}
    for route in routes:
        key = (route["data_kind"], route["unit"])
        groups.setdefault(key, set()).add(route["source_id"])
    alternatives = [
        {"data_kind": kind, "unit": unit, "sources": sorted(sources)}
        for (kind, unit), sources in sorted(groups.items())
        if len(sources) > 1
    ]
    history = sorted(
        {
            route["source_id"]
            for route in routes
            if route["source_id"] in BACKFILL_SOURCES and route["data_kind"] != "FCST"
        }
    )
    return {
        "metric_id": item["metric_id"],
        "category": item["category"],
        "implementation_state": item["implementation_state"],
        "resolution": item.get("resolution"),
        "publication_rule": item.get("publication_rule"),
        "backfill_policy": item.get("backfill_policy"),
        "routes": sorted({route["source_id"] for route in routes}),
        "historical_job_source_candidates": history,
        "same_kind_unit_source_candidates": alternatives,
        "publication_deadline_status": "not_verified",
    }


def catalog_consistency(catalog, ledger):
    index = validate_catalog(catalog)
    by_id = {item["metric_id"]: item for item in ledger}
    issues = []
    if len(by_id) != len(ledger):
        issues.append({"issue": "duplicate_ledger_ids"})
    for mid in sorted(index.keys() - by_id.keys()):
        issues.append({"metric_id": mid, "issue": "missing_ledger_entry"})
    for mid in sorted(by_id.keys() - index.keys()):
        issues.append({"metric_id": mid, "issue": "unknown_ledger_entry"})
    fields = (
        ("name", "name"),
        ("category", "category"),
        ("stage", "implementation_state"),
        ("unit", "unit"),
    )
    for mid in sorted(index.keys() & by_id.keys()):
        item, entry = index[mid], by_id[mid]
        for left, right in fields:
            if item[left] != entry.get(right):
                issues.append({"metric_id": mid, "issue": "field_mismatch", "field": left})
        if item["supported"] != bool(entry.get("routes")):
            issues.append({"metric_id": mid, "issue": "route_support_mismatch"})
    return {"catalog_count": len(index), "ledger_count": len(ledger), "issues": issues}


def operation_followup(metrics, sources):
    by_source = {item["source_id"]: item for item in sources}
    positive_sources = {
        item["source_id"] for item in sources if item["diagnostics"]["state"] == "success_positive"
    }
    groups = {}
    for item in metrics:
        category = item["category"]
        group = groups.setdefault(
            category, {"total": 0, "unrouted": 0, "all_routes_need_review": 0}
        )
        group["total"] += 1
        states = {source: by_source[source]["status"] for source in item["routes"]}
        item["source_log_states"] = states
        if not states:
            state = "unrouted"
        elif positive_sources.intersection(states):
            state = "at_least_one_source_success"
        else:
            state = "all_routes_need_review"
        item["operation_log_state"] = state
        if state in ("unrouted", "all_routes_need_review"):
            group[state] += 1
    review_sources = [
        item["source_id"] for item in sources if item["source_id"] not in positive_sources
    ]
    return {
        "categories": groups,
        "unrouted_metric_ids": [
            item["metric_id"] for item in metrics if item["operation_log_state"] == "unrouted"
        ],
        "review_source_ids": review_sources,
        "all_routes_need_review_metric_ids": [
            item["metric_id"]
            for item in metrics
            if item["operation_log_state"] == "all_routes_need_review"
        ],
    }


def audit(ledger, now, fetch=None):
    if fetch is None:

        def fetch(source, accepted_only):
            return fetch_log(source, accepted_only, now)

    metrics = [metric_metadata(item) for item in ledger]
    ids = [item["metric_id"] for item in metrics]
    if len(ids) != len(set(ids)):
        raise ValueError("duplicate metric IDs")
    sources = sorted({source for item in metrics for source in item["routes"]})
    with ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(lambda source: inspect_source(source, now, fetch), sources))
    return {
        "checked_at": now.isoformat(),
        "scope": "ledger routes and saved run logs; not observation-value freshness or verification",
        "metric_count": len(metrics),
        "routed_metrics": sum(bool(item["routes"]) for item in metrics),
        "source_count": len(sources),
        "source_status_counts": dict(Counter(item["status"] for item in results)),
        "diagnostic_state_counts": dict(Counter(item["diagnostics"]["state"] for item in results)),
        "metrics": metrics,
        "sources": results,
        "followup": operation_followup(metrics, results),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", default="world-operations-audit.json")
    parser.add_argument("--metadata-only", action="store_true")
    args = parser.parse_args()
    ledger = json.loads((ROOT / "world502_ledger.json").read_text(encoding="utf-8"))
    consistency = catalog_consistency(load_catalog(), ledger)
    if args.metadata_only:
        print(json.dumps(consistency, ensure_ascii=False, indent=2))
        if consistency["issues"]:
            raise SystemExit(1)
        return
    report = audit(ledger, dt.datetime.now(UTC))
    report["catalog_consistency"] = consistency
    Path(args.output).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(
        f"metrics: {report['metric_count']}; routed: {report['routed_metrics']}; "
        f"sources: {report['source_count']}"
    )
    print(json.dumps(report["source_status_counts"], ensure_ascii=False))
    print("diagnostic states:", json.dumps(report["diagnostic_state_counts"]))
    for item in report["sources"]:
        latest = item.get("latest") or {}
        accepted = item.get("last_accepted") or {}
        print(
            item["source_id"],
            item["status"],
            latest.get("end_at", "-"),
            accepted.get("end_at", "-"),
            item.get("hours_since_accepted"),
            item["diagnostics"]["state"],
            ",".join(item["diagnostics"]["signals"]) or "-",
            "attempt_hours:",
            item["diagnostics"]["hours_since_attempt"],
        )
    followup = report["followup"]
    print("catalog consistency issues:", len(consistency["issues"]))
    print("unrouted metrics:", len(followup["unrouted_metric_ids"]))
    print("all routes need review:", len(followup["all_routes_need_review_metric_ids"]))
    if consistency["issues"] or report["source_status_counts"].get("query_error"):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
