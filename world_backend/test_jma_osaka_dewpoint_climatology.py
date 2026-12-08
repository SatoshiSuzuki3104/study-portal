"""Verify aggregate error weighting, seasonal bins and missing-day coverage."""

import datetime as dt
import unittest

import jma_osaka_dewpoint_climatology as audit
from test_jma_osaka_hourly import PUBLISHED, fixture


class DewpointClimatologyTests(unittest.TestCase):
    def test_strata_and_empty_bins(self):
        rows = [
            (dt.date(2025, 1, 1), 0, 40, -1),
            (dt.date(2025, 4, 1), 10, 70, 2),
            (dt.date(2025, 7, 1), 30, 90, 2),
        ]
        result = audit.summarize(rows, 1, [])
        self.assertEqual(result["overall"]["n"], 3)
        self.assertEqual(result["overall"]["bias_c"], 1)
        self.assertAlmostEqual(result["overall"]["mae_c"], 1.6667)
        self.assertAlmostEqual(result["overall"]["rmse_c"], 1.7321)
        self.assertEqual(result["strata"]["season"]["SON"]["n"], 0)
        self.assertIsNone(result["strata"]["season"]["SON"]["mae_c"])
        self.assertEqual(result["strata"]["temperature"]["30_or_above"]["n"], 1)
        self.assertEqual(result["strata"]["humidity"]["90_or_above"]["n"], 1)

    def test_published_fixture_and_failed_day(self):
        day = dt.date(2025, 11, 2)
        samples = [line.split() for line in PUBLISHED.splitlines()]
        raw = fixture(samples)
        result = audit.audit([day, day + dt.timedelta(days=1)], lambda _: raw, delay=0)
        self.assertEqual(result["expected_hourly_samples"], 48)
        self.assertEqual(result["valid_hourly_samples"], 24)
        self.assertEqual(result["valid_days"], 1)
        self.assertEqual(len(result["failed_days"]), 1)
        self.assertTrue(result["not_ten_minute_validation"])
        with self.assertRaises(ValueError):
            audit.audit([day, day], lambda _: raw, delay=0)


if __name__ == "__main__":
    unittest.main()
