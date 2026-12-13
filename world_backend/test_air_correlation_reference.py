"""Independent integer reference checks of the AIR descriptive report (synthetic only)."""

import datetime as dt
import json
import math
import random
import sys
import unittest
from fractions import Fraction
from unittest.mock import patch

from air_meteorology_correlation import correlation_or_none, summarize
from test_air_meteorology_correlation import row

START = dt.date(2026, 11, 1)


def reference_pearson(x, y):
    """Exact centered cross-products before the final square root."""
    n = len(x)
    xx = n * sum(v * v for v in x) - sum(x) ** 2
    yy = n * sum(v * v for v in y) - sum(y) ** 2
    xy = n * sum(a * b for a, b in zip(x, y)) - sum(x) * sum(y)
    if not xx or not yy:
        return None
    return math.copysign(math.sqrt(Fraction(xy * xy, xx * yy)), xy)


def reference_ranks(values):
    return [
        2 * sum(other < value for other in values) + sum(other == value for other in values) + 1
        for value in values
    ]


def make_rows(x, y):
    rows = []
    for i, (a, b) in enumerate(zip(x, y)):
        day = START + dt.timedelta(days=i)
        rows.extend([row("AIR.01", day, a), row("WX.15", day, b)])
    return rows


def selected(report):
    return next(p for p in report["results"] if p["weather"] == "WX.15")


class IndependentAirCorrelationTest(unittest.TestCase):
    def test_exact_reference_for_ties_offsets_and_leave_one_out(self):
        fixtures = [
            (list(range(1, 13)), [1, 2] * 6),
            ([2, 2, 4, 4, 9, 8, 7, 6, 5, 3, 1, 1], [4, 2, 1, 3, 8, 7, 6, 5, 4, 3, 2, 9]),
            ([10**12 + i for i in range(12)], [10**12 + i * i for i in range(12)]),
            ([10**15 + i for i in range(12)], [10**15 + i * i for i in range(12)]),
        ]
        for x, y in fixtures:
            with self.subTest(x=x, y=y):
                pair = selected(summarize(make_rows(x, y), START, START + dt.timedelta(days=11)))
                expected = reference_pearson(x, y)
                self.assertAlmostEqual(pair["pearson_r"], expected, places=12)
                diag = pair["diagnostics"]
                self.assertAlmostEqual(
                    diag["spearman_rho"],
                    reference_pearson(reference_ranks(x), reference_ranks(y)),
                    places=12,
                )
                omitted = [
                    reference_pearson(x[:i] + x[i + 1 :], y[:i] + y[i + 1 :]) for i in range(len(x))
                ]
                valid = [r for r in omitted if r is not None]
                self.assertAlmostEqual(diag["leave_one_out_min"], min(valid), places=12)
                self.assertAlmostEqual(diag["leave_one_out_max"], max(valid), places=12)
                self.assertAlmostEqual(
                    diag["leave_one_out_max_change"],
                    max(abs(r - expected) for r in valid),
                    places=12,
                )

    def test_report_replays_identically_after_shuffle_and_exact_duplicate(self):
        rows = make_rows(list(range(12)), [i * i for i in range(12)])
        end = START + dt.timedelta(days=11)
        report = summarize(rows, START, end)
        shuffled = rows + [rows[0]]
        random.Random(29).shuffle(shuffled)
        replay = summarize(shuffled, START, end)
        self.assertEqual(json.dumps(report, sort_keys=True), json.dumps(replay, sort_keys=True))

    def test_conflicting_pair_does_not_enter_reference_calculation(self):
        x = list(range(12))
        y = [i * i for i in x]
        rows = make_rows(x, y)
        rows.append(row("AIR.01", START, 999))
        pair = selected(summarize(rows, START, START + dt.timedelta(days=11)))
        self.assertEqual(pair["paired_days"], 11)
        self.assertAlmostEqual(pair["paired_coverage"], 11 / 12)
        self.assertAlmostEqual(pair["pearson_r"], reference_pearson(x[1:], y[1:]), places=12)

    def test_exact_closed_form_reference(self):
        self.assertAlmostEqual(
            reference_pearson(list(range(1, 13)), [1, 2] * 6), 3 / math.sqrt(429)
        )
        self.assertEqual(reference_pearson([1, 2, 3], [3, 2, 1]), -1)
        self.assertEqual(reference_pearson([1, 2, 3], [1, 2, 3]), 1)
        self.assertEqual(reference_pearson([1, 2, 3], [1, 2, 1]), 0)
        self.assertIsNone(reference_pearson([1, 1, 1], [1, 2, 3]))

    def test_binary64_boundary_known_answers(self):
        largest = sys.float_info.max
        smallest = math.ulp(0.0)
        cases = [
            ([0, largest / 2, largest], [0, largest / 2, largest], 1.0),
            ([-largest, 0, largest], [largest, 0, -largest], -1.0),
            ([0, smallest, 2 * smallest], [2 * smallest, smallest, 0], -1.0),
            ([-largest, 0, largest, 0], [0, largest, 0, -largest], 0.0),
        ]
        for x, y, expected in cases:
            with self.subTest(x=x, y=y):
                self.assertEqual(correlation_or_none(x, y), expected)
        mixed = correlation_or_none([smallest, 1, largest], [largest, 1, smallest])
        self.assertAlmostEqual(mixed, -0.5, places=12)
        self.assertIsNone(correlation_or_none([largest] * 3, [1, 2, 3]))

    def test_tiny_nonzero_correlation_is_not_squared_to_zero(self):
        result = correlation_or_none([-1.0, 1.0, 0.0, 0.0], [1e-200, -1e-200, -1.0, 1.0])
        self.assertNotEqual(result, 0)
        self.assertAlmostEqual(result / -1e-200, 1, places=12)

    def test_report_remains_finite_at_binary64_boundaries(self):
        end = START + dt.timedelta(days=11)
        for scale in (sys.float_info.max / 2, math.ulp(0.0)):
            x = [0, scale, 2 * scale] * 4
            y = list(reversed(x))
            report = summarize(make_rows(x, y), START, end)
            pair = selected(report)
            self.assertEqual(pair["pearson_r"], -1)
            self.assertEqual(pair["diagnostics"]["leave_one_out_undefined"], 0)
            self.assertEqual(pair["temporal_diagnostics"]["first_differences"]["r"], -1)
            json.dumps(report, allow_nan=False)

    def test_invalid_numeric_inputs_are_rejected(self):
        for value in (float("nan"), float("inf"), -float("inf"), True):
            with self.subTest(value=value), self.assertRaises(ValueError):
                correlation_or_none([0, value], [1, 2])
        with self.assertRaises(ValueError):
            correlation_or_none([0, 1], [1])

    def test_reference_suite_rejects_intentionally_wrong_calculation(self):
        # Exercise the same assertion used by the independent reference suite.
        x = list(range(1, 13))
        y = [1, 2] * 6
        with patch("air_meteorology_correlation.correlation_or_none", return_value=0.9):
            pair = selected(summarize(make_rows(x, y), START, START + dt.timedelta(days=11)))
        self.assertEqual(pair["pearson_r"], 0.9)
        with self.assertRaises(AssertionError):
            self.assertAlmostEqual(pair["pearson_r"], reference_pearson(x, y), places=12)


if __name__ == "__main__":
    unittest.main()
