"""Measure portable evidence compression and estimate capacity, not a storage service."""

import argparse
import datetime as dt
import gzip
import io
import json
import math
import time

import collect as c
import jma_osaka_daily as daily
import jma_osaka_hourly as hourly
import jma_osaka_hourly_evidence as evidence

DAYS = tuple(dt.date(2025, month, 15) for month in (1, 4, 7, 10))


def pack(bundle):
    evidence.verify(bundle)
    plain = json.dumps(bundle, ensure_ascii=False, allow_nan=False).encode("utf-8")
    if len(plain) > evidence.MAX_BUNDLE_BYTES:
        raise ValueError("bundle exceeds limit")
    return gzip.compress(plain, compresslevel=9, mtime=0)


def restore(compressed):
    if not 0 < len(compressed) <= evidence.MAX_BUNDLE_BYTES + 65536:
        raise ValueError("compressed input exceeds limit")
    with gzip.GzipFile(fileobj=io.BytesIO(compressed)) as stream:
        plain = stream.read(evidence.MAX_BUNDLE_BYTES + 1)
    if len(plain) > evidence.MAX_BUNDLE_BYTES:
        raise ValueError("decompressed bundle exceeds limit")
    bundle = json.loads(plain)
    evidence.verify(bundle)
    return bundle


def measure(bundle):
    compressed = pack(bundle)
    recovered = restore(compressed)
    if recovered != bundle:
        raise ValueError("restored bundle differs")
    plain = json.dumps(bundle, ensure_ascii=False, allow_nan=False).encode("utf-8")
    return {
        "date": bundle["snapshot"]["date"],
        "source_sha256": bundle["snapshot"]["raw_sha256"],
        "raw_bytes": bundle["original_bytes"],
        "bundle_bytes": len(plain),
        "gzip_bytes": len(compressed),
        "restored_identically": True,
    }


def project(rows, copies=2, revision_factor=1.2):
    if not rows or type(copies) is not int or copies < 1:
        raise ValueError("positive sample count and copy count required")
    if not math.isfinite(revision_factor) or revision_factor < 1:
        raise ValueError("revision factor must be finite and at least one")
    sizes = [row["gzip_bytes"] for row in rows]
    if any(type(size) is not int or size <= 0 for size in sizes):
        raise ValueError("invalid sample size")
    average = sum(sizes) / len(sizes)
    peak = max(sizes)
    projections = []
    for years in (1, 5, 10):
        days = years * 366
        projections.append(
            {
                "years": years,
                "day_budget": days,
                "mean_case_bytes": math.ceil(days * average * copies * revision_factor),
                "sample_max_case_bytes": math.ceil(days * peak * copies * revision_factor),
            }
        )
    return {
        "sample_days": len(rows),
        "copies": copies,
        "assumed_revision_factor": revision_factor,
        "mean_daily_gzip_bytes": average,
        "max_sample_daily_gzip_bytes": peak,
        "projections": projections,
        "scope": "one_station_hourly_evidence_only",
        "not_capacity_guarantee": True,
        "excludes_storage_overhead_and_parser_archive": True,
        "production_write": False,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--copies", type=int, default=2)
    parser.add_argument("--revision-factor", type=float, default=1.2)
    args = parser.parse_args()
    now = dt.datetime.now(c.UTC)
    rows = []
    for index, day in enumerate(DAYS):
        if index:
            time.sleep(1)
        raw = daily.download(hourly.source_url(day))
        rows.append(measure(evidence.build(raw, day, now)))
    result = project(rows, args.copies, args.revision_factor)
    result["measurements"] = rows
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
