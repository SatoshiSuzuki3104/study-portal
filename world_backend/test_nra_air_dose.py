import datetime as dt
import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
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
    NoRecentReportsError,
    collect_report,
    discover,
    main,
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

    def test_window_uses_observation_date_and_rejects_unpublished_reports(self):
        today = dt.date(2026, 12, 22)
        old = JA_PREFIX + "192_20261130_20261202.pdf"
        edge = PREFIX + "192_20261202_20261204.pdf"
        future = PREFIX + "192_20261221_20261223.pdf"
        html = f'<a href="{old}">old</a><a href="{future}">future</a>'
        with self.assertRaises(NoRecentReportsError) as ctx:
            discover(today, 21, lambda _: html)
        self.assertEqual(ctx.exception.latest, dt.date(2026, 11, 30))
        self.assertEqual(ctx.exception.earliest, dt.date(2026, 12, 2))
        self.assertEqual(discover(today, 21, lambda _: html + f'<a href="{edge}">edge</a>'), [edge])
        for page in ("", f'<a href="{future}">future</a>'):
            with self.assertRaises(ValueError) as err:
                discover(today, 21, lambda _: page)
            self.assertNotIsInstance(err.exception, NoRecentReportsError)

    def test_stale_archive_fails_without_ingestion_or_false_verified_date(self):
        exc = NoRecentReportsError(dt.date(2026, 11, 30), dt.date(2026, 12, 2))
        with (
            TemporaryDirectory() as folder,
            patch("sys.argv", ["nra", "--mode", "collect", "--auto", "--evidence", folder]),
            patch.dict("os.environ", {"WORLD_NRA_AIR_DOSE_ENABLED": "true"}),
            patch("nra_air_dose.rendered_discovery", side_effect=exc),
            patch("nra_air_dose.ingest_verified") as ingest,
            patch("nra_air_dose.log_run") as log,
            patch("builtins.print"),
        ):
            with self.assertRaisesRegex(SystemExit, "discovery: NO_RECENT_REPORT"):
                main()
            ingest.assert_not_called()
            self.assertEqual(log.call_args.args[1:], (0, "discovery: NO_RECENT_REPORT"))
            result = json.loads((Path(folder) / "quality_summary.json").read_text())
            self.assertEqual(result["status"], "failed")
            self.assertEqual(result["latest_listed_observation_date"], "2026-11-30")
            self.assertEqual(result["window_start"], "2026-12-02")
            self.assertIsNone(result["latest_observation_date"])
            self.assertEqual(result["verified_in_database"], 0)

    def test_no_reports_is_failure(self):
        with self.assertRaises(ValueError):
            discover(dt.date(2026, 12, 8), 21, lambda url: "<html>empty</html>")

    def saved_rows(self, rows):
        keys = ("record_id", "metric_id", "source_id", "location_id", "local_date", "data_type")
        return [{**{k: row[k] for k in keys}, "payload": deepcopy(row)} for row in rows]

    def test_numeric_remark_stops_report_before_records_are_written(self):
        from nra_independent_evidence_audit import verify_row

        first, second = self.fixture()
        # The text layout alone cannot distinguish a number in the remarks column.
        first = first.replace(" 1 0.05", " 1             7", 1)

        def check_columns(raw, rows):
            reading = ["25", "滋賀県 [Shiga(Otsu)]", "0.01~0.09", "1", "", "7"]
            verify_row(
                rows[0],
                reading,
                ["滋賀県 [Shiga]", "大津市 Test station", "1", "35", "135"],
                STATIONS[25],
                rows[0]["raw_hash"],
                dt.date(2026, 11, 26),
                dt.date(2026, 12, 2),
            )

        with (
            TemporaryDirectory() as folder,
            patch("nra_air_dose.download", return_value=b"synthetic"),
            patch("nra_air_dose.extract", return_value=(first, second)),
            patch("nra_independent_evidence_audit.audit_report", side_effect=check_columns),
        ):
            with self.assertRaisesRegex(ValueError, "unreviewed remark"):
                collect_report(REPORT, dt.datetime(2026, 12, 8, tzinfo=UTC), Path(folder))
            self.assertFalse((Path(folder) / "records.json").exists())

    def test_readback_verifies_values_and_provenance(self):
        rows = self.parse(*self.fixture())
        saved = self.saved_rows(rows)
        saved[0]["payload"]["fetched_at"] = "2026-12-07T00:00:00Z"
        self.assertEqual(verify_saved_rows(rows, saved), 6)
        retained = deepcopy(saved)
        retained[0]["payload"]["raw_hash"] = "b" * 64
        self.assertEqual(verify_saved_rows(rows, retained), 6)
        saved = self.saved_rows(rows)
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
