"""Shared request, parsing and collection helpers for World Bank annual WDI adapters."""

import argparse
import datetime as dt
import hashlib
import json
import os
import sys
from urllib.parse import urlencode
from urllib.request import Request

from nexus_core import number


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


def parse_annual(route, metric, raw, now, periods, make_record):
    """Validate paginated-source identity and preserve each adapter’s annual record factory."""
    data = json.loads(raw)
    if (
        not isinstance(data, list)
        or len(data) != 2
        or not isinstance(data[0], dict)
        or str(data[0].get("pages")) != "1"
        or not isinstance(data[1], list)
    ):
        raise ValueError("WDI schema/pagination mismatch")
    if data[0].get("sourceid") is not None and str(data[0]["sourceid"]) != "2":
        raise ValueError("WDI source mismatch")
    seen = set()
    out = []
    warnings = []
    for p in data[1]:
        if (
            p.get("countryiso3code") != "JPN"
            or p.get("indicator", {}).get("id") != route["variable"]
        ):
            raise ValueError("WDI country/indicator mismatch")
        y = int(p["date"])
        v = p.get("value")
        if y in seen:
            raise ValueError("duplicate WDI year")
        seen.add(y)
        if not now.year - 15 <= y < now.year or v is None:
            continue
        if not number(v, route["lo"], route["hi"]):
            warnings.append(f"{metric} {y} invalid numeric value")
            continue
        out.append(make_record(y, v))
    return sorted(out, key=lambda x: x["local_date"])[-min(periods, 5) :], warnings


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


def annual_cli(ctx, routes, run, saveable, version, enabled_variable):
    """Report annual WDI rows and ingest only licensed metrics when explicitly enabled."""
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", required=True, choices=routes)
    parser.add_argument("--mode", choices=["probe", "collect"], default="probe")
    parser.add_argument("--periods", type=int, default=5)
    options = parser.parse_args()
    if not 1 <= options.periods <= 5:
        parser.error("periods must be 1..5")
    if options.mode == "collect" and os.getenv(enabled_variable) != "true":
        parser.error(enabled_variable + " must be true")

    source, mode = options.source, options.mode
    now = dt.datetime.now(ctx.UTC)
    error = None
    warnings = []
    accepted = 0
    try:
        rows, warnings = run(source, now, options.periods)
        metrics = ctx.group_metric_rows(rows)
        for metric, group in sorted(metrics.items()):
            last = max(group, key=lambda row: row["local_date"])
            print(
                metric,
                len(group),
                "years; latest",
                last["extra"]["period_label"],
                last["value_numeric"],
                last["canonical_unit"],
                "SAVE" if routes[source][metric]["allowed"] else "PROBE ONLY",
            )
        if not rows:
            raise ValueError("no valid annual records; " + "; ".join(warnings)[:400])
        if mode == "collect":
            save = saveable(source, rows)
            held = metrics.keys() - {row["metric_id"] for row in save}
            if held:
                warnings.append("license hold; not saved " + ",".join(sorted(held)))
            for count in ctx.ingest_batches(save):
                accepted += count
        for warning in warnings:
            print("::warning::" + warning)
    except Exception as exc:
        error = type(exc).__name__ + ": " + str(exc)[:500]
        print(error, file=sys.stderr)
    if mode == "collect":
        ctx.log_extension(
            source,
            now,
            mode,
            version,
            "failed" if error else "partial" if warnings else "success",
            accepted,
            error or ("; ".join(warnings)[:500] if warnings else None),
        )
    if error:
        sys.exit(1)
