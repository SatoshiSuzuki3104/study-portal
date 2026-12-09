"""Synthetic coverage fixtures; no network or production credentials."""

import datetime as dt
import unittest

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

    def test_canonical_catalog_all_metrics_are_inspected(self):
        catalog = load_catalog()
        report = coverage(catalog, CUTOFF, lambda *_: [])
        self.assertEqual(report["metric_count"], len(catalog["metrics"]))
        self.assertEqual(report["status_counts"], {"no_record_as_of": len(catalog["metrics"])})
        self.assertEqual(sum(group["total"] for group in report["categories"].values()), 700)
        self.assertEqual(len({item["metric_id"] for item in report["metrics"]}), 700)
        self.assertEqual(len(report["categories"]), len(catalog["groups"]))
        self.assertEqual(sum(report["cadence_counts"].values()), 700)
        self.assertEqual(report["cadence_counts"]["annual"], 176)
        self.assertEqual(report["cadence_counts"]["monthly"], 12)


if __name__ == "__main__":
    unittest.main()
