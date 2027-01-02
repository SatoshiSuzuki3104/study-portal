"""Synthetic observation fixtures for the existing idempotent ingest contract."""

import datetime as dt
import unittest
from unittest.mock import patch

from nexus_core import JST
from nexus_readback import ingest_verified, verify_saved_rows
from nexus_records import build_record


def station_record(now, raw_hash, day=dt.date(2026, 12, 7)):
    return build_record(
        "osaka_air_all_obs",
        "AIR.07",
        day,
        "OBS",
        5.24,
        "μg/m³",
        now,
        raw_hash,
        "https://taiki.kankyo.pref.osaka.jp/report/dayreport_item/?itemSelect=0",
        {"id": "osaka-air-all:station-fixture", "kind": "station"},
        "速報",
        coverage={"valid_hours": 24, "expected": 24},
        extra={"hourly_raw_values": [2] * 24},
        docs_url="https://taiki.kankyo.pref.osaka.jp/status/",
        attribution="大阪府",
        adapter_version="fixture",
    )


def saved(payload):
    keys = ("record_id", "metric_id", "source_id", "location_id", "local_date", "data_type")
    return [{**{key: payload[key] for key in keys}, "payload": payload}]


class ReadbackTests(unittest.TestCase):
    def setUp(self):
        now = dt.datetime(2026, 12, 8, 12, tzinfo=JST)
        self.old = station_record(now, "a" * 64)
        self.new = station_record(now + dt.timedelta(hours=1), "b" * 64)

    def test_old_hash_for_unchanged_series(self):
        # setup.sql retains old fetch/hash metadata when a different station
        # changed the shared raw source document but this row did not change.
        self.assertEqual(verify_saved_rows([self.new], saved(self.old)), 1)

    def test_mixed_days_require_actual_scientific_revisions(self):
        # Synthetic two-day replay: yesterday is fetched again unchanged,
        # today's shared document changes, then a station value is revised.
        today = dt.date(2026, 12, 8)
        now = dt.datetime(2026, 12, 8, 12, tzinfo=JST)
        later = now + dt.timedelta(hours=1)
        prior = station_record(later, self.old["raw_hash"])
        first = station_record(now, "c" * 64, today)
        current = station_record(later, "d" * 64, today)
        original = saved(first) + saved(self.old)
        self.assertEqual(verify_saved_rows([prior, current], original), 2)
        revised = dict(current, value_numeric=6.25, raw_value=6.25)
        with self.assertRaisesRegex(ValueError, "payload mismatch"):
            verify_saved_rows([prior, revised], original)
        self.assertEqual(verify_saved_rows([prior, revised], saved(revised) + saved(self.old)), 2)
        # A persistent discrepancy on yesterday's row must still fail the batch.
        stale = dict(self.old, value_numeric=999)
        with self.assertRaisesRegex(ValueError, "payload mismatch"):
            verify_saved_rows([prior, revised], saved(revised) + saved(stale))

    def test_unchanged_ingest_requires_only_existing_readback(self):
        with (
            patch("nexus_readback.c.db_request", return_value=b"0") as ingest,
            patch("nexus_readback.read_saved_rows", return_value=saved(self.old)) as readback,
        ):
            self.assertEqual(ingest_verified([self.new]), (0, 1))
        ingest.assert_called_once_with("rpc/world500_ingest", {"p_rows": [self.new]})
        readback.assert_called_once_with([self.new])

    def test_exact_new_payload(self):
        self.assertEqual(verify_saved_rows([self.new], saved(self.new)), 1)

    def test_changed_scientific_payload_still_fails(self):
        for field, value in (
            ("value_numeric", 999),
            ("canonical_unit", "ppm"),
            ("data_type", "FCST"),
            ("extra", {"hourly_raw_values": [3] * 24}),
            ("coverage", {"valid_hours": 23, "expected": 24}),
            ("quality_flag", "different"),
            ("location", {"id": "different"}),
        ):
            with self.subTest(field=field):
                with self.assertRaises(ValueError):
                    verify_saved_rows([self.new], saved({**self.old, field: value}))

    def test_invalid_or_unproven_raw_evidence_still_fails(self):
        for field, value in (
            ("raw_hash", "invalid"),
            ("source_url", "https://example.invalid"),
            ("fetched_at", self.new["fetched_at"]),
            ("fetched_at", "2026-12-09T00:00:00Z"),
            ("fetched_at", "2026-12-08T12:00:00"),
            ("fetched_at", "not-a-timestamp"),
        ):
            with self.subTest(field=field, value=value):
                with self.assertRaises(ValueError):
                    verify_saved_rows([self.new], saved({**self.old, field: value}))

    def test_one_saved_row_cannot_confirm_two_expected_rows(self):
        unrelated = {**self.new, "record_id": "f" * 64}
        with self.assertRaisesRegex(ValueError, "readback identity mismatch"):
            verify_saved_rows([self.new, self.new], saved(self.new) + saved(unrelated))

    def test_missing_or_duplicate_rows_still_fail(self):
        for actual in ([], saved(self.old) * 2):
            with self.assertRaises(ValueError):
                verify_saved_rows([self.new], actual)


if __name__ == "__main__":
    unittest.main()
