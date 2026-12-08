"""Synthetic revision evidence checks; no external services or database writes."""

import datetime as dt
import unittest

from nexus_core import JST, iso
from river_revision_audit import compare_snapshots, snapshot
from test_river_collect import gauge


class RiverRevisionTests(unittest.TestCase):
    def setUp(self):
        self.day = dt.date(2026, 12, 8)
        self.now = dt.datetime(2026, 12, 8, 12, tzinfo=JST)

    def version(self, value, hour, raw_hash="a" * 64):
        payload = gauge(self.day, value)
        payload["fetched_at"] = iso(dt.datetime.combine(self.day, dt.time(hour), JST))
        payload["extra"]["hourly_samples"][0]["raw_hash"] = raw_hash
        return snapshot(dict(payload, payload=payload), self.now)

    def test_value_change_retains_both_values(self):
        before, after = self.version(-3.63, 1), self.version(-3.61, 2)
        result = compare_snapshots(before, after)["data"]
        change = result["changes"][0]
        self.assertEqual(change["kind"], "VALUE_CHANGED")
        self.assertEqual(change["before"]["value"], -3.63)
        self.assertEqual(change["after"]["value"], -3.61)
        self.assertEqual(result["before_sha256"], before["sha256"])

    def test_hash_only_is_not_value_change(self):
        before, after = self.version(-3.63, 1), self.version(-3.63, 2, "b" * 64)
        change = compare_snapshots(before, after)["data"]["changes"][0]
        self.assertEqual(change["kind"], "SOURCE_DIGEST_CHANGED")

    def test_identical_samples_and_order(self):
        before, after = self.version(-3.63, 1), self.version(-3.63, 2)
        self.assertEqual(compare_snapshots(before, after)["data"]["changes"], [])
        with self.assertRaises(ValueError):
            compare_snapshots(after, before)

    def test_modified_snapshot_rejected(self):
        before, after = self.version(-3.63, 1), self.version(-3.61, 2)
        next(iter(before["data"]["samples"].values()))["value"] = 0
        with self.assertRaises(ValueError):
            compare_snapshots(before, after)


if __name__ == "__main__":
    unittest.main()
