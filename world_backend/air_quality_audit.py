"""Read-only AIR.01–32 structural, availability and freshness audit.

This does not claim independent source-value verification. That is performed
by the collector's original-source/readback checks where available.
"""

import argparse
import datetime as dt
import json
import math
import os
from pathlib import Path
import re
import tempfile
import urllib.parse
import urllib.request

import collect as c
from nexus_core import JST, UTC
from air_forecast_evaluation import Evaluation
from air_pm25_threshold import PM25ThresholdAudit

METRICS = tuple(f"AIR.{i:02}" for i in range(1, 33))
OSAKA = {
    1: "μg/m³",
    3: "μg/m³",
    4: "μg/m³",
    5: "ppb",
    6: "ppb",
    7: "μg/m³",
    8: "μg/m³",
    10: "ppb",
    11: "ppmC",
    30: "ppmC",
    31: "ppmC",
    32: "台",
}
MODEL = {i: "μg/m³" for i in (1, 2, 4, 7, 8, 9, 12)}
MODEL[13] = "1"
ROUTES = {}


def register(source, kind, units):
    for i, unit in units.items():
        ROUTES[(f"AIR.{i:02}", source)] = (kind, unit)


register("osaka_air_all_obs", "OBS", OSAKA)
register("nra_air_dose_obs", "OBS", {15: "μSv/h"})
register("osaka_so2_obs", "OBS", {7: "μg/m³"})
register("om_air07_region", "FCST", {7: "μg/m³"})
register("om_air", "FCST", MODEL)
register("om_extra_air", "FCST", {14: "US AQI"})
register("om_air514", "FCST", {**dict.fromkeys(range(16, 22), "μg/m³"), 22: "1", 23: "%"})
register(
    "om_air520",
    "FCST",
    {24: "ppm", 25: "μg/m³", 26: "指数", 27: "μg/m³", 28: "h", 29: "μg/m³"},
)


def numeric(value):
    return type(value) in (int, float) and math.isfinite(value) and value >= 0


def inspect(row):
    payload = row.get("payload")
    if not isinstance(payload, dict):
        return "invalid", "missing payload"
    keys = ("record_id", "metric_id", "source_id", "location_id", "local_date", "data_type")
    if any(row.get(k) != payload.get(k) or not row.get(k) for k in keys):
        return "invalid", "identity mismatch"
    route = ROUTES.get((row["metric_id"], row["source_id"]))
    if route is None:
        return "unreviewed", "unregistered source"
    kind, unit = route
    if row["data_type"] != kind:
        return "invalid", "source/type mismatch"
    if payload.get("canonical_unit") != unit:
        return "invalid", "unit mismatch"
    if not re.fullmatch(r"[0-9a-f]{64}", str(payload.get("raw_hash", ""))):
        return "invalid", "source hash absent"
    url = urllib.parse.urlsplit(str(payload.get("source_url", "")))
    expected = (
        "radioactivity.nra.go.jp"
        if row["source_id"] == "nra_air_dose_obs"
        else "taiki.kankyo.pref.osaka.jp"
        if kind == "OBS"
        else "air-quality-api.open-meteo.com"
    )
    if url.scheme != "https" or url.hostname != expected or url.username or url.password:
        return "invalid", "source URL mismatch"
    try:
        day = dt.date.fromisoformat(row["local_date"])
        start = dt.datetime.fromisoformat(payload["valid_from"].replace("Z", "+00:00"))
        end = dt.datetime.fromisoformat(payload["valid_to"].replace("Z", "+00:00"))
        if start.tzinfo is None or end.tzinfo is None or end <= start:
            return "invalid", "invalid time interval"
        if start.astimezone(JST).date() != day:
            return "invalid", "date mismatch"
        fetched = dt.datetime.fromisoformat(payload["fetched_at"].replace("Z", "+00:00"))
        if fetched.tzinfo is None:
            return "invalid", "invalid fetch time"
    except (KeyError, ValueError, TypeError, AttributeError):
        return "invalid", "invalid timestamps"
    coverage = payload.get("coverage") or {}
    extra = payload.get("extra") or {}
    if not isinstance(coverage, dict) or not isinstance(extra, dict):
        return "invalid", "invalid coverage"
    value = payload.get("value_numeric")
    if value is not None:
        if not numeric(value):
            return "invalid", "invalid numeric value"
        if row["metric_id"] == "AIR.23" and value > 100:
            return "invalid", "ratio out of range"
        if row["metric_id"] == "AIR.28" and value > 24:
            return "invalid", "hours out of range"
        if kind == "OBS" and (end > fetched or extra.get("value_available") is False):
            return "invalid", "future or unavailable observation"
        if row["source_id"] == "nra_air_dose_obs":
            if start.astimezone(JST).time() != dt.time(9) or end - start != dt.timedelta(hours=1):
                return "invalid", "radiation window mismatch"
            return "observation_window", None
        if kind == "OBS" and coverage.get("complete_time_window") is not True:
            return "observation_window", None
        return "numeric", None
    if kind == "OBS":
        hourly = extra.get("hourly_values")
        if (
            isinstance(hourly, list)
            and any(numeric(v) for v in hourly)
            and extra.get("value_available") is not False
        ):
            return "partial", None
    return "missing", None


def audit(rows, today):
    evaluation = Evaluation()
    pm25 = PM25ThresholdAudit()
    result = {
        metric: {
            "rows": 0,
            "selected_day_rows": 0,
            "selected_day_valid_observation_rows": 0,
            "selected_day_valid_forecast_rows": 0,
            "valid_observation_rows": 0,
            "valid_forecast_rows": 0,
            "complete_numeric_rows": 0,
            "partial_or_window_rows": 0,
            "missing_rows": 0,
            "invalid_rows": 0,
            "unreviewed_rows": 0,
            "latest_observation_date": None,
            "latest_forecast_target_date": None,
            "issues": {},
        }
        for metric in METRICS
    }
    for row in rows:
        item = result.get(row.get("metric_id"))
        if item is None:
            continue
        item["rows"] += 1
        selected = row.get("local_date") == today.isoformat()
        if selected:
            item["selected_day_rows"] += 1
        status, issue = inspect(row)
        if issue:
            item["issues"][issue] = item["issues"].get(issue, 0) + 1
        if status in ("invalid", "unreviewed", "missing"):
            item[status + "_rows"] += 1
            continue
        evaluation.add(row)
        pm25.add(row)
        kind = row["data_type"]
        day = row["local_date"]
        if kind == "OBS":
            if selected:
                item["selected_day_valid_observation_rows"] += 1
            item["valid_observation_rows"] += 1
            item["latest_observation_date"] = max(item["latest_observation_date"] or day, day)
        else:
            if selected:
                item["selected_day_valid_forecast_rows"] += 1
            item["valid_forecast_rows"] += 1
            item["latest_forecast_target_date"] = max(
                item["latest_forecast_target_date"] or day, day
            )
        key = "complete_numeric_rows" if status == "numeric" else "partial_or_window_rows"
        item[key] += 1
    for metric, item in result.items():
        latest = item["latest_observation_date"]
        age = (today - dt.date.fromisoformat(latest)).days if latest else None
        item["observation_age_days"] = age
        item["observation_route_expected"] = any(
            m == metric and kind == "OBS" for (m, _), (kind, _) in ROUTES.items()
        )
        # Thresholds are monitoring heuristics, not provider guarantees.
        item["observation_stale"] = age is not None and age > (7 if metric == "AIR.15" else 2)
    return {
        "as_of_jst": today.isoformat(),
        "alerts": metric_alerts(result),
        "forecast_evaluation": evaluation.summary(),
        "pm25_daily_reference": pm25.summary(),
        "scope": "structural audit; independent original-source numeric verification not implied",
        "total_metrics": len(METRICS),
        "coverage": coverage_counts(result),
        "metrics_with_valid_data": sum(
            bool(i["valid_observation_rows"] or i["valid_forecast_rows"]) for i in result.values()
        ),
        "metrics": result,
    }


def coverage_counts(metrics):
    """Never conflate saved rows, valid values, or selected-day values."""
    return {
        "selected_day_saved_metrics": sum(bool(i["selected_day_rows"]) for i in metrics.values()),
        "selected_day_valid_metrics": sum(
            bool(i["selected_day_valid_observation_rows"] or i["selected_day_valid_forecast_rows"])
            for i in metrics.values()
        ),
        "selected_day_observation_metrics": sum(
            bool(i["selected_day_valid_observation_rows"]) for i in metrics.values()
        ),
        "period_saved_metrics": sum(bool(i["rows"]) for i in metrics.values()),
        "period_valid_observation_metrics": sum(
            bool(i["valid_observation_rows"]) for i in metrics.values()
        ),
        "period_valid_forecast_only_metrics": sum(
            bool(i["valid_forecast_rows"] and not i["valid_observation_rows"])
            for i in metrics.values()
        ),
        "expected_observation_metrics": sum(
            i["observation_route_expected"] for i in metrics.values()
        ),
    }


def markdown_summary(summary):
    c = summary["coverage"]
    lines = [
        "# 大気環境 本番読み取り専用監査",
        "",
        f"対象日: {summary['as_of_jst']} JST",
        "",
        "構造・保存状況の監査。原典の全数値との独立照合ではありません。",
        "",
        f"- 選択日保存行あり: {c['selected_day_saved_metrics']}/32",
        f"- 選択日有効値あり: {c['selected_day_valid_metrics']}/32",
        f"- 対象期間有効値あり: {summary['metrics_with_valid_data']}/32",
        f"- 対象期間実測あり: {c['period_valid_observation_metrics']}/32",
        f"- 対象期間予報のみ: {c['period_valid_forecast_only_metrics']}/32",
        "",
        "| ID | 当日実測行 | 当日予報行 | 最新実測日 | 異常行 | 未確認行 |",
        "|---|---:|---:|---|---:|---:|",
    ]
    for metric, item in summary["metrics"].items():
        lines.append(
            f"| {metric} | {item['selected_day_valid_observation_rows']} "
            f"| {item['selected_day_valid_forecast_rows']} "
            f"| {item['latest_observation_date'] or 'なし'} "
            f"| {item['invalid_rows']} | {item['unreviewed_rows']} |"
        )
    lines.extend(["", "## 取得元の最新運転履歴", ""])
    for source, item in summary.get("collection_runs", {}).items():
        lines.append(f"- {source}: {item['status']} ({item['latest_run'] or '未確認'})")
    return "\n".join(lines) + "\n"


def metric_alerts(metrics):
    """Missing observations cannot be hidden by the presence of forecast records."""
    alerts = []
    for metric, item in metrics.items():
        if item["invalid_rows"]:
            alerts.append({"metric": metric, "code": "invalid_records"})
        if item["unreviewed_rows"]:
            alerts.append({"metric": metric, "code": "unreviewed_source"})
        if item["observation_route_expected"] and not item["valid_observation_rows"]:
            alerts.append({"metric": metric, "code": "no_valid_observation"})
        elif item["observation_stale"]:
            alerts.append({"metric": metric, "code": "stale_observation"})
        if not item["valid_observation_rows"] and not item["valid_forecast_rows"]:
            alerts.append({"metric": metric, "code": "no_valid_data"})
    return alerts


def summarize_runs(rows):
    """Expose the latest recorded collection outcome, without sensitive error text."""
    sources = {source for _, source in ROUTES}
    result = {source: {"latest_run": None, "status": "unconfirmed"} for source in sorted(sources)}
    for row in rows:
        source = row.get("source_id")
        if source not in result:
            continue
        item = result[source]
        end = row.get("end_at")
        if not isinstance(end, str) or not end:
            continue
        if item["latest_run"] is None or end > item["latest_run"]:
            status = row.get("status")
            result[source] = {
                "latest_run": end,
                "status": status if status in ("success", "failed", "partial") else "unconfirmed",
                "reported_accepted": row.get("accepted"),
            }
    return result


def fetch_runs(start):
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("server configuration missing")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    # Query the most recent run per source, so a busy collector cannot hide another.
    for source in sorted({source for _, source in ROUTES}):
        params = {
            "select": "source_id,end_at,status,accepted",
            "source_id": "eq." + source,
            "end_at": f"gte.{start}T00:00:00+09:00",
            "order": "end_at.desc,run_id.desc",
            "limit": 1,
        }
        req = urllib.request.Request(
            root + "/rest/v1/world500_runs?" + urllib.parse.urlencode(params), headers=headers
        )
        with c.OPENER.open(req, timeout=30) as response:
            raw = response.read(100_001)
            if response.status != 200 or len(raw) > 100_000:
                raise ValueError("invalid run history response")
        page = json.loads(raw)
        if not isinstance(page, list) or len(page) > 1:
            raise ValueError("invalid run history page")
        yield from page


def fetch_rows(start, end):
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("server configuration missing")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    # Follow the day index and use the unique ID to break ties within a day.
    cursor = None
    for _ in range(200):
        params = {
            "select": "record_id,metric_id,source_id,location_id,local_date,data_type,payload",
            "metric_id": "like.AIR.*",
            "and": f"(local_date.gte.{cursor[0] if cursor else start},local_date.lte.{end})",
            "order": "local_date.asc,record_id.asc",
            "limit": 250,
        }
        if cursor:
            day, last_id = cursor
            params["or"] = f"(local_date.gt.{day},and(local_date.eq.{day},record_id.gt.{last_id}))"
        req = urllib.request.Request(
            root + "/rest/v1/world500_records?" + urllib.parse.urlencode(params), headers=headers
        )
        with c.OPENER.open(req, timeout=30) as response:
            raw = response.read(8_000_001)
            if response.status != 200 or len(raw) > 8_000_000:
                raise ValueError("invalid audit response")
        page = json.loads(raw)
        if not isinstance(page, list) or len(page) > 250:
            raise ValueError("invalid audit page")
        for row in page:
            ident = row.get("record_id", "")
            day = dt.date.fromisoformat(row.get("local_date", ""))
            if (
                not start <= day <= end
                or not re.fullmatch(r"[a-f0-9]{64}", ident)
                or (cursor and (day, ident) <= cursor)
            ):
                raise ValueError("invalid pagination order")
            cursor = (day, ident)
            yield row
        if len(page) < 250:
            return
    raise ValueError("audit page limit reached; use shorter date window")


def combined_audit(rows, today, commit):
    """Reuse the last seven days without exporting source rows to Actions."""
    from air_evidence_matrix import matrix

    start = today - dt.timedelta(days=6)
    with tempfile.TemporaryFile(mode="w+", encoding="utf-8") as saved:

        def stream():
            for row in rows:
                if start <= dt.date.fromisoformat(row["local_date"]) <= today:
                    saved.write(json.dumps(row) + "\n")
                yield row

        summary = audit(stream(), today)
        saved.seek(0)
        evidence = matrix(json.loads(line) for line in saved)
    evidence.update(start=start.isoformat(), end=today.isoformat(), source_commit=commit)
    summary["seven_day_evidence"] = evidence
    return summary


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--days", type=int, default=7)
    p.add_argument("--output", default="air_quality_audit.json")
    args = p.parse_args()
    if not 1 <= args.days <= 31:
        p.error("days must be 1–31")
    today = dt.datetime.now(UTC).astimezone(JST).date()
    start = today - dt.timedelta(days=args.days - 1)
    rows = fetch_rows(start, today)
    if args.days >= 7:
        summary = combined_audit(rows, today, os.getenv("GITHUB_SHA"))
    else:
        summary = audit(rows, today)
    summary["collection_runs"] = summarize_runs(fetch_runs(start))
    for alert in summary["alerts"]:
        print(f"::warning::{alert['metric']}: {alert['code']}")
    for source, run in summary["collection_runs"].items():
        if run["status"] != "success":
            print(f"::warning::{source}: latest run {run['status']}")
    Path(args.output).write_text(
        json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    step_summary = os.getenv("GITHUB_STEP_SUMMARY")
    if step_summary:
        with Path(step_summary).open("a", encoding="utf-8") as stream:
            stream.write(markdown_summary(summary))
    print("AIR valid metrics:", summary["metrics_with_valid_data"], "/", len(METRICS))
    print("Audit covers:", start, "to", today, "(read-only)")


if __name__ == "__main__":
    main()
