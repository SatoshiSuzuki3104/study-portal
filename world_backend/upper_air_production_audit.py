"""Audit persisted JMA observations by station and nominal time, without writes."""

import argparse
import datetime as dt
import hashlib
import json
import math
import re
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from jma_upper_air_probe import JST, ROOT, STATIONS, Table, parse, probe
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


def inspect_missing_slot(station, day, hour, now, opener=urlopen):
    """Read the original table cell even when no numeric observation was parsed."""
    url = (
        ROOT
        + "?"
        + urlencode(
            {
                "atm": 850,
                "day": "",
                "hour": hour,
                "month": day.month,
                "point": station,
                "view": "",
                "year": day.year,
            }
        )
    )
    request = Request(url, headers={"User-Agent": "StudyPortal-NEXUS/1.0"})
    with opener(request, timeout=25) as response:
        raw = response.read(2_000_001)
    if len(raw) > 2_000_000:
        raise ValueError("observation table too large")
    observations = parse(raw, station, day.year, day.month, hour, 850, now)
    table = Table()
    table.feed(raw.decode("utf-8-sig"))
    cells = [
        row[2]
        for row in table.rows
        if len(row) == 6 and row[0].isdigit() and int(row[0]) == day.day
    ]
    if len(cells) > 1:
        raise ValueError("duplicate day")
    official = [
        row["values"]["temperature"]["value"]
        for row in observations
        if dt.datetime.fromisoformat(row["nominal_time"]).date() == day
        and "temperature" in row["values"]
    ]
    result = {
        "source_url": url,
        "raw_hash": hashlib.sha256(raw).hexdigest(),
        "raw_temperature": cells[0] if cells else None,
        "official": official[0] if len(official) == 1 else None,
    }
    if len(official) == 1:
        result["status"] = "missing_saved"
    elif not cells:
        result["status"] = "official_not_listed"
    elif cells[0] in ("", "///", "--", "×"):
        result["status"] = "official_missing_marker"
    else:
        result["status"] = "official_unusable_cell"
    return result


def audit(day, rows, now, fetch=probe, live=True, inspect=inspect_missing_slot):
    stored, rejected = stored_values(rows, day)
    entries = []
    for station in STATIONS:
        for hour in (9, 21):
            values = stored.get((station, hour), [])
            item = {"station": station, "hour_jst": hour, "saved": values, "official": None}
            if not values:
                if not live:
                    item["status"] = "missing"
                else:
                    try:
                        item.update(inspect(station, day, hour, now))
                    except Exception as exc:
                        item["status"] = "official_error"
                        item["error_type"] = type(exc).__name__
            elif len(values) != 1:
                item["status"] = "duplicate"
            elif not live:
                item["status"] = "saved_unverified"
            else:
                try:
                    observations = fetch(station, day.year, day.month, hour, 850, now)
                    official = [
                        row["values"]["temperature"]["value"]
                        for row in observations
                        if dt.datetime.fromisoformat(row["nominal_time"])
                        == dt.datetime.combine(day, dt.time(hour), JST)
                        and row["station_id"] == station
                        and row["pressure_hpa"] == 850
                        and row["source_id"] == "jma_upper_air"
                        and row["data_type"] == "OBS"
                        and "temperature" in row["values"]
                        and row["values"]["temperature"]["unit"] == "℃"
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
    expected_slots = len(STATIONS) * 2
    matched_slots = sum(x["status"] == "matched" for x in entries)
    official_missing_marker_slots = sum(
        x["status"] == "official_missing_marker" for x in entries
    )
    return {
        "date_jst": day.isoformat(),
        "metric": METRIC,
        "scope": "850 hPa temperature sentinel; not all upper-air parameters",
        "expected_slots": expected_slots,
        "expected_numeric_slots": expected_slots - official_missing_marker_slots,
        "saved_slots": sum(len(x["saved"]) == 1 for x in entries),
        "matched_slots": matched_slots,
        "rejected_rows": rejected,
        "missing_saved_slots": sum(x["status"] == "missing_saved" for x in entries),
        "official_missing_marker_slots": official_missing_marker_slots,
        "officially_classified_slots": matched_slots + official_missing_marker_slots,
        "unresolved_slots": (
            expected_slots - matched_slots - official_missing_marker_slots
        ),
        "entries": entries,
    }


def audit_complete(report, live=True):
    """Require saved values and evidence for official missing markers."""
    if report["rejected_rows"]:
        return False

    if not live:
        return (
            report["saved_slots"] == report["expected_slots"]
            and all(item["status"] == "saved_unverified" for item in report["entries"])
        )

    expected_numeric = (
        report["expected_slots"] - report["official_missing_marker_slots"]
    )
    allowed_statuses = {"matched", "official_missing_marker"}
    if any(item["status"] not in allowed_statuses for item in report["entries"]):
        return False

    marker_entries = [
        item
        for item in report["entries"]
        if item["status"] == "official_missing_marker"
    ]
    marker_evidence_valid = all(
        item.get("raw_temperature") in ("", "///", "--", "×")
        and bool(item.get("source_url"))
        and re.fullmatch(r"[0-9a-f]{64}", str(item.get("raw_hash", "")))
        for item in marker_entries
    )
    return (
        marker_evidence_valid
        and report["saved_slots"] == expected_numeric
        and report["matched_slots"] == expected_numeric
        and report["officially_classified_slots"] == report["expected_slots"]
        and report["unresolved_slots"] == 0
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--date", type=dt.date.fromisoformat)
    parser.add_argument("--saved-only", action="store_true")
    parser.add_argument("--diagnose-missing", action="store_true")
    args = parser.parse_args()
    now = dt.datetime.now(JST)
    day = args.date or now.date() - dt.timedelta(days=1)
    if day >= now.date():
        parser.error("audit a completed JST day")
    if args.diagnose_missing:
        if args.saved_only:
            parser.error("diagnostic requires the official source")
        slots = (("47778", 21), ("47807", 9), ("47909", 21), ("47945", 9))
        for station, hour in slots:
            result = inspect_missing_slot(station, day, hour, now)
            print(json.dumps({"station": station, "hour_jst": hour, **result}, ensure_ascii=False))
        return
    report = audit(day, read_day(day), now, live=not args.saved_only)
    print(json.dumps(report, ensure_ascii=False, allow_nan=False))
    if not audit_complete(report, live=not args.saved_only):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
