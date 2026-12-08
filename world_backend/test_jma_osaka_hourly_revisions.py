"""Verify source revision categories and preservation of observation semantics."""

import copy
import datetime as dt
import unittest

import collect as c
import jma_osaka_hourly_revisions as revisions
from test_jma_osaka_hourly import PUBLISHED, fixture


class HourlyRevisionTests(unittest.TestCase):
    def setUp(self):
        self.day = dt.date(2025, 11, 2)
        self.now = dt.datetime(2025, 11, 3, 12, tzinfo=c.UTC)
        self.samples = [line.split() for line in PUBLISHED.splitlines()]
        self.raw = fixture(self.samples)
        self.before = revisions.capture(self.raw, self.day, self.now)

    def after(self, raw):
        return revisions.capture(raw, self.day, self.now + dt.timedelta(days=1))

    def test_unchanged_and_markup_only(self):
        same = revisions.compare(self.before, self.after(self.raw))
        self.assertEqual(same["status"], "UNCHANGED")
        result = revisions.compare(self.before, self.after(self.raw + b"<!--new markup-->"))
        self.assertEqual(result["status"], "RAW_CHANGED_TRACKED_FIELDS_UNCHANGED")
        self.assertEqual(result["changed_cells"], [])

    def test_numeric_correction_and_phenomenon_code(self):
        self.samples[0][1] = "0.0"
        self.samples[18][1] = "1.0"
        result = revisions.compare(self.before, self.after(fixture(self.samples)))
        self.assertEqual(result["status"], "TRACKED_FIELDS_CHANGED")
        kinds = [r["kind"] for r in result["changed_cells"]]
        self.assertEqual(kinds, ["PHENOMENON_CODE", "NUMERIC"])
        metrics = {r["metric_id"]: r["new"] for r in result["affected_hourly_derived_metrics"]}
        self.assertEqual(metrics, {"WX.51": 1.0, "WX.52": 1.0})

    def test_missing_and_tampered_snapshot_rejected(self):
        self.samples[0][1] = "×"
        with self.assertRaises(ValueError):
            self.after(fixture(self.samples))
        altered = copy.deepcopy(self.before)
        altered["fields"]["rain"]["values"][0] = 2.0
        with self.assertRaises(ValueError):
            revisions.compare(self.before, altered)
        altered["fields_sha256"] = revisions.digest(altered["fields"])
        with self.assertRaises(ValueError):
            revisions.compare(self.before, altered)

    def test_same_hash_different_data_rejected(self):
        self.samples[18][1] = "1.0"
        after = self.after(fixture(self.samples))
        after["raw_sha256"] = self.before["raw_sha256"]
        with self.assertRaises(ValueError):
            revisions.compare(self.before, after)


if __name__ == "__main__":
    unittest.main()
