"""Conditional statistical helpers; no automatic significance or causal inference."""

import datetime as dt
import math
import statistics

MIN_BASELINE_YEARS = 10
MIN_SAMPLE_SIZE = 10


def finite(value):
    return type(value) in (int, float) and math.isfinite(value)


def seasonal_reference(history, target_day, target_value, first_year, last_year):
    """Same calendar day in prior years; not an official climate normal."""
    if (
        type(target_day) is not dt.date
        or not finite(target_value)
        or type(first_year) is not int
        or type(last_year) is not int
        or not 1 <= first_year <= last_year < target_day.year
    ):
        raise ValueError("invalid seasonal reference")
    samples = sorted(
        (day, value)
        for day, value in history.items()
        if type(day) is dt.date
        and first_year <= day.year <= last_year
        and (day.month, day.day) == (target_day.month, target_day.day)
        and finite(value)
    )
    result = {
        "first_year": first_year,
        "last_year": last_year,
        "years": [day.year for day, _ in samples],
        "reference_mean": None,
        "departure": None,
        "standardized_departure": None,
        "status": "insufficient_baseline",
        "scope": "historical same-calendar-day reference; not an official normal",
    }
    if len(samples) < MIN_BASELINE_YEARS:
        return result
    values = [value for _, value in samples]
    center = statistics.mean(values)
    spread = statistics.stdev(values)
    result.update(
        reference_mean=center,
        departure=target_value - center,
        standardized_departure=(target_value - center) / spread if spread > 0 else None,
        status="descriptive_only" if spread > 0 else "constant_baseline",
    )
    return result


def effective_sample_size(n, rho_a, rho_b, *, ar1_reviewed=False):
    """Conservative capped AR(1) approximation, only after model review."""
    if (
        type(n) is not int
        or n < MIN_SAMPLE_SIZE
        or not finite(rho_a)
        or not finite(rho_b)
        or abs(rho_a) >= 1
        or abs(rho_b) >= 1
    ):
        raise ValueError("invalid effective sample size inputs")
    if ar1_reviewed is not True:
        return {"n": n, "effective_n": None, "status": "assumptions_unreviewed"}
    product = rho_a * rho_b
    estimate = min(float(n), n * (1 - product) / (1 + product))
    return {
        "n": n,
        "effective_n": estimate,
        "status": "approximation_only",
        "method": "capped AR1 correlation effective sample size",
    }


def fisher_interval(r, n, *, confidence=0.95, iid_normal_reviewed=False):
    """Approximate Pearson interval for independent bivariate-normal pairs."""
    if (
        not finite(r)
        or abs(r) > 1
        or type(n) is not int
        or n < MIN_SAMPLE_SIZE
        or not finite(confidence)
        or not 0 < confidence < 1
    ):
        raise ValueError("invalid Fisher interval inputs")
    result = {"confidence": confidence, "lower": None, "upper": None}
    if iid_normal_reviewed is not True:
        return {**result, "status": "assumptions_unreviewed"}
    if abs(r) == 1:
        return {**result, "status": "boundary_correlation"}
    center = math.atanh(r)
    critical = -statistics.NormalDist().inv_cdf((1 - confidence) / 2)
    width = critical / math.sqrt(n - 3)
    return {
        **result,
        "lower": math.tanh(center - width),
        "upper": math.tanh(center + width),
        "status": "approximation_only",
        "method": "Fisher z; iid bivariate normal pairs",
    }


def holm_adjust(p_values, *, family_size, family_reviewed=False):
    """Adjust valid p-values of a prespecified complete hypothesis family."""
    if (
        type(family_size) is not int
        or family_size < 1
        or len(p_values) != family_size
        or any(not finite(p) or not 0 <= p <= 1 for p in p_values)
    ):
        raise ValueError("invalid or incomplete p-value family")
    if family_reviewed is not True:
        return {"adjusted_p": None, "status": "family_unreviewed"}
    order = sorted(range(family_size), key=p_values.__getitem__)
    adjusted = [0.0] * family_size
    running = 0.0
    for rank, index in enumerate(order):
        running = max(running, (family_size - rank) * p_values[index])
        adjusted[index] = min(1.0, running)
    return {"adjusted_p": adjusted, "status": "adjusted", "method": "Holm"}
