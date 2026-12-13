import datetime as dt
import unittest
from unittest.mock import patch

import astro_national_collect as pilot
import collect as c


class NationalPilotTest(unittest.TestCase):
    def test_two_day_extension_preserves_legacy_records(self):
        now = dt.datetime(2026, 12, 8, tzinfo=c.UTC)
        rows = pilot.build_extension(now, 2)
        self.assertEqual(len(pilot.ADDED_IDS), 43)
        self.assertEqual(pilot.EXPECTED_PER_DAY, 911)
        self.assertEqual(len(rows), 1822)
        self.assertEqual(len({row["record_id"] for row in rows}), len(rows))
        self.assertEqual({row["local_date"] for row in rows}, {"2026-12-08", "2026-12-09"})
        self.assertFalse(any(row["location_id"] in pilot.LEGACY_IDS for row in rows))
        self.assertFalse(any(row["metric_id"] == "AST.30" for row in rows))
        self.assertTrue(all(row["data_type"] == "CALC" for row in rows))
        with self.assertRaises(ValueError):
            pilot.build_extension(now, 4)

    def test_disabled_gate_does_not_write(self):
        with patch.dict("os.environ", {}, clear=True):
            with patch.object(pilot.collector, "save_rows") as save:
                with self.assertRaises(PermissionError):
                    pilot.save_and_verify([])
                save.assert_not_called()

    def test_write_then_verify_and_reject_missing_readback(self):
        flags = {
            pilot.ENABLE: "true",
            "WORLD_ASTRO_ENABLED": "true",
            pilot.collector.ENABLE: "true",
        }
        rows = [{"record_id": "fixture"}]
        with patch.dict("os.environ", flags, clear=True):
            with patch.object(pilot.collector, "save_rows", return_value=1) as save:
                with patch.object(pilot.collector, "verify_rows", return_value=1) as verify:
                    self.assertEqual(pilot.save_and_verify(rows), (1, 1))
                    save.assert_called_once_with(rows)
                    verify.assert_called_once_with(rows)
                with patch.object(pilot.collector, "verify_rows", return_value=0):
                    with self.assertRaisesRegex(ValueError, "readback incomplete"):
                        pilot.save_and_verify(rows)


if __name__ == "__main__":
    unittest.main()
