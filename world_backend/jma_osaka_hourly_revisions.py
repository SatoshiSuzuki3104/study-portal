"""Read-only revision audit of six published Osaka hourly observation series."""

import argparse
import datetime as dt
import hashlib
import json
import re
from pathlib import Path

import collect as c
import jma_osaka_daily as daily
import jma_osaka_hourly as hourly

SCHEMA = "jma-osaka-hourly-revision-v1"


def digest(value):
    encoded = json.dumps(value, sort_keys=True, ensure_ascii=False, allow_nan=False).encode()
    return hashlib.sha256(encoded).hexdigest()


def capture(raw, day, now):
    if day >= now.astimezone(c.JST).date():
        raise ValueError("only completed past JST days")
    samples = hourly.parse_samples(raw, day)
    if set(samples) != set(hourly.COLUMNS):
        raise ValueError("incomplete or qualified source series")
    fields = {
        field: {"values": values, "original": original}
        for field, (values, original) in samples.items()
    }
    return {
        "schema": SCHEMA,
        "station": "47772",
        "date": str(day),
        "source_url": hourly.source_url(day),
        "retrieved_at": now.isoformat(),
        "raw_sha256": hashlib.sha256(raw).hexdigest(),
        "fields_sha256": digest(fields),
        "fields": fields,
    }


def validate(snapshot):
    if snapshot.get("schema") != SCHEMA or snapshot.get("station") != "47772":
        raise ValueError("snapshot schema or station mismatch")
    day = dt.date.fromisoformat(snapshot["date"])
    fetched = dt.datetime.fromisoformat(snapshot["retrieved_at"])
    if fetched.tzinfo is None or day >= fetched.astimezone(c.JST).date():
        raise ValueError("invalid snapshot date")
    if snapshot["source_url"] != hourly.source_url(day):
        raise ValueError("snapshot source mismatch")
    if not re.fullmatch(r"[0-9a-f]{64}", snapshot["raw_sha256"]):
        raise ValueError("invalid source digest")
    fields = snapshot["fields"]
    if set(fields) != set(hourly.COLUMNS) or digest(fields) != snapshot["fields_sha256"]:
        raise ValueError("incomplete or altered snapshot fields")
    for field, (_, lower, upper) in hourly.COLUMNS.items():
        item = fields[field]
        if len(item["values"]) != 24 or len(item["original"]) != 24:
            raise ValueError("incomplete hourly series")
        for number, token in zip(item["values"], item["original"]):
            if field == "rain" and token == "--":
                parsed = 0.0
            elif re.fullmatch(r"-?\d+(?:\.\d+)?", token):
                parsed = float(token)
            else:
                raise ValueError("invalid source token")
            if not c.number(parsed, lower, upper) or number != parsed:
                raise ValueError("numeric and original source values disagree")
    return fetched


def compare(before, after):
    old_time, new_time = validate(before), validate(after)
    if before["date"] != after["date"] or new_time < old_time:
        raise ValueError("different observation day or reversed retrieval order")
    changes = []
    for field in sorted(hourly.COLUMNS):
        old, new = before["fields"][field], after["fields"][field]
        for index in range(24):
            a, b = old["values"][index], new["values"][index]
            a_raw, b_raw = old["original"][index], new["original"][index]
            if a == b and a_raw == b_raw:
                continue
            if a != b:
                kind = "NUMERIC"
            elif field == "rain" and ("--" in (a_raw, b_raw)):
                kind = "PHENOMENON_CODE"
            else:
                kind = "REPRESENTATION"
            changes.append(
                {
                    "field": field,
                    "hour_jst": index + 1,
                    "kind": kind,
                    "old": a_raw,
                    "new": b_raw,
                }
            )
    same_bytes = before["raw_sha256"] == after["raw_sha256"]
    if same_bytes and changes:
        raise ValueError("same source hash with different parsed fields")
    if changes:
        status = "TRACKED_FIELDS_CHANGED"
    elif same_bytes:
        status = "UNCHANGED"
    else:
        status = "RAW_CHANGED_TRACKED_FIELDS_UNCHANGED"
    metrics = []
    for metric, (field, unit, _) in hourly.ROUTES.items():
        old = hourly.aggregate(metric, before["fields"][field]["values"])
        new = hourly.aggregate(metric, after["fields"][field]["values"])
        if old != new:
            metrics.append({"metric_id": metric, "unit": unit, "old": old, "new": new})
    return {
        "date": before["date"],
        "status": status,
        "changed_cells": changes,
        "affected_hourly_derived_metrics": metrics,
        "tracked_fields": sorted(hourly.COLUMNS),
        "old_raw_sha256": before["raw_sha256"],
        "new_raw_sha256": after["raw_sha256"],
        "raw_bytes_not_reverified_from_snapshot": True,
        "not_proof_of_official_correction": True,
        "not_ten_minute_statistics": True,
        "write": False,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    capture_args = sub.add_parser("capture")
    capture_args.add_argument("--date", type=dt.date.fromisoformat, required=True)
    compare_args = sub.add_parser("compare")
    compare_args.add_argument("before", type=Path)
    compare_args.add_argument("after", type=Path)
    args = parser.parse_args()
    if args.command == "capture":
        now = dt.datetime.now(c.UTC)
        if args.date >= now.astimezone(c.JST).date():
            parser.error("only completed past JST days")
        raw = daily.download(hourly.source_url(args.date))
        result = capture(raw, args.date, now)
    else:
        before = json.loads(args.before.read_text(encoding="utf-8"))
        after = json.loads(args.after.read_text(encoding="utf-8"))
        result = compare(before, after)
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
