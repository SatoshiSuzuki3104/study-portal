"""Exploratory temporal correlation diagnostics for validated daily scalar observations."""

import datetime as dt
from decimal import Context, Decimal, localcontext
import math

MIN_PAIRS = 10
MIN_COVERAGE = 0.8
CHANGE_WARNING = 0.3
AUTOCORRELATION_WARNING = 0.7


def _is_finite_number(value):
    return type(value) is int or (type(value) is float and math.isfinite(value))


def _integer_coordinates(values):
    """Scale a series by a common power of two without rounding its values."""
    if all(type(value) is int for value in values):
        return values
    ratios = [value.as_integer_ratio() for value in values]
    denominator = max(q for _, q in ratios)
    return [p * (denominator // q) for p, q in ratios]


def correlation_or_none(x, y):
    if len(x) != len(y):
        raise ValueError("unequal series lengths")
    if len(x) < 2:
        return None
    if any(not _is_finite_number(v) for series in (x, y) for v in series):
        raise ValueError("nonfinite or invalid input")
    a, b = _integer_coordinates(x), _integer_coordinates(y)
    n = len(a)
    sx, sy = sum(a), sum(b)
    xx = n * sum(v * v for v in a) - sx * sx
    yy = n * sum(v * v for v in b) - sy * sy
    if not xx or not yy:
        return None
    xy = n * sum(u * v for u, v in zip(a, b)) - sx * sy
    if not xy:
        return 0.0
    # Keep products and centered sums exact. Avoid squaring a tiny float correlation.
    with localcontext(Context(prec=50)):
        result = Decimal(xy) / (Decimal(xx) * Decimal(yy)).sqrt()
        return float(result)


def finite_values(values, start, end):
    return {
        day: value
        for day, value in values.items()
        if type(day) is dt.date and start <= day <= end and _is_finite_number(value)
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
        result["r"] = correlation_or_none(x, y)
        result["status"] = "constant_series" if result["r"] is None else "descriptive_only"
    return result


def temporal_diagnostics(a, b, start, end):
    """Use exact adjacent dates; callers must validate provenance and daily aggregation first."""
    if type(start) is not dt.date or type(end) is not dt.date or start > end:
        raise ValueError("invalid analysis period")
    a = finite_values(a, start, end)
    b = finite_values(b, start, end)
    days = sorted(a.keys() & b.keys())
    expected = (end - start).days + 1
    adjacent = [i for i in range(1, len(days)) if (days[i] - days[i - 1]).days == 1]
    # Positive per-series scaling preserves correlation and keeps differences exact.
    x = _integer_coordinates([a[day] for day in days])
    y = _integer_coordinates([b[day] for day in days])
    levels = evaluate_pairs(list(zip(x, y)), expected)
    differences = evaluate_pairs(
        [(x[i] - x[i - 1], y[i] - y[i - 1]) for i in adjacent],
        expected - 1,
    )
    auto_a = evaluate_pairs([(x[i - 1], x[i]) for i in adjacent], expected - 1)
    auto_b = evaluate_pairs([(y[i - 1], y[i]) for i in adjacent], expected - 1)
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
