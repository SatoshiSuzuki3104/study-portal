"""Synthetic history fixtures exercise grouping, ordering and evidence rejection."""

import copy
import unittest

from scripts.catalog_performance_history import summarize


def record(run=1, attempt=1, baseline="a" * 40, protocol="fixture-v1"):
    return {
        "runId": run,
        "attempt": attempt,
        "artifactId": 100 + run,
        "baselineSha": baseline,
        "candidateSha": "b" * 40,
        "protocol": protocol,
        "measuredAt": "2026-12-08T20:00:00+09:00",
        "gate": {
            "status": "pass",
            "requireZero": True,
            "results": [
                {
                    "width": width,
                    "beforeMedianMs": 40,
                    "afterMedianMs": 2,
                    "domRegressions": [],
                    "timingWarning": False,
                }
                for width in (1200, 390)
            ],
        },
    }


class CatalogPerformanceHistoryTests(unittest.TestCase):
    def test_order_and_duplicate(self):
        first = record()
        second = record(run=2)
        second["measuredAt"] = "2026-12-08T10:00:00Z"
        result = summarize([first, second, copy.deepcopy(first)])
        self.assertEqual(result["uniqueRunAttempts"], 2)
        self.assertEqual([p["runId"] for p in result["cohorts"][0]["points"]], [2, 1])
        self.assertAlmostEqual(result["cohorts"][0]["points"][0]["relativeChangePercent"], -95)

    def test_conflicting_attempt(self):
        first = record()
        second = copy.deepcopy(first)
        second["artifactId"] += 1
        with self.assertRaises(ValueError):
            summarize([first, second])

    def test_retries_are_distinct(self):
        self.assertEqual(summarize([record(), record(attempt=2)])["uniqueRunAttempts"], 2)

    def test_separate_baselines_and_protocols(self):
        records = [record(), record(run=2, baseline="c" * 40), record(run=3, protocol="v2")]
        result = summarize(records)
        self.assertEqual(len(result["cohorts"]), 6)

    def test_invalid_is_counted_not_graphed(self):
        first = record()
        first["gate"] = {"status": "invalid", "reason": "missing"}
        result = summarize([first])
        self.assertEqual(result["gateCounts"]["invalid"], 1)
        self.assertEqual(result["cohorts"], [])

    def test_zero_baseline_has_no_ratio(self):
        first = record()
        first["gate"]["results"][0]["beforeMedianMs"] = 0
        result = summarize([first])
        self.assertIsNone(result["cohorts"][1]["points"][0]["relativeChangePercent"])

    def test_failed_gate_retained(self):
        first = record()
        first["gate"]["status"] = "fail"
        first["gate"]["results"][0]["domRegressions"] = ["world500Metrics.records"]
        result = summarize([first])
        self.assertEqual(result["gateCounts"]["fail"], 1)
        self.assertTrue(result["cohorts"][1]["points"][0]["domRegression"])

    def test_invalid_time_and_conflicting_gate(self):
        first = record()
        first["measuredAt"] = "2026-12-08T20:00:00"
        with self.assertRaises(ValueError):
            summarize([first])
        first = record()
        first["gate"]["status"] = "fail"
        with self.assertRaises(ValueError):
            summarize([first])


if __name__ == "__main__":
    unittest.main()
