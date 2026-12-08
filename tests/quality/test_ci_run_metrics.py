"""Regression tests for the offline CI sample metrics."""

import importlib.util
from pathlib import Path
import unittest


SCRIPT = Path(__file__).resolve().parents[2] / "scripts" / "ci_run_metrics.py"
SPEC = importlib.util.spec_from_file_location("ci_run_metrics", SCRIPT)
METRICS = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(METRICS)


def make_run(run_id, status="completed", conclusion="success", **changes):
    run = {
        "id": run_id,
        "name": "NEXUS quality gate",
        "event": "pull_request",
        "status": status,
        "conclusion": conclusion,
        "created_at": f"2026-12-08T10:{run_id:02d}:00Z",
        "updated_at": f"2026-12-08T10:{run_id:02d}:30Z",
        "run_attempt": 1,
        "pull_requests": [{"number": 10, "base": {"ref": "main"}}],
    }
    run.update(changes)
    return run


def page(*runs, total=None):
    return {
        "total_count": len(runs) if total is None else total,
        "workflow_runs": list(runs),
    }


class TestCiRunMetrics(unittest.TestCase):
    def test_completed_and_pending_are_separate(self):
        data = page(
            make_run(1),
            make_run(2, conclusion="failure"),
            make_run(3, status="queued", conclusion=None),
            make_run(4, conclusion="cancelled"),
            make_run(5, event="push"),
        )
        result = METRICS.summarize(data)
        self.assertEqual(result["selected_run_count"], 4)
        self.assertEqual(result["completed_run_count"], 3)
        self.assertEqual(result["completed_success_percent"], 33.33)
        self.assertIsNone(result["true_first_pass_percent"])

    def test_earliest_observed_is_not_replaced_by_later_success(self):
        result = METRICS.summarize(
            page(make_run(2), make_run(1, conclusion="failure"))
        )
        self.assertEqual(result["earliest_observed_pr_outcomes"], {"failure": 1})

    def test_duplicate_pages_and_rerun_snapshots(self):
        old = make_run(1, conclusion="failure")
        new = make_run(1, run_attempt=2)
        result = METRICS.summarize([page(old, total=2), page(new, new, total=2)])
        self.assertEqual(result["sample_run_count"], 1)
        self.assertFalse(result["reported_count_matches_sample"])
        self.assertEqual(result["run_outcomes"], {"success": 1})
        self.assertEqual(result["earliest_observed_pr_run_attempt_gt_one"], 1)
        self.assertIsNone(result["true_first_pass_percent"])

    def test_ambiguous_links_are_not_invented(self):
        result = METRICS.summarize(
            page(
                make_run(1, pull_requests=[]),
                make_run(2, pull_requests=[{"number": 12, "base": {"ref": "dev"}}]),
                make_run(3),
            )
        )
        self.assertEqual(result["unlinked_or_ambiguous_selected_runs"], 2)
        self.assertEqual(result["observed_main_pr_count"], 1)

    def test_empty_sample_has_no_rate(self):
        result = METRICS.summarize(page())
        self.assertEqual(result["completed_run_count"], 0)
        self.assertIsNone(result["completed_success_percent"])

    def test_conflicting_equal_revision_is_rejected(self):
        with self.assertRaises(ValueError):
            METRICS.summarize(page(make_run(1), make_run(1, conclusion="failure")))


if __name__ == "__main__":
    unittest.main()
