"""Collect verified river sources; read back saved values and never invent missing data."""

import argparse
import datetime as dt
import json
import math
import os
import re
import subprocess
import sys
import urllib.parse
import urllib.request
from decimal import Decimal
from pathlib import Path

import collect as c
from nexus_core import JST, UTC, iso
from nexus_records import build_record

ROOT = Path(__file__).resolve().parent
GAUGE = "mlit_hirakata_gauge_probe"
STATION = "mlit-306041286606090"
VERSION = "river-operational-1"
SOURCES = {
    GAUGE: ("river_gauge_probe.py", [], {"RIV.01": ("OBS", "m"), "RIV.15": ("DERIVED", "区分")}),
    "jwa_river_probe": (
        "river_observation_probe.py",
        [],
        {
            "RIV.06": ("OBS", "m"),
            "RIV.07": ("DERIVED", "m"),
            "RIV.08": ("DERIVED", "m³"),
            "RIV.09": ("DERIVED", "%"),
            "RIV.10": ("OBS", "m³/s"),
        },
    ),
    "jma_keihoku_rain_probe": ("river_rain_probe.py", [], {"RIV.05": ("OBS", "mm")}),
    "jwa_hiyoshi_rain_probe": (
        "river_basin_rain_probe.py",
        ["--all"],
        {"RIV.04": ("DERIVED", "mm")},
    ),
    "mlit_yodo_sample_probe": (
        "river_sample_probe.py",
        [],
        {"RIV.03": ("DERIVED", "m³/s"), "RIV.11": ("OBS", "℃"), "RIV.13": ("OBS", "pH")},
    ),
    "mlit_katsura_quality_probe": (
        "river_quality_probe.py",
        [],
        {"RIV.12": ("OBS", "度"), "RIV.14": ("OBS", "mS/m")},
    ),
}
HASH = re.compile(r"[0-9a-f]{64}")


def get_rows(params):
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("server configuration missing")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    url = root + "/rest/v1/world500_records?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers=headers)
    with c.OPENER.open(req, timeout=30) as response:
        if response.status != 200:
            raise ValueError("readback HTTP failure")
        result = json.loads(response.read(8_000_001))
    if not isinstance(result, list):
        raise ValueError("invalid DB readback")
    return result


def validate(rows, source, now):
    routes = dict(SOURCES[source][2])
    if source == GAUGE:
        routes["RIV.02"] = ("DERIVED", "m")
    seen = set()
    for row in rows:
        value = row.get("value_numeric")
        key = row["record_id"]
        if (
            row["source_id"] != source
            or routes.get(row["metric_id"]) != (row["data_type"], row["canonical_unit"])
            or not HASH.fullmatch(row["raw_hash"])
            or not HASH.fullmatch(key)
            or key in seen
            or dt.date.fromisoformat(row["local_date"]) > now.astimezone(JST).date()
            or not isinstance(value, (int, float))
            or isinstance(value, bool)
            or not math.isfinite(value)
        ):
            raise ValueError("record fails provenance or duplicate check")
        seen.add(key)
    if not rows:
        raise ValueError("empty source")
    return rows


def fetch(source, now):
    script, args, _ = SOURCES[source]
    process = subprocess.run(
        [sys.executable, str(ROOT / script), *args],
        check=True,
        capture_output=True,
        text=True,
        timeout=100,
    )
    return validate(json.loads(process.stdout), source, now)


def gauge_samples(row):
    if (
        row.get("metric_id") != "RIV.01"
        or row.get("source_id") != GAUGE
        or row.get("location_id") != STATION
        or row.get("data_type") != "OBS"
        or row.get("canonical_unit") != "m"
    ):
        raise ValueError("gauge series mismatch")
    out = {}
    for item in row.get("extra", {}).get("hourly_samples") or []:
        stamp = dt.datetime.fromisoformat(item["at"].replace("Z", "+00:00"))
        if stamp.utcoffset() is None:
            raise ValueError("gauge sample timestamp must include a timezone")
        local = stamp.astimezone(JST)
        value = item["value"]
        if (
            local.date().isoformat() != row["local_date"]
            or local.minute
            or local.second
            or local.microsecond
            or not isinstance(value, (float, int))
            or isinstance(value, bool)
            or not -30 <= value <= 40
            or not HASH.fullmatch(item["raw_hash"])
        ):
            raise ValueError("invalid stored gauge sample")
        out[iso(stamp)] = item
    return out


def prepare_gauge(rows, stored, now):
    # Keep the observed hourly points from the previous source response; do not
    # infer a 24-hour difference from two daily maxima/latest observations.
    by_date = {row["local_date"]: row for row in stored}
    samples = {}
    datums = {}
    gauge_rows = [row for row in rows if row["metric_id"] == "RIV.01"]
    for row in [*stored, *gauge_rows]:
        date = row["local_date"]
        datum = row.get("extra", {}).get("datum")
        if not isinstance(datum, str) or not datum.strip():
            datum = None
        if date in datums and (datum is None or datum != datums[date]):
            raise ValueError("cannot combine hourly observations with different or unknown datums")
        datums[date] = datum
        # Preserve the first evidence for unchanged samples across rolling downloads.
        for stamp, sample in gauge_samples(row).items():
            if stamp not in samples or samples[stamp]["value"] != sample["value"]:
                samples[stamp] = sample
    out = []
    for row in rows:
        day = dt.date.fromisoformat(row["local_date"])
        if row["metric_id"] == "RIV.01":
            day_samples = [
                item
                for stamp, item in sorted(samples.items())
                if dt.datetime.fromisoformat(stamp).astimezone(JST).date() == day
            ]
            if not day_samples:
                raise ValueError("gauge samples missing")
            old = by_date.get(row["local_date"])
            if old and old["extra"]["observed_at"] > row["extra"]["observed_at"]:
                row = dict(old, fetched_at=iso(now))
                row["extra"] = dict(old["extra"])
            row["extra"]["hourly_samples"] = day_samples
            out.append(row)
        elif row["metric_id"] == "RIV.15":
            old = by_date.get(row["local_date"])
            # Do not overwrite a newer danger class with an older snapshot.
            if not old or old["extra"]["observed_at"] <= row["extra"]["observed_at"]:
                out.append(row)
    # Recover every exact midnight pair available from the retained observations,
    # even if the live 24-hour response no longer contains that calendar day.
    candidates = dict(by_date)
    candidates.update({row["local_date"]: row for row in out if row["metric_id"] == "RIV.01"})
    for date, row in sorted(candidates.items()):
        day = dt.date.fromisoformat(date)
        # Stable reference time: 00:00 JST today versus 00:00 JST yesterday.
        # It is not the change of the latest daily value.
        stamp = dt.datetime.combine(day, dt.time(), JST)
        previous = stamp - dt.timedelta(days=1)
        a, b = samples.get(iso(stamp)), samples.get(iso(previous))
        datum = datums[date]
        if (
            a is not None
            and b is not None
            and stamp <= now
            and datum is not None
            and datum == datums.get(previous.date().isoformat())
        ):
            delta = float(Decimal(str(a["value"])) - Decimal(str(b["value"])))
            out.append(
                build_record(
                    GAUGE,
                    "RIV.02",
                    day,
                    "DERIVED",
                    delta,
                    "m",
                    now,
                    a["raw_hash"],
                    row["source_url"],
                    row["location"],
                    "PROVISIONAL_PAIRED_OBSERVATIONS",
                    docs_url=row["docs_url"],
                    attribution=row["attribution"],
                    adapter_version=VERSION,
                    extra={
                        "definition": "枚方観測所・当日0時−前日0時（JST）",
                        "observed_at": iso(stamp),
                        "previous_at": iso(previous),
                        "current_m": a["value"],
                        "previous_m": b["value"],
                        # The ingest RPC ignores top-level digest-only changes.
                        "current_raw_hash": a["raw_hash"],
                        "previous_raw_hash": b["raw_hash"],
                        "datum": datum,
                    },
                )
            )
    return validate(out, GAUGE, now)


def save_and_verify(rows):
    fields = (
        "metric_id",
        "source_id",
        "location_id",
        "local_date",
        "data_type",
        "canonical_unit",
        "value_numeric",
        "extra",
    )
    for start in range(0, len(rows), 50):
        batch = rows[start : start + 50]
        c.db_request("rpc/world500_ingest", {"p_rows": batch})
        ids = [row["record_id"] for row in batch]
        saved = get_rows(
            {"select": "record_id,payload", "record_id": "in.(" + ",".join(ids) + ")", "limit": 50}
        )
        actual = {row["record_id"]: row["payload"] for row in saved}
        for row in batch:
            value = actual.get(row["record_id"])
            if not value or any(value.get(f) != row.get(f) for f in fields):
                raise ValueError(
                    "saved payload does not match validated source: " + row["metric_id"]
                )
            if row["metric_id"] == "RIV.02" and value.get("raw_hash") != row["raw_hash"]:
                raise ValueError("saved pair digest mismatch")
            if not HASH.fullmatch(value.get("raw_hash", "")):
                raise ValueError("saved source digest missing")
    return len(rows)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=["probe", "collect"], default="probe")
    parser.add_argument("--group", choices=["all", "gauge", "daily", "archive"], default="all")
    args = parser.parse_args()
    if args.mode == "collect" and os.getenv("WORLD_RIVER_ENABLED") == "false":
        parser.error("river collection explicitly disabled")
    groups = {
        "all": list(SOURCES),
        "gauge": [GAUGE],
        "daily": ["jwa_river_probe", "jma_keihoku_rain_probe"],
        "archive": [
            "jwa_hiyoshi_rain_probe",
            "mlit_yodo_sample_probe",
            "mlit_katsura_quality_probe",
        ],
    }
    failed = False
    for source in groups[args.group]:
        now = dt.datetime.now(UTC)
        accepted = 0
        err = None
        try:
            rows = fetch(source, now)
            if source == GAUGE:
                stored = []
                if args.mode == "collect":
                    start = now.astimezone(JST).date() - dt.timedelta(days=4)
                    stored = [
                        item["payload"]
                        for item in get_rows(
                            {
                                "select": "payload",
                                "metric_id": "eq.RIV.01",
                                "source_id": "eq." + GAUGE,
                                "location_id": "eq." + STATION,
                                "local_date": "gte." + str(start),
                                "limit": 10,
                            }
                        )
                    ]
                rows = prepare_gauge(rows, stored, now)
            if args.mode == "collect":
                accepted = save_and_verify(rows)
            metrics = sorted({row["metric_id"] for row in rows})
            print(source, "validated", len(rows), "readback", accepted, "metrics", metrics)
            if source == GAUGE and "RIV.02" not in metrics:
                print("RIV.02 no exact pair with a shared datum; no substitute saved")
        except Exception as exc:
            err = type(exc).__name__ + ": " + str(exc)[:250]
            print(source, err, file=sys.stderr)
            failed = True
        if args.mode == "collect":
            c.db_request(
                "rpc/world500_log",
                {
                    "p_run": {
                        "run_id": c.sha([source, iso(now), VERSION]),
                        "source_id": source,
                        "start_at": iso(now),
                        "end_at": iso(dt.datetime.now(UTC)),
                        "status": "failed" if err else "success",
                        "accepted": accepted,
                        "error": err,
                        "adapter_version": VERSION,
                    }
                },
            )
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
