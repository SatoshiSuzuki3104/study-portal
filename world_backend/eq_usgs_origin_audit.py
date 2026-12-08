"""Independent, read-only USGS CSV recalculation of 39 EQ routes."""

import csv
import datetime as dt
import hashlib
import io
import json
import math
import os
import re
import statistics
import urllib.parse
import urllib.request
from collections import Counter
from dataclasses import dataclass

from collect import OPENER
from eq_inventory import catalog, previous_day_rows
from nexus_core import JST

BASE = "https://earthquake.usgs.gov/fdsnws/event/1/"
REGIONS = (
    (50, 72, -180, -130),
    (32, 42, -125, -114),
    (7, 24, -105, -77),
    (-56, 7, -82, -65),
    (63, 68, -26, -12),
    (30, 46, -6, 40),
    (25, 37, 65, 100),
    (21, 26, 119, 122),
    (-11, 5, 95, 141),
    (5, 21, 116, 130),
    (-49, -33, 165, 180),
    (-30, -12, -180, -170),
)
IDS = {"EQ.01", "EQ.02", "EQ.05", "EQ.08", "EQ.09"} | {
    f"EQ.{i:02}" for i in range(16, 50)
}
EXPLICIT_NO_EVENT = {"EQ.05", "EQ.08", "EQ.09"}


@dataclass(frozen=True)
class Event:
    event_id: str
    magnitude: float
    depth: float
    latitude: float
    longitude: float
    place: str


def day_window(day):
    start = dt.datetime.combine(day, dt.time.min, JST).astimezone(dt.timezone.utc)
    return start, start + dt.timedelta(days=1)


def request_bytes(endpoint, params):
    if endpoint not in {"query", "count"}:
        raise ValueError("unknown USGS endpoint")
    url = BASE + endpoint + "?" + urllib.parse.urlencode(params)
    request = urllib.request.Request(url, headers={"User-Agent": "NEXUS-EQ-Audit/1.0"})
    with OPENER.open(request, timeout=30) as response:
        raw = response.read(8_000_001)
    if not raw or len(raw) > 8_000_000:
        raise ValueError("empty or oversized USGS response")
    return raw


def parse_csv(raw, day, minimum, expected_count, japan=False):
    start, end = day_window(day)
    reader = csv.DictReader(io.StringIO(raw.decode("utf-8-sig")), strict=True)
    required = {"id", "time", "latitude", "longitude", "depth", "mag", "place", "type"}
    fields = reader.fieldnames or []
    if not required <= set(fields) or len(fields) != len(set(fields)):
        raise ValueError("invalid USGS CSV header")
    result = []
    seen = set()
    for row in reader:
        if None in row or any(row[key] is None for key in required):
            raise ValueError("invalid USGS CSV row width")
        event_id = row["id"]
        instant = dt.datetime.fromisoformat(row["time"].replace("Z", "+00:00"))
        mag, depth, lat, lon = (float(row[k]) for k in ("mag", "depth", "latitude", "longitude"))
        if (
            not event_id
            or event_id in seen
            or row["type"] != "earthquake"
            or instant.tzinfo is None
            or not start <= instant < end
            or not all(math.isfinite(v) for v in (mag, depth, lat, lon))
            or not minimum <= mag <= 10.5
            or not -20 <= depth <= 800
            or not -90 <= lat <= 90
            or not -180 <= lon <= 180
            or (japan and not (24 <= lat <= 46 and 122 <= lon <= 150))
        ):
            raise ValueError("invalid USGS CSV event")
        seen.add(event_id)
        result.append(Event(event_id, mag, depth, lat, lon, row["place"]))
    if len(result) != expected_count or len(result) >= 20000:
        raise ValueError("USGS CSV count mismatch or result limit")
    return result


def fetch_events(day, japan=False):
    start, end = day_window(day)
    params = {
        "starttime": start.isoformat(timespec="milliseconds"),
        "endtime": (end - dt.timedelta(milliseconds=1)).isoformat(timespec="milliseconds"),
        "minmagnitude": 3 if japan else 4.5,
        "eventtype": "earthquake",
    }
    if japan:
        params.update(minlatitude=24, maxlatitude=46, minlongitude=122, maxlongitude=150)
    # Always check the separate official count endpoint, not GeoJSON metadata.
    count = json.loads(request_bytes("count", params))
    if type(count) is not int or not 0 <= count < 20000:
        raise ValueError("invalid independent USGS count")
    raw = request_bytes("query", {**params, "format": "csv", "limit": 20000})
    events = parse_csv(raw, day, params["minmagnitude"], count, japan)
    print("USGS CSV", "japan" if japan else "world", count, hashlib.sha256(raw).hexdigest())
    return events


def recalculate(world, japan):
    top = max(world, key=lambda event: (event.magnitude, event.event_id), default=None)
    vals = {
        "EQ.01": len(world),
        "EQ.02": len(japan),
        "EQ.05": top.magnitude if top else None,
        "EQ.08": top.depth if top else None,
        "EQ.09": (top.place or "地名未提供") if top else None,
        "EQ.16": sum(event.magnitude >= 5 for event in world),
        "EQ.17": sum(event.magnitude >= 6 for event in world),
        "EQ.18": sum(event.magnitude >= 7 for event in world),
        "EQ.19": sum(event.depth < 70 for event in world),
        "EQ.20": sum(70 <= event.depth < 300 for event in world),
        "EQ.21": sum(event.depth >= 300 for event in world),
        "EQ.22": statistics.median(event.depth for event in world) if world else None,
        "EQ.23": sum(event.magnitude >= 4 for event in japan),
        "EQ.24": sum(event.magnitude >= 5 for event in japan),
        "EQ.25": max((event.magnitude for event in japan), default=None),
    }
    for index, (south, north, west, east) in enumerate(REGIONS):
        selected = [
            event.magnitude
            for event in world
            if south <= event.latitude < north
            and west <= (-180 if event.longitude == 180 else event.longitude) < east
        ]
        vals[f"EQ.{26 + index * 2:02}"] = len(selected)
        vals[f"EQ.{27 + index * 2:02}"] = max(selected, default=None)
    if set(vals) != IDS:
        raise ValueError("unexpected audit coverage")
    return vals, top.event_id if top else None


def classify(metric_id, expected, row, event_id):
    if row is None:
        if expected is None and metric_id not in EXPLICIT_NO_EVENT:
            return "NO_EVENT_MATCH"
        return "MISSING"
    payload = row["payload"]
    if payload.get("coverage", {}).get("complete_time_window") is not True:
        return "INCOMPLETE_WINDOW"
    if expected is None:
        if (
            metric_id in EXPLICIT_NO_EVENT
            and payload.get("status") == "NOT_APPLICABLE"
            and payload.get("value_numeric") is None
            and payload.get("coverage", {}).get("events") == 0
        ):
            return "NO_EVENT_MATCH"
        return "REVIEW_DIFFERENCE"
    if payload.get("status") == "NOT_APPLICABLE":
        return "REVIEW_DIFFERENCE"
    if metric_id in EXPLICIT_NO_EVENT and payload.get("extra", {}).get("event_id") != event_id:
        return "REVIEW_DIFFERENCE"
    actual = payload.get("value_text" if isinstance(expected, str) else "value_numeric")
    if isinstance(expected, str):
        equal = actual == expected
    else:
        equal = type(actual) in (int, float) and math.isclose(
            actual, expected, rel_tol=0, abs_tol=1e-6
        )
    return "MATCH" if equal else "REVIEW_DIFFERENCE"


def main():
    today = dt.datetime.now(JST).date()
    day = today - dt.timedelta(days=1)
    print("EQ independent USGS CSV audit, JST completed day", day)
    values, event_id = recalculate(fetch_events(day), fetch_events(day, japan=True))
    if os.environ.get("EQ_AUDIT_MODE") == "probe":
        print("Read-only upstream probe", len(values), "metrics; DB not compared")
        return
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("DB read credentials not configured")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    rows = previous_day_rows(
        [metric for metric in catalog() if metric["id"] in IDS], today, root, headers
    )
    counts = Counter()
    for metric_id, expected in sorted(values.items()):
        row = rows.get(metric_id)
        state = classify(metric_id, expected, row, event_id)
        counts[state] += 1
        print(metric_id, state, "recalculated", repr(expected))
    print("EQ independent audit", json.dumps(dict(sorted(counts.items()))))
    if counts["MATCH"] + counts["NO_EVENT_MATCH"] != len(IDS):
        raise SystemExit("EQ audit unresolved differences; catalog revisions require investigation")


if __name__ == "__main__":
    main()
