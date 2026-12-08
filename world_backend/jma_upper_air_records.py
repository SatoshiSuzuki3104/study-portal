"""Convert official JMA pressure-level observations to distinct NEXUS records.

Probe is read-only. Collection requires an explicit existing-source approval.
Daily extrema and averages are not inferred from twice-daily soundings.
"""

import argparse
import datetime as dt
import json
import math
import os

from jma_upper_air_probe import FIELDS, JST, LEVELS, STATIONS, probe
from nexus_core import iso, number
from nexus_records import build_record

SOURCE = "jma_upper_air"
DOC = "https://www.data.jma.go.jp/stats/etrn/upper/"
VERSION = "jma-upper-air-records-1"
DIRECT = {
    925: {"temperature": "UP.01"},
    850: {
        "temperature": "UP.02",
        "relative_humidity": "UP.08",
        "geopotential_height": "UP.11",
        "wind_speed": "UP.15",
        "wind_direction": "UP.16",
    },
    700: {
        "temperature": "UP.03",
        "relative_humidity": "UP.09",
        "geopotential_height": "UP.12",
        "wind_speed": "UP.17",
    },
    500: {
        "temperature": "UP.04",
        "relative_humidity": "UP.10",
        "geopotential_height": "UP.13",
        "wind_speed": "UP.18",
    },
    300: {
        "temperature": "UP.05",
        "geopotential_height": "UP.14",
        "wind_speed": "UP.19",
        "wind_direction": "UP.20",
    },
}
THETA = {850: "UP.07", 700: "UP.34", 500: "UP.35"}
FIELD_SPEC = {field: (unit, low, high) for field, unit, low, high in FIELDS}


def records(observation, now):
    station = observation["station_id"]
    level = observation["pressure_hpa"]
    when = dt.datetime.fromisoformat(observation["nominal_time"])
    if (
        observation["data_type"] != "OBS"
        or observation["source_id"] != SOURCE
        or station not in STATIONS
        or level not in LEVELS
        or when.utcoffset() != dt.timedelta(hours=9)
        or when.hour not in (9, 21)
        or when.minute
        or when.second
        or when.microsecond
        or when > now
    ):
        raise ValueError("invalid observation provenance")
    name, region = STATIONS[station]
    if (name, region) != (observation["station_name"], observation["region"]):
        raise ValueError("station metadata mismatch")
    location = {
        "id": f"jma-upper-{station}",
        "name": name,
        "region": region,
        "kind": "station",
        "station_id": station,
        "timezone": "Asia/Tokyo",
    }
    values = observation["values"]

    def make(metric, kind, value, unit, formula=None):
        extra = {
            "nominal_time": iso(when),
            "pressure_hpa": level,
            "station_id": station,
            "region": region,
            "aggregation": "nominal sounding; not daily aggregate",
            "parent_data_type": "OBS",
        }
        if formula:
            extra["formula"] = formula
            extra["inputs"] = {"temperature_c": values["temperature"]["value"]}
        row = build_record(
            SOURCE,
            metric,
            when.date(),
            kind,
            value,
            unit,
            now,
            observation["raw_hash"],
            observation["source_url"],
            location,
            observation["quality"],
            snapshot=iso(when),
            extra=extra,
            docs_url=DOC,
            attribution="Japan Meteorological Agency (JMA)",
            adapter_version=VERSION,
        )
        row["valid_from"] = iso(when)
        row["valid_to"] = iso(when)
        return row

    result = []
    for field, metric in DIRECT[level].items():
        if field not in values:
            continue
        raw = values[field]
        unit, low, high = FIELD_SPEC[field]
        if raw["unit"] != unit or not number(raw["value"], low, high):
            raise ValueError("invalid observation unit or range: " + field)
        result.append(make(metric, "OBS", raw["value"], raw["unit"]))
    if level in THETA and "temperature" in values:
        temp = values["temperature"]["value"]
        if not number(temp, -120, 70):
            raise ValueError("invalid temperature")
        theta = (temp + 273.15) * math.pow(1000 / level, 0.2854)
        result.append(make(THETA[level], "DERIVED", theta, "K", "(T+273.15)*(1000/p)^0.2854"))
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--station", choices=STATIONS, default="47778")
    parser.add_argument("--mode", choices=("probe", "collect"), default="probe")
    parser.add_argument("--days", type=int, default=7)
    args = parser.parse_args()
    if not 1 <= args.days <= 31:
        parser.error("days must be 1–31")
    if args.mode == "collect" and SOURCE not in {
        x.strip() for x in os.environ.get("WORLD_ENABLED_SOURCES", "").split(",")
    }:
        parser.error("collection not enabled for jma_upper_air")
    now = dt.datetime.now(JST)
    start = now.date() - dt.timedelta(days=args.days - 1)
    dates = [start + dt.timedelta(days=i) for i in range(args.days)]
    months = sorted({(day.year, day.month) for day in dates})
    rows = []
    for year, month in months:
        for level in LEVELS:
            for hour in (9, 21):
                for observation in probe(args.station, year, month, hour, level, now):
                    if dt.datetime.fromisoformat(observation["nominal_time"]).date() >= start:
                        rows.extend(records(observation, now))
    if not rows:
        raise ValueError("no validated records")
    if len({row["record_id"] for row in rows}) != len(rows):
        raise ValueError("duplicate sounding records")
    if args.mode == "collect":
        from collect import db_request

        for i in range(0, len(rows), 100):
            db_request("rpc/world500_ingest", {"p_rows": rows[i : i + 100]})
    print(
        json.dumps(
            {
                "mode": args.mode,
                "station": args.station,
                "record_count": len(rows),
                "metrics": sorted({row["metric_id"] for row in rows}),
                "source": SOURCE,
            },
            ensure_ascii=False,
        )
    )


if __name__ == "__main__":
    main()
