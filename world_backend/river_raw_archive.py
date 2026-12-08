"""Content-addressed local archive for original Hirakata gauge responses."""

import base64
import datetime as dt
import hashlib
import json
import os
import re
import tempfile
from pathlib import Path

import river_gauge_probe as gauge

MAX_RAW = 1_000_000
SCHEMA = 1


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def encode(data):
    return json.dumps(data, ensure_ascii=False, sort_keys=True, allow_nan=False).encode("utf-8")


def aware_time(value):
    stamp = dt.datetime.fromisoformat(value)
    if stamp.utcoffset() is None:
        raise ValueError("timezone required")
    return stamp


def parser_hash():
    return sha(Path(gauge.__file__).read_bytes())


def create_archive(raw, encoding, fetched_at):
    if not isinstance(raw, bytes) or not 0 < len(raw) <= MAX_RAW:
        raise ValueError("invalid response size")
    stamp = aware_time(fetched_at.isoformat())
    raw_hash = sha(raw)
    rows = gauge.parse(raw.decode(encoding), stamp, raw_hash)
    return {
        "schema": SCHEMA,
        "source_url": gauge.URL,
        "fetched_at": stamp.isoformat(),
        "encoding": encoding,
        "raw_sha256": raw_hash,
        "raw_base64": base64.b64encode(raw).decode("ascii"),
        "parser_sha256": parser_hash(),
        "parsed_rows": rows,
        "parsed_sha256": sha(encode(rows)),
    }


def verify(archive):
    if archive["schema"] != SCHEMA or archive["source_url"] != gauge.URL:
        raise ValueError("unknown archive format or source")
    stamp = aware_time(archive["fetched_at"])
    raw = base64.b64decode(archive["raw_base64"], validate=True)
    if not 0 < len(raw) <= MAX_RAW or sha(raw) != archive["raw_sha256"]:
        raise ValueError("raw source digest mismatch")
    if sha(encode(archive["parsed_rows"])) != archive["parsed_sha256"]:
        raise ValueError("parsed rows digest mismatch")
    return raw, stamp


def save_archive(directory, archive):
    verify(archive)
    directory = Path(directory)
    directory.mkdir(parents=True, exist_ok=True)
    body = encode(archive)
    target = directory / (sha(body) + ".json")
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(dir=directory, delete=False) as handle:
            temporary = Path(handle.name)
            handle.write(body)
            handle.flush()
            os.fsync(handle.fileno())
        try:
            os.link(temporary, target)
        except FileExistsError:
            if target.read_bytes() != body:
                raise ValueError("existing archive differs")
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)
    return target


def load_archive(path):
    path = Path(path)
    body = path.read_bytes()
    if not re.fullmatch(r"[0-9a-f]{64}\.json", path.name):
        raise ValueError("invalid archive name")
    if path.stem != sha(body):
        raise ValueError("archive digest mismatch")
    archive = json.loads(body)
    verify(archive)
    return archive


def restore_as_of(directory, cutoff):
    cutoff = aware_time(cutoff.isoformat())
    eligible = []
    for path in Path(directory).glob("*.json"):
        archive = load_archive(path)
        stamp = aware_time(archive["fetched_at"])
        if stamp <= cutoff:
            eligible.append((stamp, path, archive))
    if not eligible:
        raise ValueError("no archive at or before cutoff")
    latest = max(item[0] for item in eligible)
    matches = [item for item in eligible if item[0] == latest]
    if len(matches) != 1:
        raise ValueError("ambiguous versions at cutoff")
    return matches[0][2]


def replay(archive):
    raw, stamp = verify(archive)
    if archive["parser_sha256"] != parser_hash():
        raise ValueError("parser changed; use recorded rows or restore original parser")
    rows = gauge.parse(raw.decode(archive["encoding"]), stamp, archive["raw_sha256"])
    if sha(encode(rows)) != archive["parsed_sha256"]:
        raise ValueError("replayed rows differ from recorded rows")
    return rows
