"""Shared complete-day model sample aggregation, without provider or DB access."""

import math


def aggregate_day_values(routes, hourly, index):
    out = {}
    for m, (_, _, keys, _, fn, shift, pressure) in routes.items():
        z = [hourly[k][index + shift : index + shift + 24] for k in keys]
        if any(len(a) != 24 or any(v is None for v in a) for a in z):
            continue
        if pressure and any(v < pressure for v in z[-1]):
            continue
        val = fn(*z)
        if val is not None and math.isfinite(val):
            out[m] = val
    return out

