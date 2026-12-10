"""Bounded, opt-in collector of regional astronomical calculations (not observations)."""

import argparse
import datetime as dt
import json
import os
import re
import urllib.parse
import urllib.request

import astro504
import astro_regions_probe as regional
import collect as c
import extra509
import extra511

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


def build_complete_rows(now, days, engine, *, live_annual=False):
    rows = build_rows(now, days, engine)
    today = now.astimezone(c.JST).date()
    dates = [today + dt.timedelta(days=i) for i in range(1 - days, 8)]
    extra509.install()
    extra511.install()
    for day in dates:
        rows.extend(astro504.calculate(day, now, engine))
    rows.extend(extra509.calendar(now, days, engine, dates=dates))
    rows.extend(extra511.meteor(now, days, live=live_annual))
    expected = (6 * 29 + 30) * len(dates)
    if len(rows) != expected or len({r["record_id"] for r in rows}) != expected:
        raise ValueError("incomplete or duplicate astronomy coverage")
    if any(r["data_type"] != "CALC" for r in rows):
        raise ValueError("astronomy type mismatch")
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


def read_rows(ids):
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("server configuration missing")
    if not 1 <= len(ids) <= 50 or any(not re.fullmatch(r"[0-9a-f]{64}", i) for i in ids):
        raise ValueError("invalid readback IDs")
    query = urllib.parse.urlencode(
        {
            "select": "record_id,metric_id,local_date,source_id,data_type,location_id,payload",
            "record_id": "in.(" + ",".join(ids) + ")",
        }
    )
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    request = urllib.request.Request(root + "/rest/v1/world500_records?" + query, headers=headers)
    with c.OPENER.open(request, timeout=30) as response:
        return json.loads(response.read())


def verify_rows(rows, reader=None):
    if reader is None:
        reader = read_rows
    checked = 0
    identity = ("record_id", "metric_id", "local_date", "source_id", "data_type", "location_id")
    for offset in range(0, len(rows), 50):
        batch = rows[offset : offset + 50]
        expected = {r["record_id"]: r for r in batch}
        returned = reader(list(expected))
        if not isinstance(returned, list) or len(returned) != len(batch):
            raise ValueError("regional astronomy readback row count mismatch")
        seen = set()
        for row in returned:
            rid = row.get("record_id")
            if rid not in expected or rid in seen:
                raise ValueError("regional astronomy readback ID mismatch")
            seen.add(rid)
            reference = expected[rid]
            if any(row.get(k) != reference[k] for k in identity):
                raise ValueError("regional astronomy readback identity mismatch")
            actual = row.get("payload")
            if not isinstance(actual, dict):
                raise ValueError("regional astronomy readback payload missing")
            # The ingest RPC intentionally keeps older fetch time/hash for unchanged rows.
            omit = {"fetched_at", "raw_hash"}
            if {k: v for k, v in actual.items() if k not in omit} != {
                k: v for k, v in reference.items() if k not in omit
            }:
                raise ValueError("regional astronomy readback payload mismatch: " + rid)
            checked += 1
    return checked


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mode", choices=["probe", "collect"], default="probe")
    parser.add_argument("--days", type=int, default=7)
    parser.add_argument("--include-legacy", action="store_true")
    args = parser.parse_args()
    if args.mode == "collect" and os.environ.get(ENABLE) != "true":
        parser.error(ENABLE + " must be true for writes")
    import astronomy

    now = dt.datetime.now(c.UTC)
    if args.include_legacy:
        rows = build_complete_rows(now, args.days, astronomy, live_annual=True)
    else:
        rows = build_rows(now, args.days, astronomy)
    print(
        "regional astronomy CALC",
        "locations",
        len(regional.POINTS) + int(args.include_legacy),
        "validated records",
        len(rows),
    )
    if args.mode == "collect":
        changed = save_rows(rows)
        verified = verify_rows(rows)
        print("submitted", len(rows), "inserted or revised", changed, "readback verified", verified)
    else:
        print("probe only; no database requests")


if __name__ == "__main__":
    main()
