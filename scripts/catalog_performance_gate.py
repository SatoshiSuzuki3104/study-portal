"""Compare matched catalog benchmark reports without treating timing noise as proof."""

import argparse
import json
import math
from pathlib import Path

ROOTS = ("world500Metrics", "world500Sources", "world500DiaryContent")
KEYS = ("records", "added", "removed")
META = ("fixture", "browser", "timing", "mutations", "warmupRounds", "rounds")


def validate(report):
    if not isinstance(report, dict) or any(key not in report for key in META):
        raise ValueError("missing measurement metadata")
    rounds = report["rounds"]
    if type(rounds) is not int or not 1 <= rounds <= 100:
        raise ValueError("invalid round count")
    results = {}
    for row in report["results"]:
        width = row["width"]
        if width not in (390, 1200) or width in results:
            raise ValueError("unexpected or duplicated width")
        samples = row["samples"]
        expected = ["WX.01", "WX.02", ""] * rounds
        if row["sampleCount"] != len(expected):
            raise ValueError("invalid sample count")
        if [sample["query"] for sample in samples] != expected:
            raise ValueError("incomplete or reordered samples")
        elapsed = []
        totals = {root: dict.fromkeys(KEYS, 0) for root in ROOTS}
        for sample in samples:
            ms = sample["elapsedMs"]
            if type(ms) not in (int, float) or not math.isfinite(ms) or ms < 0:
                raise ValueError("invalid elapsed time")
            elapsed.append(ms)
            for root in ROOTS:
                for key in KEYS:
                    value = sample["changes"][root][key]
                    if type(value) is not int or value < 0:
                        raise ValueError("invalid mutation count")
                    totals[root][key] += value
        for root in ROOTS:
            if totals[root] != row["mutationTotals"][root]:
                raise ValueError("mutation totals disagree with samples")
        elapsed.sort()
        n = len(elapsed)
        median = (elapsed[(n - 1) // 2] + elapsed[n // 2]) / 2
        if not math.isclose(row["medianMs"], median, abs_tol=1e-9):
            raise ValueError("median disagrees with samples")
        results[width] = (median, totals)
    if set(results) != {390, 1200}:
        raise ValueError("missing required viewport")
    return results


def compare(baseline, candidate, *, require_zero=False):
    old = validate(baseline)
    new = validate(candidate)
    if any(baseline[key] != candidate[key] for key in META):
        raise ValueError("measurement conditions differ")
    results = []
    for width in sorted(old):
        before, before_counts = old[width]
        after, after_counts = new[width]
        regressions = []
        for root in ROOTS:
            for key in KEYS:
                limit = 0 if require_zero else before_counts[root][key]
                if after_counts[root][key] > limit:
                    regressions.append(f"{root}.{key}")
        delta = after - before
        timing_warning = delta >= 5 and delta >= before * 0.2
        results.append(
            {
                "width": width,
                "beforeMedianMs": before,
                "afterMedianMs": after,
                "domRegressions": regressions,
                "timingWarning": timing_warning,
            }
        )
    return {
        "status": "fail" if any(row["domRegressions"] for row in results) else "pass",
        "timingPolicy": "warning only: increase >=5 ms and >=20%",
        "requireZero": require_zero,
        "results": results,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("baseline", type=Path)
    parser.add_argument("candidate", type=Path)
    parser.add_argument("--require-zero", action="store_true")
    args = parser.parse_args()
    try:
        baseline = json.loads(args.baseline.read_text(encoding="utf-8"))
        candidate = json.loads(args.candidate.read_text(encoding="utf-8"))
        result = compare(baseline, candidate, require_zero=args.require_zero)
    except (OSError, ValueError, TypeError, KeyError, OverflowError) as error:
        print(json.dumps({"status": "invalid", "reason": str(error)}))
        return 2
    print(json.dumps(result, indent=2))
    return int(result["status"] == "fail")


if __name__ == "__main__":
    raise SystemExit(main())
