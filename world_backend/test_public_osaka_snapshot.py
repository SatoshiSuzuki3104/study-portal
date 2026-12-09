"""Synthetic daily-table fixture tests for the independent public snapshot."""

import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import jma_osaka_daily as daily
import public_osaka_snapshot as export
import test_jma_osaka_daily as fixtures


class PublicSnapshotTests(unittest.TestCase):
    def setUp(self):
        fixture = fixtures.DailyTests()
        fixture.setUp()
        self.day = fixture.day
        self.now = fixture.now
        self.pages = {
            daily.source_url(self.day, "main"): fixtures.fixture("main", fixture.main),
            daily.source_url(self.day, "detail"): fixtures.fixture("detail", fixture.detail),
        }

    def get(self, url):
        return self.pages[url]

    def test_exact_records_and_no_database(self):
        with patch.object(daily.c, "db_request", side_effect=AssertionError("database call")):
            with patch.object(daily, "get_saved_rows", side_effect=AssertionError("DB read")):
                data = export.snapshot(self.day, self.now, self.get)
        expected = []
        for layout in export.LAYOUTS:
            url = daily.source_url(self.day, layout)
            expected.extend(daily.parse(self.pages[url], self.day, self.now, layout))
        self.assertEqual(data["records"], sorted(expected, key=lambda row: row["metric_id"]))
        self.assertEqual(len(data["records"]), 18)
        self.assertEqual(sum(row["data_type"] == "DERIVED" for row in data["records"]), 3)

    def test_missing_is_not_zero(self):
        url = daily.source_url(self.day, "main")
        self.pages[url] = self.pages[url].replace(b">16.7<", b">16.7)<")
        with self.assertRaisesRegex(ValueError, "WX.03"):
            export.snapshot(self.day, self.now, self.get)

    def test_incomplete_day_rejected_before_fetch(self):
        with self.assertRaisesRegex(ValueError, "completed local day"):
            export.snapshot(self.now.astimezone(daily.c.JST).date(), self.now, self.get)

    def test_atomic_roundtrip_and_oversize_preserves_file(self):
        data = export.snapshot(self.day, self.now, self.get)
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "day.json"
            result = export.write_snapshot(path, data)
            original = path.read_bytes()
            self.assertEqual(json.loads(original), data)
            self.assertEqual(result["records"], 18)
            self.assertEqual(result["bytes"], len(original))
            with self.assertRaisesRegex(ValueError, "100 KB"):
                export.write_snapshot(path, dict(data, extra="x" * 100_000))
            self.assertEqual(path.read_bytes(), original)


if __name__ == "__main__":
    unittest.main()
