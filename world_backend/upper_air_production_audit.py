"""Audit persisted JMA observations by station and nominal time, without writes."""

import argparse
import datetime as dt
import json
import math
import re

from jma_upper_air_probe import JST, STATIONS, probe
from upper_air_gap_records import db_get

METRIC = "UP.02"


def read_day(day, read=db_get):
    rows = []
    for offset in range(0, 10000, 200):
        batch = read(
            {
                "select": "record_id,metric_id,source_id,data_type,location_id,local_date,payload",
                "source_id": "eq.jma_upper_air",
                "metric_id": "eq." + METRIC,
                "local_date": "eq." + day.isoformat(),
                "order": "record_id.asc",
                "limit": 200,
                "offset": offset,
            }
        )
        rows.extend(batch)
        if len(batch) < 200:
            return rows
    raise ValueError("audit pagination limit reached")


def stored_values(rows, day):
    result = {}
    rejected = 0
    for row in rows:
        p = row.get("payload") or {}
        extra = p.get("extra") or {}
        loc = p.get("location") or {}
        station = loc.get("station_id")
        value = p.get("value_numeric")
        try:
            when = dt.datetime.fromisoformat(extra.get("nominal_time", ""))
            if when.utcoffset() is None:
                raise ValueError("naive time")
            when = when.astimezone(JST)
        except (ValueError, TypeError):
            rejected += 1
            continue
        key = (station, when.hour)
        if (
            station not in STATIONS
            or when.date() != day
            or when.hour not in (9, 21)
            or when.minute
            or when.second
            or when.microsecond
            or row.get("source_id") != "jma_upper_air"
            or row.get("metric_id") != METRIC
            or row.get("data_type") != "OBS"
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
            or p.get("canonical_unit") != "℃"
            or extra.get("pressure_hpa") != 850
            or type(value) not in (float, int)
            or not math.isfinite(value)
            or not -120 <= value <= 70
            or not re.fullmatch(r"[0-9a-f]{64}", str(p.get("raw_hash", "")))
            or not str(p.get("source_url", "")).startswith(
                "https://www.data.jma.go.jp/stats/etrn/upper/"
            )
        ):
            rejected += 1
            continue
        result.setdefault(key, []).append(value)
    return result, rejected


def audit(day, rows, now, fetch=probe, live=True):
    stored, rejected = stored_values(rows, day)
    entries = []
    for station in STATIONS:
        for hour in (9, 21):
            values = stored.get((station, hour), [])
            item = {"station": station, "hour_jst": hour, "saved": values, "official": None}
            if len(values) != 1:
                item["status"] = "missing" if not values else "duplicate"
            elif not live:
                item["status"] = "saved_unverified"
            else:
                try:
                    observations = fetch(station, day.year, day.month, hour, 850, now)
                    official = [
                        row["values"]["temperature"]["value"]
                        for row in observations
                        if dt.datetime.fromisoformat(row["nominal_time"]).astimezone(JST).date()
                        == day
                        and "temperature" in row["values"]
                    ]
                    if len(official) != 1:
                        item["status"] = "official_unavailable"
                    else:
                        item["official"] = official[0]
                        item["status"] = (
                            "matched"
                            if math.isclose(values[0], official[0], rel_tol=0, abs_tol=1e-6)
                            else "mismatch"
                        )
                except Exception as exc:
                    item["status"] = "official_error"
                    item["error_type"] = type(exc).__name__
            entries.append(item)
    return {
        "date_jst": day.isoformat(),
        "metric": METRIC,
        "scope": "850 hPa temperature sentinel; not all upper-air parameters",
        "expected_slots": len(STATIONS) * 2,
        "saved_slots": sum(len(x["saved"]) == 1 for x in entries),
        "matched_slots": sum(x["status"] == "matched" for x in entries),
        "rejected_rows": rejected,
        "entries": entries,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--date", type=dt.date.fromisoformat)
    parser.add_argument("--saved-only", action="store_true")
    args = parser.parse_args()
    now = dt.datetime.now(JST)
    day = args.date or now.date() - dt.timedelta(days=1)
    if day >= now.date():
        parser.error("audit a completed JST day")
    report = audit(day, read_day(day), now, live=not args.saved_only)
    print(json.dumps(report, ensure_ascii=False, allow_nan=False))
    if (
        report["rejected_rows"]
        or report["saved_slots"] != report["expected_slots"]
        or (not args.saved_only and report["matched_slots"] != report["expected_slots"])
    ):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
