"""Shared request and collection helpers for World Bank annual WDI adapters."""

import hashlib
from urllib.parse import urlencode
from urllib.request import Request


def annual_request_url(base_url, variable, now):
    """Keep the established source, year window, page size and query ordering."""
    return (
        base_url
        + variable
        + "?"
        + urlencode(
            {
                "format": "json",
                "source": 2,
                "date": f"{now.year - 15}:{now.year - 1}",
                "per_page": 50,
            }
        )
    )


def fetch_annual(opener, base_url, routes, version, url):
    base = url.split("?")[0]
    if base not in {base_url + r["variable"] for rs in routes.values() for r in rs.values()}:
        raise ValueError("source allowlist")
    with opener.open(
        Request(
            url,
            headers={
                "User-Agent": f"StudyPortal-WorldLog/{version} noncommercial",
                "Accept": "application/json",
            },
        ),
        timeout=25,
    ) as response:
        raw = response.read(1_000_001)
        if response.status != 200 or not raw or len(raw) > 1_000_000:
            raise ValueError("invalid HTTP response")
    return raw, hashlib.sha256(raw).hexdigest()


def run_annual(routes, s, now, periods, request_url, fetch, parse):
    rows = []
    warnings = []
    for m, r in routes[s].items():
        url = request_url(r, now)
        try:
            raw, digest = fetch(url)
            rs, ws = parse(s, m, raw, digest, url, now, periods)
            rows.extend(rs)
            warnings.extend(ws)
            if not rs:
                warnings.append(m + " no valid annual values")
        except Exception as e:
            warnings.append(m + " " + type(e).__name__ + " " + str(e)[:180])
    return rows, warnings
