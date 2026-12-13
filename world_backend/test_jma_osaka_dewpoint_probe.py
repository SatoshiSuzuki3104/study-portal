"""Test dew point approximation, input rejection and hourly validation."""

import datetime as dt
import unittest

import collect as c
import jma_osaka_dewpoint_probe as probe
from test_jma_osaka_extrema_probe import ten_fixture
from test_jma_osaka_hourly import PUBLISHED, fixture


class DewpointProbeTests(unittest.TestCase):
    def test_saturation_and_typical_value(self):
        self.assertAlmostEqual(probe.estimate(20, 100), 20)
        self.assertAlmostEqual(probe.estimate(20, 50), 9.2611, places=3)
        for temp, rh in ((20, 0), (20, 101), (70, 50)):
            with self.subTest(temp=temp, rh=rh), self.assertRaises(ValueError):
                probe.estimate(temp, rh)

    def test_rounding_sensitivity(self):
        low, high = probe.rounding_range(20, 50)
        value = probe.estimate(20, 50)
        self.assertLess(low, value)
        self.assertGreater(high, value)

    def test_reference_and_classification(self):
        day = dt.date(2025, 11, 2)
        now = dt.datetime(2025, 11, 3, 12, tzinfo=c.UTC)
        samples = [line.split() for line in PUBLISHED.splitlines()]
        result = probe.compare(ten_fixture(samples), fixture(samples), day, now)
        self.assertEqual(result["valid_samples"], 144)
        self.assertEqual(result["matching_temperature_humidity_samples"], 24)
        self.assertTrue(result["not_direct_dew_point_observation"])
        self.assertFalse(result["write"])
        self.assertGreaterEqual(result["hourly_rmse_c"], result["hourly_mae_c"])
        with self.assertRaises(ValueError):
            probe.compare(ten_fixture(samples, omit=10), fixture(samples), day, now)


if __name__ == "__main__":
    unittest.main()
