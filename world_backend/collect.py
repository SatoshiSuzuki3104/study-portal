"""Daily World Log v5 pilot. Only fixed public regional data; no personal state."""

import argparse, datetime as dt, hashlib, json, math, os, re, sys, time, random, urllib.request, urllib.error, urllib.parse
from collections import defaultdict
from nexus_core import UTC, JST, iso, span, sha, number
from nexus_records import build_record
from nexus_collection_plan import parse_source_ids, select_sources
from nexus_dispatch import dispatch_source
from nexus_adapters import open_meteo, usgs_catalog, noaa_space_weather
from nexus_adapters.usgs_catalog import USGSIncomplete
from nexus_adapters.expanded_model import ExpandedAdapter

VERSION = "5.0.2-pilot2"
USGS_VERSION = "5.0.2-usgs-count2"
USGS_COUNT = "https://earthquake.usgs.gov/fdsnws/event/1/count"
LAT, LON = (
    34.71,
    135.47,
)  # approximate public Tsukamoto district representative point, not residence
BASE = {
    "om_forecast": "https://api.open-meteo.com/v1/forecast",
    "om_archive": "https://archive-api.open-meteo.com/v1/archive",
    "usgs": "https://earthquake.usgs.gov/fdsnws/event/1/query",
    "noaa_swpc": "https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json",
}
DOC = {
    "om_forecast": "https://open-meteo.com/en/docs",
    "om_archive": "https://open-meteo.com/en/docs/historical-weather-api",
    "usgs": "https://earthquake.usgs.gov/fdsnws/event/1/",
    "noaa_swpc": "https://www.spaceweather.gov/products/planetary-k-index",
}
ATTR = {
    "om_forecast": "Open-Meteo / weather model providers (CC BY 4.0 data; non-commercial API)",
    "om_archive": "Open-Meteo / reanalysis providers (CC BY 4.0 data; non-commercial API)",
    "usgs": "USGS Earthquake Catalog",
    "noaa_swpc": "NOAA SWPC estimated planetary Kp",
}


def register_source_metadata(sources):
    """Register attribution and documentation without changing source URLs."""
    for source, (_, documentation, attribution) in sources.items():
        DOC[source] = documentation
        ATTR[source] = attribution


FIELDS = {
    "temperature_2m_max": ("WX.01", "℃", "°C", -90, 65),
    "temperature_2m_min": ("WX.02", "℃", "°C", -90, 65),
    "temperature_2m_mean": ("WX.03", "℃", "°C", -90, 65),
    "wind_gusts_10m_max": ("WX.17", "m/s", "m/s", 0, 150),
    "precipitation_sum": ("WX.19", "mm", "mm", 0, 2000),
    "precipitation_probability_max": ("WX.21", "%", "%", 0, 100),
    "snowfall_sum": ("WX.22", "cm", "cm", 0, 1000),
    "sunshine_duration": ("WX.24", "s", "s", 0, 86400),
    "shortwave_radiation_sum": ("WX.25", "MJ/m²", "MJ/m²", 0, 60),
    "uv_index_max": ("WX.28", "指数", "", 0, 30),
    "weather_code": ("WX.35", "WMO", "wmo code", 0, 99),
    "daylight_duration": ("AST.07", "s", "s", 0, 86400),
}
# A deliberately narrower historical selection. No archive forecast replacement.
ARCHIVE_FIELDS = [
    "temperature_2m_max",
    "temperature_2m_min",
    "temperature_2m_mean",
    "wind_gusts_10m_max",
    "precipitation_sum",
    "snowfall_sum",
    "sunshine_duration",
    "shortwave_radiation_sum",
    "weather_code",
]
FORECAST_FIELDS = [x for x in FIELDS if x != "temperature_2m_mean"] + ["sunrise", "sunset"]


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


OPENER = urllib.request.build_opener(NoRedirect())


def fetch(url, params=None):
    if params:
        url += "?" + urllib.parse.urlencode(params)
    if not any(url == b or url.startswith(b + "?") for b in [*BASE.values(), USGS_COUNT]):
        raise ValueError("source allowlist")
    for i in range(3):
        try:
            with OPENER.open(
                urllib.request.Request(
                    url,
                    headers={
                        "User-Agent": "StudyPortal-WorldLog/5.0 noncommercial",
                        "Accept": "text/plain"
                        if url.startswith(USGS_COUNT + "?")
                        else "application/json",
                    },
                ),
                timeout=20,
            ) as r:
                if r.status != 200:
                    raise ValueError("unexpected HTTP status")
                raw = r.read(8_000_001)
                if len(raw) > 8_000_000:
                    raise ValueError("response too large")
                return json.loads(raw), hashlib.sha256(raw).hexdigest(), url
        except urllib.error.HTTPError as e:
            if e.code != 429 and e.code < 500:
                raise
            if i == 2:
                raise
            try:
                delay = min(120, max(0, int(e.headers.get("Retry-After", "0"))))
            except ValueError:
                delay = 0
            time.sleep(max(delay, 5 * 2**i) + random.random())
        except (urllib.error.URLError, TimeoutError):
            if i == 2:
                raise
            time.sleep(5 * 2**i + random.random())


def record(
    source,
    metric,
    day,
    kind,
    value,
    unit,
    now,
    raw_hash,
    url,
    location,
    quality,
    *,
    snapshot="",
    coverage=None,
    extra=None,
    raw=None,
):
    return build_record(
        source,
        metric,
        day,
        kind,
        value,
        unit,
        now,
        raw_hash,
        url,
        location,
        quality,
        snapshot=snapshot,
        coverage=coverage,
        extra=extra,
        raw=raw,
        docs_url=DOC[source],
        attribution=ATTR[source],
        adapter_version=VERSION,
    )


def parse_weather(data, digest, url, source, now, start, end, snapshot):
    return open_meteo.parse_weather(
        sys.modules[__name__], data, digest, url, source, now, start, end, snapshot
    )


def weather(source, now, days, start_override=None, end_override=None):
    return open_meteo.weather(
        sys.modules[__name__], source, now, days, start_override, end_override
    )


def parse_usgs(data, digest, url, now, start, end, *, external_count=None):
    return usgs_catalog.parse_usgs(
        sys.modules[__name__], data, digest, url, now, start, end, external_count=external_count
    )


def usgs(now, days, start_override=None, end_override=None):
    return usgs_catalog.usgs(sys.modules[__name__], now, days, start_override, end_override)


def parse_noaa(data, digest, url, now):
    return noaa_space_weather.parse_noaa(sys.modules[__name__], data, digest, url, now)


def noaa(now, days):
    return noaa_space_weather.noaa(sys.modules[__name__], now, days)


PUBLIC_RUN_CODES = frozenset(
    {"TIMEOUT", "NETWORK_ERROR", "INVALID_DATA", "COLLECTION_ERROR", "PARTIAL_COVERAGE"}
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


def public_run_payload(payload):
    run = payload["p_run"]
    error = run.get("error")
    if error is None or (
        isinstance(error, str)
        and (error in PUBLIC_RUN_CODES or re.fullmatch(r"HTTP_[1-5][0-9]{2}", error))
    ):
        return payload
    code = "PARTIAL_COVERAGE" if run.get("status") == "partial" else "COLLECTION_ERROR"
    return {**payload, "p_run": {**run, "error": code}}


def db_request(path, payload):
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("server configuration missing")
    headers = {"apikey": key, "Content-Type": "application/json", "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    if path == "rpc/world500_log":
        payload = public_run_payload(payload)
    req = urllib.request.Request(
        root + "/rest/v1/" + path,
        data=json.dumps(payload, allow_nan=False).encode(),
        headers=headers,
        method="POST",
    )
    with OPENER.open(req, timeout=30) as r:
        return r.read()


def ingest_batches(rows, *, count_response=False):
    """Yield accepted counts for successful batches, including partial runs."""
    for offset in range(0, len(rows), 100):
        batch = rows[offset : offset + 100]
        response = db_request("rpc/world500_ingest", {"p_rows": batch})
        yield int(response) if count_response else len(batch)


def log_extension(source, now, mode, version, status, accepted, error):
    try:
        db_request(
            "rpc/world500_log",
            {
                "p_run": {
                    "run_id": sha([source, iso(now), mode]),
                    "source_id": source,
                    "start_at": iso(now),
                    "end_at": iso(dt.datetime.now(UTC)),
                    "status": status,
                    "accepted": accepted,
                    "error": error,
                    "adapter_version": version,
                }
            },
        )
    except Exception as exc:
        print(source, "log failed", public_error_code(exc), file=sys.stderr)
        sys.exit(1)


def group_metric_rows(rows):
    """Group in one pass while preserving record order within each metric."""
    grouped = defaultdict(list)
    for row in rows:
        grouped[row["metric_id"]].append(row)
    return grouped


def verify_recovery(source, rows):
    # Limit readback to targeted manual recovery. Scheduled collections incur no extra traffic.
    if (
        source not in ("era5_climate510", "mof_jgb10")
        or os.getenv("GITHUB_EVENT_NAME") != "workflow_dispatch"
    ):
        return
    from nexus_readback import read_saved_rows
    from nexus_marine_readback import verify_saved

    verified = 0
    for offset in range(0, len(rows), 50):
        batch = rows[offset : offset + 50]
        verified += verify_saved(batch, read_saved_rows(batch))
    print(source, "recovery readback verified", verified)


def collect_recent(
    options,
    run,
    routes,
    version,
    *,
    empty_error,
    error_limit=500,
    numeric_only=False,
    count_response=False,
    readback=None,
):
    """Run recent extensions. The legacy error limit is retained for callers."""
    source, mode = options.source, options.mode
    now = dt.datetime.now(UTC)
    error = None
    accepted = 0
    try:
        rows = run(source, now, options.days)
        if not rows:
            raise ValueError(empty_error)
        metrics = group_metric_rows(rows)
        print(
            source,
            "validated records",
            len(rows),
            "metrics",
            sorted(metrics),
            "missing metrics",
            sorted(set(routes[source]) - metrics.keys()),
        )
        for metric, group in sorted(metrics.items()):
            row = max(group, key=lambda item: item["local_date"])
            value = row["value_numeric"]
            if not numeric_only and value is None:
                value = row["value_text"]
            print(metric, row["local_date"], value, row["canonical_unit"])
        if mode == "collect":
            for count in ingest_batches(rows, count_response=count_response):
                accepted += count
            if readback:
                readback(rows)
            verify_recovery(source, rows)
    except Exception as exc:
        error = public_error_code(exc)
        print(error, file=sys.stderr)
    if mode == "collect":
        log_extension(source, now, mode, version, "failed" if error else "success", accepted, error)
    if error:
        sys.exit(1)


def collect_coverage(
    options,
    run,
    routes,
    version,
    *,
    empty_error,
    warn_limit=None,
    undefined_metrics=None,
    count_response=False,
    readback=None,
):
    """Run daily extensions that log incomplete metric coverage as partial."""
    source, mode = options.source, options.mode
    now = dt.datetime.now(UTC)
    error = None
    warnings = []
    accepted = 0
    try:
        rows, warnings = run(source, now, options.days)
        metrics = group_metric_rows(rows)
        print(
            source,
            "validated",
            len(rows),
            "records; metric coverage",
            len(metrics),
            "/",
            len(routes[source]),
        )
        for metric, group in sorted(metrics.items()):
            row = max(group, key=lambda item: item["local_date"])
            print(
                metric,
                len(group),
                "dates; latest",
                row["local_date"],
                row["value_numeric"],
                row["canonical_unit"],
            )
        missing = set(routes[source]) - metrics.keys()
        if missing and undefined_metrics:
            missing -= undefined_metrics(metrics, now, options.days)
        if missing:
            warnings.append("no values in window: " + ",".join(sorted(missing)))
        if not rows:
            raise ValueError(empty_error(warnings))
        if mode == "collect":
            for count in ingest_batches(rows, count_response=count_response):
                accepted += count
            if readback:
                readback(rows)
    except Exception as exc:
        error = public_error_code(exc)
        print(error, file=sys.stderr)
    warning_count = len(warnings[:warn_limit])
    if warning_count:
        print(f"::warning::PARTIAL_COVERAGE ({warning_count} warnings)")
    if mode == "collect":
        log_extension(
            source,
            now,
            mode,
            version,
            "failed" if error else "partial" if warnings else "success",
            accepted,
            error or ("PARTIAL_COVERAGE" if warnings else None),
        )
    if error:
        sys.exit(1)


_expanded_adapter = None


def get_expanded_adapter():
    """Share one context-bound adapter with the legacy expanded facade."""
    global _expanded_adapter
    if _expanded_adapter is None:
        _expanded_adapter = ExpandedAdapter(sys.modules[__name__])
    return _expanded_adapter


def main():
    sys.modules.setdefault("collect", sys.modules[__name__])
    expanded = get_expanded_adapter()
    from nexus_marine_readback import audit_marine_rows, readback

    expanded.install()
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["probe", "collect", "backfill"], default="probe")
    ap.add_argument("--days", type=int, default=30)
    ap.add_argument("--sources", default="")
    args = ap.parse_args()
    if not 1 <= args.days <= 365:
        ap.error("days 1–365")
    enabled = parse_source_ids(os.environ.get("WORLD_ENABLED_SOURCES", ""))
    now = dt.datetime.now(UTC)
    if args.mode != "probe" and not enabled:
        print("No enabled sources. Run probe and review before enabling.")
        return
    try:
        sources = select_sources(
            BASE,
            args.mode,
            enabled,
            args.sources,
            scheduled=os.environ.get("WORLD_SCHEDULED") == "true",
            local_hour=now.astimezone(JST).hour,
        )
    except ValueError as e:
        ap.error(str(e))
    for s in sources:
        rid = sha([s, iso(now), args.mode])
        started = iso(dt.datetime.now(UTC))
        rows = []
        err = None
        accepted = 0
        try:
            rows = dispatch_source(sys.modules[__name__], expanded, s, now, args.mode, args.days)
            if not rows:
                raise ValueError("no valid records")
            if args.mode != "probe":
                for count in ingest_batches(rows, count_response=s == "om_marine"):
                    accepted += count
                audit_marine_rows(rows, lambda marine: readback(marine, OPENER))
            print(
                s,
                "validated records",
                len(rows),
                "date range",
                min(r["local_date"] for r in rows),
                max(r["local_date"] for r in rows),
            )
        except Exception as e:
            err = public_error_code(e)
            print(s, "FAILED", err, file=sys.stderr)
        if args.mode != "probe":
            try:
                db_request(
                    "rpc/world500_log",
                    {
                        "p_run": {
                            "run_id": rid,
                            "source_id": s,
                            "start_at": started,
                            "end_at": iso(dt.datetime.now(UTC)),
                            "status": "failed" if err else "success",
                            "accepted": accepted if s == "om_marine" else 0 if err else len(rows),
                            "error": err,
                            "adapter_version": VERSION,
                        }
                    },
                )
            except Exception as e:
                print(s, "log failed", public_error_code(e), file=sys.stderr)
        if err:
            globals()["_failed"] = True
    if globals().get("_failed"):
        sys.exit(1)


if __name__ == "__main__":
    main()
