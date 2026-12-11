"""Read-only coverage audit of retained Hirakata hourly observations."""

import argparse
import datetime as dt
import json
from collections import defaultdict

from nexus_core import JST, UTC, iso
from river_audit import audit_record
from river_collect import GAUGE, STATION, gauge_samples, get_rows


def coverage_report(rows, start, end, now):
    today = now.astimezone(JST).date()
    days = (end - start).days + 1
    if not 1 <= days <= 366 or end >= today:
        raise ValueError("select 1 to 366 completed JST calendar days")
    earliest = start - dt.timedelta(days=1)
    samples = defaultdict(list)
    for row in rows:
        audit_record(row, "RIV.01", now)
        payload = row["payload"]
        day = dt.date.fromisoformat(payload["local_date"])
        if not earliest <= day <= end:
            raise ValueError("unexpected observation date")
        points = gauge_samples(payload)
        raw = payload.get("extra", {}).get("hourly_samples") or []
        datum = payload.get("extra", {}).get("datum")
        if len(points) != len(raw) or not isinstance(datum, str) or not datum.strip():
            raise ValueError("duplicate timestamp or missing water-level datum")
        for key, point in points.items():
            samples[key].append((datum, point["value"], point["raw_hash"]))

    def status(stamp):
        evidence = samples.get(iso(stamp), [])
        if not evidence:
            return "missing"
        if len({item[:2] for item in evidence}) != 1:
            return "conflict"
        return "available"

    report = []
    for offset in range(days):
        day = start + dt.timedelta(days=offset)
        midnight = dt.datetime.combine(day, dt.time(), JST)
        hours = [status(midnight + dt.timedelta(hours=h)) for h in range(24)]
        previous = midnight - dt.timedelta(days=1)
        pair = [status(previous), hours[0]]
        pair_status = "available"
        if "conflict" in pair:
            pair_status = "conflict"
        elif "missing" in pair:
            pair_status = "missing"
        if pair_status == "available":
            if samples[iso(previous)][0][0] != samples[iso(midnight)][0][0]:
                pair_status = "conflict"
        report.append(
            {
                "date": str(day),
                "available_hours": hours.count("available"),
                "missing_hours": hours.count("missing"),
                "conflicting_hours": hours.count("conflict"),
                "midnight_pair": pair_status,
            }
        )
    expected = days * 24
    available = sum(row["available_hours"] for row in report)
    missing = sum(row["missing_hours"] for row in report)
    conflicting = sum(row["conflicting_hours"] for row in report)
    return {
        "station": STATION,
        "start": str(start),
        "end": str(end),
        "expected_hours": expected,
        "available_hours": available,
        "missing_hours": missing,
        "conflicting_hours": conflicting,
        "coverage_fraction": available / expected,
        "missing_fraction": missing / expected,
        "available_midnight_pairs": sum(row["midnight_pair"] == "available" for row in report),
        "expected_midnight_pairs": days,
        "daily": report,
        "limitations": (
            "Retained observations only; absence is not proof of source outage. "
            "No imputation, revision history, or independent source retrieval."
        ),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--start", required=True, type=dt.date.fromisoformat)
    parser.add_argument("--end", required=True, type=dt.date.fromisoformat)
    args = parser.parse_args()
    now = dt.datetime.now(UTC)
    if not 1 <= (args.end - args.start).days + 1 <= 366:
        parser.error("select 1 to 366 days")
    if args.end >= now.astimezone(JST).date():
        parser.error("end must be a completed JST calendar day")
    earliest = args.start - dt.timedelta(days=1)
    rows = get_rows(
        {
            "select": "*",
            "metric_id": "eq.RIV.01",
            "source_id": "eq." + GAUGE,
            "location_id": "eq." + STATION,
            "data_type": "eq.OBS",
            "and": f"(local_date.gte.{earliest},local_date.lte.{args.end})",
            "order": "local_date.asc,record_id.asc",
            "limit": 1000,
        }
    )
    if len(rows) >= 1000:
        raise ValueError("potentially truncated readback; select a shorter interval")
    report = coverage_report(rows, args.start, args.end, now)
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
