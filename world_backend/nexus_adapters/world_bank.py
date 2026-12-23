"""Shared request, parsing and collection helpers for World Bank annual WDI adapters."""

import argparse
import csv
import io
import re
import zipfile
from itertools import islice
import datetime as dt
import hashlib
import json
import os
import sys
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import Request

from nexus_core import number

BATCH_SIZE = 4


def annual_request_url(base_url, variable, now):
    """Keep the single-indicator contract; enlarge the page only for grouped requests."""
    return (
        base_url
        + variable
        + "?"
        + urlencode(
            {
                "format": "json",
                "source": 2,
                "date": f"{now.year - 15}:{now.year - 1}",
                "per_page": max(50, 15 * len(variable.split(";"))),
            }
        )
    )


def fetch_annual(opener, base_url, routes, version, url):
    base = url.split("?")[0]
    variables = base.removeprefix(base_url).split(";")
    allowed = [{r["variable"] for r in rs.values()} for rs in routes.values()]
    if (
        not base.startswith(base_url)
        or not 1 <= len(variables) <= BATCH_SIZE
        or len(set(variables)) != len(variables)
        or not any(set(variables) <= group for group in allowed)
    ):
        raise ValueError("source allowlist")
    if len(variables) > 1:
        query = parse_qs(urlsplit(url).query)
        if query.get("source") != ["2"] or query.get("format") != ["json"]:
            raise ValueError("WDI batch requires explicit source 2 and JSON")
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


def split_annual_batch(raw, variables):
    """Validate the complete batch before passing isolated rows to the established parser.

    Grouped WDI responses omit sourceid (official probe 2026-12-22);
    fetch_annual requires source=2 explicitly and the returned indicator IDs
    must match the allowlisted request. Reject a conflicting sourceid if present.
    The caller retains the actual batch URL and SHA-256 of the original bytes.
    """
    payload = json.loads(raw)
    if (
        not isinstance(payload, list)
        or len(payload) != 2
        or not isinstance(payload[0], dict)
        or str(payload[0].get("pages")) != "1"
        or (payload[0].get("sourceid") is not None and str(payload[0]["sourceid"]) != "2")
        or not isinstance(payload[1], list)
    ):
        raise ValueError("WDI batch schema/pagination/source mismatch")
    groups = {variable: [] for variable in variables}
    seen = set()
    for row in payload[1]:
        variable = row.get("indicator", {}).get("id")
        if row.get("countryiso3code") != "JPN" or variable not in groups:
            raise ValueError("WDI batch country/indicator mismatch")
        key = (variable, int(row["date"]))
        if key in seen:
            raise ValueError("duplicate WDI batch year")
        seen.add(key)
        groups[variable].append(row)
    if any(not rows for rows in groups.values()):
        raise ValueError("WDI batch missing indicator")
    if payload[0].get("total") is not None and int(payload[0]["total"]) != len(payload[1]):
        raise ValueError("WDI batch incomplete page")
    return {variable: json.dumps([payload[0], rows]).encode() for variable, rows in groups.items()}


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


def archive_japan(raw, variable, now):
    """Extract Japan from the official DS2 archive without extracting files to disk."""
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        matches = [
            info
            for info in archive.infolist()
            if re.fullmatch(
                r"API_" + re.escape(variable) + r"_DS2_en_csv_v2_\d+\.csv", info.filename
            )
        ]
        if len(matches) != 1 or matches[0].file_size > 2_000_000:
            raise ValueError("invalid WDI archive member")
        with archive.open(matches[0]) as stream:
            data = stream.read(2_000_001)
    if len(data) != matches[0].file_size:
        raise ValueError("invalid WDI archive size")
    reader = csv.reader(io.StringIO(data.decode("utf-8-sig")), strict=True)
    dataset, updated, header = islice((row for row in reader if row), 3)
    if (
        dataset[:2] != ["Data Source", "World Development Indicators"]
        or updated[0] != "Last Updated Date"
    ):
        raise ValueError("WDI archive source mismatch")
    if not 0 <= (now.date() - dt.date.fromisoformat(updated[1])).days <= 90:
        raise ValueError("WDI archive release outside recovery window")
    if header[:4] != ["Country Name", "Country Code", "Indicator Name", "Indicator Code"]:
        raise ValueError("WDI archive columns mismatch")
    years = header[4:-1] if header[-1] == "" else header[4:]
    if not years or any(not re.fullmatch(r"[0-9]{4}", year) for year in years):
        raise ValueError("invalid WDI years")
    if len(set(years)) != len(years):
        raise ValueError("duplicate WDI year")
    rows = [row for row in reader if row[1:2] == ["JPN"]]
    if (
        len(rows) != 1
        or len(rows[0]) != len(header)
        or rows[0][0] != "Japan"
        or rows[0][3] != variable
    ):
        raise ValueError("WDI Japan identity mismatch")
    return json.dumps(
        [
            {"pages": 1, "sourceid": "2"},
            [
                {
                    "indicator": {"id": variable},
                    "countryiso3code": "JPN",
                    "date": year,
                    "value": float(value),
                }
                for year, value in zip(years, rows[0][4:])
                if value.strip()
            ],
        ],
        allow_nan=False,
    ).encode()


def recover_archive(variable, now):
    from collect import OPENER

    if not re.fullmatch(r"[A-Z0-9.]+", variable):
        raise ValueError("invalid WDI indicator")
    url = f"https://api.worldbank.org/v2/en/indicator/{variable}?downloadformat=csv"
    with OPENER.open(
        Request(url, headers={"User-Agent": "NEXUS WDI recovery"}), timeout=85
    ) as response:
        raw = response.read(1_000_001)
        if response.status != 200 or len(raw) > 1_000_000:
            raise ValueError("invalid WDI download")
    return archive_japan(raw, variable, now), hashlib.sha256(raw).hexdigest(), url


def run_annual(routes, s, now, periods, request_url, fetch, parse, *, batch_base=None):
    rows = []
    warnings = []
    archive_budget = 3 if os.getenv("GITHUB_EVENT_NAME") == "workflow_dispatch" else 0
    pending = list(routes[s].items())
    batches = {}
    # Probe one group at a time, disable grouping for the rest of this source
    # on the first failure. At worst one extra request per source; no retries
    # of the same batch. Archive recovery keeps the original separate budget.
    for start in range(0, len(pending), BATCH_SIZE):
        group = pending[start : start + BATCH_SIZE]
        if not batch_base or len(group) < 2:
            break
        variables = [r["variable"] for _, r in group]
        url = annual_request_url(batch_base, ";".join(variables), now)
        try:
            raw, digest = fetch(url)
            parts = split_annual_batch(raw, variables)
        except Exception:
            print(s, "WDI batch unavailable; using individual indicator requests")
            break
        for m, r in group:
            batches[m] = (parts[r["variable"]], digest, url)
    for m, r in pending:
        url = request_url(r, now)
        try:
            try:
                if m in batches:
                    raw, digest, url = batches[m]
                else:
                    raw, digest = fetch(url)
            except TimeoutError:
                if not archive_budget or not r.get("allowed"):
                    raise
                archive_budget -= 1
                raw, digest, url = recover_archive(r["variable"], now)
                print(m, "WDI timeout, using official DS2 archive")
            rs, ws = parse(s, m, raw, digest, url, now, periods)
            rows.extend(rs)
            warnings.extend(ws)
            if not rs:
                warnings.append(m + " no valid annual values")
        except Exception as e:
            warnings.append(m + " " + type(e).__name__ + " " + str(e)[:180])
    return rows, warnings


def protect_existing_years(rows):
    """Only the fallback archive is gap-only. Regular API updates retain their revision policy."""
    from nexus_readback import read_saved_rows

    candidates = [row for row in rows if row["source_url"].endswith("?downloadformat=csv")]
    if not candidates:
        return rows
    existing = {row["record_id"] for row in read_saved_rows(candidates)}
    return [row for row in rows if row["record_id"] not in existing]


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
            manual = os.getenv("GITHUB_EVENT_NAME") == "workflow_dispatch"
            if manual:
                save = protect_existing_years(save)
            for count in ctx.ingest_batches(save):
                accepted += count
            if manual and save:
                from nexus_readback import read_saved_rows
                from nexus_marine_readback import verify_saved

                print(
                    source,
                    "missing years verified",
                    verify_saved(save, read_saved_rows(save)),
                    sorted({row["metric_id"] for row in save}),
                )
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
