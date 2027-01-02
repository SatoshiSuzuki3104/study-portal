"""Synthetic coverage fixtures; no network or production credentials."""

import datetime as dt
import json
from pathlib import Path
import re
import unittest
from unittest.mock import MagicMock, patch
import urllib.parse

import world_saved_coverage as saved

from nexus_catalog import load_catalog
from world_saved_coverage import assess_period, cadence, coverage, inspect_metric

CUTOFF = dt.date(2026, 12, 9)


def metric(mid="TRD.01", supported=True):
    return {"id": mid, "category": "TRD", "period_type": "year", "supported": supported}


def row(mid="TRD.01", day="2025-12-31", kind="DERIVED"):
    return {
        "metric_id": mid,
        "local_date": day,
        "source_id": "wb_trade519",
        "data_type": kind,
        "payload": {"value": 123},
    }


class TestSavedCoverage(unittest.TestCase):
    def test_saved_series_boundaries(self):
        def state(source, kind, age, unit="件", actual=None):
            entry = {"routes": [{"source_id": source, "data_kind": kind}], "unit": unit}
            record = dict(
                row(day=str(CUTOFF - dt.timedelta(days=age)), kind=actual or kind), source_id=source
            )
            return saved.saved_freshness({"latest_record": record}, entry, CUTOFF)["state"]

        self.assertEqual(
            [state("era5_climate510", "DERIVED", n) for n in (4, 5, 6, 7)],
            ["early_review", "current", "publication_window", "overdue"],
        )
        self.assertEqual(state("usgs_regions521", "OBS", 30, "M"), "event_dependent")
        self.assertEqual(state("usgs_regions521", "OBS", 3), "overdue")
        self.assertEqual(state("usgs_regions521", "OBS", 1), "current")
        self.assertEqual(state("wb_trade519", "DERIVED", 365), "policy_unknown")
        self.assertEqual(state("om_surface520", "FCST", 0), "fcst_covers_date")
        self.assertEqual(state("om_surface520", "FCST", 0, actual="OBS"), "unlisted_kind")

    def test_extra_routes_match_source_metric_and_kind(self):
        def assess(mid, source, kind, age=0):
            record = dict(row(mid, str(CUTOFF - dt.timedelta(days=age)), kind), source_id=source)
            return saved.saved_freshness(
                {"metric_id": mid, "latest_record": record}, {"routes": []}, CUTOFF
            )

        for mid, source, kind in [
            ("WX.05", "jma_osaka_daily", "DERIVED"),
            ("WX.01", "jma_osaka_temp_live", "OBS"),
            ("UP.02", "jma_upper_air", "OBS"),
            ("AIR.03", "osaka_air_all_obs", "OBS"),
            ("AIR.15", "nra_air_dose_obs", "OBS"),
            ("SEA.26", "pacioos_ww3_kii", "FCST"),
            ("AST.29", "om_forecast", "FCST"),
        ]:
            self.assertEqual(assess(mid, source, kind)["route_evidence"], "adapter")
            self.assertEqual(assess(mid, source, "CALC")["state"], "unlisted_kind")
            self.assertEqual(assess("FIN.11", source, kind)["state"], "unlisted_source")
        self.assertEqual(assess("AIR.15", "nra_air_dose_obs", "OBS", 8)["state"], "age_review")
        self.assertEqual(
            assess("AIR.15", "nra_air_dose_obs", "OBS", 7)["state"], "within_age_limit"
        )

    def test_air07_regional_forecast_route_is_not_observation(self):
        forecast = dict(row("AIR.07", str(CUTOFF), "FCST"), source_id="om_air07_region")
        item = {"metric_id": "AIR.07", "latest_record": forecast}
        entry = {"routes": [{"source_id": "om_air", "data_kind": "FCST"}]}
        result = saved.saved_freshness(item, entry, CUTOFF)
        self.assertEqual(result["route_evidence"], "adapter")
        self.assertEqual(result["state"], "fcst_covers_date")
        self.assertEqual(
            saved.saved_freshness(
                {**item, "latest_record": {**forecast, "data_type": "OBS"}}, entry, CUTOFF
            )["state"],
            "unlisted_kind",
        )

    def test_egov_update_list_is_event_dependent_not_daily_publication(self):
        entry = {
            "routes": [{"source_id": "egov_law_updates", "data_kind": "OBS"}],
            "resolution": "掲載日別",
        }
        record = dict(row("SOC.15", "2026-12-01", "OBS"), source_id="egov_law_updates")
        item = {"metric_id": "SOC.15", "latest_record": record}
        self.assertEqual(saved.saved_freshness(item, entry, CUTOFF)["state"], "event_dependent")
        self.assertEqual(
            saved.saved_freshness({**item, "metric_id": "SOC.16"}, entry, CUTOFF)["state"],
            "policy_unknown",
        )
        self.assertEqual(
            saved.saved_freshness(
                {**item, "latest_record": {**record, "data_type": "DERIVED"}}, entry, CUTOFF
            )["state"],
            "unlisted_kind",
        )
        self.assertEqual(cadence({**metric("SOC.15"), "period_type": None}, entry), "event_based")

    def test_kansai_date_presence_is_not_interval_freshness(self):
        entry = {"routes": [{"source_id": "kansai_mix", "data_kind": "DERIVED"}]}

        def state(mid, age):
            record = dict(row(mid, str(CUTOFF - dt.timedelta(days=age))), source_id="kansai_mix")
            return saved.saved_freshness(
                {"metric_id": mid, "latest_record": record}, entry, CUTOFF
            )["state"]

        self.assertEqual(
            [state("PWR.02", age) for age in (0, 1, 2)],
            ["intraday_date_present", "previous_day_pending", "age_review"],
        )
        self.assertEqual(
            [state("PWR.03", age) for age in (0, 1, 2, 3)],
            [
                "incomplete_day_review",
                "completed_day_date_present",
                "publication_window",
                "age_review",
            ],
        )
        self.assertEqual(state("FIN.11", 0), "policy_unknown")

    def test_noaa_april_growth_release_window(self):
        for source, metric_id in (("gml_co2_growth515", "GHG.05"), ("gml_ch4_growth515", "GHG.06")):
            record = dict(row(metric_id, "2024-12-31"), source_id=source)
            entry = {"routes": [{"source_id": source, "data_kind": "DERIVED"}]}
            item = {"metric_id": metric_id, "latest_record": record}
            self.assertEqual(
                saved.saved_freshness(item, entry, dt.date(2026, 4, 30))["state"],
                "annual_publication_window",
            )
            self.assertEqual(
                saved.saved_freshness(item, entry, dt.date(2026, 5, 1))["state"],
                "annual_age_review",
            )
            item["latest_record"]["local_date"] = "2025-12-31"
            self.assertEqual(
                saved.saved_freshness(item, entry, dt.date(2026, 5, 1))["state"],
                "annual_reference_covered",
            )
            self.assertEqual(
                saved.saved_freshness({**item, "metric_id": "GHG.07"}, entry, dt.date(2026, 5, 1))[
                    "state"
                ],
                "policy_unknown",
            )

    def test_market_date_weekend_target_holidays_and_release_window(self):
        def assess(source, kind, day, cutoff):
            record = dict(row("FIN.71", day, kind), source_id=source)
            return saved.saved_freshness(
                {"metric_id": "FIN.71", "latest_record": record},
                {"routes": [{"source_id": source, "data_kind": kind}]},
                dt.date.fromisoformat(cutoff),
            )

        self.assertEqual(
            assess("ecb_cross521", "DERIVED", "2026-12-18", "2026-12-21")["state"],
            "market_reference_covered",
        )
        self.assertEqual(
            assess("ecb_cross521", "DERIVED", "2026-12-18", "2026-12-22")["state"],
            "market_publication_window",
        )
        self.assertEqual(
            assess("ecb_fx", "OBS", "2026-04-02", "2026-04-07")["state"],
            "market_reference_covered",
        )
        self.assertEqual(
            assess("ecb_fx", "OBS", "2026-12-23", "2026-12-29")["state"],
            "market_age_review",
        )
        self.assertEqual(
            assess("treasury_spread521", "DERIVED", "2026-12-18", "2026-12-22")["state"],
            "market_reference_covered",
        )
        self.assertEqual(
            assess("treasury_nom520", "OBS", "2026-12-23", "2026-12-29")["state"],
            "market_calendar_review",
        )
        self.assertEqual(
            assess("ecb_fx", "DERIVED", "2026-12-18", "2026-12-21")["state"],
            "policy_unknown",
        )

    def test_missing_license_holds_are_not_collection_failures(self):
        catalog = load_catalog()
        report = coverage(catalog, CUTOFF, lambda *_: [])
        indexed = {item["metric_id"]: item for item in report["metrics"]}
        for mid, expected in (
            ("PWR.21", "license_hold"),
            ("FIN.38", "collection_or_publication_unverified"),
            ("WX.57", "collection_or_publication_unverified"),
            ("FIN.01", "catalog_unrouted"),
        ):
            self.assertEqual(indexed[mid]["saved_freshness"]["availability_reason"], expected)
        self.assertEqual(sum(report["missing_reason_counts"].values()), 700)

    def test_jepx_probe_is_not_storage_or_a_provider_outage(self):
        entry = {"routes": [{"source_id": "jepx_spot_daily"}]}
        item = {"metric_id": "PWR.19", "status": "no_record_as_of", "supported": True}
        unknown = "collection_or_publication_unverified"
        with patch.dict(saved.os.environ, {}, clear=True):
            self.assertEqual(saved.missing_assessment(item, entry), unknown)
            for flag in ("", "false", "TRUE", "true"):
                saved.os.environ["WORLD_JEPX_ENABLED"] = flag
                expected = unknown if flag == "true" else "jepx_probe_only"
                for mid in ("PWR.19", "PWR.20"):
                    self.assertEqual(
                        saved.missing_assessment(dict(item, metric_id=mid), entry), expected
                    )
                self.assertEqual(
                    saved.missing_assessment(dict(item, status="query_error"), entry),
                    "query_unverified",
                )
                self.assertEqual(
                    saved.missing_assessment(dict(item, metric_id="PWR.18"), entry), unknown
                )
                self.assertEqual(saved.missing_assessment(item, {"routes": []}), unknown)

    def test_old_annual_record_is_present_not_stale(self):
        result = inspect_metric(metric(), CUTOFF, lambda *_: [row()])
        self.assertEqual(result["status"], "record_present")
        self.assertEqual(result["publication_deadline_status"], "not_verified")
        self.assertEqual(result["latest_record"]["local_date"], "2025-12-31")
        self.assertNotIn("payload", result["latest_record"])

    def test_empty_is_not_query_failure(self):
        self.assertEqual(
            inspect_metric(metric(), CUTOFF, lambda *_: [])["status"], "no_record_as_of"
        )

        def fail(*_):
            raise TimeoutError("private URL")

        result = inspect_metric(metric(), CUTOFF, fail)
        self.assertEqual(result["status"], "query_error")
        self.assertEqual(result["reason"], "TimeoutError")
        self.assertNotIn("private URL", str(result))

    def test_invalid_response_is_unknown(self):
        for rows in ([row(day="2027-01-01")], [row(mid="TRD.02")], [row(kind="INVALID")], {}):
            self.assertEqual(
                inspect_metric(metric(), CUTOFF, lambda *_: rows)["status"], "query_error"
            )

    def test_forecast_is_not_relabelled_as_observation(self):
        result = inspect_metric(metric(), CUTOFF, lambda *_: [row(kind="FCST")])
        self.assertEqual(result["latest_record"]["data_type"], "FCST")

    def test_annual_and_monthly_reference_boundaries(self):
        for period, day, expected in (
            ("year", "2025-12-31", "2025-12-31"),
            ("month", "2026-11-30", "2026-11-30"),
        ):
            item = {**metric(), "period_type": period}
            result = assess_period(item, {}, row(day=day), CUTOFF)
            self.assertEqual(result["reference_period_end"], expected)
            self.assertEqual(result["period_relation"], "at_or_after_reference")
            self.assertEqual(result["publication_deadline_status"], "not_verified")

    def test_older_year_is_not_declared_overdue(self):
        result = assess_period(metric(), {}, row(day="2023-12-31"), CUTOFF)
        self.assertEqual(result["period_relation"], "earlier_than_reference")
        self.assertEqual(result["publication_deadline_status"], "not_verified")

    def test_event_sampling_and_unknown_do_not_assume_daily_deadline(self):
        for mid, resolution, expected in (
            ("BIO.01", "観測日・日次掲載範囲・JST正午計算", "event_based"),
            ("RIV.03", "月次採水", "monthly_sampling"),
            ("FIN.01", "未確定", "unknown"),
            ("WX.01", "日次", "daily_basis"),
        ):
            item = {**metric(mid), "period_type": None}
            entry = {"resolution": resolution}
            self.assertEqual(cadence(item, entry), expected)
            result = assess_period(item, entry, None, CUTOFF)
            self.assertIsNone(result["reference_period_end"])
            self.assertEqual(result["publication_deadline_status"], "not_verified")

    def test_leap_year_and_january_boundary(self):
        item = {**metric(), "period_type": "month"}
        for cutoff, expected in (
            (dt.date(2024, 3, 1), "2024-02-29"),
            (dt.date(2026, 1, 1), "2025-12-31"),
        ):
            result = assess_period(item, {}, None, cutoff)
            self.assertEqual(result["reference_period_end"], expected)
            self.assertEqual(result["period_relation"], "no_record_checked")

    def test_budget_exhaustion_never_reports_unqueried_metrics_as_missing(self):
        catalog = load_catalog()
        with patch.object(saved, "AUDIT_BUDGET_SECONDS", 0):
            fetch = MagicMock()
            report = coverage(catalog, CUTOFF, fetch, clock=lambda: 0)
        fetch.assert_not_called()
        self.assertEqual(report["status_counts"], {"query_error": 700})
        self.assertEqual(report["budget_exhausted_count"], 700)
        self.assertEqual(sum(report["freshness_counts"].values()), 700)
        self.assertEqual(sum(report["cadence_counts"].values()), 700)

    def test_http_metadata_only_and_no_redirect(self):
        body = json.dumps([row()]).encode()
        response = MagicMock(status=200)
        response.read.return_value = body
        with patch.dict(
            "os.environ",
            {
                "WORLD_SUPABASE_URL": "https://example.supabase.co",
                "WORLD_SUPABASE_SECRET": "sb_secret_fixture",
            },
        ):
            with patch.object(saved.OPENER, "open") as opener:
                opener.return_value.__enter__.return_value = response
                self.assertEqual(saved.fetch_latest("TRD.01", CUTOFF), [row()])
        request = opener.call_args.args[0]
        self.assertEqual(request.get_method(), "GET")
        query = urllib.parse.parse_qs(urllib.parse.urlsplit(request.full_url).query)
        self.assertEqual(query["select"], ["metric_id,local_date,source_id,data_type"])
        self.assertEqual(query["limit"], ["1"])
        self.assertEqual(query["local_date"], ["lte.2026-12-09"])
        self.assertIsNone(request.get_header("Authorization"))
        self.assertEqual(opener.call_args.kwargs["timeout"], 12)
        response.read.assert_called_once_with(saved.MAX_RESPONSE_BYTES + 1)
        self.assertIsNone(
            saved.NoRedirect().redirect_request(request, None, 302, "", {}, "https://other.invalid")
        )

    def test_http_rejects_oversized_metadata_and_non_200(self):
        with patch.dict(
            "os.environ",
            {
                "WORLD_SUPABASE_URL": "https://example.supabase.co",
                "WORLD_SUPABASE_SECRET": "fixture",
            },
        ):
            for status, body in ((200, b"x" * (saved.MAX_RESPONSE_BYTES + 1)), (206, b"[]")):
                response = MagicMock(status=status)
                response.read.return_value = body
                with patch.object(saved.OPENER, "open") as opener:
                    opener.return_value.__enter__.return_value = response
                    with self.assertRaises(ValueError):
                        saved.fetch_latest("TRD.01", CUTOFF)

    def test_runtime_air_metrics_are_audited_without_changing_master_totals(self):
        catalog = load_catalog()
        canonical_ids = {item["id"] for item in catalog["metrics"]}
        template = (
            Path(__file__).resolve().parents[1] / "frontend/world/world.template.js"
        ).read_text(encoding="utf-8")
        # Match the runtime-only append block, not all metric references in the template.
        overlay = template.split("for (const m of WORLD500_CATALOG)", 1)[0]
        display_extra = set(re.findall(r"id: '([A-Z]+\.\d+)'", overlay)) - canonical_ids
        self.assertEqual(display_extra, {"AIR.30", "AIR.31", "AIR.32"})
        called = []

        def fetch(metric_id, cutoff):
            called.append(metric_id)
            if metric_id == "AIR.31":
                return [
                    dict(
                        row(metric_id, cutoff.isoformat(), "OBS"),
                        source_id="osaka_air_all_obs",
                    )
                ]
            return []

        report = coverage(catalog, CUTOFF, fetch)
        supplemental = report["runtime_supplement"]
        self.assertEqual(set(called), canonical_ids | display_extra)
        self.assertEqual(len(called), 703)
        self.assertEqual(report["metric_count"], 700)
        self.assertEqual(report["display_metric_count"], 703)
        self.assertEqual(
            report["display_status_counts"],
            {
                "no_record_as_of": 702,
                "record_present": 1,
            },
        )
        self.assertEqual(supplemental["metric_count"], 3)
        self.assertEqual({item["metric_id"] for item in supplemental["metrics"]}, display_extra)
        items = {item["metric_id"]: item for item in supplemental["metrics"]}
        self.assertEqual(items["AIR.31"]["unit"], "ppmC")
        self.assertEqual(items["AIR.32"]["unit"], "台")
        self.assertEqual(items["AIR.31"]["latest_record"]["data_type"], "OBS")
        self.assertEqual(items["AIR.31"]["saved_freshness"]["state"], "within_age_limit")
        self.assertEqual(items["AIR.30"]["status"], "no_record_as_of")
        self.assertEqual(
            set(report["runtime_supplement"]["adapter_supported_master_ids"]),
            {"AIR.03", "AIR.05", "AIR.06", "AIR.10", "AIR.11", "AIR.15"},
        )
        self.assertEqual(report["missing_reason_counts"]["catalog_unrouted"], 38)

    def test_runtime_air_metrics_share_budget_and_report_query_failure(self):
        with patch.object(saved, "AUDIT_BUDGET_SECONDS", 0):
            fetch = MagicMock()
            report = coverage(load_catalog(), CUTOFF, fetch, clock=lambda: 0)
        fetch.assert_not_called()
        self.assertEqual(report["display_status_counts"], {"query_error": 703})
        self.assertEqual(report["runtime_supplement"]["budget_exhausted_count"], 3)
        self.assertEqual(report["runtime_supplement"]["status_counts"], {"query_error": 3})

    def test_canonical_catalog_all_metrics_are_inspected(self):
        catalog = load_catalog()
        report = coverage(catalog, CUTOFF, lambda *_: [])
        self.assertEqual(report["metric_count"], len(catalog["metrics"]))
        self.assertEqual(report["status_counts"], {"no_record_as_of": len(catalog["metrics"])})
        self.assertEqual(sum(group["total"] for group in report["categories"].values()), 700)
        self.assertEqual(len({item["metric_id"] for item in report["metrics"]}), 700)
        self.assertEqual(len(report["categories"]), len(catalog["groups"]))
        self.assertEqual(sum(report["freshness_counts"].values()), 700)
        self.assertEqual(sum(report["cadence_counts"].values()), 700)
        self.assertEqual(report["cadence_counts"]["annual"], 176)
        self.assertEqual(report["cadence_counts"]["monthly"], 12)


if __name__ == "__main__":
    unittest.main()


class ReviewPolicyTest(unittest.TestCase):
    def test_review_boundary(self):
        for source, limit in saved.SOURCE_LIMIT.items():
            entry = {"routes": [{"source_id": source, "data_kind": "OBS"}]}
            for age, expected in [(limit, "within_age_limit"), (limit + 1, "age_review")]:
                item = {
                    "latest_record": {
                        "source_id": source,
                        "data_type": "OBS",
                        "local_date": str(CUTOFF - dt.timedelta(days=age)),
                    }
                }
                self.assertEqual(saved.saved_freshness(item, entry, CUTOFF)["state"], expected)

    def test_year_end_only(self):
        for metric, source in saved.WDI_SAVE_ROUTES:
            entry = {"routes": [{"source_id": source, "data_kind": "DERIVED"}]}
            for day, expected in [
                ("2024-12-31", "annual_reference_covered"),
                ("2023-12-31", "annual_age_review"),
                ("2025-01-01", "annual_age_review"),
            ]:
                item = {
                    "metric_id": metric,
                    "latest_record": {
                        "source_id": source,
                        "data_type": "DERIVED",
                        "local_date": day,
                    },
                }
                self.assertEqual(saved.saved_freshness(item, entry, CUTOFF)["state"], expected)
