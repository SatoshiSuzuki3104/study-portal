"""Offline comparison of USGS CSV snapshots for the same completed JST day.

Storage and collection are deliberately left to the shared evidence infrastructure.
"""

import csv
import datetime as dt
import hashlib
import io
import math
from dataclasses import dataclass

JST = dt.timezone(dt.timedelta(hours=9))
REQUIRED = ("id", "time", "latitude", "longitude", "depth", "mag", "place", "type", "updated")


@dataclass(frozen=True)
class Snapshot:
    day: dt.date
    fetched_at: dt.datetime
    raw: bytes
    sha256: str
    count: int


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def parse_time(value):
    parsed = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        raise ValueError("timezone required")
    return parsed.astimezone(dt.timezone.utc)


def parse(snapshot):
    if type(snapshot.count) is not int or not 0 <= snapshot.count < 20000:
        raise ValueError("invalid independent count")
    if not isinstance(snapshot.raw, bytes) or not 0 < len(snapshot.raw) <= 8_000_000:
        raise ValueError("invalid evidence size")
    if digest(snapshot.raw) != snapshot.sha256:
        raise ValueError("raw evidence digest mismatch")
    if snapshot.fetched_at.tzinfo is None:
        raise ValueError("timezone required")
    start = dt.datetime.combine(snapshot.day, dt.time.min, JST)
    end = start + dt.timedelta(days=1)
    if snapshot.fetched_at < end:
        raise ValueError("incomplete JST day")
    reader = csv.DictReader(io.StringIO(snapshot.raw.decode("utf-8-sig")), strict=True)
    fields = reader.fieldnames or []
    if not set(REQUIRED) <= set(fields) or len(set(fields)) != len(fields):
        raise ValueError("invalid CSV header")
    events = {}
    for row in reader:
        if None in row or any(row[key] is None for key in REQUIRED):
            raise ValueError("invalid row width")
        eid = row["id"]
        origin, updated = (parse_time(row[key]) for key in ("time", "updated"))
        mag, depth, lat, lon = (float(row[key]) for key in ("mag", "depth", "latitude", "longitude"))
        if (
            not eid
            or eid in events
            or row["type"] != "earthquake"
            or not start <= origin < end
            or updated > snapshot.fetched_at
            or not all(math.isfinite(value) for value in (mag, depth, lat, lon))
            or not 4.5 <= mag <= 10.5
            or not -20 <= depth <= 800
            or not -90 <= lat <= 90
            or not -180 <= lon <= 180
        ):
            raise ValueError("invalid earthquake row")
        events[eid] = {
            "origin": origin,
            "updated": updated,
            "mag": mag,
            "depth": depth,
            "latitude": lat,
            "longitude": -180.0 if lon == 180 else lon,
            "place": row["place"],
        }
    if len(events) != snapshot.count:
        raise ValueError("independent count mismatch")
    return events


def compare(before, after):
    """Compare known snapshots; disappearance does not prove deletion or cancellation."""
    if before.day != after.day:
        raise ValueError("different JST observation days")
    if before.fetched_at.tzinfo is None or after.fetched_at.tzinfo is None:
        raise ValueError("timezone required")
    if before.fetched_at >= after.fetched_at:
        raise ValueError("snapshots must be chronological")
    old, new = parse(before), parse(after)
    revisions = {}
    metadata_only = []
    for eid in sorted(old.keys() & new.keys()):
        if new[eid]["updated"] < old[eid]["updated"]:
            raise ValueError("event update timestamp regressed")
        changes = {
            key: {"before": old[eid][key], "after": new[eid][key]}
            for key in ("origin", "mag", "depth", "latitude", "longitude", "place")
            if old[eid][key] != new[eid][key]
        }
        if changes:
            revisions[eid] = changes
        elif old[eid]["updated"] != new[eid]["updated"]:
            metadata_only.append(eid)
    return {
        "day": before.day.isoformat(),
        "before_sha256": before.sha256,
        "after_sha256": after.sha256,
        "before_count": len(old),
        "after_count": len(new),
        "appeared": sorted(new.keys() - old.keys()),
        "disappeared": sorted(old.keys() - new.keys()),
        "field_changes": revisions,
        "metadata_only": metadata_only,
        "unchanged_tracked_fields": len(old.keys() & new.keys()) - len(revisions),
        "raw_changed": before.sha256 != after.sha256,
    }
