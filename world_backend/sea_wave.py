"""PacIOOS WW3 partition peak periods; fixed marine grid, full JST-day samples."""

import argparse
import csv
import datetime as dt
import hashlib
import math
import os
import statistics
import urllib.parse
import urllib.request

import collect as c
from sea_readback import readback

SOURCE = "pacioos_ww3_kii"
VERSION = "sea-wave-1"
DOC = "https://pae-paha.pacioos.hawaii.edu/erddap/griddap/ww3_global.html"
BASE = "https://pae-paha.pacioos.hawaii.edu/erddap/griddap/ww3_global.csv"
LOCATION = {
    "id": "ww3-global:34.0,135.0",
    "name": "紀伊水道付近 WW3 0.5度海洋格子",
    "kind": "grid",
    "latitude": 34.0,
    "longitude": 135.0,
}
METRICS = {"wper": "SEA.26", "sper": "SEA.27"}


def query(day, days):
    start = dt.datetime.combine(day, dt.time(), c.JST).astimezone(c.UTC)
    end = start + dt.timedelta(hours=days * 24 - 1)
    index = f"[({c.iso(start)}):1:({c.iso(end)})][(0)][(34.0)][(135.0)]"
    return BASE + "?" + urllib.parse.quote("wper" + index + ",sper" + index, safe=":,().")


def fetch(day, days):
    url = query(day, days)
    req = urllib.request.Request(url, headers={"User-Agent": "NEXUS PacIOOS WW3 collector"})
    with c.OPENER.open(req, timeout=30) as response:
        raw = response.read(200001)
        if response.status != 200 or len(raw) > 200000:
            raise ValueError("invalid WW3 response")
    return raw, url


def parse(raw, day, days):
    rows = list(csv.reader(raw.decode("utf-8").splitlines()))
    if rows[:2] != [
        ["time", "depth", "latitude", "longitude", "wper", "sper"],
        ["UTC", "m", "degrees_north", "degrees_east", "seconds", "seconds"],
    ]:
        raise ValueError("WW3 column or unit mismatch")
    start = dt.datetime.combine(day, dt.time(), c.JST).astimezone(c.UTC)
    expected = [start + dt.timedelta(hours=i) for i in range(days * 24)]
    if len(rows) != len(expected) + 2:
        raise ValueError("WW3 time coverage mismatch")
    result = {field: [] for field in METRICS}
    for row, when in zip(rows[2:], expected):
        if len(row) != 6 or row[0] != c.iso(when):
            raise ValueError("WW3 timestamp mismatch")
        if tuple(map(float, row[1:4])) != (0.0, 34.0, 135.0):
            raise ValueError("WW3 grid mismatch")
        for field, cell in zip(METRICS, row[4:]):
            value = float(cell) if cell else math.nan
            result[field].append(value if c.number(value, 0.01, 60) else None)
    return result


def records(raw, url, day, days, now):
    values = parse(raw, day, days)
    c.DOC[SOURCE] = DOC
    c.ATTR[SOURCE] = "PacIOOS / University of Hawaii / NOAA NCEP, WAVEWATCH III"
    digest = hashlib.sha256(raw).hexdigest()
    result = []
    for i in range(days):
        date = day + dt.timedelta(days=i)
        for field, metric in METRICS.items():
            hourly = values[field][i * 24 : (i + 1) * 24]
            if None in hourly:
                continue
            row = c.record(
                SOURCE,
                metric,
                date,
                "FCST",
                round(statistics.mean(hourly), 6),
                "s",
                now,
                digest,
                url,
                LOCATION,
                "WW3モデル・実測ではない・航海用途不可",
                snapshot=c.iso(now),
                coverage={"valid_samples": 24, "expected_samples": 24},
                extra={
                    "formula": "24 hourly partition peak periods, arithmetic mean",
                    "source_variable": field,
                    "hourly_values": hourly,
                    "model": "PacIOOS WW3 global best time series",
                    "model_run_time_unknown": True,
                    "not_for_navigation": True,
                },
            )
            row["adapter_version"] = VERSION
            result.append(row)
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=("probe", "collect"), default="probe")
    args = parser.parse_args()
    if args.mode == "collect" and os.getenv("WORLD_SEA_ENABLED") != "true":
        parser.error("WORLD_SEA_ENABLED required")
    now = dt.datetime.now(c.UTC)
    day = now.astimezone(c.JST).date()
    raw, url = fetch(day, 3)
    rows = records(raw, url, day, 3, now)
    for row in rows:
        print(row["metric_id"], row["local_date"], row["value_numeric"], row["canonical_unit"])
    if {row["metric_id"] for row in rows} != set(METRICS.values()):
        raise ValueError("one or more wave metrics unavailable")
    if args.mode == "collect":
        accepted = 0
        error = None
        try:
            accepted = int(c.db_request("rpc/world500_ingest", {"p_rows": rows}))
            print("DB readback verified", readback(rows))
        except Exception as exc:
            error = c.public_error_code(exc)
            raise
        finally:
            c.db_request(
                "rpc/world500_log",
                {
                    "p_run": {
                        "run_id": c.sha([SOURCE, c.iso(now), args.mode]),
                        "source_id": SOURCE,
                        "start_at": c.iso(now),
                        "end_at": c.iso(dt.datetime.now(c.UTC)),
                        "status": "failed" if error else "success" if len(rows) == 6 else "partial",
                        "accepted": accepted,
                        "error": error,
                        "adapter_version": VERSION,
                    }
                },
            )
        print("DB accepted", accepted)


if __name__ == "__main__":
    c.run_public_cli(main)
