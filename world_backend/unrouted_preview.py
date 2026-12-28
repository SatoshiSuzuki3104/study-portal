"""Offline review of normalized source extracts. No collection, storage or activation."""

import argparse
import datetime as dt
import hashlib
import json
import math
from pathlib import Path
from urllib.parse import urlsplit

from jihs_weekly_preview import preview as weekly_preview
from jihs_weekly_probe import DISEASES
from nexus_catalog import load_catalog, validate_catalog
from nexus_core import UTC, iso, number

# Proposed preview dimensions only. Never replace the official catalog's 未設定.
UNITS = {
    "指数": ("FIN.02", "FIN.03", "FIN.04", "FIN.05", "FIN.06", "FIN.13"),
    "USD/troy oz": ("FIN.17", "FIN.18"),
    "USD/t": ("FIN.19",),
    "円": ("FIN.01", "FIN.22"),
    "個/cm²/日": ("BIO.06", "BIO.07"),
    "種": ("BIO.13",),
    "人": ("SOC.04",),
    "件": ("SOC.05", "SOC.06", "SOC.07"),
    "℃": ("GLB.01", "GLB.02", "GLB.03", "GLB.04", "GLB.05"),
    "event": (
        "FIN.24",
        "BIO.10",
        "BIO.11",
        "BIO.12",
        "BIO.14",
        "BIO.15",
        "SOC.08",
        "SOC.09",
        "SOC.10",
        "SOC.11",
        "SOC.14",
    ),
}
DIMENSIONS = {mid: unit for unit, ids in UNITS.items() for mid in ids}
# An economic release has no universal unit. Keep separate releases and vintages apart.
DIMENSIONS["FIN.25"] = None


def field(row, key):
    value = row[key]
    if not isinstance(value, str) or not value.strip() or value != value.strip():
        raise ValueError(f"invalid {key}")
    return value


def timestamp(value):
    result = dt.datetime.fromisoformat(value)
    if not result.tzinfo:
        raise ValueError("missing time zone")
    return result


def temperatures(mid, samples):
    """UTC hourly snapshots. Validate geometry before any global reduction."""
    if mid in ("GLB.01", "GLB.02"):
        # Match every station in the supplied inventory. This alone cannot prove global scope.
        inventory = samples["inventory"]
        stations = samples["stations"]
        if (
            not isinstance(inventory, dict)
            or samples["network"] != "GHCNh"
            or len(inventory) <= 13
            or set(stations) != set(inventory)
            or any(not isinstance(i, str) or not i.strip() for i in inventory)
        ):
            raise ValueError("incomplete station inventory")
        # Necessary checks only. The caller must still verify the roster against NOAA.
        sectors = set()
        for lat, lon in inventory.values():
            if not number(lat, -90, 90) or not number(lon, -180, 180):
                raise ValueError("invalid station coordinates")
            sectors.add((lat >= 0, lon >= 0))
        if len(sectors) != 4:
            raise ValueError("incomplete station footprint")
        hourly = [stations[i] for i in inventory]
    else:
        # Cell-centred equal-angle grid, 90N to 90S and 180W to 180E, no duplicated seam.
        grid = samples["grid"]
        n = len(grid)
        if (
            n < 2
            or any(len(row) != 2 * n for row in grid)
            or samples["latitude"] != [90 - (i + 0.5) * 180 / n for i in range(n)]
            or samples["longitude"] != [-180 + (i + 0.5) * 180 / n for i in range(2 * n)]
        ):
            raise ValueError("incomplete global grid")
        hourly = [cell for row in grid for cell in row]

    if (
        samples["hours_utc"] != list(range(24))
        or any(type(h) is not int for h in samples["hours_utc"])
        or any(len(cell) != 24 or not all(number(t, -120, 80) for t in cell) for cell in hourly)
    ):
        raise ValueError("missing or invalid hourly sample")
    if mid == "GLB.05":
        weights = [math.sin(math.pi * (i + 0.5) / n) for i in range(n) for _ in range(2 * n)]
        return math.fsum(w * math.fsum(cell) for w, cell in zip(weights, hourly)) / (
            24 * math.fsum(weights)
        )
    extreme = max if mid in ("GLB.01", "GLB.03") else min
    return extreme(extreme(cell) for cell in hourly)


def measurement(row, mid):
    unit = field(row, "unit")
    if (
        unit == "未設定"
        or (DIMENSIONS[mid] and unit != DIMENSIONS[mid])
        or (mid == "FIN.25" and unit == "event")
    ):
        raise ValueError("wrong unit")
    if mid.startswith("GLB."):
        if "value" in row:
            raise ValueError("ambiguous temperature input")
        return temperatures(mid, row["samples"])
    if DIMENSIONS[mid] == "event":
        return field(row, "value")
    value = row["value"]
    if not number(value, -1e15 if mid in ("FIN.22", "FIN.25") else 0, 1e15):
        raise ValueError("invalid or missing measurement")
    if unit in {"種", "件", "人"} and type(value) is not int:
        raise ValueError("expected integer count")
    if mid == "FIN.22":
        previous = dt.date.fromisoformat(row["previous_market_day"])
        if (
            previous >= dt.date.fromisoformat(row["date"])
            or not all(number(row[k], 0, 1e15) for k in ("close", "previous_close"))
            or not math.isclose(
                row["close"] - row["previous_close"], value, rel_tol=0, abs_tol=1e-8
            )
        ):
            raise ValueError("invalid market comparison")
    return value


def point(row, index, now):
    mid = row["id"]
    if mid not in DIMENSIONS or index[mid]["supported"]:
        raise ValueError("not a preview metric")
    candidate = index[mid]["candidate_url"]
    url = urlsplit(field(row, "source"))
    if (
        url.scheme != "https"
        or url.netloc != urlsplit(candidate).netloc
        or not url.path.strip("/")
        or url.query
        or url.fragment
    ):
        raise ValueError("expected specific public source on the catalog host")
    if candidate.startswith("https://fred.stlouisfed.org/series/") and row["source"] != candidate:
        raise ValueError("wrong FRED series")
    day = dt.date.fromisoformat(row["date"])
    start, end, issued, fetched = (timestamp(row[k]) for k in ("from", "to", "issued", "fetched"))
    if not (start < end and issued <= fetched <= now and day == start.date()):
        raise ValueError("invalid period or publication time")
    if mid != "FIN.24" and (start > issued or (row["quality"] == "final" and end > issued)):
        raise ValueError("future observation")
    if mid.startswith("GLB.") and (
        start != dt.datetime.combine(day, dt.time(), UTC)
        or end != start + dt.timedelta(days=1)
        or end > issued
    ):
        raise ValueError("expected complete UTC day")
    if mid in ("BIO.06", "BIO.07") and end - start != dt.timedelta(days=1):
        raise ValueError("daily pollen window required")
    if row["quality"] not in ("provisional", "final"):
        raise ValueError("unusable quality")
    # Do not derive eligibility from these references. They are for human review.
    series = [mid, field(row, "area"), field(row, "definition"), row["unit"]]
    return {
        "series": series,
        "published": measurement(row, mid),
        "date": day.isoformat(),
        "valid_from": iso(start),
        "valid_to": iso(end),
        "issued_at": iso(issued),
        "retrieved_at": iso(fetched),
        "source": row["source"],
        "quality": row["quality"],
        "terms": field(row, "terms"),
        "attribution": field(row, "attribution"),
        "style": "event" if mid in UNITS["event"] else "point",
        "origin": (
            "station_extreme"
            if mid in ("GLB.01", "GLB.02")
            else "analysis"
            if mid.startswith("GLB.")
            else "schedule"
            if mid == "FIN.24"
            else "published"
        ),
    }


def unique_object(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("duplicate evidence field")
    return result


def review(raw, expected_digest, now):
    """Bound the report to the reviewed file. Its hash does not certify the publisher."""
    if hashlib.sha256(raw).hexdigest() != expected_digest:
        raise ValueError("unexpected extract digest")
    evidence = json.loads(raw, object_pairs_hook=unique_object)
    index = validate_catalog(load_catalog())
    if any(index[mid]["supported"] for mid in DISEASES):
        raise ValueError("weekly catalog changed")
    weekly = weekly_preview(evidence["weekly"])
    if any(timestamp(p["retrieved_at"]) > now for p in weekly["points"]):
        raise ValueError("future weekly evidence")
    slots = {}
    for row in evidence["extracts"]:
        item = point(row, index, now)
        key = (*item["series"], item["valid_from"])
        if key in slots and slots[key] != item:
            raise ValueError("revision requires review")
        slots[key] = item
    seen = {p["series"][0] for p in (*slots.values(), *weekly["points"])}
    return {
        "scope": "preview_only",
        "extract_sha256": expected_digest,
        "source_verified": False,
        "points": list(slots.values()),
        "weekly": weekly,
        "without_evidence": sorted((DIMENSIONS.keys() | DISEASES.keys()) - seen),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("extract", type=Path)
    parser.add_argument("--sha256", required=True)
    args = parser.parse_args()
    print(
        json.dumps(
            review(args.extract.read_bytes(), args.sha256, dt.datetime.now(UTC)),
            ensure_ascii=False,
            allow_nan=False,
        )
    )
