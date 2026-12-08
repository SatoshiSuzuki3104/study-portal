"""Read official JMA temperature/humidity and wind significant-level soundings.

Read-only: no forecast substitution or production database writes.
"""

import argparse
import datetime as dt
import hashlib
import json
import re
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from jma_upper_air_probe import JST, STATIONS, Table, norm

ROOT = "https://www.data.jma.go.jp/stats/etrn/upper/view/"
SPECS = {
    "thermo": (
        "daily_uth.php",
        ("気温(°C)", "相対湿度(%)"),
        (("temperature_c", -120, 70), ("relative_humidity_pct", 0, 100)),
    ),
    "wind": (
        "daily_uwd.php",
        ("風速(m/s)", "風向(°)"),
        (("wind_speed_ms", 0, 200), ("wind_direction_deg", 0, 360)),
    ),
}


def parse_number(value, low, high):
    if not re.fullmatch(r"-?\d+(?:\.\d+)?", value):
        return None
    number = float(value)
    if not low <= number <= high:
        raise ValueError("out-of-range observation")
    return number


def parse_profile(raw, station, when, kind):
    if station not in STATIONS or kind not in SPECS:
        raise ValueError("invalid station or data kind")
    if when.utcoffset() != dt.timedelta(hours=9) or when.hour not in (9, 21):
        raise ValueError("expected nominal JST observation")
    name, region = STATIONS[station]
    parser = Table()
    parser.feed(raw.decode("utf-8-sig"))
    title = norm("".join(parser.text))
    expected = rf"{name}(?:/本茶峠)?{when.year}年0?{when.month}月0?{when.day}日{when.hour}時"
    if not re.search(expected, title):
        raise ValueError("station/date/hour mismatch")
    _, headings, fields = SPECS[kind]
    header = ["気圧(hPa)", "ジオポテンシャル高度(m)", *headings, "識別符"]
    if not any(row == header for row in parser.rows):
        raise ValueError("unexpected sounding columns")
    levels = []
    for row in parser.rows:
        if len(row) != 5:
            continue
        pressure = parse_number(row[0], 1, 1100)
        height = parse_number(row[1], -500, 45000)
        if pressure is None or height is None:
            continue
        values = {
            field: parse_number(value, low, high)
            for (field, low, high), value in zip(fields, row[2:4])
        }
        if all(value is None for value in values.values()):
            continue
        levels.append(
            {
                "pressure_hpa": pressure,
                "geopotential_height_m": height,
                **values,
                "marker": row[4],
            }
        )
    if not levels:
        raise ValueError("no validated observations")
    return {
        "station_id": station,
        "station_name": name,
        "region": region,
        "nominal_time": when.isoformat(),
        "data_type": "OBS",
        "source_id": "jma_upper_air",
        "kind": kind,
        "raw_hash": hashlib.sha256(raw).hexdigest(),
        "levels": levels,
    }


def fetch_profile(station, when, kind):
    if when > dt.datetime.now(JST):
        raise ValueError("future observations are not available")
    endpoint = SPECS[kind][0]
    url = (
        ROOT
        + endpoint
        + "?"
        + urlencode(
            {
                "point": station,
                "year": when.year,
                "month": when.month,
                "day": when.day,
                "hour": when.hour,
                "atm": "",
                "view": "",
            }
        )
    )
    request = Request(url, headers={"User-Agent": "StudyPortal-NEXUS/1.0"})
    with urlopen(request, timeout=25) as response:
        raw = response.read(2_000_001)
    if len(raw) > 2_000_000:
        raise ValueError("response exceeds size limit")
    result = parse_profile(raw, station, when, kind)
    result["source_url"] = url
    result["fetched_at"] = dt.datetime.now(JST).isoformat()
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--station", choices=STATIONS, default="47778")
    parser.add_argument("--date", type=dt.date.fromisoformat, required=True)
    parser.add_argument("--hour", type=int, choices=(9, 21), required=True)
    args = parser.parse_args()
    when = dt.datetime.combine(args.date, dt.time(args.hour), JST)
    profiles = [fetch_profile(args.station, when, kind) for kind in SPECS]
    print(json.dumps(profiles, ensure_ascii=False, allow_nan=False))


if __name__ == "__main__":
    main()
