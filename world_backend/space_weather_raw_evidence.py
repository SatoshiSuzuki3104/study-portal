"""Local content-addressed raw evidence prototype; no network or production DB access."""

import gzip
import hashlib
import os
from pathlib import Path
import re
import tempfile

MAX_BYTES = 15_000_000
DIGEST = re.compile(r"[0-9a-f]{64}")


def digest_of(raw):
    if not isinstance(raw, bytes) or not 0 < len(raw) <= MAX_BYTES:
        raise ValueError("invalid raw evidence size or type")
    return hashlib.sha256(raw).hexdigest()


def evidence_path(root, digest):
    if not isinstance(digest, str) or not DIGEST.fullmatch(digest):
        raise ValueError("invalid evidence digest")
    return Path(root) / digest[:2] / (digest + ".gz")


def read_evidence(root, digest):
    """Check the uncompressed bytes, with an explicit decompression size bound."""
    path = evidence_path(root, digest)
    with gzip.open(path, "rb") as handle:
        raw = handle.read(MAX_BYTES + 1)
    if digest_of(raw) != digest:
        raise ValueError("raw evidence hash mismatch")
    return raw


def store_evidence(root, raw, expected_digest):
    """Persist exact bytes without overwriting an existing object."""
    actual = digest_of(raw)
    if actual != expected_digest:
        raise ValueError("collector digest mismatch")
    path = evidence_path(root, actual)
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        read_evidence(root, actual)
        return actual
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as handle:
            temporary = Path(handle.name)
            with gzip.GzipFile(fileobj=handle, mode="wb", filename="", mtime=0) as compressed:
                compressed.write(raw)
            handle.flush()
            os.fsync(handle.fileno())
        try:
            os.link(temporary, path)
        except FileExistsError:
            # Another writer may have published the same digest. Verify, do not replace.
            pass
        read_evidence(root, actual)
        return actual
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)


def replay_evidence(root, digest, decoder):
    """Decode verified original bytes, never substitute currently published data."""
    return decoder(read_evidence(root, digest))
