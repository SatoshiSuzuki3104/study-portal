"""Read-only water sampling statistics; never mix stations, layers or sampling instants."""

import argparse
from collections import defaultdict
import datetime as dt
import json
from pathlib import Path
import re
import statistics

from nexus_core import JST, UTC
from sea_quality_audit import catalog, inspect, numeric, request, timestamp

METRICS = ("SEA.17", "SEA.20")
SOURCE = "osaka_pref_sea_water"
MIN_PAIRS = 5


def candidate(row, metrics, now):
    mid = row.get("metric_id")
    if mid not in METRICS or inspect(row, metrics[mid], now)[0] != "valid":
        return None
    payload = row["payload"]
    value = payload.get("value_numeric")
    if not numeric(value) or value < 0:
        return None
    loc = row["location_id"]
    match = re.fullmatch(r"osaka-pref-sea:([ABC]-[0-9]+):(surface|bottom|lowest)", loc)
    if not match:
        return None
    extra = payload["extra"]
    if extra.get("station_code") != match[1]:
        return None
    layer = {"surface": "表", "bottom": "底", "lowest": "最下"}[match[2]]
    if extra.get("sampling_layer") != layer:
        return None
    try:
        sampled = timestamp(extra["sample_at"]).astimezone(JST)
        if sampled.date().isoformat() != row["local_date"] or sampled > now:
            return None
    except (KeyError, ValueError, TypeError, AttributeError):
        return None
    return (loc, sampled.isoformat(), mid), value


def stats(values):
    return {
        "n": len(values),
        "min": min(values),
        "max": max(values),
        "mean": round(statistics.mean(values), 6),
    }


def summarize(rows, now):
    metrics = catalog()
    candidates = {}
    conflicts = set()
    rejected = 0
    for row in rows:
        item = candidate(row, metrics, now)
        if item is None:
            rejected += 1
            continue
        key, value = item
        if key in candidates and candidates[key] != value:
            conflicts.add(key)
        else:
            candidates[key] = value
    for key in conflicts:
        candidates.pop(key, None)
    groups = defaultdict(dict)
    for (loc, sample, mid), value in sorted(candidates.items()):
        groups[loc].setdefault(sample, {})[mid] = value
    result = {}
    for loc, samples in sorted(groups.items()):
        monthly = defaultdict(list)
        annual = defaultdict(list)
        pairs = []
        for sampled, values in samples.items():
            for mid, value in values.items():
                monthly[(sampled[:7], mid)].append(value)
                annual[(sampled[:4], mid)].append(value)
            if all(mid in values for mid in METRICS):
                pairs.append([values[METRICS[0]], values[METRICS[1]]])
        correlation = None
        reason = "insufficient_pairs"
        if len(pairs) >= MIN_PAIRS:
            x, y = zip(*pairs, strict=True)
            if len(set(x)) > 1 and len(set(y)) > 1:
                correlation = round(statistics.correlation(x, y), 6)
                reason = "exploratory_only"
            else:
                reason = "constant_series"
        result[loc] = {
            "first_sample": min(samples),
            "last_sample": max(samples),
            "paired_samples": len(pairs),
            "pearson_r": correlation,
            "correlation_status": reason,
            "monthly": [
                {"month": month, "metric_id": mid, **stats(values)}
                for (month, mid), values in sorted(monthly.items())
            ],
            "annual": [
                {"year": year, "metric_id": mid, **stats(values)}
                for (year, mid), values in sorted(annual.items())
            ],
        }
    return {
        "locations": result,
        "accepted_samples": len(candidates),
        "paired_samples": sum(item["paired_samples"] for item in result.values()),
        "rejected_rows": rejected,
        "conflicting_keys": len(conflicts),
    }


def fetch_rows(start, end):
    cursor = ""
    for _ in range(200):
        params = {
            "select": "record_id,metric_id,source_id,location_id,local_date,data_type,fetched_at,payload",
            "source_id": "eq." + SOURCE,
            "metric_id": "in.(SEA.17,SEA.20)",
            "and": f"(local_date.gte.{start},local_date.lte.{end})",
            "order": "record_id.asc",
            "limit": 250,
        }
        if cursor:
            params["record_id"] = "gt." + cursor
        rows = request("world500_records", params)
        for row in rows:
            ident = row.get("record_id", "")
            if not re.fullmatch(r"[a-f0-9]{64}", ident) or ident <= cursor:
                raise ValueError("invalid pagination")
            cursor = ident
            yield row
        if len(rows) < 250:
            return
    raise ValueError("water statistics page limit reached")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--days", type=int, default=365)
    parser.add_argument("--output", default="sea_water_statistics.json")
    args = parser.parse_args()
    if not 1 <= args.days <= 3660:
        parser.error("days must be 1–3660")
    now = dt.datetime.now(UTC)
    end = now.astimezone(JST).date()
    start = end - dt.timedelta(days=args.days - 1)
    report = summarize(fetch_rows(start, end), now)
    report.update(
        as_of=now.isoformat(),
        start=str(start),
        end=str(end),
        minimum_pairs=MIN_PAIRS,
        method="same station/layer/sample time only; sample means, not time-weighted means",
        limitations="exploratory correlation, not causation; stored observations only; no interpolation",
    )
    Path(args.output).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print("WATER STATISTICS GROUPS:", len(report["locations"]))
    print("PAIRED SAMPLES:", report["paired_samples"])
    print("ACCEPTED SAMPLES:", report["accepted_samples"])
    print("REJECTED ROWS:", report["rejected_rows"])
    print("CONFLICTING KEYS:", report["conflicting_keys"])
    return int(not report["paired_samples"] or bool(report["conflicting_keys"]))


if __name__ == "__main__":
    raise SystemExit(main())
