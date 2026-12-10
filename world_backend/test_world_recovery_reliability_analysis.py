"""Synthetic reliability analysis; no assumed monitoring coverage."""

import unittest

from world_recovery_reliability_analysis import analyze

CUTOFF = "2026-12-09T00:00:00+00:00"


def incident(key, hour, cause="transport_error", source="a", verified=None):
    item = {
        "incident_id": key,
        "source_id": source,
        "cause": cause,
        "detected_at": f"2026-12-08T{hour:02}:00:00+00:00",
    }
    if verified is not None:
        item.update(
            verified_at=f"2026-12-08T{verified:02}:00:00+00:00",
            verification="saved_value_verified",
            evidence_id="fixture-" + key,
        )
    return item


class TestRecoveryReliabilityAnalysis(unittest.TestCase):
    def test_cause_and_recurrence(self):
        rows = [
            incident("a2", 8),
            incident("a1", 0, verified=2),
            incident("b1", 3, cause="http_server", verified=5),
            incident("c1", 4, source="b"),
        ]
        result = analyze(rows, CUTOFF)
        self.assertEqual(result["by_cause"]["transport_error"]["incident_count"], 3)
        self.assertEqual(result["by_cause"]["http_server"]["verified_recovery_fraction"], 1)
        stream = next(
            row
            for row in result["source_cause_intervals"]
            if row["source_id"] == "a" and row["cause"] == "transport_error"
        )
        self.assertEqual(stream["mean_detection_interval_hours"], 8)
        self.assertEqual(stream["observed_post_verification_repeat_count"], 1)
        self.assertEqual(stream["mean_post_verification_repeat_hours"], 6)
        self.assertEqual(result["by_detection_month_utc"]["2026-12"]["incident_count"], 4)

    def test_overlapping_incidents_not_post_recovery_repeat(self):
        result = analyze([incident("a1", 0, verified=8), incident("a2", 2)], CUTOFF)
        stream = result["source_cause_intervals"][0]
        self.assertEqual(stream["observed_post_verification_repeat_count"], 0)
        self.assertIsNone(stream["mean_post_verification_repeat_hours"])

    def test_empty_and_unverified_coverage(self):
        result = analyze([], CUTOFF)
        self.assertEqual(result["by_cause"], {})
        self.assertEqual(result["by_detection_month_utc"], {})
        self.assertFalse(result["coverage_verified"])
        self.assertIsNone(result["recurrence_probability"])
        self.assertIsNone(result["availability"])
        self.assertIsNone(result["mtbf_hours"])

    def test_duplicate_rejected(self):
        with self.assertRaises(ValueError):
            analyze([incident("a", 0), incident("a", 1)], CUTOFF)


if __name__ == "__main__":
    unittest.main()
