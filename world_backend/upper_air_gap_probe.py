"""Read-only probes for the three previously unimplemented UP metrics.

UP.21: ECMWF geometric vertical velocity, m/s (positive upward).
UP.28/29: NOAA IGRA sounding-derived LFC/EL, metres above the surface.
No value is emitted when an equilibrium level does not exist or is missing.
"""

import argparse
import datetime as dt
import hashlib
import io
import json
import math
import zipfile
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from jma_upper_air_probe import JST, STATIONS

UTC = dt.timezone.utc
IGRA = "https://www.ncei.noaa.gov/pub/data/igra/derived/derived-por/"
MODEL = "https://api.open-meteo.com/v1/ecmwf"
MAX_ZIP = 128 * 1024 * 1024
MAX_UNCOMPRESSED = 2 * 1024 * 1024 * 1024


def download(url, limit):
    req = Request(url, headers={"User-Agent": "StudyPortal-NEXUS/1.0"})
    with urlopen(req, timeout=60) as response:
        raw = response.read(limit + 1)
    if not raw or len(raw) > limit:
        raise ValueError("provider response size invalid")
    return raw


def parse_igra_headers(lines, station, start, end, now):
    """Read fixed-width v2.2 sounding headers; verify station and level counts."""
    expected = "JAM000" + station
    pending = 0
    seen = set()
    for raw in lines:
        line = raw.decode("ascii").rstrip("\r\n")
        if not line.startswith("#"):
            if pending <= 0:
                raise ValueError("unexpected IGRA level row")
            pending -= 1
            continue
        if pending:
            raise ValueError("truncated IGRA sounding")
        if len(line) < 157 or line[1:12] != expected:
            raise ValueError("IGRA station/header mismatch")
        pending = int(line[31:36])
        if not 1 <= pending <= 10000:
            raise ValueError("invalid IGRA level count")
        hour = int(line[24:26])
        if hour == 99:
            continue
        year, month, day = int(line[13:17]), int(line[18:20]), int(line[21:23])
        when = dt.datetime(year, month, day, hour, tzinfo=UTC)
        local = when.astimezone(JST)
        if not start <= local.date() <= end or when > now:
            continue
        if when in seen:
            raise ValueError("duplicate IGRA sounding time")
        seen.add(when)
        for metric, name, left, right in (
            ("UP.28", "LFCHGT", 103, 109),
            ("UP.29", "LNBHGT", 115, 121),
        ):
            value = int(line[left:right])
            if value == -99999:
                continue
            if not 0 <= value <= 35000:
                raise ValueError("invalid IGRA height")
            yield {
                "metric_id": metric,
                "data_type": "DERIVED",
                "parent_data_type": "OBS",
                "source_id": "noaa_igra_derived",
                "station_id": station,
                "station_name": STATIONS[station][0],
                "region": STATIONS[station][1],
                "nominal_time": local.isoformat(),
                "unit": "m",
                "height_reference": "above surface (AGL)",
                "variable": name,
                "value": value,
            }
    if pending:
        raise ValueError("truncated final IGRA sounding")


def igra(station, days, now):
    filename = "JAM000" + station + "-drvd.txt"
    url = IGRA + filename + ".zip"
    raw = download(url, MAX_ZIP)
    end = now.astimezone(JST).date()
    start = end - dt.timedelta(days=days - 1)
    digest = hashlib.sha256(raw).hexdigest()
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        members = archive.infolist()
        if len(members) != 1 or members[0].filename != filename:
            raise ValueError("unexpected IGRA archive member")
        if members[0].file_size > MAX_UNCOMPRESSED:
            raise ValueError("IGRA archive exceeds decompression limit")
        with archive.open(members[0]) as stream:
            rows = list(parse_igra_headers(stream, station, start, end, now))
    for row in rows:
        row.update(source_url=url, raw_hash=digest)
    return rows


def parse_velocity(data, latitude, longitude, day, now):
    """Require complete JST timestamps and m/s; skip underground and null values."""
    if data.get("utc_offset_seconds") != 32400:
        raise ValueError("unexpected model timezone")
    lat, lon = data["latitude"], data["longitude"]
    if not (
        isinstance(lat, (int, float))
        and isinstance(lon, (int, float))
        and math.isfinite(lat)
        and math.isfinite(lon)
        and abs(lat - latitude) <= 0.5
        and abs(lon - longitude) <= 0.5
    ):
        raise ValueError("model grid location mismatch")
    units = data["hourly_units"]
    key = "vertical_velocity_700hPa"
    if units.get(key) != "m/s" or units.get("surface_pressure") != "hPa":
        raise ValueError("unexpected model units")
    hourly = data["hourly"]
    expected = [f"{day.isoformat()}T{hour:02}:00" for hour in range(24)]
    if hourly["time"] != expected:
        raise ValueError("model hourly time mismatch")
    for field in (key, "surface_pressure"):
        if not isinstance(hourly[field], list) or len(hourly[field]) != 24:
            raise ValueError("incomplete model columns")
    result = []
    for stamp, value, pressure in zip(expected, hourly[key], hourly["surface_pressure"]):
        if value is None or pressure is None:
            continue
        finite = all(
            isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)
            for v in (value, pressure)
        )
        if not finite or not -100 <= value <= 100 or not 300 <= pressure <= 1100:
            raise ValueError("invalid model numeric value")
        if pressure < 700:
            continue
        result.append(
            {
                "metric_id": "UP.21",
                "data_type": "FCST",
                "source_id": "om_ecmwf_vertical",
                "model": "ecmwf_ifs025",
                "latitude": lat,
                "longitude": lon,
                "target_time": dt.datetime.fromisoformat(stamp).replace(tzinfo=JST).isoformat(),
                "fetched_at": now.isoformat(),
                "pressure_hpa": 700,
                "unit": "m/s",
                "sign": "positive upward; geometric vertical velocity, not omega",
                "value": value,
            }
        )
    return result


def velocity(latitude, longitude, now):
    # Tomorrow's forecast avoids treating a past model step as an observation.
    day = now.astimezone(JST).date() + dt.timedelta(days=1)
    params = {
        "latitude": latitude,
        "longitude": longitude,
        "models": "ecmwf_ifs025",
        "hourly": "vertical_velocity_700hPa,surface_pressure",
        "timezone": "Asia/Tokyo",
        "start_date": day.isoformat(),
        "end_date": day.isoformat(),
    }
    url = MODEL + "?" + urlencode(params)
    raw = download(url, 2_000_000)
    rows = parse_velocity(json.loads(raw), latitude, longitude, day, now)
    for row in rows:
        row.update(source_url=url, raw_hash=hashlib.sha256(raw).hexdigest())
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", choices=("igra", "vertical"), required=True)
    parser.add_argument("--station", choices=STATIONS, default="47778")
    parser.add_argument("--days", type=int, default=31)
    parser.add_argument("--latitude", type=float, default=34.71)
    parser.add_argument("--longitude", type=float, default=135.47)
    args = parser.parse_args()
    if not 1 <= args.days <= 366:
        parser.error("days must be 1–366")
    if not (-90 <= args.latitude <= 90 and -180 <= args.longitude <= 180):
        parser.error("invalid coordinates")
    now = dt.datetime.now(UTC)
    if args.source == "igra":
        rows = igra(args.station, args.days, now)
    else:
        rows = velocity(args.latitude, args.longitude, now)
    print(json.dumps(rows, ensure_ascii=False, indent=2))
    if not rows:
        parser.exit(1, "no validated values; no substitution\n")


if __name__ == "__main__":
    main()
