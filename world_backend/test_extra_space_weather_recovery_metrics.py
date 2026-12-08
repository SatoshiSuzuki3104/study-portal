import unittest

from space_weather_recovery_metrics import assess_drill


class RecoveryMetricsTest(unittest.TestCase):
    def setUp(self):
        self.expected = [
            {"record_id": "a" * 64, "revision": 1, "raw_hash": "b" * 64},
            {"record_id": "a" * 64, "revision": 2, "raw_hash": "c" * 64},
        ]
        self.restored = [{**item, "status": "verified"} for item in self.expected]
        self.options = {
            "checkpoint_at": "2026-12-08T18:00:00+09:00",
            "incident_at": "2026-12-08T09:30:00Z",
            "elapsed_seconds": 90,
            "target_rpo_seconds": 3600,
            "target_rto_seconds": 120,
        }

    def assess(self, expected=None, restored=None, **overrides):
        return assess_drill(
            self.expected if expected is None else expected,
            self.restored if restored is None else restored,
            **{**self.options, **overrides},
        )

    def test_no_service_attestation_does_not_claim_rto(self):
        report = self.assess()
        self.assertTrue(report["reference_set_verified"])
        self.assertEqual(report["reference_coverage"], 1)
        self.assertEqual(report["checkpoint_age_seconds"], 1800)
        self.assertEqual(report["rpo_status"], "not_demonstrated")
        self.assertEqual(report["rto_status"], "not_demonstrated")

    def test_complete_attested_checkpoint_and_service(self):
        report = self.assess(checkpoint_complete=True, service_recovery_verified=True)
        self.assertEqual(report["verified_checkpoint_age_seconds"], 1800)
        self.assertEqual(report["rto_seconds"], 90)
        self.assertEqual(report["rpo_status"], "met")
        self.assertEqual(report["rto_status"], "met")
        report = self.assess(
            checkpoint_complete=True,
            service_recovery_verified=True,
            target_rpo_seconds=1799,
            target_rto_seconds=89,
        )
        self.assertEqual(report["rpo_status"], "exceeded")
        self.assertEqual(report["rto_status"], "exceeded")

    def test_partial_corrupt_and_unexpected_restore(self):
        report = self.assess(restored=self.restored[:1], checkpoint_complete=True)
        self.assertEqual(report["reference_coverage"], 0.5)
        self.assertEqual(report["missing"], [("a" * 64, 2)])
        self.assertEqual(report["rpo_status"], "not_demonstrated")
        changed = {**self.restored[0], "raw_hash": "d" * 64}
        corrupt = {**self.restored[1], "status": "corrupt_or_unreadable"}
        report = self.assess(restored=[changed, corrupt])
        self.assertEqual(report["digest_mismatch"], [("a" * 64, 1)])
        self.assertEqual(report["unverified"], [("a" * 64, 2)])
        extra = {**self.restored[0], "revision": 3}
        report = self.assess(restored=[*self.restored, extra], checkpoint_complete=True)
        self.assertFalse(report["reference_set_verified"])
        self.assertEqual(report["unexpected"], [("a" * 64, 3)])

    def test_empty_duplicate_and_invalid_clock(self):
        report = self.assess(expected=[], restored=[], checkpoint_complete=True)
        self.assertIsNone(report["reference_coverage"])
        self.assertEqual(report["rpo_status"], "not_demonstrated")
        with self.assertRaises(ValueError):
            self.assess(expected=[*self.expected, self.expected[0]])
        for overrides in (
            {"elapsed_seconds": float("nan")},
            {"checkpoint_at": "2026-12-08T19:00:00+09:00"},
            {"incident_at": "2026-12-08T09:30:00"},
            {"checkpoint_complete": 1},
        ):
            with self.assertRaises(ValueError):
                self.assess(**overrides)


if __name__ == "__main__":
    unittest.main()
