"""Recovery triage safety and deterministic selection fixtures."""

import os
import subprocess
import unittest
from unittest.mock import patch

from world_operations_recovery import plan, probe

TARGETS = {"521": ("a", "b", "c"), "516": ("d",)}


def snapshot(states, issues=None):
    return {
        "checked_at": "2026-12-08T00:00:00Z",
        "catalog_consistency": {"issues": issues or []},
        "sources": [{"source_id": source, "status": status} for source, status in states.items()],
    }


class TestRecoveryTriage(unittest.TestCase):
    def test_bounded_candidates_and_unknown_state(self):
        result = plan(
            snapshot({"a": "partial", "b": "failed", "c": "partial", "d": "no_log"}),
            TARGETS,
        )
        selected = [
            item for item in result["items"] if item["action"] == "selected_for_readonly_probe"
        ]
        self.assertEqual(len(selected), 2)
        self.assertEqual(result["items"][-1]["action"], "investigate_configuration_or_evidence")

    def test_query_error_or_inconsistent_catalog_blocks_probes(self):
        reports = [
            snapshot({"a": "failed", "b": "query_error"}),
            snapshot({"a": "failed"}, ["mismatch"]),
        ]
        for report in reports:
            result = plan(report, TARGETS)
            self.assertTrue(result["blocked"])
            self.assertTrue(all(item["action"] == "audit_unconfirmed" for item in result["items"]))

    def test_diagnostic_hold_and_zero_success(self):
        report = snapshot({"a": "failed", "b": "success", "c": "partial"})
        report["sources"][0]["diagnostics"] = {"signals": ["http_rate_limit"]}
        report["sources"][1]["diagnostics"] = {"state": "success_zero"}
        result = plan(report, TARGETS)
        self.assertEqual(
            [item["action"] for item in result["items"]],
            [
                "defer_pending_provider_review",
                "investigate_zero_acceptance",
                "selected_for_readonly_probe",
            ],
        )

    def test_probe_cannot_inherit_write_credentials(self):
        item = plan(snapshot({"a": "partial"}), TARGETS)["items"][0]

        def runner(args, **kwargs):
            self.assertIn("probe", args)
            self.assertNotIn("collect", args)
            self.assertNotIn("WORLD_SUPABASE_SECRET", kwargs["env"])
            self.assertNotIn("WORLD_521_ENABLED", kwargs["env"])
            self.assertEqual(kwargs["timeout"], 90)
            return subprocess.CompletedProcess(args, 0, "::warning::partial", "")

        env = {"WORLD_SUPABASE_SECRET": "fixture", "WORLD_521_ENABLED": "true"}
        with patch.dict(os.environ, env):
            result = probe(item, TARGETS, runner)
        self.assertEqual(result["outcome"], "probe_returned_with_warnings")
        with self.assertRaises(ValueError):
            probe({**item, "source_id": "unapproved"}, TARGETS, runner)

    def test_timeout_and_no_write_claim(self):
        item = plan(snapshot({"d": "failed"}), TARGETS)["items"][0]

        def runner(args, **kwargs):
            raise subprocess.TimeoutExpired(args, kwargs["timeout"])

        self.assertEqual(probe(item, TARGETS, runner), {"outcome": "probe_timeout"})


if __name__ == "__main__":
    unittest.main()
