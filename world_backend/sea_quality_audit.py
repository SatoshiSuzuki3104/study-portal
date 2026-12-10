"""Read-only monitoring of the canonical marine routes and recent saved records.

This is a structural/freshness audit, not an independent replay of raw source bytes.
The collection jobs perform the separate source-to-database comparison.
"""

import argparse
import datetime as dt
import json
import math
import os
from pathlib import Path
import re
import urllib.parse
import urllib.request

import collect as c
from nexus_core import JST, UTC

ROOT = Path(__file__).resolve().parents[1]
# Source, data type, HTTPS hostname, freshness limit in days, run age limit in days.
POLICY = {
    "jma_tide": ("CALC", "www.data.jma.go.jp", 2, 3),
    "tide_phase510": ("CALC", "www.mirc.jha.or.jp", 2, 3),
    "jma_tide_obs522": ("OBS", "www.data.jma.go.jp", 3, 3),
    "om_marine": ("FCST", "marine-api.open-meteo.com", 2, 3),
    "om_extra_marine": ("FCST", "marine-api.open-meteo.com", 2, 3),
    "jma_kii_sst": ("DERIVED", "www.data.jma.go.jp", 3, 3),
    "osaka_pref_sea_water": ("OBS", "www.pref.osaka.lg.jp", 75, 10),
    "om_wave513": ("FCST", "marine-api.open-meteo.com", 2, 3),
    "pacioos_ww3_kii": ("FCST", "pae-paha.pacioos.hawaii.edu", 2, 3),
    "cpc_nino515": ("ANALYSIS", "www.cpc.ncep.noaa.gov", 65, 10),
    "marine_osaka521": ("FCST", "marine-api.open-meteo.com", 2, 3),
    "marine_kii521": ("FCST", "marine-api.open-meteo.com", 2, 3),
}
HASH = re.compile(r"[0-9a-f]{64}")
LIMIT = 100
# Only definition-level bounds, not regional climatological limits.
NONNEGATIVE = frozenset(
    {
        5,
        10,
        11,
        13,
        14,
        17,
        18,
        20,
        21,
        22,
        23,
        24,
        25,
        26,
        27,
        28,
        39,
        46,
        48,
        49,
        50,
        52,
        53,
        55,
    }
)
DIRECTION = frozenset({12, 19, 42, 43, 51, 56})
ABSOLUTE_TEMPERATURE = frozenset({15, 29, 31, 33, 35, 37, 38, 54})


def catalog():
    data = json.loads((ROOT / "world500_catalog.json").read_text(encoding="utf-8"))
    metrics = {m["id"]: m for m in data["metrics"] if m["category"] == "SEA"}
    if set(metrics) != {f"SEA.{i:02}" for i in range(1, 57)}:
        raise ValueError("Marine catalog coverage mismatch")
    if {m["candidate_source"] for m in metrics.values()} != set(POLICY):
        raise ValueError("Marine source policy requires review")
    return metrics


def timestamp(value):
    time = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    if time.tzinfo is None:
        raise ValueError("timezone required")
    return time


def numeric(value):
    return type(value) in (int, float) and math.isfinite(value)


def inspect(row, metric, now):
    payload = row.get("payload")
    if not isinstance(payload, dict):
        return "invalid", "missing payload"
    keys = ("record_id", "metric_id", "source_id", "location_id", "local_date", "data_type")
    if any(not row.get(k) or row[k] != payload.get(k) for k in keys):
        return "invalid", "identity mismatch"
    source = metric["candidate_source"]
    kind, host, _, _ = POLICY[source]
    if row["metric_id"] != metric["id"] or row["source_id"] != source or row["data_type"] != kind:
        return "invalid", "route/type mismatch"
    if payload.get("canonical_unit") != metric["unit"]:
        return "invalid", "unit mismatch"
    if not HASH.fullmatch(str(payload.get("raw_hash", ""))):
        return "invalid", "invalid source hash"
    try:
        url = urllib.parse.urlsplit(payload["source_url"])
        if url.scheme != "https" or url.hostname != host or url.username or url.password:
            return "invalid", "source URL mismatch"
        day = dt.date.fromisoformat(row["local_date"])
        fetched = timestamp(payload["fetched_at"])
        start = timestamp(payload["valid_from"])
        end = timestamp(payload["valid_to"])
        if fetched != timestamp(row["fetched_at"]) or fetched > now or end <= start:
            return "invalid", "timestamp mismatch"
        if kind not in ("FCST", "CALC") and day > now.astimezone(JST).date():
            return "invalid", "future nonforecast record"
    except (KeyError, ValueError, TypeError, AttributeError):
        return "invalid", "invalid provenance"
    extra = payload.get("extra")
    if not isinstance(extra, dict):
        return "invalid", "invalid extra metadata"
    coverage = payload.get("coverage")
    if coverage is not None and not isinstance(coverage, dict):
        return "invalid", "invalid coverage"
    coverage = coverage or {}
    count = coverage.get("valid_samples")
    if count is not None and (type(count) is not int or count < 1):
        return "invalid", "no valid samples"
    value = payload.get("value_numeric")
    text = payload.get("value_text")
    if value is not None:
        if not numeric(value):
            return "invalid", "nonfinite value"
        number = int(metric["id"].split(".")[1])
        if number in NONNEGATIVE and value < 0:
            return "invalid", "negative physical magnitude"
        if number in DIRECTION and not 0 <= value <= 360:
            return "invalid", "direction outside full circle"
        if number in ABSOLUTE_TEMPERATURE and value < -273.15:
            return "invalid", "temperature below absolute zero"
        return "valid", None
    if not isinstance(text, str) or not text.strip():
        return "invalid", "missing value"
    if row["metric_id"] in ("SEA.08", "SEA.09"):
        hourly = extra.get("hourly_values")
        if isinstance(hourly, list) and any(numeric(v) for v in hourly):
            return "partial", None
        return "invalid", "no valid tide samples"
    if row["metric_id"] in ("SEA.01", "SEA.02", "SEA.03", "SEA.04"):
        if payload.get("status") == "NOT_APPLICABLE":
            return "not_applicable", None
        if extra.get("events"):
            return "valid", None
    if row["metric_id"] == "SEA.06":
        if text in ("大潮", "中潮", "小潮", "長潮", "若潮"):
            return "valid", None
    if row["metric_id"] == "SEA.07":
        hourly = extra.get("hourly_values")
        if isinstance(hourly, list) and len(hourly) == 24 and all(numeric(v) for v in hourly):
            return "valid", None
    return "invalid", "unexpected text value"


def metric_summary(metric, rows, now):
    today = now.astimezone(JST).date()
    kind, _, age_limit, _ = POLICY[metric["candidate_source"]]
    counts = {"valid": 0, "partial": 0, "not_applicable": 0, "invalid": 0}
    issues = {}
    dates = []
    fetches = []
    current_forecast = False
    for row in rows:
        status, issue = inspect(row, metric, now)
        counts[status] += 1
        if issue:
            issues[issue] = issues.get(issue, 0) + 1
            continue
        day = dt.date.fromisoformat(row["local_date"])
        fetched = timestamp(row["fetched_at"])
        dates.append(day)
        fetches.append(fetched)
        if kind == "FCST" and day >= today and (now - fetched).total_seconds() <= age_limit * 86400:
            current_forecast = True
    latest = max(dates, default=None)
    newest = max(fetches, default=None)
    alerts = []
    if counts["invalid"]:
        alerts.append("invalid_records")
    if counts["partial"]:
        alerts.append("partial_records")
    if rows and not counts["valid"] and counts["partial"]:
        alerts.append("no_complete_record")
    if not dates:
        alerts.append("no_valid_record")
    elif kind == "FCST":
        if not current_forecast:
            alerts.append("no_current_forecast")
    elif (today - latest).days > age_limit:
        alerts.append("stale_target_date")
    return {
        "source": metric["candidate_source"],
        "data_type": kind,
        "checked_rows": len(rows),
        "sample_limit_reached": len(rows) == LIMIT,
        "counts": counts,
        "issues": issues,
        "latest_target_date": latest.isoformat() if latest else None,
        "latest_saved_fetch_at": newest.isoformat() if newest else None,
        "alerts": alerts,
    }


# Verified against ExpandedAdapter.MARINE and its daily aggregation contract.
HOURLY_MEAN = {
    "SEA.10": ("wave_height", "m", 0, 40),
    "SEA.11": ("wave_period", "s", 0, 60),
    "SEA.13": ("swell_wave_height", "m", 0, 40),
    "SEA.14": ("swell_wave_period", "s", 0, 60),
    "SEA.15": ("sea_surface_temperature", "°C", -5, 50),
}


def replay_hourly_mean(row):
    """Replay saved samples, not independently retrieved original source bytes."""
    payload = row["payload"]
    variable, unit, low, high = HOURLY_MEAN[row["metric_id"]]
    extra = payload.get("extra") or {}
    coverage = payload.get("coverage") or {}
    if (
        extra.get("variable") != variable
        or extra.get("raw_unit") != unit
        or extra.get("aggregation") != "mean"
        or extra.get("resolution") != "day_with_hourly_samples"
        or extra.get("hourly_start_jst") != row["local_date"] + "T00:00"
    ):
        return "unverified"
    day = dt.date.fromisoformat(row["local_date"])
    start = dt.datetime.combine(day, dt.time.min, tzinfo=JST)
    if timestamp(payload["valid_from"]) != start or timestamp(
        payload["valid_to"]
    ) != start + dt.timedelta(days=1):
        return "failed"
    values = extra.get("hourly_values")
    if not isinstance(values, list) or len(values) != 24:
        return "failed"
    if any(v is not None and (not numeric(v) or not low <= v <= high) for v in values):
        return "failed"
    valid = [v for v in values if v is not None]
    if not valid or coverage.get("expected") != 24 or coverage.get("valid_hours") != len(valid):
        return "failed"
    saved = payload.get("value_numeric")
    expected = round(math.fsum(valid) / len(valid), 5)
    # Allow one last-place unit for floating-point tie differences.
    if not numeric(saved) or not math.isclose(saved, expected, rel_tol=0, abs_tol=0.000010000001):
        return "failed"
    return "passed" if len(valid) == 24 else "partial"


def hourly_replay_summary(definitions, records, now):
    result = {}
    for mid in HOURLY_MEAN:
        counts = {"passed": 0, "partial": 0, "failed": 0, "unverified": 0}
        for row in records.get(mid, []):
            status = inspect(row, definitions[mid], now)[0]
            outcome = replay_hourly_mean(row) if status == "valid" else "unverified"
            counts[outcome] += 1
        result[mid] = counts
    return result


def cross_checks(definitions, records, now):
    """Compare only unique, valid records from identical source snapshots."""
    rules = (
        ("sst_min_max", ("SEA.37", "SEA.38"), False),
        ("wind_wave_mean_max", ("SEA.22", "SEA.23"), False),
        ("sea_level_min_max", ("SEA.44", "SEA.45"), False),
        ("sea_level_range", ("SEA.44", "SEA.45", "SEA.46"), True),
        ("current_vector_bound", ("SEA.39", "SEA.40", "SEA.41"), False),
    )
    result = {}
    for name, ids, difference in rules:
        groups = {}
        for mid in ids:
            for row in records.get(mid, []):
                if inspect(row, definitions[mid], now)[0] != "valid":
                    continue
                payload = row["payload"]
                value = payload.get("value_numeric")
                if not numeric(value):
                    continue
                if name == "current_vector_bound" and payload.get("coverage") != {
                    "expected_samples": 24,
                    "valid_samples": 24,
                }:
                    continue
                key = (
                    row["location_id"],
                    row["local_date"],
                    row["source_id"],
                    row["data_type"],
                    payload["source_url"],
                    payload["raw_hash"],
                    timestamp(payload["valid_from"]),
                    timestamp(payload["valid_to"]),
                    timestamp(payload["fetched_at"]),
                    json.dumps(payload.get("coverage"), sort_keys=True),
                )
                groups.setdefault(key, {}).setdefault(mid, []).append(value)
        counts = {"passed": 0, "failed": 0, "unverified": 0}
        for group in groups.values():
            if any(len(group.get(mid, [])) != 1 for mid in ids):
                counts["unverified"] += 1
                continue
            values = [group[mid][0] for mid in ids]
            if name == "current_vector_bound":
                # Maximum speed bounds the magnitude of the mean vector.
                ok = math.hypot(values[1], values[2]) <= values[0] + 2e-10
            else:
                ok = values[0] <= values[1]
            if difference:
                # Provisional tolerance for independently rounded metre values.
                ok = ok and math.isclose(values[1] - values[0], values[2], rel_tol=0, abs_tol=0.002)
            counts["passed" if ok else "failed"] += 1
        result[name] = {
            **counts,
            "status": "failed"
            if counts["failed"]
            else ("unverified" if counts["unverified"] or not groups else "passed"),
        }
    return result


def request(table, params):
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("database configuration missing")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    url = root + "/rest/v1/" + table + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers=headers)
    with c.OPENER.open(req, timeout=30) as response:
        raw = response.read(8_000_001)
        if response.status != 200 or len(raw) > 8_000_000:
            raise ValueError("invalid database response")
    rows = json.loads(raw)
    if not isinstance(rows, list) or len(rows) > int(params["limit"]):
        raise ValueError("invalid database page")
    return rows


def fetch_metric(metric):
    return request(
        "world500_records",
        {
            "select": "record_id,metric_id,source_id,location_id,local_date,data_type,fetched_at,payload",
            "metric_id": "eq." + metric["id"],
            "source_id": "eq." + metric["candidate_source"],
            "order": "local_date.desc,fetched_at.desc,record_id.asc",
            "limit": LIMIT,
        },
    )


def run_summary(source, rows, now):
    if not rows:
        return {"status": "unconfirmed", "alerts": ["no_run_history"]}
    row = rows[0]
    status = row.get("status")
    alerts = []
    try:
        end = timestamp(row["end_at"])
        if row.get("source_id") != source or end > now:
            raise ValueError("run mismatch")
    except (KeyError, ValueError, TypeError, AttributeError):
        return {"status": "unconfirmed", "alerts": ["invalid_run_history"]}
    if status not in ("success", "partial"):
        alerts.append("latest_run_failed_or_unknown")
    if (now - end).total_seconds() > POLICY[source][3] * 86400:
        alerts.append("collection_stopped")
    return {"status": status, "latest_run": end.isoformat(), "alerts": alerts}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", default="sea_quality_audit.json")
    args = parser.parse_args()
    now = dt.datetime.now(UTC)
    definitions = catalog()
    records = {mid: fetch_metric(m) for mid, m in definitions.items()}
    metrics = {mid: metric_summary(m, records[mid], now) for mid, m in definitions.items()}
    cross = cross_checks(definitions, records, now)
    replay = hourly_replay_summary(definitions, records, now)
    runs = {}
    for source in sorted(POLICY):
        rows = request(
            "world500_runs",
            {
                "select": "source_id,end_at,status,accepted",
                "source_id": "eq." + source,
                "order": "end_at.desc,run_id.desc",
                "limit": 1,
            },
        )
        runs[source] = run_summary(source, rows, now)
    alerts = 0
    for name, item in {**metrics, **runs}.items():
        for alert in item["alerts"]:
            print(f"::warning::{name}: {alert}")
            alerts += 1
    for name, item in cross.items():
        if item["failed"]:
            print(f"::warning::cross-check {name}: {item['failed']} inconsistent groups")
            alerts += 1
    for mid, item in replay.items():
        if item["failed"] or item["partial"]:
            print(f"::warning::{mid}: hourly replay failed or partial")
            alerts += 1
    report = {
        "as_of": now.isoformat(),
        "scope": "latest up to 100 records per canonical metric; structural and freshness audit",
        "thresholds_are_monitoring_heuristics": True,
        "metrics": metrics,
        "cross_checks": cross,
        "hourly_replay": replay,
        "hourly_replay_scope": "saved hourly samples only; not raw source replay",
        "cross_check_scope": "same snapshot and coverage only; unverified is not passed",
        "runs": runs,
        "metrics_without_alert": sum(not item["alerts"] for item in metrics.values()),
        "alerts": alerts,
    }
    Path(args.output).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print("SEA STRUCTURAL/FRESHNESS AUDIT:", report["metrics_without_alert"], "/ 56")
    print("ALERTS:", alerts)
    return int(bool(alerts))


if __name__ == "__main__":
    raise SystemExit(main())
