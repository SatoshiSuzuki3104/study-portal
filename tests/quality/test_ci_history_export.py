"""Regression coverage for the CI history export and offline metrics contract."""

import importlib.util
from datetime import datetime, timezone
from pathlib import Path
import unittest


def load(name):
    path = Path(__file__).resolve().parents[2] / "scripts" / f"{name}.py"
    spec = importlib.util.spec_from_file_location(f"scripts.{name}", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


EXPORT = load("ci_history_export")
RUNS = load("ci_run_metrics")
JOBS = load("ci_job_metrics")
REPORT = load("ci_quality_report")


def sample(**changes):
    run = {
        "id": 1,
        "name": "NEXUS quality gate",
        "event": "pull_request",
        "run_attempt": 1,
        "created_at": "2026-12-08T01:00:00Z",
        "updated_at": "2026-12-08T01:02:00Z",
        "run_started_at": "2026-12-08T01:00:10Z",
        "status": "completed",
        "conclusion": "failure",
        "pull_requests": [{"number": 10, "base": {"ref": "main"}}],
    }
    run.update(changes)
    return run


class TestCiHistoryExport(unittest.TestCase):
    def test_original_attempt_is_not_replaced_by_retry(self):
        initial = sample()
        latest = sample(run_attempt=2, conclusion="success")

        def get(endpoint, paginate=False):
            if paginate:
                return [{"total_count": 1, "workflow_runs": [latest]}]
            self.assertTrue(endpoint.endswith("/attempts/1"))
            return initial

        pages, originals, report = EXPORT.capture("2026-12-08", "2026-12-08", get)
        self.assertEqual(originals, [initial])
        self.assertEqual(report["daily"][0]["success_percent"], 0)
        self.assertEqual(RUNS.summarize(pages)["completed_success_percent"], 100)
        self.assertIsNone(report["true_first_pass_pr_percent"])

    def test_missing_pages_are_not_complete(self):
        pages = [{"total_count": 2, "workflow_runs": [sample()]}]
        _, _, report = EXPORT.capture("2026-12-08", "2026-12-08", lambda *a, **k: pages)
        self.assertFalse(report["list_coverage_verified"])

    def test_job_evidence_contract(self):
        job = {
            "id": 2,
            "run_id": 1,
            "run_attempt": 1,
            "name": "style-and-naming",
            "status": "completed",
            "conclusion": "failure",
            "started_at": "2026-12-08T01:00:15Z",
            "completed_at": "2026-12-08T01:01:00Z",
            "steps": [{"name": "Formatting and naming baseline", "conclusion": "failure"}],
        }
        pages = [{"total_count": 1, "jobs": [job]}]
        evidence, unavailable = EXPORT.capture_job_evidence([sample()], lambda *a, **k: pages)
        self.assertEqual(unavailable, [])
        result = JOBS.summarize(evidence)
        self.assertEqual(result["failed_job_attempt_counts"], {"style-and-naming": 1})
        self.assertEqual(result["failure_attempts_with_complete_job_evidence"], 1)

    def test_wrong_attempt_is_rejected(self):
        pages = [{"total_count": 1, "jobs": [{"run_id": 1, "run_attempt": 2}]}]
        evidence, unavailable = EXPORT.capture_job_evidence([sample()], lambda *a, **k: pages)
        self.assertEqual(evidence[0]["job_pages"], [])
        self.assertEqual(unavailable[0]["reason"], "job_evidence_unavailable")

    def test_incomplete_job_evidence_is_rejected(self):
        job = {"id": 2, "run_id": 1, "run_attempt": 1, "status": "completed"}
        other = dict(job, id=3)
        cases = {
            "missing": [{"total_count": 2, "jobs": [job]}],
            "conflicting_totals": [
                {"total_count": 2, "jobs": [job]},
                {"total_count": 3, "jobs": [other]},
            ],
            "duplicate": [
                {"total_count": 1, "jobs": [job]},
                {"total_count": 1, "jobs": [job]},
            ],
            "conflicting_duplicate": [
                {"total_count": 1, "jobs": [job]},
                {"total_count": 1, "jobs": [dict(job, status="queued")]},
            ],
            "empty": [{"total_count": 0, "jobs": []}],
            "nonterminal": [{"total_count": 1, "jobs": [dict(job, status="queued")]}],
        }
        for name, pages in cases.items():
            with self.subTest(name=name):
                evidence, unavailable = EXPORT.capture_job_evidence(
                    [sample()], lambda *a, **k: pages
                )
                self.assertEqual(evidence[0]["job_pages"], [])
                self.assertEqual(unavailable, [{"run_id": 1, "reason": "job_evidence_unavailable"}])

        pages = [
            {"total_count": 2, "jobs": [job]},
            {"total_count": 2, "jobs": [other]},
        ]
        evidence, unavailable = EXPORT.capture_job_evidence([sample()], lambda *a, **k: pages)
        self.assertEqual(evidence[0]["job_pages"], pages)
        self.assertEqual(unavailable, [])

    def test_observed_cohort_does_not_certify_complete_history(self):
        start = datetime(2026, 12, 8, tzinfo=timezone.utc)
        end = datetime(2026, 12, 9, tzinfo=timezone.utc)
        pages = [[{"number": 10, "created_at": "2026-12-08T00:00:00Z"}]]
        snapshot = EXPORT.capture_pr_snapshot(start, end, [sample()], [], lambda *a, **k: pages[0])
        self.assertEqual(len(snapshot["prs"][0]["runs"]), 1)
        self.assertFalse(snapshot["cohort_complete"])
        self.assertIsNone(REPORT.report(snapshot)["first_pass_rate"])


    def test_pr_snapshot_stops_after_crossing_cohort_start(self):
        start = datetime(2026, 12, 8, tzinfo=timezone.utc)
        end = datetime(2026, 12, 9, tzinfo=timezone.utc)
        pages = [
            [{"number": n, "created_at": "2026-12-08T00:00:00Z"} for n in range(1, 101)],
            [{"number": n, "created_at": "2026-12-07T23:59:59Z"} for n in range(101, 201)],
        ]
        calls = []

        def get(endpoint, paginate=False):
            self.assertFalse(paginate)
            self.assertIn("sort=created&direction=desc", endpoint)
            calls.append(endpoint)
            self.assertTrue(endpoint.endswith(f"&page={len(calls)}"))
            return pages[len(calls) - 1]

        snapshot = EXPORT.capture_pr_snapshot(start, end, [sample()], [], get)
        self.assertEqual(len(calls), 2)
        self.assertEqual(len(snapshot["prs"]), 100)
        self.assertEqual(snapshot["pr_pages"], pages)
        self.assertFalse(snapshot["cohort_complete"])
        self.assertEqual(len(snapshot["prs"][9]["runs"]), 1)

    def test_pr_snapshot_rejects_unsorted_pages(self):
        start = datetime(2026, 12, 8, tzinfo=timezone.utc)
        end = datetime(2026, 12, 9, tzinfo=timezone.utc)
        page = [
            {"number": 1, "created_at": "2026-12-07T00:00:00Z"},
            {"number": 2, "created_at": "2026-12-08T00:00:00Z"},
        ]
        with self.assertRaisesRegex(ValueError, "not sorted"):
            EXPORT.capture_pr_snapshot(start, end, [], [], lambda *a, **k: page)


if __name__ == "__main__":
    unittest.main()
