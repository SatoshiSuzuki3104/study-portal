"""Bounded opt-in national astronomy extension, preserving existing regional records."""

import argparse
import datetime as dt
import json
import os

import astro_national_compact as compact
import astro_regions_collect as collector
import astro_regions_probe as regional
import collect as c

ENABLE = "WORLD_ASTRO_NATIONAL_ENABLED"
MAX_DAYS = 3
LEGACY_REGIONS = ("tsukamoto", *regional.POINTS)
LEGACY_IDS = frozenset(regional.get_location(region)["id"] for region in LEGACY_REGIONS)
ALL_IDS = frozenset(regional.get_location(region)["id"] for region in compact.REGIONS)
ADDED_IDS = ALL_IDS - LEGACY_IDS
EXPECTED_PER_DAY = len(ADDED_IDS) * len(compact.LOCAL_METRICS) + len(compact.COMMON_METRICS)


def build_extension(now, days):
    if not 1 <= days <= MAX_DAYS:
        raise ValueError("pilot days must be 1..3")
    today = now.astimezone(c.JST).date()
    output = []
    for offset in range(days):
        day = today + dt.timedelta(days=offset)
        rows = compact.build_day(day, now)
        allowed_ids = ADDED_IDS | {compact.COMMON_LOCATION["id"]}
        batch = [r for r in rows if r["location_id"] in allowed_ids]
        if len(batch) != EXPECTED_PER_DAY:
            raise ValueError("national pilot row count mismatch")
        local = {(point, metric) for point in ADDED_IDS for metric in compact.LOCAL_METRICS}
        common = {(compact.COMMON_LOCATION["id"], metric) for metric in compact.COMMON_METRICS}
        expected = local | common
        actual = {(r["location_id"], r["metric_id"]) for r in batch}
        invalid = any(r["data_type"] != "CALC" or r["local_date"] != day.isoformat() for r in batch)
        if actual != expected or invalid:
            raise ValueError("national pilot coverage mismatch")
        output.extend(batch)
    if len({r["record_id"] for r in output}) != len(output):
        raise ValueError("duplicate national pilot record")
    return output


def check_write_gate():
    flags = (ENABLE, "WORLD_ASTRO_ENABLED", collector.ENABLE)
    if any(os.environ.get(flag) != "true" for flag in flags):
        raise PermissionError("national pilot requires all three astronomy enable flags")


def save_and_verify(rows):
    check_write_gate()
    changed = collector.save_rows(rows)
    verified = collector.verify_rows(rows)
    if verified != len(rows):
        raise ValueError("national pilot readback incomplete")
    return changed, verified


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mode", choices=("probe", "collect"), default="probe")
    parser.add_argument("--days", type=int, default=2)
    args = parser.parse_args()
    if args.mode == "collect":
        check_write_gate()
    rows = build_extension(dt.datetime.now(c.UTC), args.days)
    payload_bytes = len(json.dumps(rows, ensure_ascii=False).encode("utf-8"))
    print(
        "national astronomy pilot",
        "new locations",
        len(ADDED_IDS),
        "submitted candidates",
        len(rows),
        "JSON bytes",
        payload_bytes,
    )
    # This is a JSON payload estimate, not physical PostgreSQL storage or a quota check.
    steady_daily_bytes = (payload_bytes + args.days - 1) // args.days
    print(
        "national payload estimate (not DB disk usage)",
        "unique rows/day",
        EXPECTED_PER_DAY,
        "JSON bytes/day",
        steady_daily_bytes,
        "JSON bytes/365 days",
        steady_daily_bytes * 365,
    )
    if args.mode == "collect":
        changed, verified = save_and_verify(rows)
        print("submitted", len(rows), "inserted or revised", changed, "readback verified", verified)
    else:
        print("probe only; no database writes")


if __name__ == "__main__":
    main()
