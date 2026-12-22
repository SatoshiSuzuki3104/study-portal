"""Validate and package detailed JMA soundings for a future immutable archive.

No network, database writes, or production migration.
"""

import argparse
import datetime as dt
import hashlib
import json
import re
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from jma_detailed_sounding_probe import SPECS
from jma_upper_air_probe import JST, STATIONS
from nexus_core import number

VERSION = "nexus-jma-sounding-archive-v1"


def canonical(value):
    return json.dumps(
        value, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False
    ).encode("utf-8")


def digest(value):
    return hashlib.sha256(canonical(value)).hexdigest()


def validate_profile(profile, now):
    station = profile["station_id"]
    kind = profile["kind"]
    when = dt.datetime.fromisoformat(profile["nominal_time"])
    fetched = dt.datetime.fromisoformat(profile["fetched_at"])
    if (
        station not in STATIONS
        or kind not in SPECS
        or profile["source_id"] != "jma_upper_air"
        or profile["data_type"] != "OBS"
        or (profile["station_name"], profile["region"]) != STATIONS[station]
        or when.utcoffset() != dt.timedelta(hours=9)
        or when.hour not in (9, 21)
        or when != dt.datetime.combine(when.date(), dt.time(when.hour), JST)
        or fetched.utcoffset() is None
        or not when <= fetched <= now
        or not re.fullmatch(r"[0-9a-f]{64}", profile["raw_hash"])
    ):
        raise ValueError("invalid source provenance")
    url = urlsplit(profile["source_url"])
    query = parse_qs(url.query)
    expected = {
        "point": station,
        "year": str(when.year),
        "month": str(when.month),
        "day": str(when.day),
        "hour": str(when.hour),
    }
    if (
        url.scheme != "https"
        or url.netloc != "www.data.jma.go.jp"
        or url.path != "/stats/etrn/upper/view/" + SPECS[kind][0]
        or any(query.get(key) != [value] for key, value in expected.items())
    ):
        raise ValueError("source URL does not identify this sounding")
    levels = profile["levels"]
    if not isinstance(levels, list) or not 1 <= len(levels) <= 5000:
        raise ValueError("invalid level count")
    for row in levels:
        if not number(row["pressure_hpa"], 1, 1100) or not number(
            row["geopotential_height_m"], -500, 45000
        ):
            raise ValueError("invalid pressure or height")
        if not isinstance(row["marker"], str):
            raise ValueError("invalid marker")
        fields = SPECS[kind][2]
        for field, low, high in fields:
            if row[field] is not None and not number(row[field], low, high):
                raise ValueError("invalid observation value")
        if all(row[field] is None for field, _, _ in fields):
            raise ValueError("empty level")
    return when


def package(profiles, now):
    if not isinstance(profiles, list) or len(profiles) != 2:
        raise ValueError("expected thermo and wind profiles")
    indexed = {}
    for profile in profiles:
        when = validate_profile(profile, now)
        if profile["kind"] in indexed:
            raise ValueError("duplicate profile kind")
        indexed[profile["kind"]] = profile
    thermo, wind = (indexed[kind] for kind in ("thermo", "wind"))
    if any(thermo[key] != wind[key] for key in ("station_id", "nominal_time")):
        raise ValueError("mixed sounding")
    ordered = [thermo, wind]
    identity = [VERSION, thermo["station_id"], when.isoformat()]
    # Retrieval timestamps do not create a different scientific payload.
    stable = [{k: v for k, v in p.items() if k != "fetched_at"} for p in ordered]
    result = {
        "schema": VERSION,
        "sounding_id": digest(identity),
        "content_sha256": digest(stable),
        "station_id": thermo["station_id"],
        "nominal_time": when.isoformat(),
        "profiles": ordered,
    }
    result["bundle_sha256"] = digest(result)
    return result


def verify(bundle, now):
    rebuilt = package(bundle["profiles"], now)
    if canonical(rebuilt) != canonical(bundle):
        raise ValueError("bundle identity or checksum mismatch")
    return rebuilt


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--verify", action="store_true")
    args = parser.parse_args()
    now = dt.datetime.now(JST)
    value = json.loads(args.input.read_text(encoding="utf-8"))
    if args.verify:
        result = verify(value, now)
    else:
        result = package(value, now)
    if args.output:
        # Never overwrite an existing archive artifact.
        with args.output.open("xb") as handle:
            handle.write(canonical(result))
    print(
        json.dumps(
            {
                "sounding_id": result["sounding_id"],
                "content_sha256": result["content_sha256"],
                "bundle_sha256": result["bundle_sha256"],
                "bytes": len(canonical(result)),
                "levels": {p["kind"]: len(p["levels"]) for p in result["profiles"]},
            }
        )
    )


if __name__ == "__main__":
    main()
