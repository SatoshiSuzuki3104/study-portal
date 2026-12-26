"""Read-only catalog-wide saved-record presence, independent of collection logs."""

import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import datetime as dt
import json
import os
from pathlib import Path
import re
import time
import urllib.parse
import urllib.request

import jepx_spot

from nexus_catalog import load_catalog, validate_catalog
from world_operations_audit import catalog_consistency
from saved_series_routes import (
    ADAPTER_METRIC_IDS,
    ADAPTER_ROUTES,
    OSAKA_AIR_SOURCE,
    WDI_SAVE_HOLDS,
    WDI_SAVE_ROUTES,
    runtime_air_metrics,
)
from sea_quality_audit import POLICY as MARINE_POLICY
from space_weather_audit import UTC_DAILY

JST = dt.timezone(dt.timedelta(hours=9))
AUDIT_BUDGET_SECONDS = 300
MAX_RESPONSE_BYTES = 16_384
KINDS = {"OBS", "FCST", "CALC", "ANALYSIS", "DERIVED"}
LEDGER_PATH = Path(__file__).resolve().parents[1] / "world502_ledger.json"
EVENT_METRICS = {
    "BIO.01",
    "BIO.02",
    "BIO.03",
    "BIO.04",
    "BIO.05",
    "EQ.10",
    "EQ.11",
    "EQ.12",
}
OBSERVATION_TIME_RESOLUTIONS = {
    "採水時刻別",
    "観測時刻別",
    "緯度2.5度・経度5度・瞬時値",
    "時別・日内最新",
}


def cadence(item, entry):
    resolution = entry.get("resolution", "")
    if item.get("period_type") == "year":
        return "annual"
    if item.get("period_type") == "month":
        return "monthly"
    if item["id"] in EVENT_METRICS or (item["id"] == "SOC.15" and resolution == "掲載日別"):
        return "event_based"
    if resolution == "月次採水":
        return "monthly_sampling"
    if resolution in OBSERVATION_TIME_RESOLUTIONS:
        return "observation_time"
    if resolution == "観測日・日次掲載範囲・JST正午計算":
        return "mixed"
    if "日次" in resolution or resolution.startswith("日単位") or resolution == "日別流域平均":
        return "daily_basis"
    return "unknown"


def assess_period(item, entry, record, cutoff):
    # Calendar distance is a descriptive comparison, not a provider publication deadline.
    frequency = cadence(item, entry)
    result = {
        "cadence": frequency,
        "resolution": entry.get("resolution"),
        "publication_rule": entry.get("publication_rule"),
        "reference_period_end": None,
        "period_relation": "not_applicable",
        "publication_deadline_status": "not_verified",
    }
    if frequency == "annual":
        reference = dt.date(cutoff.year, 1, 1) - dt.timedelta(days=1)
    elif frequency == "monthly":
        reference = cutoff.replace(day=1) - dt.timedelta(days=1)
    else:
        return result
    result["reference_period_end"] = reference.isoformat()
    if record is None:
        result["period_relation"] = "no_record_checked"
        return result
    day = dt.date.fromisoformat(record["local_date"])
    result["period_relation"] = (
        "at_or_after_reference" if day >= reference else "earlier_than_reference"
    )
    return result


KANSAI_PUBLICATION_DOCS = {
    "kansai_demand": "https://www.kansai-td.co.jp/denkiyoho/siteinfo.html",
    "kansai_mix": "https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html",
    "kansai_renew510": "https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html",
}
GML_APRIL_GROWTH = {
    "gml_co2_growth515": ("GHG.05", "https://gml.noaa.gov/ccgg/trends/gl_gr.html"),
    "gml_ch4_growth515": ("GHG.06", "https://gml.noaa.gov/ccgg/trends_ch4/"),
}


def assess_kansai(result, metric, source):
    # Provider's hourly/half-hourly updates can lag, and today's day is incomplete.
    # At date-only precision, compare dates without certifying the latest interval.
    age = result["age_days"]
    result["source_document"] = KANSAI_PUBLICATION_DOCS[source]
    if metric == "PWR.03":
        result["state"] = (
            "completed_day_date_present"
            if age == 1
            else "incomplete_day_review"
            if age == 0
            else "publication_window"
            if age == 2
            else "age_review"
        )
    else:
        result["state"] = (
            "intraday_date_present"
            if age == 0
            else "previous_day_pending"
            if age == 1
            else "age_review"
        )
    return result


def assess_gml_growth(result, source, day, cutoff):
    # NOAA documents the first prior-year growth estimate in April, not a fixed day.
    # The reference year is thus two years prior until April ends.
    reference = dt.date(cutoff.year - (2 if cutoff.month <= 4 else 1), 12, 31)
    latest_closed = dt.date(cutoff.year - 1, 12, 31)
    result.update(
        expected_through=reference.isoformat(), source_document=GML_APRIL_GROWTH[source][1]
    )
    result["state"] = (
        "annual_reference_covered"
        if day >= latest_closed
        else "annual_publication_window"
        if day >= reference
        else "annual_age_review"
    )
    return result


ECB_SOURCES = {"ecb_fx": "OBS", "ecb_cross521": "DERIVED"}
TREASURY_SOURCES = {
    "treasury_nom520": "OBS",
    "treasury_real520": "OBS",
    "treasury_spread521": "DERIVED",
}


def target_holidays(year):
    # Gregorian Easter Sunday (Meeus/Jones/Butcher), used for TARGET closures.
    # https://www.ecb.europa.eu/paym/target/t2/html/index.en.html
    golden = year % 19
    century, short_year = divmod(year, 100)
    leap_century, century_remainder = divmod(century, 4)
    correction = (century - (century + 8) // 25 + 1) // 3
    epact = (19 * golden + century - leap_century - correction + 15) % 30
    leap_year, year_remainder = divmod(short_year, 4)
    weekday = (32 + 2 * century_remainder + 2 * leap_year - epact - year_remainder) % 7
    adjustment = (golden + 11 * epact + 22 * weekday) // 451
    month, offset = divmod(epact + weekday - 7 * adjustment + 114, 31)
    easter = dt.date(year, month, offset + 1)
    return {
        dt.date(year, 1, 1),
        easter - dt.timedelta(days=2),
        easter + dt.timedelta(days=1),
        dt.date(year, 5, 1),
        dt.date(year, 12, 25),
        dt.date(year, 12, 26),
    }


def previous_market_day(day, target=False):
    while day.weekday() >= 5 or (target and day in target_holidays(day.year)):
        day -= dt.timedelta(days=1)
    return day


def assess_market_date(result, source, day, cutoff):
    if source in ECB_SOURCES:
        # ECB 16:00 CET/CEST can fall at the JST boundary. Date-only
        # metadata cannot establish an exact release hour: allow one open day.
        reference = previous_market_day(cutoff - dt.timedelta(days=1), target=True)
        earlier = previous_market_day(reference - dt.timedelta(days=1), target=True)
        result["expected_through"] = earlier.isoformat()
        result["market_reference_date"] = reference.isoformat()
        result["market_calendar"] = "TARGET"
        result["state"] = (
            "market_reference_covered"
            if day >= reference
            else "market_publication_window"
            if day >= earlier
            else "market_age_review"
        )
    else:
        # Treasury quotations are taken ~15:30 US Eastern time, on the
        # following JST date. Allow that full date. US market holiday dates
        # (including unexpected closures) have not been independently verified.
        reference = previous_market_day(cutoff - dt.timedelta(days=2))
        result["market_reference_date"] = reference.isoformat()
        result["market_calendar"] = "US_weekdays_only"
        result["state"] = (
            "market_reference_covered" if day >= reference else "market_calendar_review"
        )
    return result


def effective_support(item):
    # Keep the historical ledger's support flag, but account for deployed adapters.
    return item["supported"] or item.get("metric_id") in ADAPTER_METRIC_IDS


def missing_assessment(item, entry):
    if item["status"] != "no_record_as_of":
        return "query_unverified"
    if not effective_support(item):
        return "catalog_unrouted"
    routes = entry.get("routes", [])
    # Mirror the collector's exact gate. A successful probe is not a database write.
    if (
        item["metric_id"] in jepx_spot.COLUMNS
        and routes
        and all(route["source_id"] == jepx_spot.SOURCE for route in routes)
        and "WORLD_JEPX_ENABLED" in os.environ
        and os.environ["WORLD_JEPX_ENABLED"] != "true"
    ):
        return "jepx_probe_only"
    if routes and all(
        (item["metric_id"], route["source_id"]) in WDI_SAVE_HOLDS for route in routes
    ):
        return "license_hold"
    return "collection_or_publication_unverified"


# Operational review thresholds, never provider deadlines or proof of publication.
REVIEW_DAYS = {
    1: {
        "mlit_hirakata_gauge_probe",
        "jwa_river_probe",
        "jma_keihoku_rain_probe",
        "jma_volcano_level509",
        "gmo_btc510",
        "gmo_eth510",
        "usgs",
        "usgs_japan_box",
    },
    7: {
        "iers_lod510",
        "cpc_ao521",
        "cpc_aao521",
        "cpc_nao521",
        "cpc_pna521",
        "mof_jgb10",
        "fred_us10y",
    },
    14: {"fred_brent", "fred_gas", "fred_wti"},
    31: {"noaa_igra_derived"},
    62: {"jwa_hiyoshi_rain_probe"},
    180: {
        "mlit_katsura_quality_probe",
        "mlit_yodo_sample_probe",
        "gml_co2_monthly515",
        "gml_ch4_monthly515",
        "gml_n2o_monthly515",
        "gml_sf6_monthly515",
    },
}
SOURCE_LIMIT = {source: days for days, sources in REVIEW_DAYS.items() for source in sources}


def saved_freshness(item, entry, cutoff):
    """Assess the returned series only. A metric-wide maximum cannot certify other routes."""
    row = item["latest_record"]
    if row is None:
        return {
            "state": item["status"]
            if effective_support(item) or item["status"] == "query_error"
            else "unrouted",
            "availability_reason": missing_assessment(item, entry),
        }
    source, kind = row["source_id"], row["data_type"]
    age = (cutoff - dt.date.fromisoformat(row["local_date"])).days
    result = {"age_days": age, "state": "policy_unknown"}
    routes = [route for route in entry["routes"] if route["source_id"] == source]
    metric = item.get("metric_id")
    evidence = ADAPTER_ROUTES.get((metric, source))
    if not routes and evidence:
        expected_kind, url = evidence
        routes = [{"data_kind": expected_kind}]
        result.update(route_evidence="adapter", source_document=url)
    if not routes:
        result["state"] = "unlisted_source"
    elif not any(route["data_kind"] == kind for route in routes):
        result["state"] = "unlisted_kind"
    elif ECB_SOURCES.get(source) == kind or TREASURY_SOURCES.get(source) == kind:
        assess_market_date(result, source, dt.date.fromisoformat(row["local_date"]), cutoff)
    elif (
        source in KANSAI_PUBLICATION_DOCS
        and metric
        and metric.startswith("PWR.")
        and kind in {"OBS", "DERIVED"}
    ):
        assess_kansai(result, metric, source)
    elif source in GML_APRIL_GROWTH and metric == GML_APRIL_GROWTH[source][0] and kind == "DERIVED":
        assess_gml_growth(result, source, dt.date.fromisoformat(row["local_date"]), cutoff)
    elif source == "era5_climate510" and kind == "DERIVED":
        # Same JST release window as extra510.climate. Earlier dates warrant provenance review.
        result["expected_through"] = (cutoff - dt.timedelta(days=6)).isoformat()
        result["state"] = {5: "current", 6: "publication_window"}.get(
            age, "overdue" if age > 6 else "early_review"
        )
    elif source in {"usgs_world520", "usgs_japan520", "usgs_regions521"} and kind == "OBS":
        # Counts cover completed JST days. Maxima and medians can be undefined without events.
        if entry["unit"] == "件":
            result["expected_through"] = (cutoff - dt.timedelta(days=1)).isoformat()
            result["state"] = {0: "incomplete_day_review", 1: "current"}.get(
                age, "previous_day_pending" if age == 2 else "overdue"
            )
        else:
            result["state"] = "event_dependent"
    elif kind in {"FCST", "CALC"}:
        # Only target-date coverage is known, never forecast issue time or model freshness.
        result["state"] = kind.lower() + ("_covers_date" if age == 0 else "_earlier_date")
    elif metric == "SOC.15" and source == "egov_law_updates" and kind == "OBS":
        # The provider's dated update list can legitimately contain no entries.
        # An older saved event is not proof of collection failure or current operation.
        result["state"] = "event_dependent"
    elif metric in EVENT_METRICS:
        result["state"] = "event_dependent"
    elif source in MARINE_POLICY and MARINE_POLICY[source][0] == kind:
        apply_age_limit(result, MARINE_POLICY[source][2])
    elif source in {
        "jma_osaka_temp_live",
        "jma_osaka_daily",
        "jma_upper_air",
        "osaka_air_all_obs",
        "nra_air_dose_obs",
    }:
        # Operational thresholds, not provider guarantees. AIR follows air_quality_audit.
        apply_age_limit(result, 7 if source == "nra_air_dose_obs" else 2)
    elif metric and metric.startswith("SW."):
        # Date-only cutoff spans two UTC dates. Flag the ambiguous boundary for review.
        apply_age_limit(result, 2)
        if metric in UTC_DAILY and age == 3:
            result["state"] = "utc_boundary_review"
    elif source in {"jma_quake509", "jma_volcano509", "osaka_press511", "suita_news511"}:
        result["state"] = "event_dependent"
    elif source in SOURCE_LIMIT:
        apply_age_limit(result, SOURCE_LIMIT[source])
    elif kind == "DERIVED" and (
        (metric, source) in WDI_SAVE_ROUTES
        or (metric, source) in {("GHG.07", "gml_n2o_growth515"), ("GHG.08", "gml_sf6_growth515")}
    ):
        # Allow a full publication year after the observation year before review.
        observed = dt.date.fromisoformat(row["local_date"])
        result["expected_through"] = dt.date(cutoff.year - 2, 12, 31).isoformat()
        result["state"] = (
            "annual_age_review"
            if observed.month != 12
            or observed.day != 31
            or observed.year < cutoff.year - 2
            or observed.year >= cutoff.year
            else "annual_reference_covered"
        )
    return result


def apply_age_limit(result, days):
    result["review_after_days"] = days
    result["state"] = "age_review" if result["age_days"] > days else "within_age_limit"


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class AuditBudgetExceededError(TimeoutError):
    pass


OPENER = urllib.request.build_opener(NoRedirect())


def fetch_latest(metric_id, cutoff):
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("server configuration missing")
    if not re.fullmatch(r"[A-Z]+\.\d+", metric_id):
        raise ValueError("invalid metric ID")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    params = {
        "select": "metric_id,local_date,source_id,data_type",
        "metric_id": "eq." + metric_id,
        "local_date": "lte." + cutoff.isoformat(),
        "order": "local_date.desc,record_id.asc",
        "limit": 1,
    }
    request = urllib.request.Request(
        root + "/rest/v1/world500_records?" + urllib.parse.urlencode(params),
        headers=headers,
    )
    with OPENER.open(request, timeout=12) as response:
        raw = response.read(MAX_RESPONSE_BYTES + 1)
        if response.status != 200 or len(raw) > MAX_RESPONSE_BYTES:
            raise ValueError("invalid metadata response")
        return json.loads(raw)


def inspect_metric(item, cutoff, fetch):
    mid = item["id"]
    result = {
        "metric_id": mid,
        "category": item["category"],
        "period_type": item.get("period_type"),
        "supported": item["supported"],
        "effective_supported": item["supported"] or mid in ADAPTER_METRIC_IDS,
        "latest_record": None,
        "publication_deadline_status": "not_verified",
    }
    try:
        rows = fetch(mid, cutoff)
        if not isinstance(rows, list) or len(rows) > 1:
            raise ValueError("invalid query response")
        if not rows:
            result["status"] = "no_record_as_of"
            return result
        row = rows[0]
        day = dt.date.fromisoformat(row["local_date"])
        if (
            row["metric_id"] != mid
            or day > cutoff
            or day.isoformat() != row["local_date"]
            or row["data_type"] not in KINDS
            or not re.fullmatch(r"[a-zA-Z0-9_-]+", row["source_id"])
        ):
            raise ValueError("invalid record metadata")
        result["latest_record"] = {
            field: row[field] for field in ("local_date", "source_id", "data_type")
        }
        result["status"] = "record_present"
    except Exception as exc:
        result.update(status="query_error", reason=type(exc).__name__)
    return result


def coverage(catalog, cutoff, fetch=fetch_latest, ledger=None, *, clock=time.monotonic):
    index = validate_catalog(catalog)
    if ledger is None:
        ledger = json.loads(LEDGER_PATH.read_text(encoding="utf-8"))
    consistency = catalog_consistency(catalog, ledger)
    if consistency["issues"]:
        raise ValueError("catalog and operation ledger mismatch")
    entries = {item["metric_id"]: item for item in ledger}
    supplemental = runtime_air_metrics(index)
    for mid, item in supplemental.items():
        entries[mid] = {
            "unit": item["unit"],
            "resolution": "日次・時別サンプル",
            "publication_rule": "提供元別・未実証",
            "routes": [{"source_id": OSAKA_AIR_SOURCE, "data_kind": "OBS"}],
        }
    audit_index = {**index, **supplemental}
    started = clock()

    def bounded_fetch(metric_id, date):
        if clock() - started >= AUDIT_BUDGET_SECONDS:
            raise AuditBudgetExceededError("audit request-start budget exhausted")
        return fetch(metric_id, date)

    with ThreadPoolExecutor(max_workers=4) as pool:
        metrics = list(
            pool.map(lambda item: inspect_metric(item, cutoff, bounded_fetch), audit_index.values())
        )
    for item in metrics:
        mid = item["metric_id"]
        item["period_assessment"] = assess_period(
            audit_index[mid], entries[mid], item["latest_record"], cutoff
        )
        item["saved_freshness"] = saved_freshness(item, entries[mid], cutoff)
        if item["status"] == "query_error":
            item["period_assessment"]["period_relation"] = "query_error"
        if mid in supplemental:
            item.update(
                catalog_scope="runtime_adapter",
                name=supplemental[mid]["name"],
                unit=supplemental[mid]["unit"],
                source_document=supplemental[mid]["source_document"],
                parameter_code=supplemental[mid]["parameter_code"],
            )
    master_metrics = [item for item in metrics if item["metric_id"] in index]
    runtime_metrics = [item for item in metrics if item["metric_id"] in supplemental]
    return {
        "as_of_date": cutoff.isoformat(),
        "scope": "record metadata on or before cutoff; not numeric validity, freshness or completeness",
        "display_metric_count": len(metrics),
        "display_status_counts": dict(Counter(item["status"] for item in metrics)),
        **summarize_metrics(master_metrics),
        "runtime_supplement": {
            **summarize_metrics(runtime_metrics),
            "adapter_supported_master_ids": sorted(
                item["metric_id"]
                for item in master_metrics
                if not item["supported"] and item["effective_supported"]
            ),
        },
    }


def summarize_metrics(metrics):
    categories = {}
    for item in metrics:
        counts = categories.setdefault(item["category"], Counter())
        counts[item["status"]] += 1
        counts["total"] += 1
    return {
        "metric_count": len(metrics),
        "request_start_budget_seconds": AUDIT_BUDGET_SECONDS,
        "budget_exhausted_count": sum(
            item.get("reason") == "AuditBudgetExceededError" for item in metrics
        ),
        "status_counts": dict(Counter(item["status"] for item in metrics)),
        "categories": {category: dict(counts) for category, counts in categories.items()},
        "freshness_counts": dict(Counter(item["saved_freshness"]["state"] for item in metrics)),
        "missing_reason_counts": dict(
            Counter(
                item["saved_freshness"]["availability_reason"]
                for item in metrics
                if "availability_reason" in item["saved_freshness"]
            )
        ),
        "cadence_counts": dict(Counter(item["period_assessment"]["cadence"] for item in metrics)),
        "period_relation_counts": dict(
            Counter(item["period_assessment"]["period_relation"] for item in metrics)
        ),
        "metrics": metrics,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", default="world-saved-coverage.json")
    args = parser.parse_args()
    report = coverage(load_catalog(), dt.datetime.now(JST).date())
    Path(args.output).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print("metric count:", report["metric_count"])
    print("display metric count:", report["display_metric_count"])
    print("display statuses:", json.dumps(report["display_status_counts"], ensure_ascii=False))
    print("runtime-only statuses:", report["runtime_supplement"]["status_counts"])
    print("budget exhausted:", report["budget_exhausted_count"])
    print(json.dumps(report["status_counts"], ensure_ascii=False))
    print("Saved series:", report["freshness_counts"])
    print("Missing reasons:", report["missing_reason_counts"])
    overdue = [
        item["metric_id"]
        for item in report["metrics"] + report["runtime_supplement"]["metrics"]
        if item["saved_freshness"]["state"] == "overdue"
    ]
    if overdue:
        print(
            "::warning::Saved dates overdue, check publication and collection: "
            + ", ".join(overdue)
        )
    review = [
        item["metric_id"]
        for item in report["metrics"] + report["runtime_supplement"]["metrics"]
        if item["saved_freshness"]["state"]
        in {
            "age_review",
            "unlisted_kind",
            "unlisted_source",
            "market_age_review",
            "market_calendar_review",
            "annual_age_review",
            "incomplete_day_review",
        }
    ]
    if review:
        print("::warning::Check stored dates or source identity: " + ", ".join(review))
    print("cadence:", json.dumps(report["cadence_counts"], ensure_ascii=False))
    print("period relation:", json.dumps(report["period_relation_counts"], ensure_ascii=False))
    for category, counts in report["categories"].items():
        print(category, json.dumps(counts, ensure_ascii=False))
    if report["display_status_counts"].get("query_error"):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
