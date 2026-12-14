"""Content-addressed local archive for original Hirakata gauge responses."""

import base64
import ctypes
import datetime as dt
import gzip
import hashlib
import io
import json
import os
import re
import sys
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
    return write_once(target, body)


def write_once(target, body):
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(dir=target.parent, delete=False) as handle:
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


MAX_BACKUP_BYTES = 64 * 1024 * 1024


def create_backup(directory, destination):
    """Create a bounded gzip bundle of verified archive generations."""
    entries = []
    total = 0
    for path in sorted(Path(directory).glob("*.json")):
        if path.stat().st_size > MAX_BACKUP_BYTES - total:
            raise ValueError("archive set exceeds backup size limit")
        archive = load_archive(path)
        body = encode(archive)
        if path.name != sha(body) + ".json":
            raise ValueError("noncanonical archive encoding")
        total += len(body)
        entries.append({"name": path.name, "archive": archive})
    if not entries:
        raise ValueError("no archives to back up")
    body = encode({"schema": SCHEMA, "entries": entries})
    if len(body) > MAX_BACKUP_BYTES:
        raise ValueError("backup exceeds size limit")
    compressed = gzip.compress(body, mtime=0)
    if len(compressed) > MAX_BACKUP_BYTES:
        raise ValueError("compressed backup exceeds size limit")
    destination = Path(destination)
    destination.mkdir(parents=True, exist_ok=True)
    target = destination / (sha(compressed) + ".json.gz")
    return write_once(target, compressed)


def verify_backup(path):
    """Verify the bundle, filenames and every embedded archive before restoration."""
    path = Path(path)
    if not re.fullmatch(r"[0-9a-f]{64}\.json\.gz", path.name):
        raise ValueError("invalid backup name")
    if path.stat().st_size > MAX_BACKUP_BYTES:
        raise ValueError("compressed backup exceeds size limit")
    compressed = path.read_bytes()
    if path.name != sha(compressed) + ".json.gz":
        raise ValueError("backup digest mismatch")
    with gzip.GzipFile(fileobj=io.BytesIO(compressed)) as handle:
        body = handle.read(MAX_BACKUP_BYTES + 1)
    if len(body) > MAX_BACKUP_BYTES:
        raise ValueError("decompressed backup exceeds size limit")
    bundle = json.loads(body)
    entries = bundle["entries"]
    if bundle["schema"] != SCHEMA or not isinstance(entries, list) or not entries:
        raise ValueError("invalid backup manifest")
    seen = set()
    for entry in entries:
        archive = entry["archive"]
        verify(archive)
        name = sha(encode(archive)) + ".json"
        if entry["name"] != name or name in seen:
            raise ValueError("invalid or duplicate archive entry")
        seen.add(name)
    return entries


def _publish_restored_directory(staged, destination):
    """Atomically rename a directory while rejecting any existing destination."""
    if os.name == "nt":
        os.rename(staged, destination)
        return

    libc = ctypes.CDLL(None, use_errno=True)
    if sys.platform.startswith("linux") and hasattr(libc, "renameat2"):
        rename = libc.renameat2
        rename.argtypes = (
            ctypes.c_int,
            ctypes.c_char_p,
            ctypes.c_int,
            ctypes.c_char_p,
            ctypes.c_uint,
        )
        at_fdcwd, rename_noreplace = -100, 1
        result = rename(
            at_fdcwd, os.fsencode(staged), at_fdcwd, os.fsencode(destination), rename_noreplace
        )
    elif sys.platform == "darwin" and hasattr(libc, "renamex_np"):
        rename = libc.renamex_np
        rename.argtypes = (ctypes.c_char_p, ctypes.c_char_p, ctypes.c_uint)
        rename_excl = 4
        result = rename(os.fsencode(staged), os.fsencode(destination), rename_excl)
    else:
        raise NotImplementedError("atomic directory restore without replacement is unavailable")

    if result != 0:
        error = ctypes.get_errno()
        raise OSError(error, os.strerror(error), destination)


def restore_backup(path, destination):
    """Verify and stage every generation before publishing the restored directory."""
    entries = verify_backup(path)
    destination = Path(destination)
    if os.path.lexists(destination):
        raise FileExistsError(destination)
    with tempfile.TemporaryDirectory(prefix=".river-restore-", dir=destination.parent) as temporary:
        staged = Path(temporary) / "archives"
        for entry in entries:
            save_archive(staged, entry["archive"])
        _publish_restored_directory(staged, destination)
    return len(entries)
