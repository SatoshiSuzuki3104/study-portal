"""Exercise timing, failure-location and evidence completeness rules."""

import importlib.util
from pathlib import Path
import unittest

SCRIPT = Path(__file__).resolve().parents[2] / "scripts" / "ci_job_metrics.py"
SPEC = importlib.util.spec_from_file_location("ci_job_metrics", SCRIPT)
METRICS = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(METRICS)


def run_evidence(*jobs, attempt=1, total=None, conclusion="failure"):
    return {
        "run": {
            "id": 10,
            "run_attempt": attempt,
            "name": "NEXUS quality gate",
            "event": "pull_request",
            "status": "completed",
            "conclusion": conclusion,
            "created_at": "2026-12-08T10:00:00Z",
            "run_started_at": "2026-12-08T10:00:15Z",
        },
        "job_pages": [{"total_count": len(jobs) if total is None else total, "jobs": list(jobs)}],
    }


def make_job(job_id, **changes):
    job = {
        "id": job_id,
        "run_id": 10,
        "run_attempt": 1,
        "name": "style-and-naming",
        "status": "completed",
        "conclusion": "failure",
        "started_at": "2026-12-08T10:00:20Z",
        "completed_at": "2026-12-08T10:01:20Z",
        "steps": [{"name": "Formatting and naming baseline", "conclusion": "failure"}],
    }
    job.update(changes)
    return job


class TestCiJobMetrics(unittest.TestCase):
    def test_parallel_jobs_use_elapsed_span_and_unique_labels(self):
        result = METRICS.summarize(
            [run_evidence(make_job(1), make_job(2, completed_at="2026-12-08T10:02:20Z"))]
        )
        self.assertEqual(result["completed_attempt_observed_job_span"]["median_seconds"], 120)
        self.assertEqual(result["first_attempt_creation_to_start"]["median_seconds"], 15)
        self.assertEqual(result["failed_job_attempt_counts"], {"style-and-naming": 1})
        self.assertEqual(result["failed_step_attempt_counts"][0]["count"], 1)

    def test_incomplete_pages_do_not_certify_failure_locations(self):
        result = METRICS.summarize([run_evidence(make_job(1), total=2)])
        self.assertEqual(result["failure_attempt_count"], 1)
        self.assertEqual(result["failure_attempts_with_complete_job_evidence"], 0)
        self.assertEqual(result["failed_job_attempt_counts"], {})
        self.assertIsNone(result["completed_attempt_observed_job_span"]["median_seconds"])

    def test_rerun_does_not_report_initial_queue_delay(self):
        result = METRICS.summarize([run_evidence(make_job(1, run_attempt=2), attempt=2)])
        self.assertEqual(result["first_attempt_creation_to_start"]["count"], 0)
        self.assertEqual(result["completed_attempt_observed_job_span"]["count"], 1)

    def test_attempt_mismatch_is_rejected(self):
        with self.assertRaises(ValueError):
            METRICS.summarize([run_evidence(make_job(1), attempt=2)])

    def test_invalid_timestamps_do_not_become_zero(self):
        result = METRICS.summarize([run_evidence(make_job(1, completed_at="invalid"))])
        self.assertIsNone(result["completed_attempt_observed_job_span"]["median_seconds"])
        self.assertEqual(result["failed_job_attempt_counts"], {"style-and-naming": 1})

    def test_cancelled_is_not_failure(self):
        result = METRICS.summarize(
            [run_evidence(make_job(1, conclusion="cancelled"), conclusion="cancelled")]
        )
        self.assertEqual(result["failure_attempt_count"], 0)
        self.assertEqual(result["failed_job_attempt_counts"], {})

    def test_empty_evidence_has_no_timing(self):
        result = METRICS.summarize([])
        self.assertIsNone(result["first_attempt_creation_to_start"]["p95_seconds_nearest_rank"])
        self.assertEqual(result["selected_attempt_count"], 0)

    def test_duplicate_attempt_is_rejected(self):
        item = run_evidence(make_job(1))
        with self.assertRaises(ValueError):
            METRICS.summarize([item, item])


if __name__ == "__main__":
    unittest.main()
