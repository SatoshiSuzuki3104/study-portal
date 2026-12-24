"""Read-only audit of the latest saved record for each of the 24 river metrics."""

import datetime as dt
import json
import math
import os
import re
import urllib.request
from pathlib import Path
from urllib.parse import urlsplit

from nexus_catalog import load_catalog
from nexus_core import JST, UTC, iso
from river_collect import GAUGE, HASH, SOURCES, STATION, gauge_samples, get_rows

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


WB_INDICATOR = "ER.H2O.FWTL.K3"
WB_URL = "https://api.worldbank.org/v2/country/JPN/indicator/" + WB_INDICATOR


def latest_withdrawal(data, today):
    """Validate the complete World Bank annual response, then choose a non-null year."""
    if (
        not isinstance(data, list)
        or len(data) != 2
        or not isinstance(data[0], dict)
        or str(data[0].get("pages")) != "1"
        or not isinstance(data[1], list)
    ):
        raise ValueError("incomplete World Bank response")
    values = {}
    for item in data[1]:
        if (
            item.get("countryiso3code") != "JPN"
            or item.get("indicator", {}).get("id") != WB_INDICATOR
            or not re.fullmatch(r"\d{4}", str(item.get("date", "")))
        ):
            raise ValueError("unexpected World Bank series")
        year = int(item["date"])
        value = item.get("value")
        if value is None:
            continue
        if (
            year > today.year
            or year in values
            or isinstance(value, bool)
            or not isinstance(value, (int, float))
            or not math.isfinite(value)
            or value < 0
        ):
            raise ValueError("invalid World Bank year or value")
        values[year] = value
    if not values:
        raise ValueError("no published World Bank values")
    year = max(values)
    return year, values[year]


def fetch_latest_withdrawal(today):
    url = WB_URL + "?format=json&per_page=100&date=1960:" + str(today.year)
    request = urllib.request.Request(url, headers={"User-Agent": "NEXUS river audit/1"})
    with urllib.request.urlopen(request, timeout=30) as response:
        if response.status != 200 or response.geturl() != url:
            raise ValueError("unexpected World Bank response")
        raw = response.read(1_000_001)
    if len(raw) > 1_000_000:
        raise ValueError("World Bank response too large")
    return latest_withdrawal(json.loads(raw), today)


def annual_status(payload, published):
    year, value = published
    day = dt.date.fromisoformat(payload["local_date"])
    if day != dt.date(day.year, 12, 31) or day.year > year:
        return "INVALID"
    if day.year < year:
        return "STALE"
    if not math.isclose(payload["value_numeric"], value, rel_tol=1e-9, abs_tol=1e-9):
        return "INVALID"
    return "LATEST_PUBLISHED"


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


def pair_evidence_status(payload, observations, now):
    """Compare separately retained observations, distinguishing changed source evidence."""
    if payload.get("location_id") != STATION:
        return "INVALID"
    extra = payload["extra"]
    datum = extra.get("datum")
    if not isinstance(datum, str) or not datum.strip():
        return "INVALID"
    if extra.get("current_raw_hash", payload["raw_hash"]) != payload["raw_hash"]:
        return "INVALID"
    expected = (
        (extra["observed_at"], extra["current_m"], payload["raw_hash"]),
        (extra["previous_at"], extra["previous_m"], extra["previous_raw_hash"]),
    )
    samples = {}
    for row in observations:
        audit_record(row, "RIV.01", now)
        observation = row["payload"]
        if observation["extra"].get("datum") != datum:
            return "INVALID"
        for key, sample in gauge_samples(observation).items():
            samples.setdefault(key, []).append(sample)
    missing = False
    changed = False
    for stamp, value, digest in expected:
        parsed = dt.datetime.fromisoformat(stamp)
        if parsed.utcoffset() is None:
            return "INVALID"
        candidates = samples.get(iso(parsed), [])
        if not candidates:
            missing = True
            continue
        if any(
            not math.isclose(sample["value"], value, rel_tol=0, abs_tol=1e-9)
            for sample in candidates
        ):
            return "INVALID"
        if not any(sample["raw_hash"] == digest for sample in candidates):
            changed = True
    if missing:
        return "EVIDENCE_MISSING"
    return "EVIDENCE_CHANGED" if changed else "PASS"


def fetch_pair_evidence(payload):
    day = dt.date.fromisoformat(payload["local_date"])
    previous = day - dt.timedelta(days=1)
    return get_rows(
        {
            "select": "*",
            "metric_id": "eq.RIV.01",
            "source_id": "eq." + GAUGE,
            "location_id": "eq." + STATION,
            "data_type": "eq.OBS",
            "local_date": f"in.({day},{previous})",
            "limit": 10,
        }
    )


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
            status = "STALE" if stale else "PASS"
            if mid == "RIV.02":
                evidence = pair_evidence_status(
                    rows[0]["payload"], fetch_pair_evidence(rows[0]["payload"]), now
                )
                if evidence != "PASS":
                    status = evidence
            if mid == "RIV.16":
                try:
                    published = fetch_latest_withdrawal(now.astimezone(JST).date())
                except Exception as exc:
                    print("World Bank publication check unavailable:", type(exc).__name__)
                    status = "SOURCE_UNVERIFIED"
                else:
                    status = annual_status(rows[0]["payload"], published)
            results.append((mid, status, day, kind, str(age), unit))
        except (ValueError, KeyError, TypeError):
            results.append((mid, "INVALID", "-", kind, "-", "-"))
        except Exception:
            results.append((mid, "QUERY_ERROR", "-", kind, "-", "-"))
    valid = sum(
        row[1] in ("PASS", "STALE", "LATEST_PUBLISHED", "SOURCE_UNVERIFIED") for row in results
    )
    fresh = sum(row[1] in ("PASS", "LATEST_PUBLISHED") for row in results)
    lines = [
        f"## River audit: valid {valid}/24, fresh {fresh}/24",
        "",
        "Latest saved row only; RIV.16 is independently checked against the World Bank.",
        "LATEST_PUBLISHED means the latest official annual value matches; age remains visible.",
        "SOURCE_UNVERIFIED means the annual source could not be independently checked.",
        "RIV.02 additionally checks both saved RIV.01 samples; missing evidence is not a pass.",
        "EVIDENCE_CHANGED means the retained value matches but the source digest differs.",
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
