"""Regression fixtures for the EQ read-only inventory."""

import datetime as dt
import unittest

from eq_inventory import assess, catalog, consistency, expected_source, freshness, run_health

TODAY = dt.date(2026, 12, 8)


def fixture(metric_id, value, text=None):
    metric = next(item for item in catalog() if item["id"] == metric_id)
    row = {
        "record_id": "test-record",
        "metric_id": metric_id,
        "source_id": expected_source(metric),
        "data_type": "OBS",
        "location_id": "world",
        "local_date": "2026-12-07",
    }
    row["payload"] = {
        **row,
        "canonical_unit": metric["unit"],
        "fetched_at": "2026-12-08T00:00:00Z",
        "source_url": "https://earthquake.usgs.gov/fdsnws/event/1/query",
        "raw_hash": "a" * 64,
        "value_numeric": value,
        "value_text": text,
        "coverage": {"complete_time_window": True, "events": 0},
    }
    return metric, row


class TestEqInventory(unittest.TestCase):
    def test_catalog_scope(self):
        self.assertEqual(len(catalog()), 49)
        self.assertEqual(expected_source(catalog()[0]), "usgs")
        for metric in catalog():
            self.assertEqual(metric["candidate_source"], expected_source(metric))

    def test_zero_is_not_missing(self):
        metric, row = fixture("EQ.01", 0)
        self.assertEqual(assess(metric, row, TODAY), "VALUE")
        self.assertEqual(assess(metric, None, TODAY), "NO_SAVED_RECORD")
        row["payload"]["coverage"]["complete_time_window"] = False
        self.assertEqual(assess(metric, row, TODAY), "PARTIAL_VALUE")

    def test_no_event_maximum(self):
        metric, row = fixture("EQ.05", None, "該当なし")
        row["payload"]["status"] = "NOT_APPLICABLE"
        self.assertEqual(assess(metric, row, TODAY), "NO_EVENT")
        row["payload"]["coverage"]["events"] = 1
        self.assertEqual(assess(metric, row, TODAY), "INVALID")

    def test_invalid_source_or_unit(self):
        metric, row = fixture("EQ.01", 1)
        row["payload"]["canonical_unit"] = "M"
        self.assertEqual(assess(metric, row, TODAY), "INVALID")
        row["payload"]["canonical_unit"] = "件"
        row["payload"]["source_url"] = "https://example.com/"
        self.assertEqual(assess(metric, row, TODAY), "INVALID")

    def test_tsunami_not_current_warning(self):
        metric, row = fixture("EQ.11", None, "過去の公表情報")
        row["data_type"] = row["payload"]["data_type"] = "DERIVED"
        row["payload"]["source_url"] = "https://www.jma.go.jp/jma/press/example.html"
        self.assertEqual(assess(metric, row, TODAY), "INVALID")
        row["payload"]["extra"] = {"not_current_warning_status": True}
        self.assertEqual(assess(metric, row, TODAY), "PUBLISHED_HISTORY")

    def test_freshness_distinguishes_event_and_daily(self):
        metric, row = fixture("EQ.01", 0)
        row["local_date"] = "2026-12-01"
        self.assertEqual(freshness(metric, row, TODAY), "STALE_DATE")
        metric, row = fixture("EQ.11", None, "history")
        row["local_date"] = "2026-07-28"
        self.assertEqual(freshness(metric, row, TODAY), "EVENT_OR_CONDITIONAL")

    def test_run_health(self):
        now = dt.datetime(2026, 12, 8, tzinfo=dt.timezone.utc)
        run = {"status": "success", "end_at": "2026-12-07T12:00:00Z", "accepted": 0}
        self.assertEqual(run_health(run, now), "RUN_OK")
        run["end_at"] = "2026-12-01T12:00:00Z"
        self.assertEqual(run_health(run, now), "STALE_RUN")
        run["end_at"] = "2026-12-07T12:00:00Z"
        run["status"] = "failed"
        self.assertEqual(run_health(run, now), "RUN_FAILED")

    def test_consistency_and_snapshot_guard(self):
        rows = {}
        for metric_id, value in [("EQ.16", 3), ("EQ.17", 2), ("EQ.18", 1)]:
            _, rows[metric_id] = fixture(metric_id, value)
        checked, _, failures = consistency(rows)
        self.assertIn("global_magnitude_counts", checked)
        self.assertNotIn("global_magnitude_counts", failures)
        rows["EQ.18"]["payload"]["value_numeric"] = 4
        _, _, failures = consistency(rows)
        self.assertIn("global_magnitude_counts", failures)
        rows["EQ.18"]["payload"]["raw_hash"] = "b" * 64
        _, skipped, failures = consistency(rows)
        self.assertIn("global_magnitude_counts:different_snapshot", skipped)
        self.assertNotIn("global_magnitude_counts", failures)

    def test_region_zero_and_missing_maximum(self):
        _, row = fixture("EQ.26", 0)
        checked, _, failures = consistency({"EQ.26": row})
        self.assertIn("EQ.26:no_event", checked)
        self.assertNotIn("EQ.26:positive_count_missing_maximum", failures)
        row["payload"]["value_numeric"] = 1
        _, _, failures = consistency({"EQ.26": row})
        self.assertIn("EQ.26:positive_count_missing_maximum", failures)


if __name__ == "__main__":
    unittest.main()
