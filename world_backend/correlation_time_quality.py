"""Exploratory temporal correlation diagnostics for validated daily scalar observations."""

import datetime as dt
import math
import statistics

MIN_PAIRS = 10
MIN_COVERAGE = 0.8
CHANGE_WARNING = 0.3
AUTOCORRELATION_WARNING = 0.7


def finite_values(values, start, end):
    return {
        day: value
        for day, value in values.items()
        if type(day) is dt.date
        and start <= day <= end
        and type(value) in (int, float)
        and math.isfinite(value)
    }


def evaluate_pairs(pairs, expected):
    count = len(pairs)
    coverage = count / expected if expected else 0.0
    result = {"n": count, "expected": expected, "coverage": coverage, "r": None}
    if count < MIN_PAIRS:
        result["status"] = "insufficient_pairs"
    elif coverage < MIN_COVERAGE:
        result["status"] = "insufficient_coverage"
    else:
        x, y = zip(*pairs)
        if min(x) == max(x) or min(y) == max(y):
            result["status"] = "constant_series"
        else:
            result["r"] = statistics.correlation(x, y)
            result["status"] = "descriptive_only"
    return result


def temporal_diagnostics(a, b, start, end):
    """Use exact adjacent dates; callers must validate provenance and daily aggregation first."""
    if type(start) is not dt.date or type(end) is not dt.date or start > end:
        raise ValueError("invalid analysis period")
    a = finite_values(a, start, end)
    b = finite_values(b, start, end)
    days = sorted(a.keys() & b.keys())
    expected = (end - start).days + 1
    adjacent = [
        (previous, day) for previous, day in zip(days, days[1:]) if (day - previous).days == 1
    ]
    levels = evaluate_pairs([(a[day], b[day]) for day in days], expected)
    differences = evaluate_pairs(
        [(a[day] - a[previous], b[day] - b[previous]) for previous, day in adjacent],
        expected - 1,
    )
    auto_a = evaluate_pairs([(a[previous], a[day]) for previous, day in adjacent], expected - 1)
    auto_b = evaluate_pairs([(b[previous], b[day]) for previous, day in adjacent], expected - 1)
    warnings = []
    if levels["r"] is None or differences["r"] is None:
        warnings.append("temporal_comparison_unavailable")
    elif abs(levels["r"] - differences["r"]) >= CHANGE_WARNING:
        warnings.append("level_difference_disagreement")
    for name, result in (("a", auto_a), ("b", auto_b)):
        if result["r"] is None:
            warnings.append("lag1_unavailable_" + name)
        elif abs(result["r"]) >= AUTOCORRELATION_WARNING:
            warnings.append("high_lag1_" + name)
    return {
        "sampling": {
            "levels": "common_valid_calendar_days",
            "first_differences": "adjacent_common_valid_calendar_days",
            "lag1": "adjacent_common_valid_calendar_days",
            "valid_days_a": len(a),
            "valid_days_b": len(b),
            "common_valid_days": len(days),
            "common_adjacent_pairs": len(adjacent),
            "expected_days": expected,
            "expected_adjacent_pairs": expected - 1,
        },
        "levels": levels,
        "first_differences": differences,
        "lag1_a": auto_a,
        "lag1_b": auto_b,
        "warnings": warnings,
        "status": "caution" if warnings else "descriptive_only",
        "scope": "exploratory; no causal or statistical significance inference",
    }
