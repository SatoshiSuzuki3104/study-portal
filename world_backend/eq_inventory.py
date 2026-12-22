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
# Actual adapter source IDs, independent of the catalog candidate metadata.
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
    metric_id = metric["id"]
    if metric_id in USGS_BASE:
        return "usgs"
    if metric_id == "EQ.02":
        return "usgs_japan_box"
    if metric_id in {"EQ.03", "EQ.04", "EQ.06", "EQ.07"}:
        return "jma_quake509"
    if metric_id in {"EQ.11", "EQ.12"}:
        return "jma_disaster509"
    fixed = {
        "EQ.10": "jma_longperiod509",
        "EQ.13": "jma_volcano509",
        "EQ.14": "jma_volcano_level509",
        "EQ.15": "iers_lod510",
    }
    if metric_id in fixed:
        return fixed[metric_id]
    index = int(metric_id.split(".")[1])
    if 16 <= index <= 22:
        return "usgs_world520"
    if 23 <= index <= 25:
        return "usgs_japan520"
    if 26 <= index <= 49:
        return "usgs_regions521"
    raise ValueError("unknown EQ route")


def is_no_event(metric_id, payload):
    """Validate the saved no-event marker shared by the EQ audits."""
    coverage = payload.get("coverage")
    return (
        metric_id in NOT_APPLICABLE
        and payload.get("status") == "NOT_APPLICABLE"
        and payload.get("value_numeric") is None
        and payload.get("value_text") in (None, "該当なし")
        and isinstance(coverage, dict)
        and type(coverage.get("events")) is int
        and coverage["events"] == 0
    )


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
        if not is_no_event(metric_id, payload):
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


# Age limits are operational tolerances, not guarantees by providers.
DAILY_IDS = {"EQ.01", "EQ.02", "EQ.13", "EQ.14", *[f"EQ.{i:02}" for i in range(16, 22)]}
DAILY_IDS.update({"EQ.23", "EQ.24", *[f"EQ.{i:02}" for i in range(26, 50, 2)]})


def freshness(metric, row, today):
    metric_id = metric["id"]
    if row is None:
        return "MISSING"
    limit = 10 if metric_id == "EQ.15" else 3 if metric_id in DAILY_IDS else None
    if limit is None:
        return "EVENT_OR_CONDITIONAL"
    age = (today - dt.date.fromisoformat(row["local_date"])).days
    return "STALE_DATE" if age > limit else "WITHIN_TOLERANCE"


def run_health(run, now):
    if run is None:
        return "NO_RUN_LOG"
    end = dt.datetime.fromisoformat(run["end_at"].replace("Z", "+00:00"))
    if end.tzinfo is None or end > now + dt.timedelta(minutes=5):
        return "INVALID_RUN_TIME"
    if now - end > dt.timedelta(hours=72):
        return "STALE_RUN"
    return {
        "success": "RUN_OK",
        "partial": "RUN_PARTIAL",
        "failed": "RUN_FAILED",
    }.get(run.get("status"), "UNKNOWN_RUN_STATUS")


def consistency(rows):
    """Only compare records from the same source, day and raw response hash."""
    failures = []
    checked = []
    skipped = []

    def compare(label, ids, check):
        if not all(metric in rows for metric in ids):
            skipped.append(label + ":missing")
            return
        data = [rows[metric]["payload"] for metric in ids]
        keys = {(p["source_id"], p["local_date"], p["raw_hash"]) for p in data}
        if len(keys) != 1:
            skipped.append(label + ":different_snapshot")
            return
        checked.append(label)
        if not check(data):
            failures.append(label)

    def values(data):
        return [p["value_numeric"] for p in data]

    def descending(data):
        nums = values(data)
        return all(a >= b for a, b in zip(nums, nums[1:]))

    def depth_counts(data):
        events = [p["coverage"].get("events") for p in data]
        return events[0] is not None and len(set(events)) == 1 and sum(values(data)) == events[0]

    def count_max(data):
        count, maximum = values(data)
        return count > 0 and 4.5 <= maximum <= 10.5

    def japan_max(data):
        n4, n5, maximum = values(data)
        return (
            n4 >= n5
            and 3 <= maximum <= 10.5
            and (n4 > 0) == (maximum >= 4)
            and (n5 > 0) == (maximum >= 5)
        )

    compare("global_magnitude_counts", ["EQ.16", "EQ.17", "EQ.18"], descending)
    compare("global_depth_partition", ["EQ.19", "EQ.20", "EQ.21"], depth_counts)
    compare(
        "global_m5_within_m45",
        ["EQ.16", "EQ.19", "EQ.20", "EQ.21"],
        lambda data: values(data)[0] <= sum(values(data)[1:]),
    )
    compare("japan_magnitude_counts", ["EQ.23", "EQ.24"], descending)
    compare("japan_maximum", ["EQ.23", "EQ.24", "EQ.25"], japan_max)
    for i in range(26, 50, 2):
        count_id, max_id = f"EQ.{i:02}", f"EQ.{i + 1:02}"
        count_row = rows.get(count_id)
        if count_row is not None:
            count = count_row["payload"]["value_numeric"]
            if count == 0 and max_id not in rows:
                checked.append(count_id + ":no_event")
                continue
            if count > 0 and max_id not in rows:
                failures.append(count_id + ":positive_count_missing_maximum")
                continue
        compare(count_id + ":maximum", [count_id, max_id], count_max)
    return checked, skipped, failures


def query(root, headers, table, params):
    request = urllib.request.Request(
        root + "/rest/v1/" + table + "?" + urllib.parse.urlencode(params), headers=headers
    )
    with OPENER.open(request, timeout=30) as response:
        rows = json.load(response)
    if not isinstance(rows, list):
        raise ValueError("unexpected readback response")
    return rows


def previous_day_rows(metrics, today, root, headers):
    day = today - dt.timedelta(days=1)
    wanted = {metric["id"]: metric for metric in metrics}
    rows = query(
        root,
        headers,
        "world500_records",
        {
            "select": "record_id,metric_id,source_id,data_type,location_id,local_date,payload",
            "metric_id": "in.(" + ",".join(wanted) + ")",
            "local_date": "eq." + day.isoformat(),
            "order": "metric_id.asc,fetched_at.desc,record_id.asc",
            "limit": 500,
        },
    )
    if len(rows) >= 500:
        raise ValueError("previous-day query reached row limit")
    result = {}
    for row in rows:
        metric = wanted[row["metric_id"]]
        if row["source_id"] != expected_source(metric):
            continue
        if row["metric_id"] in result:
            continue
        if assess(metric, row, today) == "INVALID":
            raise ValueError("invalid previous-day record: " + row["metric_id"])
        result[row["metric_id"]] = row
    return result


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
    alerts = []
    metrics = catalog()
    for metric in metrics:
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
            alerts.append(metric["id"] + ":CATALOG_SOURCE_MISMATCH")
        state = freshness(metric, row, today)
        print(metric["id"], "FRESHNESS", state)
        if state in {"MISSING", "STALE_DATE"}:
            alerts.append(metric["id"] + ":" + state)
    now = dt.datetime.now(dt.timezone.utc)
    for source in sorted({expected_source(metric) for metric in metrics}):
        runs = query(
            root,
            headers,
            "world500_runs",
            {
                "select": "source_id,end_at,status,accepted",
                "source_id": "eq." + source,
                "order": "end_at.desc,run_id.asc",
                "limit": 1,
            },
        )
        state = run_health(runs[0] if runs else None, now)
        print(source, "COLLECTOR_HEALTH", state)
        if state != "RUN_OK":
            alerts.append(source + ":" + state)
    checked, skipped, failures = consistency(previous_day_rows(metrics, today, root, headers))
    print("EQ consistency checked", json.dumps(checked))
    print("EQ consistency skipped", json.dumps(skipped))
    print("EQ consistency failures", json.dumps(failures))
    print("EQ inventory (49 routes, no writes):", json.dumps(dict(sorted(counts.items()))))
    print("EQ alerts", json.dumps(alerts + failures))
    if counts["INVALID"] or counts["QUERY_OR_VALIDATION_ERROR"] or alerts or failures:
        raise SystemExit("EQ inventory detected invalid records, stale data or unresolved alerts")


if __name__ == "__main__":
    main()
