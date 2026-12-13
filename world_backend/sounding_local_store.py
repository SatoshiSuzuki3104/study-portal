"""Prototype durable local SQLite archive for original JMA soundings.

No production credentials, migrations, scheduling or deletion. The quota covers
compressed payload bytes, not SQLite pages, indexes, journals or backups.
"""

import argparse
import datetime as dt
import hashlib
import json
import os
import sqlite3
import tempfile
import zlib
from pathlib import Path
from urllib.parse import urlencode

from jma_detailed_sounding_probe import ROOT, SPECS, parse_profile
from jma_upper_air_probe import JST, STATIONS

SCHEMA = """
CREATE TABLE IF NOT EXISTS revisions (
    station TEXT NOT NULL,
    nominal_time TEXT NOT NULL,
    revision INTEGER NOT NULL,
    evidence_hash TEXT NOT NULL,
    observation_hash TEXT NOT NULL,
    payload BLOB NOT NULL,
    payload_hash TEXT NOT NULL,
    stored_at TEXT NOT NULL,
    PRIMARY KEY (station, nominal_time, revision)
);
"""


def canonical(value):
    return json.dumps(
        value, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False
    ).encode("utf-8")


def digest(data):
    return hashlib.sha256(data).hexdigest()


def validate_evidence(directory):
    manifest = json.loads((directory / "manifest.json").read_text(encoding="utf-8"))
    if manifest["schema"] != "nexus-jma-original-evidence-v1":
        raise ValueError("unsupported evidence format")
    station = manifest["station_id"]
    when = dt.datetime.fromisoformat(manifest["nominal_time"])
    if (
        station not in STATIONS
        or when.utcoffset() != dt.timedelta(hours=9)
        or when.hour not in (9, 21)
        or when != dt.datetime.combine(when.date(), dt.time(when.hour), JST)
        or when > dt.datetime.now(JST)
        or set(manifest["sources"]) != set(SPECS)
    ):
        raise ValueError("invalid observation identity")
    profiles, originals = [], {}
    for kind, spec in SPECS.items():
        meta = manifest["sources"][kind]
        url = (
            ROOT
            + spec[0]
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
        fetched = dt.datetime.fromisoformat(meta["fetched_at"])
        if (
            meta["source_url"] != url
            or fetched.utcoffset() is None
            or not when <= fetched <= dt.datetime.now(JST)
        ):
            raise ValueError("invalid evidence provenance")
        with (directory / (kind + ".html")).open("rb") as handle:
            raw = handle.read(2_000_001)
        if (
            not 0 < len(raw) <= 2_000_000
            or len(raw) != meta["bytes"]
            or digest(raw) != meta["raw_sha256"]
        ):
            raise ValueError("original checksum mismatch")
        profile = parse_profile(raw, station, when, kind)
        profile.update(source_url=url, fetched_at=meta["fetched_at"])
        profiles.append(profile)
        originals[kind] = raw.hex()
    saved = json.loads((directory / "profiles.json").read_text(encoding="utf-8"))
    if canonical(saved) != canonical(profiles):
        raise ValueError("parsed observation mismatch")
    return {
        "manifest": manifest,
        "profiles": profiles,
        "original_hex": originals,
    }


def hashes(bundle):
    # Retrieval times do not turn the same HTML into a new evidence revision.
    evidence = digest(canonical(bundle["original_hex"]))
    observations = digest(
        canonical(
            [
                {"kind": profile["kind"], "levels": profile["levels"]}
                for profile in bundle["profiles"]
            ]
        )
    )
    return evidence, observations


def used_bytes(db):
    return db.execute("SELECT COALESCE(SUM(length(payload)), 0) FROM revisions").fetchone()[0]


def ingest(db_path, directory, budget):
    if type(budget) is not int or budget <= 0:
        raise ValueError("positive explicit byte budget required")
    bundle = validate_evidence(directory)
    evidence, observations = hashes(bundle)
    station = bundle["manifest"]["station_id"]
    nominal = bundle["manifest"]["nominal_time"]
    plain = canonical(bundle)
    payload = zlib.compress(plain, level=9)
    db = sqlite3.connect(db_path, timeout=15)
    try:
        db.executescript(SCHEMA)
        db.execute("BEGIN IMMEDIATE")
        current = db.execute(
            "SELECT revision, observation_hash, evidence_hash FROM revisions "
            "WHERE station=? AND nominal_time=? ORDER BY revision DESC LIMIT 1",
            (station, nominal),
        ).fetchone()
        used = used_bytes(db)
        if current and current[2] == evidence:
            db.commit()
            return {"status": "duplicate_evidence", "revision": current[0], "used_bytes": used}
        if used + len(payload) > budget:
            raise ValueError("archive quota exceeded; no revision inserted")
        revision = 1 if current is None else current[0] + 1
        status = (
            "initial"
            if current is None
            else ("observation_changed" if current[1] != observations else "evidence_changed")
        )
        db.execute(
            "INSERT INTO revisions VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (
                station,
                nominal,
                revision,
                evidence,
                observations,
                payload,
                digest(plain),
                dt.datetime.now(JST).isoformat(),
            ),
        )
        db.commit()
        return {
            "status": status,
            "revision": revision,
            "used_bytes": used + len(payload),
            "inserted_bytes": len(payload),
        }
    finally:
        db.close()


def read_revision(db_path, station, nominal, revision):
    # Opening read-only avoids silently creating an empty archive.
    uri = Path(db_path).resolve().as_uri() + "?mode=ro"
    db = sqlite3.connect(uri, uri=True)
    try:
        row = db.execute(
            "SELECT evidence_hash, observation_hash, payload, payload_hash FROM revisions "
            "WHERE station=? AND nominal_time=? AND revision=?",
            (station, nominal, revision),
        ).fetchone()
    finally:
        db.close()
    if row is None:
        raise ValueError("revision not found")
    return decode_revision(row, station, nominal)


def decode_revision(row, station, nominal):
    plain = zlib.decompress(row[2])
    if digest(plain) != row[3]:
        raise ValueError("archive payload checksum mismatch")
    bundle = json.loads(plain)
    if hashes(bundle) != row[:2]:
        raise ValueError("archive checksum mismatch")
    if (bundle["manifest"]["station_id"], bundle["manifest"]["nominal_time"]) != (
        station,
        nominal,
    ):
        raise ValueError("archive identity mismatch")
    return bundle


def inspect_connection(db):
    """Check every stored payload and calculate an ordered logical fingerprint."""
    if db.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
        raise ValueError("SQLite integrity check failed")
    fingerprint = hashlib.sha256()
    count = 0
    plain_bytes = 0
    for row in db.execute(
        "SELECT station, nominal_time, revision, evidence_hash, observation_hash, "
        "payload, payload_hash, stored_at FROM revisions ORDER BY station, nominal_time, revision"
    ):
        station, nominal, revision, evidence, observation, payload, checksum, stored = row
        bundle = decode_revision((evidence, observation, payload, checksum), station, nominal)
        plain_bytes += len(canonical(bundle))
        fingerprint.update(
            canonical([station, nominal, revision, evidence, observation, checksum, stored])
        )
        count += 1
    page_count = db.execute("PRAGMA page_count").fetchone()[0]
    page_size = db.execute("PRAGMA page_size").fetchone()[0]
    return {
        "revisions": count,
        "logical_sha256": fingerprint.hexdigest(),
        "compressed_payload_bytes": used_bytes(db),
        "uncompressed_payload_bytes": plain_bytes,
        "sqlite_page_bytes": page_count * page_size,
    }


def verified_copy(source, destination):
    """Create a verified SQLite snapshot without overwriting any existing file."""
    source, destination = Path(source), Path(destination)
    if destination.exists():
        raise FileExistsError(destination)
    uri = source.resolve().as_uri() + "?mode=ro"
    with tempfile.TemporaryDirectory(dir=destination.parent) as tmp:
        staged = Path(tmp) / "snapshot.sqlite"
        original = sqlite3.connect(uri, uri=True, timeout=15)
        target = sqlite3.connect(staged, timeout=15)
        try:
            original.execute("BEGIN")
            before = inspect_connection(original)
            original.backup(target)
            after = inspect_connection(target)
            for key in ("revisions", "logical_sha256", "compressed_payload_bytes"):
                if before[key] != after[key]:
                    raise ValueError("backup logical comparison failed")
        finally:
            target.close()
            original.close()
        # An exclusive hard link publishes only the verified snapshot.
        os.link(staged, destination)
    return {**after, "file_bytes": destination.stat().st_size}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("database", type=Path)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--budget-bytes", type=int, required=True)
    args = parser.parse_args()
    print(json.dumps(ingest(args.database, args.directory, args.budget_bytes)))


if __name__ == "__main__":
    main()
