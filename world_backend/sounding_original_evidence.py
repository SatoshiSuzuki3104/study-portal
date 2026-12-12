"""Capture original JMA HTML bytes and reproduce parsed soundings offline.

Local artifacts only; no database writes or retention-policy changes.
"""

import argparse
import datetime as dt
import hashlib
import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from jma_detailed_sounding_probe import ROOT, SPECS, parse_profile
from jma_upper_air_probe import JST, STATIONS

LIMIT = 2_000_000
SCHEMA = "nexus-jma-original-evidence-v1"


def source_url(station, when, kind):
    return (
        ROOT
        + SPECS[kind][0]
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


def identity(station, when):
    if (
        station not in STATIONS
        or when.utcoffset() != dt.timedelta(hours=9)
        or when.hour not in (9, 21)
        or when != dt.datetime.combine(when.date(), dt.time(when.hour), JST)
    ):
        raise ValueError("invalid nominal observation identity")


def capture(station, when, directory, opener=urlopen):
    identity(station, when)
    if when > dt.datetime.now(JST):
        raise ValueError("future observation")
    # Validate both responses before publishing any files.
    manifest = {
        "schema": SCHEMA,
        "station_id": station,
        "nominal_time": when.isoformat(),
        "sources": {},
    }
    raw_files = {}
    profiles = []
    for kind in SPECS:
        url = source_url(station, when, kind)
        request = Request(url, headers={"User-Agent": "StudyPortal-NEXUS/1.0"})
        with opener(request, timeout=25) as response:
            raw = response.read(LIMIT + 1)
        if not 0 < len(raw) <= LIMIT:
            raise ValueError("invalid response size")
        profile = parse_profile(raw, station, when, kind)
        fetched = dt.datetime.now(JST).isoformat()
        profile.update(source_url=url, fetched_at=fetched)
        profiles.append(profile)
        raw_files[kind] = raw
        manifest["sources"][kind] = {
            "source_url": url,
            "fetched_at": fetched,
            "raw_sha256": hashlib.sha256(raw).hexdigest(),
            "bytes": len(raw),
        }
    directory.mkdir(parents=True, exist_ok=False)
    for kind, raw in raw_files.items():
        (directory / (kind + ".html")).write_bytes(raw)
    (directory / "profiles.json").write_text(
        json.dumps(profiles, ensure_ascii=False, allow_nan=False), encoding="utf-8"
    )
    # Manifest is written last; a partial capture cannot be verified.
    (directory / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, allow_nan=False), encoding="utf-8"
    )
    return verify(directory)


def verify(directory):
    manifest = json.loads((directory / "manifest.json").read_text(encoding="utf-8"))
    if manifest["schema"] != SCHEMA or set(manifest["sources"]) != set(SPECS):
        raise ValueError("invalid evidence manifest")
    station = manifest["station_id"]
    when = dt.datetime.fromisoformat(manifest["nominal_time"])
    identity(station, when)
    profiles = []
    for kind in SPECS:
        meta = manifest["sources"][kind]
        fetched = dt.datetime.fromisoformat(meta["fetched_at"])
        if (
            meta["source_url"] != source_url(station, when, kind)
            or fetched.utcoffset() is None
            or not when <= fetched <= dt.datetime.now(JST)
        ):
            raise ValueError("invalid evidence provenance")
        with (directory / (kind + ".html")).open("rb") as handle:
            raw = handle.read(LIMIT + 1)
        if (
            not 0 < len(raw) <= LIMIT
            or len(raw) != meta["bytes"]
            or hashlib.sha256(raw).hexdigest() != meta["raw_sha256"]
        ):
            raise ValueError("original byte checksum mismatch")
        profile = parse_profile(raw, station, when, kind)
        profile.update(source_url=meta["source_url"], fetched_at=meta["fetched_at"])
        profiles.append(profile)
    saved = json.loads((directory / "profiles.json").read_text(encoding="utf-8"))
    if saved != profiles:
        raise ValueError("offline parse differs from saved observation")
    return {
        "station": station,
        "nominal_time": when.isoformat(),
        "raw_bytes": sum(meta["bytes"] for meta in manifest["sources"].values()),
        "levels": {p["kind"]: len(p["levels"]) for p in profiles},
        "offline_replay": "matched",
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--station", choices=STATIONS, default="47778")
    parser.add_argument("--date", type=dt.date.fromisoformat)
    parser.add_argument("--hour", type=int, choices=(9, 21), default=21)
    parser.add_argument("--verify", action="store_true")
    args = parser.parse_args()
    if args.verify:
        result = verify(args.directory)
    else:
        if args.date is None:
            parser.error("--date required for capture")
        when = dt.datetime.combine(args.date, dt.time(args.hour), JST)
        result = capture(args.station, when, args.directory)
    print(json.dumps(result, ensure_ascii=False, allow_nan=False))


if __name__ == "__main__":
    main()
