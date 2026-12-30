"""Persist validated upper-air gap records and verify source-specific readback.

No writes in probe mode. Each provider retains its existing explicit opt-in.
A forecast is never promoted to observation after its target date.
"""

import argparse
import datetime as dt
import json
import os
import re
import statistics
import urllib.error
import urllib.parse
import urllib.request

import collect as c
from jma_upper_air_probe import JST, STATIONS
from nexus_core import iso, number
from nexus_records import build_record
from upper_air_gap_probe import igra, velocity

MODEL = "om_ecmwf_vertical"
IGRA = "noaa_igra_derived"
IGRA_ROOT = "https://www.ncei.noaa.gov/pub/data/igra/derived/derived-por/"
VERSION = "upper-air-gap-records-1"
METRICS = {f"UP.{i:02}" for i in range(1, 60)}
DOCS = {
    MODEL: "https://open-meteo.com/en/docs/ecmwf-api",
    IGRA: "https://www.ncei.noaa.gov/products/weather-balloon/integrated-global-radiosonde-archive",
}
ATTR = {MODEL: "Open-Meteo / ECMWF IFS", IGRA: "NOAA NCEI IGRA v2.2 derived parameters"}


def allowed(source, env):
    return source in {item.strip() for item in env.get("WORLD_ENABLED_SOURCES", "").split(",")}


def provenance(row, source, metric, kind, unit):
    if (
        row["source_id"] != source
        or row["metric_id"] != metric
        or row["data_type"] != kind
        or row["unit"] != unit
        or not re.fullmatch(r"[0-9a-f]{64}", row["raw_hash"])
    ):
        raise ValueError("invalid source, type, unit or hash")


def record(source, metric, day, kind, value, unit, now, raw, location, quality, **kwargs):
    return build_record(
        source,
        metric,
        day,
        kind,
        value,
        unit,
        now,
        raw["raw_hash"],
        raw["source_url"],
        location,
        quality,
        docs_url=DOCS[source],
        attribution=ATTR[source],
        adapter_version=VERSION,
        **kwargs,
    )


def model_records(raw_rows, now):
    """One JST daily mean with all 24 original hourly forecasts, never a partial mean."""
    if not raw_rows:
        return []
    first = raw_rows[0]
    day = dt.datetime.fromisoformat(first["target_time"]).astimezone(JST).date()
    expected = [dt.datetime.combine(day, dt.time(h), JST) for h in range(24)]
    if expected[0] <= now:
        raise ValueError("forecast window must be wholly in the future")
    values = {}
    lat, lon = first["latitude"], first["longitude"]
    if not number(lat, -90, 90) or not number(lon, -180, 180):
        raise ValueError("invalid model coordinates")
    for row in raw_rows:
        provenance(row, MODEL, "UP.21", "FCST", "m/s")
        when = dt.datetime.fromisoformat(row["target_time"])
        if (
            when not in expected
            or when in values
            or row["pressure_hpa"] != 700
            or row["model"] != "ecmwf_ifs025"
            or (row["latitude"], row["longitude"]) != (lat, lon)
            or row["raw_hash"] != first["raw_hash"]
            or row["source_url"] != first["source_url"]
            or not row["source_url"].startswith("https://api.open-meteo.com/v1/ecmwf?")
            or not number(row["value"], -100, 100)
        ):
            raise ValueError("inconsistent model forecast sample")
        values[when] = row["value"]
    if len(values) != 24:
        return []
    hourly = [values[when] for when in expected]
    location = {
        "id": f"ecmwf-ifs025:{lat:.4f},{lon:.4f}",
        "name": f"ECMWF IFS 格子 {lat:.3f}, {lon:.3f}",
        "kind": "grid",
        "latitude": lat,
        "longitude": lon,
        "region": "近畿" if 33.0 <= lat <= 36.0 and 134.0 <= lon <= 137.0 else None,
    }
    return [
        record(
            MODEL,
            "UP.21",
            day,
            "FCST",
            statistics.mean(hourly),
            "m/s",
            now,
            first,
            location,
            "24 hourly model forecast values; not observation",
            snapshot=iso(now),
            coverage={"valid_hours": 24, "expected": 24},
            extra={
                "model": "ecmwf_ifs025",
                "pressure_hpa": 700,
                "source_variable": "vertical_velocity_700hPa",
                "aggregation": "JST daily mean of 24 hourly forecasts",
                "hourly_values": hourly,
                "hourly_start_jst": day.isoformat() + "T00:00",
                "sign": "positive upward; geometric velocity, not pressure velocity",
                "model_run_time": "not supplied by API",
            },
        )
    ]


def igra_records(raw_rows, now):
    result = []
    seen = set()
    for raw in raw_rows:
        metric = raw["metric_id"]
        if metric not in ("UP.28", "UP.29"):
            raise ValueError("unsupported IGRA metric")
        provenance(raw, IGRA, metric, "DERIVED", "m")
        station = raw["station_id"]
        name, region = STATIONS[station]
        when = dt.datetime.fromisoformat(raw["nominal_time"]).astimezone(JST)
        expected_variable = {"UP.28": "LFCHGT", "UP.29": "LNBHGT"}[metric]
        if (
            when > now
            or (metric, station, when) in seen
            or raw["parent_data_type"] != "OBS"
            or raw["variable"] != expected_variable
            or raw["height_reference"] != "above surface (AGL)"
            or not number(raw["value"], 0, 35000)
            or (raw["station_name"], raw["region"]) != (name, region)
            or not raw["source_url"].startswith(IGRA_ROOT)
        ):
            raise ValueError("invalid IGRA sounding provenance")
        seen.add((metric, station, when))
        location = {
            "id": f"igra-JAM000{station}",
            "name": name,
            "kind": "station",
            "station_id": station,
            "region": region,
        }
        row = record(
            IGRA,
            metric,
            when.date(),
            "DERIVED",
            raw["value"],
            "m",
            now,
            raw,
            location,
            "NOAA sounding-derived; missing levels not substituted",
            snapshot=iso(when),
            extra={
                "parent_data_type": "OBS",
                "nominal_time": iso(when),
                "station_id": station,
                "source_variable": expected_variable,
                "height_reference": "AGL",
                "aggregation": "individual sounding",
                "definition": "NOAA LFC/LNB; provider parcel method",
            },
        )
        row.update(valid_from=iso(when), valid_to=iso(when))
        result.append(row)
    return result


def db_get(params):
    """Read public environmental records; production workflow only."""
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("database read credentials not configured")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    request = urllib.request.Request(
        root + "/rest/v1/world500_records?" + urllib.parse.urlencode(params),
        headers=headers,
    )
    with c.OPENER.open(request, timeout=30) as response:
        rows = json.load(response)
    if not isinstance(rows, list):
        raise ValueError("invalid database readback")
    return rows


def verify_saved(rows, read=db_get):
    """Verify actual persisted metric, provenance, time, unit and numeric value."""
    keys = (
        "record_id",
        "metric_id",
        "source_id",
        "data_type",
        "location_id",
        "local_date",
        "canonical_unit",
        "valid_from",
        "valid_to",
        "value_numeric",
    )
    expected = {row["record_id"]: row for row in rows}
    if len(expected) != len(rows):
        raise ValueError("duplicate submitted record IDs")
    ids = sorted(expected)
    for offset in range(0, len(ids), 20):
        batch = ids[offset : offset + 20]
        query = {"select": "record_id,payload", "record_id": "in.(" + ",".join(batch) + ")"}
        stored = read(query)
        if len(stored) != len(batch) or {row["record_id"] for row in stored} != set(batch):
            raise ValueError("readback missing or duplicate records")
        for stored_row in stored:
            current = stored_row["payload"]
            original = expected[stored_row["record_id"]]
            if any(current.get(key) != original.get(key) for key in keys):
                raise ValueError("readback differs from submitted value or provenance")
    return len(ids)


def save_rows(rows, source, write=c.db_request, read=db_get, env=None):
    if not allowed(source, os.environ if env is None else env):
        raise PermissionError("source is not enabled for production writes: " + source)
    if any(row["source_id"] != source for row in rows):
        raise ValueError("mixed source batch")
    for offset in range(0, len(rows), 100):
        batch = rows[offset : offset + 100]
        changed = json.loads(write("rpc/world500_ingest", {"p_rows": batch}))
        if type(changed) is not int or not 0 <= changed <= len(batch):
            raise ValueError("invalid ingestion response")
    return verify_saved(rows, read)


def audit(now, days, read=db_get, *, strict=False):
    """Check window coverage only. Strict CLI audits exit 1 on gaps or rejected rows."""
    from nexus_catalog import load_catalog

    units = {m["id"]: m["unit"] for m in load_catalog()["metrics"] if m["id"] in METRICS}
    today = now.astimezone(JST).date()
    start = today - dt.timedelta(days=days - 1)
    end = today + dt.timedelta(days=2)
    saved = {metric: set() for metric in METRICS}
    rejected = 0
    for offset in range(0, 50000, 500):
        try:
            rows = read(
                {
                    "select": "record_id,metric_id,source_id,data_type,location_id,local_date,payload",
                    "metric_id": "in.(" + ",".join(sorted(METRICS)) + ")",
                    "local_date": "gte." + str(start),
                    "and": "(local_date.lte." + str(end) + ")",
                    # Match world500_records_day, with a unique tie-breaker.
                    "order": "local_date.asc,metric_id.asc,data_type.asc,record_id.asc",
                    "limit": 500,
                    "offset": offset,
                }
            )
        except (OSError, ValueError) as exc:
            if not strict:
                raise
            reason = (
                f"HTTP {exc.code}"
                if isinstance(exc, urllib.error.HTTPError)
                else type(exc).__name__
            )
            # Never log request URLs, credentials or a partial coverage count.
            print(
                "DB audit read failed", reason, "offset", offset, "coverage unverified", flush=True
            )
            raise SystemExit(1) from None
        for row in rows:
            p = row["payload"]
            metric = row["metric_id"]
            if (
                metric not in METRICS
                or any(
                    p.get(k) != row.get(k)
                    for k in ("metric_id", "source_id", "data_type", "location_id", "local_date")
                )
                or p.get("canonical_unit") != units.get(metric)
                or not number(p.get("value_numeric"), -1e15, 1e15)
                or not str(p.get("source_url", "")).startswith("https://")
                or not re.fullmatch(r"[0-9a-f]{64}", str(p.get("raw_hash", "")))
                or row["data_type"] not in ("OBS", "FCST", "ANALYSIS", "DERIVED", "CALC")
            ):
                rejected += 1
                continue
            saved[metric].add((row["source_id"], row["data_type"], row["location_id"]))
        if len(rows) < 500:
            break
    else:
        raise ValueError("audit page cap reached; incomplete result")
    for metric in sorted(saved):
        print("DB", metric, sorted(saved[metric]) or "no validated saved row", flush=True)
    missing = sorted(metric for metric, series in saved.items() if not series)
    print("DB coverage", len(METRICS) - len(missing), "/", len(METRICS), "window", start, end)
    print("DB missing", missing, "rejected records", rejected, flush=True)
    if strict and (missing or rejected):
        # Coverage cannot identify provider delays or prove a failed write.
        raise SystemExit(1)
    return missing


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", choices=("vertical", "igra", "audit"), required=True)
    parser.add_argument("--mode", choices=("probe", "collect"), default="probe")
    parser.add_argument("--station", choices=STATIONS, default="47778")
    parser.add_argument("--days", type=int, default=31)
    args = parser.parse_args()
    if not 1 <= args.days <= 366:
        parser.error("days must be 1–366")
    now = dt.datetime.now(c.UTC)
    if args.source == "audit":
        audit(now, args.days, read=db_get, strict=True)
        return
    source = MODEL if args.source == "vertical" else IGRA
    if args.mode == "collect" and not allowed(source, os.environ):
        parser.error("source not enabled: " + source)
    if source == MODEL:
        rows = model_records(velocity(34.71, 135.47, now), now)
    else:
        rows = igra_records(igra(args.station, args.days, now), now)
    if not rows:
        raise ValueError("no validated values; no substitution")
    print("validated", source, len(rows), "metrics", sorted({r["metric_id"] for r in rows}))
    if args.mode == "collect":
        print("readback verified", save_rows(rows, source), "records")


if __name__ == "__main__":
    main()
