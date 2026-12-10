"""Build comparable catalog performance histories from archived paired gate reports."""

import argparse
import json
import math
import re
from datetime import datetime, timezone
from pathlib import Path

SHA = re.compile(r"[0-9a-f]{40}")
WIDTHS = {390, 1200}


def positive_int(value):
    return type(value) is int and value > 0


def normalize(record):
    for key in ("runId", "attempt", "artifactId"):
        if not positive_int(record[key]):
            raise ValueError(f"invalid {key}")
    for key in ("baselineSha", "candidateSha"):
        if not isinstance(record[key], str) or not SHA.fullmatch(record[key]):
            raise ValueError(f"invalid {key}")
    protocol = record["protocol"]
    if not isinstance(protocol, str) or not protocol.strip():
        raise ValueError("missing measurement protocol")
    measured = datetime.fromisoformat(record["measuredAt"])
    if measured.utcoffset() is None:
        raise ValueError("measurement time must include timezone")
    measured = measured.astimezone(timezone.utc).isoformat()
    report = record["gate"]
    if report["status"] not in ("pass", "fail", "invalid"):
        raise ValueError("unknown gate status")
    if report["status"] == "invalid":
        return {**record, "measuredAt": measured}
    if report["requireZero"] is not True:
        raise ValueError("history requires zero-maintenance gate")
    rows = report["results"]
    if len(rows) != 2 or {row["width"] for row in rows} != WIDTHS:
        raise ValueError("missing or duplicated viewport")
    for row in rows:
        for key in ("beforeMedianMs", "afterMedianMs"):
            value = row[key]
            if type(value) not in (int, float) or not math.isfinite(value) or value < 0:
                raise ValueError("invalid median")
        regressions = row["domRegressions"]
        if not isinstance(regressions, list) or not all(isinstance(x, str) for x in regressions):
            raise ValueError("invalid DOM regression list")
        if type(row["timingWarning"]) is not bool:
            raise ValueError("invalid warning")
    failed = any(row["domRegressions"] for row in rows)
    if failed != (report["status"] == "fail"):
        raise ValueError("gate status contradicts DOM results")
    return {**record, "measuredAt": measured}


def summarize(records):
    unique = {}
    for record in records:
        normalized = normalize(record)
        key = (normalized["runId"], normalized["attempt"])
        if key in unique and unique[key] != normalized:
            raise ValueError("conflicting run attempt")
        unique[key] = normalized
    ordered = sorted(
        unique.values(), key=lambda row: (row["measuredAt"], row["runId"], row["attempt"])
    )
    cohorts = {}
    counts = dict.fromkeys(("pass", "fail", "invalid"), 0)
    for record in ordered:
        report = record["gate"]
        counts[report["status"]] += 1
        if report["status"] == "invalid":
            continue
        for row in report["results"]:
            key = (record["protocol"], record["baselineSha"], row["width"])
            before, after = row["beforeMedianMs"], row["afterMedianMs"]
            point = {
                "measuredAt": record["measuredAt"],
                "runId": record["runId"],
                "attempt": record["attempt"],
                "artifactId": record["artifactId"],
                "candidateSha": record["candidateSha"],
                "beforeMedianMs": before,
                "afterMedianMs": after,
                "relativeChangePercent": (after / before - 1) * 100 if before else None,
                "domRegression": bool(row["domRegressions"]),
                "timingWarning": row["timingWarning"],
            }
            cohorts.setdefault(key, []).append(point)
    return {
        "uniqueRunAttempts": len(ordered),
        "gateCounts": counts,
        "cohorts": [
            {
                "protocol": protocol,
                "baselineSha": sha,
                "width": width,
                "points": points,
            }
            for (protocol, sha, width), points in sorted(cohorts.items())
        ],
        "limitations": [
            "Only paired within-run relative timing changes are shown.",
            "Different baselines or protocols are not joined into a trend.",
            "Artifact provenance is supplied by caller, not verified against GitHub.",
            "Repeated attempts are separate observations, not independent experiments.",
        ],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("history", type=Path, help="JSON array of archived run records")
    args = parser.parse_args()
    try:
        records = json.loads(args.history.read_text(encoding="utf-8"))
        result = summarize(records)
    except (OSError, TypeError, ValueError, KeyError, OverflowError) as error:
        print(json.dumps({"status": "invalid", "reason": str(error)}))
        return 2
    print(json.dumps(result, indent=2, allow_nan=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
