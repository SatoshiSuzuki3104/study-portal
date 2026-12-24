"""Shared pure primitives; no network, DB, environment or import side effects."""

import datetime as dt
import hashlib
import json
import math
import urllib.error

UTC = dt.timezone.utc
JST = dt.timezone(dt.timedelta(hours=9))


def iso(value):
    """Canonical UTC timestamp used in persisted observation records."""
    return value.astimezone(UTC).isoformat().replace("+00:00", "Z")


def span(day):
    """Half-open JST calendar-day interval."""
    start = dt.datetime.combine(day, dt.time(), JST)
    return start, start + dt.timedelta(days=1)


def inclusive_date_window(now, days, timezone):
    """Inclusive local-date window; retain caller timezone and legacy day arithmetic."""
    end = now.astimezone(timezone).date()
    return end - dt.timedelta(days=days - 1), end


def sha(value):
    """Stable hash of a JSON-compatible value; preserve the legacy encoding."""
    encoded = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()
    return hashlib.sha256(encoded).hexdigest()


def number(value, lower, upper):
    """Accept finite real numbers in the inclusive range, never bool."""
    return (
        isinstance(value, (int, float))
        and not isinstance(value, bool)
        and math.isfinite(value)
        and lower <= value <= upper
    )


def public_error_code(error):
    """Classify an exception without using its message, URL, or response body."""
    if isinstance(error, urllib.error.HTTPError):
        status = error.code
        if type(status) is int and 100 <= status <= 599:
            return f"HTTP_{status}"
    if isinstance(error, urllib.error.URLError):
        return "TIMEOUT" if isinstance(error.reason, TimeoutError) else "NETWORK_ERROR"
    if isinstance(error, TimeoutError):
        return "TIMEOUT"
    if isinstance(error, OSError):
        return "NETWORK_ERROR"
    if isinstance(error, ValueError):
        return "INVALID_DATA"
    return "COLLECTION_ERROR"
