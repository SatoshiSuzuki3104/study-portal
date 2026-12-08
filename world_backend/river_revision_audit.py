"""Compare retained hourly water-level snapshots without changing stored records."""

import datetime as dt
import hashlib
import json

from nexus_core import iso
from river_audit import audit_record
from river_collect import gauge_samples


def digest(value):
    serialized = json.dumps(value, sort_keys=True, separators=(",", ":"), allow_nan=False)
    return hashlib.sha256(serialized.encode("utf-8")).hexdigest()


def snapshot(row, now):
    audit_record(row, "RIV.01", now)
    payload = row["payload"]
    extra = payload["extra"]
    points = gauge_samples(payload)
    datum = extra.get("datum")
    if not isinstance(datum, str) or not datum.strip():
        raise ValueError("missing datum")
    if len(points) != len(extra.get("hourly_samples") or []):
        raise ValueError("duplicate timestamp")
    data = {
        "record_id": payload["record_id"],
        "source_id": payload["source_id"],
        "location_id": payload["location_id"],
        "local_date": payload["local_date"],
        "unit": payload["canonical_unit"],
        "datum": datum,
        "fetched_at": iso(dt.datetime.fromisoformat(payload["fetched_at"])),
        "samples": {key: dict(value) for key, value in sorted(points.items())},
    }
    return {"data": data, "sha256": digest(data)}


def compare_snapshots(before, after):
    for version in (before, after):
        if digest(version["data"]) != version["sha256"]:
            raise ValueError("snapshot digest mismatch")
    a, b = before["data"], after["data"]
    identity = ("record_id", "source_id", "location_id", "local_date", "unit", "datum")
    if any(a[key] != b[key] for key in identity):
        raise ValueError("incompatible observation series")
    if dt.datetime.fromisoformat(a["fetched_at"]) >= dt.datetime.fromisoformat(b["fetched_at"]):
        raise ValueError("snapshots must be chronological")
    changes = []
    for stamp in sorted(set(a["samples"]) | set(b["samples"])):
        old = a["samples"].get(stamp)
        new = b["samples"].get(stamp)
        if old is None:
            kind = "ADDED"
        elif new is None:
            kind = "NO_LONGER_PRESENT"
        elif old["value"] != new["value"]:
            kind = "VALUE_CHANGED"
        elif old["raw_hash"] != new["raw_hash"]:
            kind = "SOURCE_DIGEST_CHANGED"
        else:
            continue
        changes.append({"observed_at": stamp, "kind": kind, "before": old, "after": new})
    result = {
        "before_sha256": before["sha256"],
        "after_sha256": after["sha256"],
        "before_fetched_at": a["fetched_at"],
        "after_fetched_at": b["fetched_at"],
        "changes": changes,
        "limitations": "Snapshot differences do not prove an official correction or source outage.",
    }
    return {"data": result, "sha256": digest(result)}
