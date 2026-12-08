"""Read-only audit of the latest saved record for each of the 24 river metrics."""

import datetime as dt
import math
import os
import re
from pathlib import Path
from urllib.parse import urlsplit

from nexus_catalog import load_catalog
from nexus_core import JST, UTC
from river_collect import GAUGE, HASH, SOURCES, get_rows

ROUTES = {
    mid: (source, kind, unit)
    for source, (_, _, metrics) in SOURCES.items()
    for mid, (kind, unit) in metrics.items()
}
ROUTES["RIV.02"] = (GAUGE, "DERIVED", "m")
ROUTES["RIV.16"] = ("wb_resource515", "DERIVED", "十億m³")
ROUTES.update({f"RIV.{i:02}": ("glofas520", "FCST", "m³/s") for i in range(17, 25)})
MONTHLY = {"RIV.03", "RIV.11", "RIV.12", "RIV.13", "RIV.14"}
HOSTS = {
    GAUGE: {"www.kkr.mlit.go.jp"},
    "jwa_river_probe": {"www.water.go.jp"},
    "jwa_hiyoshi_rain_probe": {"www.water.go.jp"},
    "jma_keihoku_rain_probe": {"www.data.jma.go.jp", "www.jma.go.jp"},
    "mlit_yodo_sample_probe": {"www.kkr.mlit.go.jp"},
    "mlit_katsura_quality_probe": {"www.kkr.mlit.go.jp"},
    "wb_resource515": {"api.worldbank.org", "data.worldbank.org"},
    "glofas520": {"flood-api.open-meteo.com", "open-meteo.com"},
}


def audit_record(row, mid, now):
    """Return freshness separately from provenance checks; no source-value imputation."""
    payload = row.get("payload") or {}
    source, kind, unit = ROUTES[mid]
    fields = ("record_id", "metric_id", "source_id", "location_id", "local_date", "data_type")
    if any(row.get(field) != payload.get(field) for field in fields):
        raise ValueError("wrapper/payload mismatch")
    if (
        payload.get("metric_id") != mid
        or payload.get("source_id") != source
        or payload.get("data_type") != kind
        or payload.get("canonical_unit") != unit
        or not HASH.fullmatch(str(payload.get("raw_hash", "")))
        or not HASH.fullmatch(str(payload.get("record_id", "")))
    ):
        raise ValueError("route, unit or provenance mismatch")
    url = urlsplit(str(payload.get("source_url", "")))
    if url.scheme != "https" or url.netloc not in HOSTS[source]:
        raise ValueError("unexpected source host")
    value = payload.get("value_numeric")
    if not isinstance(value, (int, float)) or isinstance(value, bool) or not math.isfinite(value):
        raise ValueError("invalid numeric value")
    if re.search(r"欠測|INVALID|MISSING|REJECTED", str(payload.get("quality_flag", "")), re.I):
        raise ValueError("invalid quality flag")
    day = dt.date.fromisoformat(payload["local_date"])
    today = now.astimezone(JST).date()
    fetched = dt.datetime.fromisoformat(payload["fetched_at"].replace("Z", "+00:00"))
    if fetched > now or (kind != "FCST" and day > today):
        raise ValueError("future observation or retrieval")
    if mid == "RIV.02":
        extra = payload.get("extra") or {}
        stamp = dt.datetime.fromisoformat(extra["observed_at"]).astimezone(JST)
        previous = dt.datetime.fromisoformat(extra["previous_at"]).astimezone(JST)
        if (
            stamp.date() != day
            or stamp.time() != dt.time()
            or stamp - previous != dt.timedelta(days=1)
            or not HASH.fullmatch(extra["previous_raw_hash"])
            or not math.isclose(value, extra["current_m"] - extra["previous_m"], abs_tol=1e-9)
        ):
            raise ValueError("invalid paired midnight observations")
    age = (today - day).days
    if kind == "FCST":
        age = (now - fetched).days
        stale = age > 2 or day < today or day > today + dt.timedelta(days=7)
    else:
        thresholds = {"RIV.16": 730, "RIV.04": 45}
        threshold = 120 if mid in MONTHLY else thresholds.get(mid, 2)
        stale = age > threshold
    return str(day), kind, unit, age, stale


def main():
    now = dt.datetime.now(UTC)
    catalog = {m["id"]: m for m in load_catalog()["metrics"] if m["category"] == "RIV"}
    if set(catalog) != set(ROUTES):
        raise SystemExit("river catalog/route ID mismatch")
    results = []
    for mid in sorted(ROUTES):
        source, kind, _unit = ROUTES[mid]
        try:
            rows = get_rows(
                {
                    "select": "*",
                    "metric_id": "eq." + mid,
                    "source_id": "eq." + source,
                    "data_type": "eq." + kind,
                    "order": "local_date.desc,fetched_at.desc",
                    "limit": 1,
                }
            )
            if not rows:
                results.append((mid, "MISSING", "-", kind, "-", "-"))
                continue
            day, kind, unit, age, stale = audit_record(rows[0], mid, now)
            results.append((mid, "STALE" if stale else "PASS", day, kind, str(age), unit))
        except (ValueError, KeyError, TypeError):
            results.append((mid, "INVALID", "-", kind, "-", "-"))
        except Exception:
            results.append((mid, "QUERY_ERROR", "-", kind, "-", "-"))
    valid = sum(row[1] in ("PASS", "STALE") for row in results)
    fresh = sum(row[1] == "PASS" for row in results)
    lines = [
        f"## River audit: valid {valid}/24, fresh {fresh}/24",
        "",
        "Latest saved row only; does not independently re-fetch its original source.",
        "Forecast age is time since retrieval; other age is time since observation/period end.",
        "",
        "| ID | Status | Source date | Kind | Age (days) | Unit |",
        "|---|---|---|---|---:|---|",
    ]
    lines.extend("| " + " | ".join(row) + " |" for row in results)
    report = "\n".join(lines) + "\n"
    print(report)
    if os.getenv("GITHUB_STEP_SUMMARY"):
        with Path(os.environ["GITHUB_STEP_SUMMARY"]).open("a", encoding="utf-8") as handle:
            handle.write(report)
    if any(row[1] in ("INVALID", "QUERY_ERROR") for row in results):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
