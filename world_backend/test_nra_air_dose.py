import datetime as dt
import unittest
from copy import deepcopy
from unittest.mock import patch

from nexus_core import UTC
from nexus_readback import ingest_verified, verify_saved_rows
from nra_air_dose import (
    INDEX,
    JA_PREFIX,
    PREFIX,
    REPORT,
    STATIONS,
    discover,
    parse_report,
    report_dates,
)


class RadiationTest(unittest.TestCase):
    def fixture(self):
        first = "Dec 2, 2026 26-Nov 9-10 am μSv/h 47 prefectures\n"
        second = "47 prefectures\n"
        for i, (pref, city, jp, jp_city) in STATIONS.items():
            first += f"{i} {jp} [{pref}({city})] 0.01~0.09 (*1) 1 0.05\n"
            second += f"{jp} [{pref}] {jp_city} Test station 1 35.0 135.0\n"
        return first, second

    def parse(self, first, second):
        return parse_report(first, second, REPORT, dt.datetime(2026, 12, 8, tzinfo=UTC), "a" * 64)

    def test_records_are_windowed_observations(self):
        rows = self.parse(*self.fixture())
        self.assertEqual(len(rows), 6)
        self.assertEqual(len({r["record_id"] for r in rows}), 6)
        for row in rows:
            self.assertEqual(row["metric_id"], "AIR.15")
            self.assertEqual(row["data_type"], "OBS")
            self.assertEqual(row["local_date"], "2026-11-26")
            self.assertEqual(row["valid_from"], "2026-11-26T00:00:00Z")
            self.assertEqual(row["valid_to"], "2026-11-26T01:00:00Z")
            self.assertFalse(row["coverage"]["complete_time_window"])

    def test_wrong_date_unit_or_height_rejected(self):
        first, second = self.fixture()
        for bad in (first.replace("26-Nov", "25-Nov"), first.replace("μSv", "mSv")):
            with self.assertRaises(ValueError):
                self.parse(bad, second)
        with self.assertRaises(ValueError):
            self.parse(first, second.replace("1 35.0", "2 35.0"))

    def test_missing_reading_and_duplicate_rejected(self):
        first, second = self.fixture()
        for bad in (first.replace("1 0.05", "1 -"), first + first.splitlines()[1] + "\n"):
            with self.assertRaises(ValueError):
                self.parse(bad, second)

    def test_external_url_rejected(self):
        with self.assertRaises(ValueError):
            report_dates("https://example.com/192_20261126_20261202.pdf")

    def test_discovery_filters_dates_and_deduplicates(self):
        old = PREFIX + "192_20261126_20261202.pdf"
        newer = JA_PREFIX + "192_20261126_20261203.pdf"
        future = PREFIX + "192_20261208_20261209.pdf"
        detail = INDEX + "2026-12/123"
        pages = {
            INDEX + "2026-12": f'<a href="{detail}">entry</a><a href="{future}">future</a>',
            INDEX + "2026-11": f'<a href="{old}">old</a>',
            detail: f'<a href="{newer}">corrected</a><a href="https://example.com/fake.pdf">fake</a>',
        }
        self.assertEqual(discover(dt.date(2026, 12, 8), 21, pages.__getitem__), [newer])

    def test_no_reports_is_failure(self):
        with self.assertRaises(ValueError):
            discover(dt.date(2026, 12, 8), 21, lambda url: "<html>empty</html>")

    def saved_rows(self, rows):
        keys = ("record_id", "metric_id", "source_id", "location_id", "local_date", "data_type")
        return [{**{k: row[k] for k in keys}, "payload": deepcopy(row)} for row in rows]

    def test_readback_verifies_values_and_provenance(self):
        rows = self.parse(*self.fixture())
        saved = self.saved_rows(rows)
        saved[0]["payload"]["fetched_at"] = "2026-12-07T00:00:00Z"
        self.assertEqual(verify_saved_rows(rows, saved), 6)
        for field, wrong in (
            ("value_numeric", 999),
            ("raw_hash", "b" * 64),
            ("source_url", "https://example.com/fake"),
            ("valid_to", "2026-11-27T00:00:00Z"),
        ):
            with self.subTest(field=field):
                altered = deepcopy(saved)
                altered[0]["payload"][field] = wrong
                with self.assertRaises(ValueError):
                    verify_saved_rows(rows, altered)
        with self.assertRaises(ValueError):
            verify_saved_rows(rows, saved[:-1])
        with self.assertRaises(ValueError):
            verify_saved_rows(rows, [saved[0]] * 6)

    def test_unchanged_records_are_verified_not_counted_as_inserted(self):
        rows = self.parse(*self.fixture())
        with patch("nexus_readback.c.db_request", return_value=b"0"):
            with patch("nexus_readback.read_saved_rows", return_value=self.saved_rows(rows)):
                self.assertEqual(ingest_verified(rows), (0, 6))

    def test_ingest_count_is_not_proof_of_persistence(self):
        rows = self.parse(*self.fixture())
        with patch("nexus_readback.c.db_request", return_value=b"6"):
            with patch("nexus_readback.read_saved_rows", return_value=[]):
                with self.assertRaises(ValueError):
                    ingest_verified(rows)


if __name__ == "__main__":
    unittest.main()
