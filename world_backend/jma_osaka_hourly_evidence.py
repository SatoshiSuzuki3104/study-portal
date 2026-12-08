"""Portable, offline-verifiable hourly evidence bundle; no production storage."""

import argparse
import base64
import datetime as dt
import hashlib
import json
from pathlib import Path

import collect as c
import jma_osaka_daily as daily
import jma_osaka_hourly as hourly
import jma_osaka_hourly_revisions as revisions

SCHEMA = "jma-osaka-hourly-evidence-v1"
MAX_RAW_BYTES = 2_000_000
MAX_BUNDLE_BYTES = 3_000_000


def build(raw, day, now):
    if not 0 < len(raw) <= MAX_RAW_BYTES:
        raise ValueError("invalid original byte length")
    return {
        "schema": SCHEMA,
        "original_base64": base64.b64encode(raw).decode("ascii"),
        "original_bytes": len(raw),
        "snapshot": revisions.capture(raw, day, now),
        "parser_version": hourly.VERSION,
    }


def verify(bundle):
    if bundle.get("schema") != SCHEMA:
        raise ValueError("unsupported evidence format")
    if bundle.get("parser_version") != hourly.VERSION:
        raise ValueError("matching parser version required")
    encoded = bundle["original_base64"]
    if len(encoded) > MAX_BUNDLE_BYTES:
        raise ValueError("encoded original exceeds limit")
    raw = base64.b64decode(encoded, validate=True)
    if not 0 < len(raw) <= MAX_RAW_BYTES or len(raw) != bundle["original_bytes"]:
        raise ValueError("original byte length mismatch")
    snapshot = bundle["snapshot"]
    fetched = revisions.validate(snapshot)
    if hashlib.sha256(raw).hexdigest() != snapshot["raw_sha256"]:
        raise ValueError("original byte hash mismatch")
    day = dt.date.fromisoformat(snapshot["date"])
    rebuilt = revisions.capture(raw, day, fetched)
    if revisions.digest(rebuilt) != revisions.digest(snapshot):
        raise ValueError("offline replay disagrees with archived observation")
    return snapshot


def load(path):
    with path.open("rb") as handle:
        raw = handle.read(MAX_BUNDLE_BYTES + 1)
    if len(raw) > MAX_BUNDLE_BYTES:
        raise ValueError("bundle exceeds limit")
    return json.loads(raw)


def save(path, bundle):
    verify(bundle)
    encoded = json.dumps(bundle, ensure_ascii=False, allow_nan=False).encode("utf-8")
    if len(encoded) > MAX_BUNDLE_BYTES:
        raise ValueError("bundle exceeds limit")
    # Exclusive creation prevents overwriting historical evidence.
    with path.open("xb") as handle:
        handle.write(encoded)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    capture = sub.add_parser("capture")
    capture.add_argument("--date", type=dt.date.fromisoformat, required=True)
    capture.add_argument("output", type=Path)
    check = sub.add_parser("verify")
    check.add_argument("bundle", type=Path)
    compare = sub.add_parser("compare")
    compare.add_argument("before", type=Path)
    compare.add_argument("after", type=Path)
    args = parser.parse_args()
    if args.command == "capture":
        now = dt.datetime.now(c.UTC)
        if args.date >= now.astimezone(c.JST).date():
            parser.error("only completed past JST days")
        raw = daily.download(hourly.source_url(args.date))
        bundle = build(raw, args.date, now)
        save(args.output, bundle)
        result = {"status": "saved_local", "original_bytes": len(raw)}
    elif args.command == "verify":
        snapshot = verify(load(args.bundle))
        result = {"status": "replayed", "raw_sha256": snapshot["raw_sha256"]}
    else:
        old = verify(load(args.before))
        new = verify(load(args.after))
        result = revisions.compare(old, new)
        result["raw_bytes_not_reverified_from_snapshot"] = False
        result["raw_bytes_reverified_from_evidence"] = True
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
