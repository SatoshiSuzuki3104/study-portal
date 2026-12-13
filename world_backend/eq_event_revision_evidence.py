"""Offline comparison of USGS CSV snapshots for the same completed JST day.

Storage and collection are deliberately left to the shared evidence infrastructure.
"""

import csv
import datetime as dt
import hashlib
import io
import math
import statistics
from collections import Counter, defaultdict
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
        mag, depth = float(row["mag"]), float(row["depth"])
        lat, lon = float(row["latitude"]), float(row["longitude"])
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
    return compare_parsed(before, after, old, new)


def compare_parsed(before, after, old, new):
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


def distribution(values):
    """Descriptive statistics; no artificial zero for an empty sample."""
    if not values:
        return {"n": 0, "mean": None, "median": None, "max_abs": None, "mean_abs": None}
    return {
        "n": len(values),
        "mean": statistics.fmean(values),
        "median": statistics.median(values),
        "max_abs": max(map(abs, values)),
        "mean_abs": statistics.fmean(map(abs, values)),
    }


def _track_event_updates(last_updates, events):
    for event_id, event in events.items():
        updated = event["updated"]
        if updated < last_updates.get(event_id, updated):
            raise ValueError("event update timestamp regressed")
        last_updates[event_id] = updated


def summarize(snapshots):
    """Count observed transitions, not an unobservable true revision process."""
    if not snapshots:
        raise ValueError("at least one snapshot required")
    first = snapshots[0]
    old_snapshot = first
    old = parse(first)
    last_updates = {}
    _track_event_updates(last_updates, old)
    ever_seen = set(old)
    first_seen = dict.fromkeys(old, first.fetched_at)
    previously_absent = set()
    revised_ids = set()
    appearances = disappearances = reappearances = comparisons = revisions = 0
    per_field = {}
    magnitudes, depths, windows, ages, update_lags = [], [], [], [], []
    update_unresolved = 0
    for current in snapshots[1:]:
        if current.day != first.day:
            raise ValueError("different JST observation days")
        new = parse(current)
        if current.fetched_at <= old_snapshot.fetched_at:
            raise ValueError("snapshots must be chronological")
        _track_event_updates(last_updates, new)
        result = compare_parsed(old_snapshot, current, old, new)
        comparisons += len(old.keys() & new.keys())
        appearances += len(result["appeared"])
        disappearances += len(result["disappeared"])
        for eid in result["disappeared"]:
            previously_absent.add(eid)
        for eid in result["appeared"]:
            if eid in previously_absent:
                reappearances += 1
            first_seen.setdefault(eid, current.fetched_at)
        ever_seen.update(new)
        for eid, changes in result["field_changes"].items():
            revised_ids.add(eid)
            revisions += 1
            for key in changes:
                per_field[key] = per_field.get(key, 0) + 1
            if "mag" in changes:
                magnitudes.append(new[eid]["mag"] - old[eid]["mag"])
            if "depth" in changes:
                depths.append(new[eid]["depth"] - old[eid]["depth"])
            windows.append((current.fetched_at - old_snapshot.fetched_at).total_seconds())
            ages.append((current.fetched_at - first_seen[eid]).total_seconds())
            updated = new[eid]["updated"]
            # USGS updated is an event metadata timestamp, not a field-specific correction time.
            if old_snapshot.fetched_at < updated <= current.fetched_at:
                update_lags.append((current.fetched_at - updated).total_seconds())
            else:
                update_unresolved += 1
        old_snapshot, old = current, new
    return {
        "day": first.day.isoformat(),
        "snapshot_count": len(snapshots),
        "unique_observed_events": len(ever_seen),
        "adjacent_comparable_event_pairs": comparisons,
        "changed_event_pairs": revisions,
        "observed_changed_pair_fraction": revisions / comparisons if comparisons else None,
        "unique_changed_events": len(revised_ids),
        "field_change_counts": per_field,
        "appearance_transitions": appearances,
        "disappearance_transitions": disappearances,
        "reappearance_transitions": reappearances,
        "magnitude_delta": distribution(magnitudes),
        "depth_delta_km": distribution(depths),
        "detection_window_seconds": distribution(windows),
        "first_seen_to_detection_seconds": distribution(ages),
        "provider_update_to_detection_seconds": distribution(update_lags),
        "provider_update_time_unresolved": update_unresolved,
    }


# Fixed rectangles match the EQ regional definition; these are not political borders.
REGIONS = {
    "alaska": (50, 72, -180, -130),
    "california": (32, 42, -125, -114),
    "central": (7, 24, -105, -77),
    "andes": (-56, 7, -82, -65),
    "iceland": (63, 68, -26, -12),
    "med": (30, 46, -6, 40),
    "himalaya": (25, 37, 65, 100),
    "taiwan": (21, 26, 119, 122),
    "indonesia": (-11, 5, 95, 141),
    "philippines": (5, 21, 116, 130),
    "nz": (-49, -33, 165, 180),
    "tonga": (-30, -12, -180, -170),
}
MAG_GROUPS = ("4.5_to_5", "5_to_6", "6_to_7", "7_plus")
DEPTH_GROUPS = ("under_70", "70_to_300", "300_plus")


def groups(event):
    mag = event["mag"]
    depth = event["depth"]
    lat = event["latitude"]
    lon = event["longitude"]
    mag_index = sum(mag >= threshold for threshold in (5, 6, 7))
    depth_index = sum(depth >= threshold for threshold in (70, 300))
    yield "magnitude", MAG_GROUPS[mag_index]
    yield "depth", DEPTH_GROUPS[depth_index]
    regional = [
        name
        for name, (south, north, west, east) in REGIONS.items()
        if south <= lat < north and west <= lon < east
    ]
    for name in regional or ["outside"]:
        yield "region", name


def stratify(snapshots, minimum_pairs=30):
    """Describe observed transitions, grouped by earlier snapshot values."""
    if not snapshots:
        raise ValueError("at least one snapshot required")
    if type(minimum_pairs) is not int or minimum_pairs < 1:
        raise ValueError("positive integer minimum_pairs required")
    first = snapshots[0]
    earlier = first
    old = parse(first)
    last_updates = {}
    _track_event_updates(last_updates, old)
    labels = {
        "magnitude": MAG_GROUPS,
        "depth": DEPTH_GROUPS,
        "region": (*REGIONS, "outside"),
    }
    pairs = Counter()
    changed = Counter()
    ids = defaultdict(set)
    changed_ids = defaultdict(set)
    mags = defaultdict(list)
    depths = defaultdict(list)
    for current in snapshots[1:]:
        if current.day != first.day or current.fetched_at <= earlier.fetched_at:
            raise ValueError("incompatible snapshot sequence")
        new = parse(current)
        _track_event_updates(last_updates, new)
        difference = compare_parsed(earlier, current, old, new)["field_changes"]
        for eid in old.keys() & new.keys():
            changes = difference.get(eid, {})
            for key in groups(old[eid]):
                pairs[key] += 1
                ids[key].add(eid)
                if not changes:
                    continue
                changed[key] += 1
                changed_ids[key].add(eid)
                if "mag" in changes:
                    mags[key].append(new[eid]["mag"] - old[eid]["mag"])
                if "depth" in changes:
                    depths[key].append(new[eid]["depth"] - old[eid]["depth"])
        earlier, old = current, new
    result = {}
    for dimension, names in labels.items():
        result[dimension] = {}
        for name in names:
            key = dimension, name
            n = pairs[key]
            unique = len(ids[key])
            status = "NO_SAMPLE" if not n else "DESCRIPTIVE_ONLY"
            if n and unique < minimum_pairs:
                status = "SMALL_SAMPLE"
            result[dimension][name] = {
                "comparable_pairs": n,
                "changed_pairs": changed[key],
                "unique_events": unique,
                "unique_changed_events": len(changed_ids[key]),
                "observed_fraction": changed[key] / n if n else None,
                "sample_status": status,
                "magnitude_delta": distribution(mags[key]),
                "depth_delta_km": distribution(depths[key]),
            }
    return {
        "day": first.day.isoformat(),
        "snapshot_count": len(snapshots),
        "group_basis": "earlier snapshot",
        "minimum_unique_events": minimum_pairs,
        "regions_may_overlap": True,
        "strata": result,
    }
