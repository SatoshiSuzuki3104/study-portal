"""Read-only audit of all 21 JMA pressure-level metrics, including derived theta."""

import argparse
import datetime as dt
import json
import math
import re
import sys

from jma_upper_air_probe import JST, LEVELS, STATIONS, probe
from jma_upper_air_records import DIRECT, FIELD_SPEC, THETA
from nexus_core import iso
from upper_air_gap_records import db_get

METRICS = sorted({m for fields in DIRECT.values() for m in fields.values()} | set(THETA.values()))


def expected_values(station, day, hour, level, now, fetch=probe):
    values = {}
    observations = fetch(station, day.year, day.month, hour, level, now)
    target = dt.datetime.combine(day, dt.time(hour), JST)
    matching = [
        row for row in observations if dt.datetime.fromisoformat(row["nominal_time"]) == target
    ]
    if len(matching) > 1:
        raise ValueError("duplicate source observation")
    if matching:
        row = matching[0]
        if (
            row["station_id"] != station
            or row["pressure_hpa"] != level
            or row["source_id"] != "jma_upper_air"
            or row["data_type"] != "OBS"
        ):
            raise ValueError("source provenance mismatch")
        values = row["values"]
    result = {}
    for field, metric in DIRECT[level].items():
        raw = values.get(field)
        unit = FIELD_SPEC[field][0]
        if raw is not None and raw["unit"] != unit:
            raise ValueError("source unit mismatch")
        result[metric] = ("OBS", unit, None if raw is None else raw["value"])
    if level in THETA:
        temp = values.get("temperature")
        theta = None if temp is None else (temp["value"] + 273.15) * (1000 / level) ** 0.2854
        result[THETA[level]] = ("DERIVED", "K", theta)
    return result


def read_rows(station, day, read=db_get):
    rows = []
    for offset in range(0, 2000, 100):
        batch = read(
            {
                "select": "record_id,metric_id,source_id,data_type,location_id,local_date,payload",
                "source_id": "eq.jma_upper_air",
                "location_id": "eq.jma-upper-" + station,
                "local_date": "eq." + day.isoformat(),
                "metric_id": "in.(" + ",".join(METRICS) + ")",
                "order": "record_id.asc",
                "limit": 100,
                "offset": offset,
            }
        )
        rows.extend(batch)
        if len(batch) < 100:
            return rows
    raise ValueError("audit pagination limit reached")


def index_rows(rows, station, day):
    indexed = {}
    invalid = 0
    for row in rows:
        p = row.get("payload") or {}
        extra = p.get("extra") or {}
        try:
            when = dt.datetime.fromisoformat(extra["nominal_time"])
            if when.utcoffset() is None:
                raise ValueError("naive time")
            when = when.astimezone(JST)
        except (KeyError, TypeError, ValueError):
            invalid += 1
            continue
        if (
            when.date() != day
            or when.hour not in (9, 21)
            or when != dt.datetime.combine(day, dt.time(when.hour), JST)
            or row.get("metric_id") not in METRICS
            or row.get("source_id") != "jma_upper_air"
            or row.get("location_id") != "jma-upper-" + station
            or row.get("local_date") != day.isoformat()
            or any(
                p.get(k) != row.get(k)
                for k in (
                    "record_id",
                    "metric_id",
                    "source_id",
                    "data_type",
                    "location_id",
                    "local_date",
                )
            )
        ):
            invalid += 1
            continue
        indexed.setdefault((when.hour, row["metric_id"]), []).append(p)
    return indexed, invalid


def saved_numeric(payload):
    value = payload.get("value_numeric")
    if type(value) in (int, float) and -sys.float_info.max <= value <= sys.float_info.max:
        return value
    return None


def compare(rows, expected, station, day, hour, level):
    kind, unit, official = expected
    if len(rows) > 1:
        return "duplicate"
    if official is None:
        return "unexpected_saved" if rows else "source_no_usable_numeric"
    if not rows:
        return "missing_saved"
    p = rows[0]
    extra = p.get("extra") or {}
    when = iso(dt.datetime.combine(day, dt.time(hour), JST))
    value = saved_numeric(p)
    if (
        p.get("data_type") != kind
        or p.get("canonical_unit") != unit
        or p.get("valid_from") != when
        or p.get("valid_to") != when
        or extra.get("station_id") != station
        or extra.get("pressure_hpa") != level
        or extra.get("parent_data_type") != "OBS"
        or not re.fullmatch(r"[0-9a-f]{64}", str(p.get("raw_hash", "")))
        or not str(p.get("source_url", "")).startswith(
            "https://www.data.jma.go.jp/stats/etrn/upper/"
        )
        or value is None
    ):
        return "invalid_saved"
    return "matched" if math.isclose(value, official, rel_tol=0, abs_tol=1e-6) else "mismatch"


def audit_station(station, day, now, rows, fetch=probe, source_only=False):
    indexed, invalid = index_rows(rows, station, day)
    entries = []
    for level in LEVELS:
        metrics = list(DIRECT[level].values())
        if level in THETA:
            metrics.append(THETA[level])
        for hour in (9, 21):
            try:
                expected = expected_values(station, day, hour, level, now, fetch)
            except Exception as exc:
                entries.extend(
                    {
                        "metric": metric,
                        "hour_jst": hour,
                        "pressure_hpa": level,
                        "status": "source_error",
                        "error_type": type(exc).__name__,
                    }
                    for metric in metrics
                )
                continue
            for metric, spec in expected.items():
                saved = indexed.get((hour, metric), [])
                status = (
                    ("source_numeric" if spec[2] is not None else "source_no_usable_numeric")
                    if source_only
                    else compare(saved, spec, station, day, hour, level)
                )
                entries.append(
                    {
                        "metric": metric,
                        "hour_jst": hour,
                        "pressure_hpa": level,
                        "data_type": spec[0],
                        "unit": spec[1],
                        "official_or_recomputed": spec[2],
                        "saved": [saved_numeric(row) for row in saved],
                        "status": status,
                    }
                )
    counts = {}
    for item in entries:
        status = item["status"]
        counts[status] = counts.get(status, 0) + 1
    return {
        "station": station,
        "date_jst": day.isoformat(),
        "expected_slots": len(METRICS) * 2,
        "invalid_rows": invalid,
        "counts": counts,
        "entries": entries,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--date", type=dt.date.fromisoformat, required=True)
    parser.add_argument("--station", choices=[*STATIONS, "all"], default="47778")
    parser.add_argument("--source-only", action="store_true")
    args = parser.parse_args()
    now = dt.datetime.now(JST)
    if args.date >= now.date():
        parser.error("audit a completed JST day")
    stations = list(STATIONS) if args.station == "all" else [args.station]
    reports = [
        audit_station(
            station,
            args.date,
            now,
            [] if args.source_only else read_rows(station, args.date),
            source_only=args.source_only,
        )
        for station in stations
    ]
    print(json.dumps(reports, ensure_ascii=False, allow_nan=False))
    # Lack of usable original values is reported separately and never counts as matched.
    allowed = {"source_numeric"} if args.source_only else {"matched"}
    allowed.add("source_no_usable_numeric")
    if any(
        report["invalid_rows"]
        or set(report["counts"]) - allowed
        or not report["counts"].get("source_numeric" if args.source_only else "matched")
        for report in reports
    ):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
