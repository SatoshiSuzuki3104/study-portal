"""Bounded, opt-in collector of regional astronomical calculations (not observations)."""

import argparse
import datetime as dt
import json
import os

import astro_regions_probe as regional
import collect as c

ENABLE = "WORLD_ASTRO_REGIONS_ENABLED"
METRICS = {f"AST.{i:02}" for i in range(1, 30)}


def build_rows(now, days, engine):
    if not 1 <= days <= 30:
        raise ValueError("days must be 1..30")
    today = now.astimezone(c.JST).date()
    rows = []
    ids = set()
    for region in regional.POINTS:
        location = regional.get_location(region)
        for offset in range(1 - days, 8):
            day = today + dt.timedelta(days=offset)
            batch = regional.calculate_region(region, day, now, engine)
            if len(batch) != len(METRICS) or {r["metric_id"] for r in batch} != METRICS:
                raise ValueError("incomplete regional metric set")
            for row in batch:
                if (
                    row["location_id"] != location["id"]
                    or row["local_date"] != day.isoformat()
                    or row["data_type"] != "CALC"
                    or row["record_id"] in ids
                ):
                    raise ValueError("regional record contract violation")
                ids.add(row["record_id"])
            rows.extend(batch)
    return rows


def save_rows(rows):
    if os.environ.get(ENABLE) != "true":
        raise PermissionError(ENABLE + " must be true for writes")
    changed = 0
    for offset in range(0, len(rows), 100):
        batch = rows[offset : offset + 100]
        response = json.loads(c.db_request("rpc/world500_ingest", {"p_rows": batch}))
        if type(response) is not int or not 0 <= response <= len(batch):
            raise ValueError("unexpected ingest change count")
        changed += response
    return changed


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mode", choices=["probe", "collect"], default="probe")
    parser.add_argument("--days", type=int, default=7)
    args = parser.parse_args()
    if args.mode == "collect" and os.environ.get(ENABLE) != "true":
        parser.error(ENABLE + " must be true for writes")
    import astronomy

    now = dt.datetime.now(c.UTC)
    rows = build_rows(now, args.days, astronomy)
    print(
        "regional astronomy CALC",
        "locations",
        len(regional.POINTS),
        "validated records",
        len(rows),
    )
    if args.mode == "collect":
        changed = save_rows(rows)
        print("submitted", len(rows), "inserted or revised", changed)
    else:
        print("probe only; no database requests")


if __name__ == "__main__":
    main()
