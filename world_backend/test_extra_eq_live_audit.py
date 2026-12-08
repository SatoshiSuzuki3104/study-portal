"""Validate genuine run logging for official JMA source collection."""

import datetime as dt
import unittest
from unittest.mock import patch

import eq_live_audit as audit

NOW = dt.datetime(2026, 12, 8, tzinfo=dt.timezone.utc)
SOURCE = "jma_longperiod509"
ROWS = [
    {
        "record_id": "example",
        "metric_id": "EQ.10",
        "local_date": "2026-12-07",
        "value_numeric": 2,
        "value_text": None,
        "canonical_unit": "階級",
    }
]


class TestEqLiveAudit(unittest.TestCase):
    def test_success_logged_only_after_readback(self):
        with (
            patch.object(audit.e, "install"),
            patch.object(audit.e, "run", return_value=ROWS),
            patch.object(audit.c, "db_request") as db,
            patch.object(audit, "readback") as readback,
        ):

            def check_readback(rows):
                self.assertEqual(rows, ROWS)
                self.assertEqual(db.call_count, 1)

            readback.side_effect = check_readback
            audit.collect(SOURCE, NOW, True)
            self.assertEqual(db.call_count, 2)
            path, payload = db.call_args.args
            self.assertEqual(path, "rpc/world500_log")
            self.assertEqual(payload["p_run"]["status"], "success")
            self.assertEqual(payload["p_run"]["accepted"], 1)
            self.assertEqual(payload["p_run"]["source_id"], SOURCE)

    def test_failed_readback_is_logged_as_failure(self):
        with (
            patch.object(audit.e, "install"),
            patch.object(audit.e, "run", return_value=ROWS),
            patch.object(audit.c, "db_request") as db,
            patch.object(audit, "readback", side_effect=ValueError("mismatch")),
        ):
            with self.assertRaises(ValueError):
                audit.collect(SOURCE, NOW, True)
            self.assertEqual(db.call_args.args[1]["p_run"]["status"], "failed")
            self.assertEqual(db.call_args.args[1]["p_run"]["accepted"], 1)

    def test_failed_source_logged_without_ingest(self):
        with (
            patch.object(audit.e, "install"),
            patch.object(audit.e, "run", side_effect=ValueError("unavailable")),
            patch.object(audit.c, "db_request") as db,
        ):
            with self.assertRaises(ValueError):
                audit.collect(SOURCE, NOW, True)
            db.assert_called_once()
            self.assertEqual(db.call_args.args[0], "rpc/world500_log")
            self.assertEqual(db.call_args.args[1]["p_run"]["status"], "failed")
            self.assertEqual(db.call_args.args[1]["p_run"]["accepted"], 0)

    def test_probe_never_writes_run_log(self):
        with (
            patch.object(audit.e, "install"),
            patch.object(audit.e, "run", return_value=ROWS),
            patch.object(audit.c, "db_request") as db,
            patch.object(audit, "readback") as readback,
        ):
            audit.collect(SOURCE, NOW, False)
            db.assert_not_called()
            readback.assert_not_called()


if __name__ == "__main__":
    unittest.main()
