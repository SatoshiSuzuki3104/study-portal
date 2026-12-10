"""Regression policy tests use synthetic reports, not claimed browser measurements."""

import copy
import unittest

from scripts.catalog_performance_gate import KEYS, ROOTS, compare


def fixture(ms=10, count=0):
    changes = {root: dict.fromkeys(KEYS, count) for root in ROOTS}
    samples = [
        {"query": query, "elapsedMs": ms, "changes": copy.deepcopy(changes)}
        for query in ("WX.01", "WX.02", "")
    ]
    totals = {root: dict.fromkeys(KEYS, count * 3) for root in ROOTS}
    return {
        "fixture": "isolated",
        "browser": "fixture",
        "timing": "sync",
        "mutations": "childList",
        "warmupRounds": 2,
        "rounds": 1,
        "results": [
            {
                "width": width,
                "medianMs": ms,
                "sampleCount": 3,
                "samples": copy.deepcopy(samples),
                "mutationTotals": copy.deepcopy(totals),
            }
            for width in (390, 1200)
        ],
    }


class CatalogPerformanceGateTests(unittest.TestCase):
    def test_zero_after_optimization(self):
        result = compare(fixture(count=9), fixture(), require_zero=True)
        self.assertEqual(result["status"], "pass")

    def test_dom_regression_fails(self):
        result = compare(fixture(), fixture(count=1))
        self.assertEqual(result["status"], "fail")
        self.assertEqual(len(result["results"][0]["domRegressions"]), 9)

    def test_zero_policy_rejects_remaining_mutations(self):
        result = compare(fixture(count=9), fixture(count=1), require_zero=True)
        self.assertEqual(result["status"], "fail")

    def test_timing_noise_does_not_fail(self):
        result = compare(fixture(), fixture(ms=12))
        self.assertFalse(result["results"][0]["timingWarning"])
        result = compare(fixture(), fixture(ms=16))
        self.assertTrue(result["results"][0]["timingWarning"])
        self.assertEqual(result["status"], "pass")

    def test_conditions_must_match(self):
        candidate = fixture()
        candidate["browser"] = "different"
        with self.assertRaises(ValueError):
            compare(fixture(), candidate)

    def test_missing_or_misordered_samples_rejected(self):
        candidate = fixture()
        candidate["results"][0]["samples"].pop()
        with self.assertRaises(ValueError):
            compare(fixture(), candidate)

    def test_incorrect_totals_rejected(self):
        candidate = fixture()
        candidate["results"][0]["mutationTotals"][ROOTS[0]]["records"] = 99
        with self.assertRaises(ValueError):
            compare(fixture(), candidate)

    def test_nonfinite_timing_rejected(self):
        candidate = fixture()
        candidate["results"][0]["samples"][0]["elapsedMs"] = float("nan")
        with self.assertRaises(ValueError):
            compare(fixture(), candidate)


if __name__ == "__main__":
    unittest.main()
