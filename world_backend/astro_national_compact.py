"""Compact national astronomy dataset, read-only until consumers support common rows."""

import argparse
import datetime as dt
import json

import astronomy
import astro_location_master as master
import astro_regions_probe as regional
import collect as c
import extra511

COMMON_METRICS = frozenset(
    {"AST.15", "AST.16", "AST.23", "AST.24", "AST.25", "AST.26", "AST.27", "AST.28"}
)
LOCAL_METRICS = frozenset(f"AST.{i:02}" for i in range(1, 30)) - COMMON_METRICS
COMMON_LOCATION = {
    "id": "astro-common:jst",
    "name": "全国共通・日本標準時基準",
    "kind": "calendar",
    "timezone": "Asia/Tokyo",
}
REGIONS = ("tsukamoto", *master.POINTS, *master.EXTRA_POINTS)
# Only metadata tied to calculation coordinates or retrieval time may differ.
VALUE_FIELDS = (
    "metric_id",
    "source_id",
    "dataset_id",
    "local_date",
    "data_type",
    "valid_from",
    "valid_to",
    "value_numeric",
    "value_text",
    "raw_value",
    "canonical_unit",
    "raw_unit",
    "status",
    "quality_flag",
    "extra",
    "adapter_version",
    "issued_at",
    "model_run_at",
    "coverage",
    "snapshot_id",
)


def signature(row):
    return {key: row[key] for key in VALUE_FIELDS}


def common_record(row, day):
    # Re-key only proven geocentric or calendar metrics. Never borrow local weather.
    if row["metric_id"] not in COMMON_METRICS or row["data_type"] != "CALC":
        raise ValueError("not a common astronomy metric")
    if row["local_date"] != day.isoformat():
        raise ValueError("common date mismatch")
    result = dict(row)
    result["location"] = dict(COMMON_LOCATION)
    result["location_id"] = COMMON_LOCATION["id"]
    result["extra"] = {**row["extra"], "spatial_scope": "common_jst"}
    result["raw_hash"] = c.sha(
        {"common_location": COMMON_LOCATION, "calculation": signature(row)}
    )
    result["record_id"] = c.sha(
        [row["source_id"], row["metric_id"], result["location_id"], day.isoformat(), "CALC", ""]
    )
    return result


def build_day(day, now, engine=astronomy, *, calculator=None, meteor_rows=None):
    calculator = regional.calculate_region if calculator is None else calculator
    reference = {}
    output = []
    for region in REGIONS:
        rows = calculator(region, day, now, engine)
        ids = {r["metric_id"] for r in rows}
        location = regional.get_location(region)
        if len(rows) != 29 or ids != COMMON_METRICS | LOCAL_METRICS:
            raise ValueError("incomplete national calculation")
        for row in rows:
            if (
                row["data_type"] != "CALC"
                or row["location_id"] != location["id"]
                or row["local_date"] != day.isoformat()
            ):
                raise ValueError("national calculation identity mismatch")
            metric = row["metric_id"]
            if metric in LOCAL_METRICS:
                output.append(row)
            elif metric not in reference:
                reference[metric] = row
            elif signature(reference[metric]) != signature(row):
                raise ValueError("geocentric value differs by location: " + metric)
    output += [common_record(reference[metric], day) for metric in sorted(COMMON_METRICS)]
    if meteor_rows is None:
        extra511.install()
        anchor = dt.datetime.combine(day, dt.time(12), tzinfo=c.JST)
        meteor_rows = extra511.meteor(anchor, 1)
    matching = [
        row
        for row in meteor_rows
        if row["metric_id"] == "AST.30" and row["local_date"] == day.isoformat()
    ]
    if len(matching) != 1 or matching[0]["data_type"] != "CALC":
        raise ValueError("common meteor calendar missing")
    output.extend(matching)
    expected = len(REGIONS) * len(LOCAL_METRICS) + len(COMMON_METRICS) + 1
    if len(output) != expected or len({r["record_id"] for r in output}) != expected:
        raise ValueError("compact national record coverage mismatch")
    return output


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--date", type=dt.date.fromisoformat)
    parser.add_argument("--days", type=int, default=1)
    args = parser.parse_args()
    if not 1 <= args.days <= 14:
        parser.error("days must be 1..14")
    now = dt.datetime.now(c.UTC)
    day = args.date or now.astimezone(c.JST).date()
    count = 0
    ids = set()
    for offset in range(args.days):
        rows = build_day(day + dt.timedelta(days=offset), now)
        if any(row["record_id"] in ids for row in rows):
            raise ValueError("duplicate cross-day record")
        ids.update(row["record_id"] for row in rows)
        count += len(rows)
    print(
        json.dumps(
            {
                "mode": "read_only",
                "locations": len(REGIONS),
                "local_metrics": len(LOCAL_METRICS),
                "common_metrics": len(COMMON_METRICS) + 1,
                "days": args.days,
                "records": count,
                "uncompacted_records": (len(REGIONS) * 29 + 1) * args.days,
            },
            ensure_ascii=False,
        )
    )


if __name__ == "__main__":
    main()
