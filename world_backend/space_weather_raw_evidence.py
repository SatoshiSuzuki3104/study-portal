"""Local content-addressed raw evidence prototype; no network or production DB access."""

import datetime as dt
import gzip
import hashlib
import os
from pathlib import Path
import re
import tempfile
import zlib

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


def reference_from_payload(payload, revision, run_id=None):
    """Build a minimal record/revision-to-blob link, not a source authentication claim."""
    if not isinstance(payload, dict) or type(revision) is not int or revision < 1:
        raise ValueError("invalid record revision")
    metric = payload.get("metric_id")
    pattern = r"SW\.(0[1-9]|[12][0-9]|3[0-9]|4[01])"
    if not isinstance(metric, str) or not re.fullmatch(pattern, metric):
        raise ValueError("not a space weather metric")
    for key in ("record_id", "raw_hash"):
        if not isinstance(payload.get(key), str) or not DIGEST.fullmatch(payload[key]):
            raise ValueError("invalid " + key)
    for key in ("source_id", "adapter_version", "fetched_at"):
        if not isinstance(payload.get(key), str) or not payload[key]:
            raise ValueError("missing " + key)
    stamp = dt.datetime.fromisoformat(payload["fetched_at"].replace("Z", "+00:00"))
    if stamp.tzinfo is None:
        raise ValueError("missing timestamp timezone")
    if run_id is not None and (not isinstance(run_id, str) or not DIGEST.fullmatch(run_id)):
        raise ValueError("invalid run ID")
    return {
        "record_id": payload["record_id"],
        "revision": revision,
        "metric_id": metric,
        "source_id": payload["source_id"],
        "adapter_version": payload["adapter_version"],
        "fetched_at": stamp.astimezone(dt.timezone.utc).isoformat(),
        "raw_hash": payload["raw_hash"],
        "run_id": run_id,
    }


def audit_references(root, references):
    """Read-only inventory of referenced blobs; each unique digest is verified once."""
    results = []
    objects = {}
    identities = {}
    for reference in references:
        try:
            normalized = reference_from_payload(
                reference, reference["revision"], reference.get("run_id")
            )
        except (KeyError, TypeError, ValueError, AttributeError):
            results.append({"status": "invalid_reference"})
            continue
        key = (normalized["record_id"], normalized["revision"])
        if key in identities:
            same = identities[key] == normalized
            status = "duplicate_reference" if same else "conflicting_reference"
            results.append({**normalized, "status": status})
            continue
        identities[key] = normalized
        digest = normalized["raw_hash"]
        if digest not in objects:
            try:
                raw = read_evidence(root, digest)
                objects[digest] = {
                    "status": "verified",
                    "raw_bytes": len(raw),
                    "compressed_bytes": evidence_path(root, digest).stat().st_size,
                }
            except FileNotFoundError:
                objects[digest] = {"status": "missing"}
            except (OSError, EOFError, ValueError, zlib.error):
                objects[digest] = {"status": "corrupt_or_unreadable"}
        results.append({**normalized, "status": objects[digest]["status"]})
    verified = [item for item in objects.values() if item["status"] == "verified"]
    return {
        "reference_count": len(results),
        "verified_references": sum(item["status"] == "verified" for item in results),
        "unique_referenced_objects": len(objects),
        "verified_objects": len(verified),
        "raw_bytes": sum(item["raw_bytes"] for item in verified),
        "compressed_bytes": sum(item["compressed_bytes"] for item in verified),
        "references": results,
        "objects": objects,
        "scope": "referenced local objects only; no production storage or source authentication",
    }


def capacity_projection(daily_unique_compressed_bytes, days, copies=1):
    """Scenario estimate from measured unique daily bytes, excluding metadata and overhead."""
    values = (daily_unique_compressed_bytes, days, copies)
    if any(type(value) is not int or value < 0 for value in values):
        raise ValueError("invalid capacity scenario")
    if days == 0 or copies == 0:
        raise ValueError("invalid capacity scenario")
    return daily_unique_compressed_bytes * days * copies


def restore_referenced_evidence(source, destination, references):
    """Copy verified referenced bytes to a distinct local archive, then re-audit.

    A failed preflight does not write. An interrupted copy may leave valid objects;
    rerun is safe, and a partial restore must not be reported as complete.
    """
    source = Path(source).resolve()
    destination = Path(destination).resolve()
    if source == destination or source in destination.parents or destination in source.parents:
        raise ValueError("restore requires disjoint archive directories")
    references = list(references)
    before = audit_references(source, references)
    report = {
        "status": "preflight_failed",
        "reference_count": before["reference_count"],
        "expected_objects": before["unique_referenced_objects"],
        "copied_or_verified_objects": 0,
        "source_audit": before,
    }
    if not references or before["verified_references"] != len(references):
        return report

    # Reject existing corrupt destination objects before publishing any new files.
    for digest in before["objects"]:
        try:
            if evidence_path(destination, digest).exists():
                read_evidence(destination, digest)
        except (OSError, EOFError, ValueError, zlib.error):
            report["status"] = "destination_conflict"
            report["failed_digest"] = digest
            return report

    for digest in sorted(before["objects"]):
        try:
            raw = read_evidence(source, digest)
            store_evidence(destination, raw, digest)
        except (OSError, EOFError, ValueError, zlib.error):
            report["status"] = "copy_incomplete"
            report["failed_digest"] = digest
            return report
        report["copied_or_verified_objects"] += 1

    after = audit_references(destination, references)
    report["destination_audit"] = after
    verified = (
        after["verified_references"] == len(references)
        and after["verified_objects"] == before["verified_objects"]
        and set(after["objects"]) == set(before["objects"])
        and after["raw_bytes"] == before["raw_bytes"]
    )
    report["status"] = "restored" if verified else "verification_failed"
    return report
