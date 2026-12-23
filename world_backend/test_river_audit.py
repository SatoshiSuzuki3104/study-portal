"""Stored record audit tests: provenance, freshness, missing midnight pair."""

import datetime as dt
import unittest

from nexus_core import JST
from river_audit import (
    ROUTES,
    annual_status,
    audit_record,
    latest_withdrawal,
    pair_evidence_status,
)
from river_collect import prepare_gauge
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

    def test_world_bank_latest_non_null_and_value_match(self):
        def item(year, value):
            return {
                "countryiso3code": "JPN",
                "indicator": {"id": "ER.H2O.FWTL.K3"},
                "date": str(year),
                "value": value,
            }

        today = dt.date(2026, 12, 8)
        published = latest_withdrawal(
            [{"pages": 1}, [item(2025, None), item(2022, 79.7), item(2021, 78.4)]],
            today,
        )
        self.assertEqual(published, (2022, 79.7))
        payload = {"local_date": "2022-12-31", "value_numeric": 79.7}
        self.assertEqual(annual_status(payload, published), "LATEST_PUBLISHED")
        self.assertEqual(annual_status(dict(payload, value_numeric=80), published), "INVALID")
        self.assertEqual(annual_status(payload, (2023, 80)), "STALE")
        with self.assertRaises(ValueError):
            latest_withdrawal([{"pages": 2}, [item(2022, 79.7)]], today)

    def test_midnight_pair_requires_separate_observations(self):
        day = dt.date(2026, 12, 8)
        now = dt.datetime(2026, 12, 8, 12, tzinfo=JST)
        current = gauge(day, -3.61)
        previous = gauge(day - dt.timedelta(days=1), -3.63)
        delta = next(
            r for r in prepare_gauge([current], [previous], now) if r["metric_id"] == "RIV.02"
        )
        rows = [dict(r, payload=r) for r in (current, previous)]
        self.assertEqual(pair_evidence_status(delta, rows, now), "PASS")
        self.assertEqual(pair_evidence_status(delta, rows[:1], now), "EVIDENCE_MISSING")
        changed = dict(delta, extra=dict(delta["extra"], previous_m=-3.62))
        self.assertEqual(pair_evidence_status(changed, rows, now), "INVALID")
        changed = dict(delta, raw_hash="b" * 64)
        self.assertEqual(pair_evidence_status(changed, rows, now), "INVALID")
        changed["extra"] = dict(delta["extra"])
        del changed["extra"]["current_raw_hash"]  # Legacy pairs lack the redundant digest.
        self.assertEqual(pair_evidence_status(changed, rows, now), "EVIDENCE_CHANGED")
        conflicting = gauge(day, -3.60)
        self.assertEqual(
            pair_evidence_status(delta, [*rows, dict(conflicting, payload=conflicting)], now),
            "INVALID",
        )
        blank_datum = dict(delta, extra=dict(delta["extra"], datum=""))
        self.assertEqual(pair_evidence_status(blank_datum, rows, now), "INVALID")
        naive_stamp = dict(delta, extra=dict(delta["extra"], observed_at="2026-12-08T00:00:00"))
        self.assertEqual(pair_evidence_status(naive_stamp, rows, now), "INVALID")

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
