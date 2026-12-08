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
CLASSIFICATIONS = (
    "OBSERVED",
    "OFFICIAL_MISSING",
    "NOT_PUBLISHED",
    "FETCH_FAILED",
    "PARSE_FAILED",
    "NOT_SAVED",
    "MISMATCH",
    "DUPLICATE",
    "UNVERIFIED",
)


def classify_source_error(exc):
    """Separate transport failures from failures interpreting a fetched source."""
    if isinstance(exc, (OSError, TimeoutError)):
        return "FETCH_FAILED"
    return "PARSE_FAILED"


def has_source_evidence(item):
    return (
        str(item.get("source_url", "")).startswith("https://www.data.jma.go.jp/stats/etrn/upper/")
        and re.fullmatch(r"[0-9a-f]{64}", str(item.get("raw_hash", ""))) is not None
    )


def has_valid_missing_evidence(item):
    """Require a recognized original marker and immutable source evidence."""
    return item.get("raw_temperature") in ("", "///", "--", "×") and has_source_evidence(item)


def classify_diagnosis(item):
    status = item.get("status")
    raw_temperature = str(item.get("raw_temperature", ""))
    if (
        status == "missing_saved"
        and type(item.get("official")) in (int, float)
        and re.fullmatch(r"-?\d+(?:\.\d+)?", raw_temperature) is not None
        and has_source_evidence(item)
    ):
        return "NOT_SAVED"
    if status == "official_missing_marker":
        return "OFFICIAL_MISSING" if has_valid_missing_evidence(item) else "PARSE_FAILED"
    if status == "official_not_listed":
        return (
            "NOT_PUBLISHED"
            if item.get("raw_temperature") is None and has_source_evidence(item)
            else "PARSE_FAILED"
        )
    return "PARSE_FAILED"


def classification_counts(entries):
    counts = {name: 0 for name in CLASSIFICATIONS}
    for item in entries:
        classification = item.get("classification", "PARSE_FAILED")
        counts[classification] = counts.get(classification, 0) + 1
    return counts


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
    """Read the original cell and retain source evidence even when parsing fails."""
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

    raw_hash = hashlib.sha256(raw).hexdigest()
    evidence = {
        "source_url": url,
        "raw_hash": raw_hash,
        "raw_temperature": None,
        "official": None,
    }
    if len(raw) > 2_000_000:
        evidence.update(
            {
                "status": "official_unusable_cell",
                "classification": "PARSE_FAILED",
                "error_type": "ObservationTableTooLarge",
            }
        )
        return evidence

    table = Table()
    try:
        table.feed(raw.decode("utf-8-sig"))
    except Exception as exc:
        evidence.update(
            {
                "status": "official_unusable_cell",
                "classification": "PARSE_FAILED",
                "error_type": type(exc).__name__,
            }
        )
        return evidence

    cells = [
        row[2]
        for row in table.rows
        if len(row) == 6 and row[0].isdigit() and int(row[0]) == day.day
    ]
    if len(cells) > 1:
        evidence.update(
            {
                "status": "official_unusable_cell",
                "classification": "PARSE_FAILED",
                "error_type": "DuplicateObservationDay",
            }
        )
        return evidence
    evidence["raw_temperature"] = cells[0] if cells else None

    try:
        observations = parse(raw, station, day.year, day.month, hour, 850, now)
    except Exception as exc:
        evidence.update(
            {
                "status": "official_unusable_cell",
                "classification": "PARSE_FAILED",
                "error_type": type(exc).__name__,
            }
        )
        return evidence

    official = [
        row["values"]["temperature"]["value"]
        for row in observations
        if dt.datetime.fromisoformat(row["nominal_time"]).date() == day
        and "temperature" in row["values"]
    ]
    evidence["official"] = official[0] if len(official) == 1 else None
    if len(official) == 1:
        evidence["status"] = "missing_saved"
    elif not cells:
        evidence["status"] = "official_not_listed"
    elif cells[0] in ("", "///", "--", "×"):
        evidence["status"] = "official_missing_marker"
    else:
        evidence["status"] = "official_unusable_cell"
    evidence["classification"] = classify_diagnosis(evidence)
    return evidence


def audit(day, rows, now, fetch=probe, live=True, inspect=inspect_missing_slot):
    stored, rejected = stored_values(rows, day)
    entries = []
    for station in STATIONS:
        for hour in (9, 21):
            values = stored.get((station, hour), [])
            item = {
                "station": station,
                "hour_jst": hour,
                "saved": values,
                "official": None,
            }
            if not live:
                item["status"] = "missing" if not values else "saved_unverified"
                item["classification"] = "UNVERIFIED"
            elif len(values) > 1:
                item["status"] = "duplicate"
                item["classification"] = "DUPLICATE"
            elif not values:
                try:
                    item.update(inspect(station, day, hour, now))
                    item["classification"] = classify_diagnosis(item)
                    if item["classification"] == "PARSE_FAILED":
                        item["status"] = "official_unusable_cell"
                except Exception as exc:
                    item["status"] = "official_error"
                    item["error_type"] = type(exc).__name__
                    item["classification"] = classify_source_error(exc)
            else:
                try:
                    observations = fetch(station, day.year, day.month, hour, 850, now)
                    official_rows = [
                        row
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
                    if len(official_rows) == 1:
                        official_row = official_rows[0]
                        item["official"] = official_row["values"]["temperature"]["value"]
                        item["source_url"] = official_row.get("source_url")
                        item["raw_hash"] = official_row.get("raw_hash")
                        if not has_source_evidence(item):
                            item["status"] = "official_unavailable"
                            item["classification"] = "PARSE_FAILED"
                        else:
                            item["status"] = (
                                "matched"
                                if math.isclose(
                                    values[0],
                                    item["official"],
                                    rel_tol=0,
                                    abs_tol=1e-6,
                                )
                                else "mismatch"
                            )
                            item["classification"] = (
                                "OBSERVED"
                                if item["status"] == "matched"
                                else "MISMATCH"
                            )
                    else:
                        item.update(inspect(station, day, hour, now))
                        diagnosis = classify_diagnosis(item)
                        if diagnosis == "NOT_SAVED":
                            item["status"] = (
                                "matched"
                                if math.isclose(
                                    values[0], item["official"], rel_tol=0, abs_tol=1e-6
                                )
                                else "mismatch"
                            )
                            item["classification"] = (
                                "OBSERVED" if item["status"] == "matched" else "MISMATCH"
                            )
                        elif diagnosis in ("OFFICIAL_MISSING", "NOT_PUBLISHED"):
                            item["status"] = "official_unavailable"
                            item["classification"] = "MISMATCH"
                        else:
                            item["status"] = "official_unavailable"
                            item["classification"] = "PARSE_FAILED"
                except Exception as exc:
                    item["status"] = "official_error"
                    item["error_type"] = type(exc).__name__
                    item["classification"] = classify_source_error(exc)
            entries.append(item)

    counts = classification_counts(entries)
    accounted = counts["OBSERVED"] + counts["OFFICIAL_MISSING"] + counts["NOT_PUBLISHED"]
    return {
        "date_jst": day.isoformat(),
        "metric": METRIC,
        "scope": "850 hPa temperature sentinel; not all upper-air parameters",
        "expected_slots": len(STATIONS) * 2,
        "saved_slots": sum(len(x["saved"]) == 1 for x in entries),
        "matched_slots": counts["OBSERVED"],
        "rejected_rows": rejected,
        "missing_saved_slots": counts["NOT_SAVED"],
        "official_missing_marker_slots": counts["OFFICIAL_MISSING"],
        "classification_counts": counts,
        "accounted_slots": accounted,
        "unresolved_slots": len(entries) - accounted,
        "entries": entries,
    }


def has_fatal_findings(report, saved_only=False):
    """Return whether the audit has rejected rows or unexplained slot gaps."""
    if report["rejected_rows"]:
        return True
    if saved_only:
        return report["saved_slots"] != report["expected_slots"]
    return report["unresolved_slots"] != 0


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
    if has_fatal_findings(report, saved_only=args.saved_only):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
