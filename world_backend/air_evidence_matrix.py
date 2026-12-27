"""AIR.01–32 evidence-level matrix and Osaka hourly arithmetic verification.

Read-only; saved raw cells are not independently acquired original HTML.
"""

import argparse
import datetime as dt
from decimal import Decimal
import json
from pathlib import Path

from air_quality_audit import METRICS, ROUTES, fetch_rows, inspect
from nexus_core import JST, UTC

# Independently specified reporting scales. Gas conversion at 25 C, 101325 Pa:
# ppb * molecular weight / molar volume (24.465... L/mol).
SPECS = {
    "AIR.01": ("PM2.5", "1", "mean"),
    "AIR.03": ("SPM", "1", "mean"),
    "AIR.04": ("NO2", "1.8804311394867854", "mean"),
    "AIR.05": ("NO", "1", "mean"),
    "AIR.06": ("NOx", "1", "mean"),
    "AIR.07": ("SO2", "2.618636932157251", "mean"),
    "AIR.08": ("CO", "114.48862475169015", "mean"),
    "AIR.10": ("Ox", "1", "mean"),
    "AIR.11": ("NMHC", "0.01", "mean"),
    "AIR.30": ("CH4", "0.01", "mean"),
    "AIR.31": ("THC", "0.01", "mean"),
    "AIR.32": ("TRAF", "10", "sum"),
}
QUANTUM = Decimal("0.000001")


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def dec(value):
    require(type(value) in (int, float), "invalid number")
    number = Decimal(str(value))
    require(number.is_finite(), "nonfinite value")
    return number


def close(actual, expected):
    # Allow floating point differences in the collector's six-decimal rounding.
    return abs(dec(actual) - expected) <= QUANTUM


def verify_osaka(row):
    """Independently recompute the saved cells, not the original website."""
    payload = row["payload"]
    extra, coverage = payload["extra"], payload["coverage"]
    code, factor, method = SPECS[row["metric_id"]]
    scale = Decimal(factor)
    require(extra["parameter_code"] == code, "parameter")
    require(extra["aggregation"] == method, "aggregation")
    require(dec(extra["conversion_factor"]) == scale, "conversion factor")
    require(extra["hourly_time_convention"] == "interval_end_1_to_24_JST", "time convention")
    raw, values, quality = (
        extra["hourly_raw_values"],
        extra["hourly_values"],
        extra["hourly_quality"],
    )
    require(all(isinstance(x, list) and len(x) == 24 for x in (raw, values, quality)), "24 cells")
    require(payload["raw_value"] == raw, "raw array mismatch")
    expected = []
    day = dt.date.fromisoformat(row["local_date"])
    start = dt.datetime.combine(day, dt.time(), JST)
    end = start + dt.timedelta(days=1)
    require(dt.datetime.fromisoformat(payload["valid_from"]) == start, "day start mismatch")
    require(dt.datetime.fromisoformat(payload["valid_to"]) == end, "day end mismatch")
    fetched = dt.datetime.fromisoformat(payload["fetched_at"])
    require(fetched.tzinfo is not None, "fetch timezone")
    require(extra["hourly_start_jst"] == day.isoformat() + "T00:00", "hourly start")
    for i, (r, v, q) in enumerate(zip(raw, values, quality)):
        if r is None:
            require(v is None and q != "速報", "missing cell")
            expected.append(None)
            continue
        require(start + dt.timedelta(hours=i + 1) <= fetched, "future raw cell")
        n = dec(r) * scale
        if n < 0:
            require(v is None and q == "範囲外・原値保持、集計除外", "negative cell")
            expected.append(None)
            continue
        require(q == "速報" and close(v, n), "hourly conversion")
        expected.append(n.quantize(QUANTUM))
    good = [i for i, n in enumerate(expected) if n is not None]
    count = len(good)
    complete = count == 24
    require(coverage["valid_hours"] == count and coverage["expected"] == 24, "coverage")
    require(coverage["complete_time_window"] is complete, "complete day")
    require(extra["value_available"] is bool(count), "availability")
    if good:
        last = good[-1]
        require(close(extra["latest_value"], expected[last]), "latest value")
        require(extra["latest_raw"] == raw[last], "latest raw")
        require(
            dt.datetime.fromisoformat(extra["latest_end"]) == start + dt.timedelta(hours=last + 1),
            "latest time",
        )
    else:
        require(
            all(extra[k] is None for k in ("latest_value", "latest_raw", "latest_end")),
            "missing latest",
        )
    if complete:
        total = sum(expected, Decimal(0))
        result = total if method == "sum" else total / 24
        require(close(payload["value_numeric"], result), "daily aggregate")
    else:
        require(payload["value_numeric"] is None, "partial day numeric")
    return "complete" if complete else "partial" if count else "no_values"


def matrix(rows):
    items = {
        m: {
            "routes": sorted(
                [
                    {"source": s, "kind": k, "unit": u}
                    for (metric, s), (k, u) in ROUTES.items()
                    if metric == m
                ],
                key=lambda x: x["source"],
            ),
            "valid_observation": 0,
            "valid_forecast": 0,
            "structural_invalid": 0,
            "unreviewed": 0,
            "arithmetic_complete": 0,
            "arithmetic_partial": 0,
            "arithmetic_no_values": 0,
            "arithmetic_failed": 0,
            "original_source_verification": "not_performed_by_this_audit",
            "failure_examples": [],
        }
        for m in METRICS
    }
    for row in rows:
        metric = row.get("metric_id")
        if metric not in items:
            continue
        item = items[metric]
        status, _ = inspect(row)
        if status == "invalid":
            item["structural_invalid"] += 1
        elif status == "unreviewed":
            item["unreviewed"] += 1
        elif status != "missing":
            kind = "observation" if row["data_type"] == "OBS" else "forecast"
            item["valid_" + kind] += 1
        if row.get("source_id") != "osaka_air_all_obs" or metric not in SPECS:
            continue
        try:
            require(status not in ("invalid", "unreviewed"), "structural check")
            level = verify_osaka(row)
        except (ValueError, KeyError, TypeError, ArithmeticError) as exc:
            item["arithmetic_failed"] += 1
            if len(item["failure_examples"]) < 5:
                item["failure_examples"].append(
                    {"record_id": row.get("record_id"), "reason": str(exc)}
                )
        else:
            item["arithmetic_" + level] += 1
    verified = sum(
        bool(item["arithmetic_complete"] or item["arithmetic_partial"])
        and not item["arithmetic_failed"]
        for item in items.values()
    )
    failed = sum(item["arithmetic_failed"] for item in items.values())
    if failed:
        audit_status = "arithmetic_failed"
    elif verified:
        audit_status = "arithmetic_checked"
    else:
        audit_status = "unverified_no_arithmetic_evidence"

    return {
        "audit_status": audit_status,
        "scope": "saved-cell arithmetic only; no independent original-source numeric verification",
        "total_metrics": len(items),
        "valid_metrics": sum(
            bool(i["valid_observation"] or i["valid_forecast"]) for i in items.values()
        ),
        "arithmetic_supported_metrics": len(SPECS),
        "arithmetic_verified_metrics": verified,
        "arithmetic_failed_rows": failed,
        "metrics": items,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--days", type=int, default=7)
    parser.add_argument("--output", type=Path, default=Path("air_evidence_matrix.json"))
    parser.add_argument("--quality-report", type=Path)
    parser.add_argument("--source-commit")
    args = parser.parse_args()
    if not 1 <= args.days <= 14:
        parser.error("days must be 1–14")
    today = dt.datetime.now(UTC).astimezone(JST).date()
    start = today - dt.timedelta(days=args.days - 1)
    if args.quality_report is not None or args.source_commit is not None:
        if not args.quality_report or not args.source_commit or args.days != 7:
            parser.error("require a seven-day report and its source commit")
        summary = json.loads(args.quality_report.read_text(encoding="utf-8"))["seven_day_evidence"]
        require(summary["source_commit"] == args.source_commit, "wrong source commit")
        require(set(summary["metrics"]) == set(METRICS), "incomplete evidence")
        end = dt.date.fromisoformat(summary["end"])
        require(summary["start"] == (end - dt.timedelta(days=6)).isoformat(), "wrong window")
        require(end in (today, today - dt.timedelta(days=1)), "stale report")
    else:
        summary = matrix(fetch_rows(start, today))
        summary.update(start=start.isoformat(), end=today.isoformat())
    args.output.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({k: v for k, v in summary.items() if k != "metrics"}, ensure_ascii=False))
    if summary["audit_status"] != "arithmetic_checked":
        raise SystemExit(1)


if __name__ == "__main__":
    main()
