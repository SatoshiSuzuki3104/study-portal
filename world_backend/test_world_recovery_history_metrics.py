"""Synthetic recovery history fixtures."""

import unittest

from world_recovery_history_metrics import summarize

CUTOFF = "2026-12-08T06:00:00+00:00"


def incident(identifier, hour, verified=None):
    item = {
        "incident_id": identifier,
        "detected_at": f"2026-12-08T{hour:02}:00:00+00:00",
    }
    if verified is not None:
        item.update(
            verified_at=f"2026-12-08T{verified:02}:00:00+00:00",
            verification="saved_value_verified",
            evidence_id="fixture-" + identifier,
        )
    return item


class TestRecoveryHistoryMetrics(unittest.TestCase):
    def test_resolved_and_unresolved(self):
        result = summarize(
            [incident("a", 0, 2), incident("b", 1, 5), incident("c", 3)], CUTOFF
        )
        self.assertEqual(result["incident_count"], 3)
        self.assertEqual(result["verified_recovery_count"], 2)
        self.assertEqual(result["unresolved_count"], 1)
        self.assertAlmostEqual(result["verified_recovery_fraction"], 2 / 3)
        self.assertEqual(result["mean_detection_to_verification_hours"], 3)
        self.assertEqual(result["median_detection_to_verification_hours"], 3)
        self.assertEqual(result["oldest_unresolved_hours"], 3)

    def test_empty_not_zero_performance(self):
        result = summarize([], CUTOFF)
        self.assertIsNone(result["verified_recovery_fraction"])
        self.assertIsNone(result["mean_detection_to_verification_hours"])

    def test_probe_is_not_recovery(self):
        item = incident("a", 0, 2)
        item["verification"] = "probe_success"
        with self.assertRaises(ValueError):
            summarize([item], CUTOFF)

    def test_duplicate_and_invalid_time(self):
        for items in (
            [incident("a", 0), incident("a", 1)],
            [incident("a", 3, 2)],
            [incident("a", 7)],
            [incident("a", 0, 7)],
            [{**incident("a", 0), "detected_at": "2026-12-08T00:00:00"}],
        ):
            with self.subTest(items=items), self.assertRaises(ValueError):
                summarize(items, CUTOFF)

    def test_missing_evidence(self):
        item = incident("a", 0, 2)
        del item["evidence_id"]
        with self.assertRaises(ValueError):
            summarize([item], CUTOFF)


if __name__ == "__main__":
    unittest.main()
