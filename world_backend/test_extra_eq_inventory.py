"""Regression fixtures for the EQ read-only inventory."""

import datetime as dt
import unittest

from eq_inventory import assess, catalog, expected_source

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


if __name__ == "__main__":
    unittest.main()
