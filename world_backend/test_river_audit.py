"""Stored record audit tests: provenance, freshness, missing midnight pair."""

import datetime as dt
import unittest

from nexus_core import JST
from river_audit import ROUTES, audit_record
from test_river_collect import gauge


class RiverAuditTests(unittest.TestCase):
    def test_all_ids(self):
        self.assertEqual(set(ROUTES), {f"RIV.{i:02}" for i in range(1, 25)})

    def test_freshness_separate_from_integrity(self):
        day = dt.date(2026, 12, 8)
        payload = gauge(day, -3.61)
        row = dict(payload, payload=payload)
        now = dt.datetime(2026, 12, 8, 12, tzinfo=JST)
        self.assertFalse(audit_record(row, "RIV.01", now)[-1])
        self.assertTrue(audit_record(row, "RIV.01", now + dt.timedelta(days=3))[-1])

    def test_wrong_source_rejected(self):
        payload = gauge(dt.date(2026, 12, 8), -3.61)
        payload["source_url"] = "https://example.org/water"
        row = dict(payload, payload=payload)
        with self.assertRaises(ValueError):
            audit_record(row, "RIV.01", dt.datetime(2026, 12, 8, 12, tzinfo=JST))

    def test_wrong_wrapper_rejected(self):
        payload = gauge(dt.date(2026, 12, 8), -3.61)
        row = dict(payload, payload=payload, metric_id="RIV.03")
        with self.assertRaises(ValueError):
            audit_record(row, "RIV.01", dt.datetime(2026, 12, 8, 12, tzinfo=JST))


if __name__ == "__main__":
    unittest.main()
