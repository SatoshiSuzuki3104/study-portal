"""Fixture-only checks for the live marine verification driver."""

import json
import unittest

from sea_full_verify import command, evidence, expected_metrics


class TestSeaFullVerify(unittest.TestCase):
    def test_complete_catalog(self):
        routes = expected_metrics()
        self.assertEqual(sum(map(len, routes.values())), 56)
        self.assertEqual(len(routes["marine_osaka521"]), 12)

    def test_evidence(self):
        output = "SEA_READBACK_RESULT " + json.dumps(
            {"source": "jma_tide", "metrics": {"SEA.01": 7, "SEA.02": 7}}
        )
        expected = {"SEA.01", "SEA.02", "SEA.03"}
        result = evidence("jma_tide", output, 0, expected)
        self.assertEqual(result["missing"], ["SEA.03"])
        self.assertEqual(result["status"], "incomplete")
        self.assertEqual(evidence("jma_tide", output, 1, expected)["verified"], [])
        self.assertEqual(evidence("jma_tide", "", 0, expected)["verified"], [])

    def test_gate_and_alias(self):
        env = {"GITHUB_REF": "refs/heads/main", "WORLD_521_ENABLED": "true"}
        argv, _ = command("marine_kii521", env)
        self.assertIn("marine_kii521", argv)
        env["NEXUS_COLLECT_MARINE_SPACE_FOREX_ENABLED"] = "false"
        with self.assertRaises(ValueError):
            command("marine_kii521", env)
        with self.assertRaises(ValueError):
            command("jma_tide", {"GITHUB_REF": "refs/heads/main"})
        with self.assertRaises(ValueError):
            command("jma_tide", {"GITHUB_REF": "refs/heads/fix", "WORLD_TIDE_ENABLED": "true"})


if __name__ == "__main__":
    unittest.main()
