"""Synthetic statistical regression cases; no provider or database access."""

import datetime as dt
import unittest

from correlation_inference_quality import (
    effective_sample_size,
    fisher_interval,
    holm_adjust,
    seasonal_reference,
)


class InferenceQualityTest(unittest.TestCase):
    def test_seasonal_reference_excludes_target_year_and_other_dates(self):
        history = {dt.date(year, 7, 1): 20 for year in range(2016, 2026)}
        history[dt.date(2026, 7, 1)] = 999
        history[dt.date(2020, 1, 1)] = 999
        result = seasonal_reference(history, dt.date(2026, 7, 1), 25, 2016, 2025)
        self.assertEqual(result["reference_mean"], 20)
        self.assertEqual(result["departure"], 5)
        self.assertEqual(result["years"], list(range(2016, 2026)))
        self.assertEqual(result["status"], "constant_baseline")
        self.assertIsNone(result["standardized_departure"])

    def test_insufficient_leap_day_reference(self):
        history = {dt.date(2020, 2, 29): 2, dt.date(2024, 2, 29): 5}
        result = seasonal_reference(history, dt.date(2028, 2, 29), 8, 2016, 2027)
        self.assertEqual(result["status"], "insufficient_baseline")
        self.assertIsNone(result["departure"])

    def test_effective_sample_size_requires_review(self):
        self.assertIsNone(effective_sample_size(30, 0.8, 0.8)["effective_n"])
        result = effective_sample_size(30, 0.8, 0.8, ar1_reviewed=True)
        self.assertAlmostEqual(result["effective_n"], 30 * 0.36 / 1.64)
        self.assertEqual(
            effective_sample_size(30, -0.8, 0.8, ar1_reviewed=True)["effective_n"], 30
        )

    def test_fisher_interval_reference_and_gate(self):
        self.assertIsNone(fisher_interval(0.5, 30)["lower"])
        result = fisher_interval(0.5, 30, iid_normal_reviewed=True)
        self.assertAlmostEqual(result["lower"], 0.1704313651, places=7)
        self.assertAlmostEqual(result["upper"], 0.7289585564, places=7)
        self.assertEqual(
            fisher_interval(1, 30, iid_normal_reviewed=True)["status"], "boundary_correlation"
        )

    def test_holm_preserves_order_and_monotonicity(self):
        values = [0.03, 0.01, 0.04, 0.01]
        self.assertIsNone(holm_adjust(values, family_size=4)["adjusted_p"])
        result = holm_adjust(values, family_size=4, family_reviewed=True)
        self.assertEqual(result["adjusted_p"], [0.06, 0.04, 0.06, 0.04])

    def test_invalid_inputs_are_rejected(self):
        with self.assertRaises(ValueError):
            holm_adjust([0.01], family_size=2, family_reviewed=True)
        with self.assertRaises(ValueError):
            holm_adjust([float("nan")], family_size=1, family_reviewed=True)
        with self.assertRaises(ValueError):
            effective_sample_size(30, 1, 0.5, ar1_reviewed=True)
        with self.assertRaises(ValueError):
            fisher_interval(0.5, 5, iid_normal_reviewed=True)
        with self.assertRaises(ValueError):
            seasonal_reference({}, dt.date(2026, 1, 1), 1, 2010, 2026)


if __name__ == "__main__":
    unittest.main()
