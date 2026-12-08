"""Synthetic fixtures; no provider access or production data."""

import datetime as dt
import unittest

from correlation_time_quality import temporal_diagnostics


START = dt.date(2026, 11, 1)


def series(values):
    return {START + dt.timedelta(days=i): value for i, value in enumerate(values)}


class TemporalDiagnosticsTest(unittest.TestCase):
    def test_shared_trend_does_not_prove_same_daily_changes(self):
        a = series([10 * i + (-1) ** i for i in range(20)])
        b = series([10 * i - (-1) ** i for i in range(20)])
        result = temporal_diagnostics(a, b, START, START + dt.timedelta(days=19))
        self.assertGreater(result["levels"]["r"], 0.99)
        self.assertAlmostEqual(result["first_differences"]["r"], -1)
        self.assertIn("level_difference_disagreement", result["warnings"])
        self.assertIn("high_lag1_a", result["warnings"])
        self.assertEqual(result["status"], "caution")

    def test_missing_date_is_not_bridged(self):
        a = series([i * i for i in range(20)])
        b = dict(a)
        del b[START + dt.timedelta(days=10)]
        result = temporal_diagnostics(a, b, START, START + dt.timedelta(days=19))
        self.assertEqual(result["levels"]["n"], 19)
        self.assertEqual(result["first_differences"]["n"], 17)
        self.assertEqual(result["first_differences"]["expected"], 19)
        self.assertAlmostEqual(result["first_differences"]["r"], 1)

    def test_constant_changes_are_not_zero_correlation(self):
        a = series(range(15))
        result = temporal_diagnostics(a, a, START, START + dt.timedelta(days=14))
        self.assertEqual(result["first_differences"]["status"], "constant_series")
        self.assertIsNone(result["first_differences"]["r"])
        self.assertIn("temporal_comparison_unavailable", result["warnings"])

    def test_coverage_gate_and_invalid_values(self):
        a = series(range(10))
        b = dict(a)
        b[START + dt.timedelta(days=10)] = float("nan")
        b[START + dt.timedelta(days=11)] = True
        result = temporal_diagnostics(a, b, START, START + dt.timedelta(days=29))
        self.assertEqual(result["levels"]["n"], 10)
        self.assertEqual(result["levels"]["status"], "insufficient_coverage")
        self.assertIsNone(result["levels"]["r"])

    def test_invalid_period(self):
        with self.assertRaises(ValueError):
            temporal_diagnostics({}, {}, START, START - dt.timedelta(days=1))


if __name__ == "__main__":
    unittest.main()
