"""Audit captured Actions job pages, without network or repository writes.

Input: an array of objects with run (REST workflow run) and job_pages
(REST jobs-list responses from the exact run attempt). Capture all pages.
Usage: python scripts/ci_job_metrics.py evidence.json
Failed step labels are evidence of failure location, not root-cause diagnoses.
"""

import argparse
from collections import Counter
from datetime import datetime
import json
import math
from pathlib import Path
from statistics import median


def timestamp(value):
    if not isinstance(value, str):
        return None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None
    return parsed if parsed.tzinfo is not None else None


def duration(start, end):
    first, last = timestamp(start), timestamp(end)
    if first is None or last is None or last < first:
        return None
    return (last - first).total_seconds()


def distribution(values):
    ordered = sorted(values)
    return {
        "count": len(ordered),
        "median_seconds": median(ordered) if ordered else None,
        "p95_seconds_nearest_rank": ordered[math.ceil(len(ordered) * 0.95) - 1]
        if ordered
        else None,
    }


def collect_jobs(run, pages):
    jobs = {}
    totals = set()
    for page in pages:
        totals.add(page["total_count"])
        for job in page["jobs"]:
            if job["run_id"] != run["id"] or job.get("run_attempt") != run["run_attempt"]:
                raise ValueError("Job does not identify the selected run and exact attempt")
            previous = jobs.get(job["id"])
            if previous is not None and previous != job:
                raise ValueError("Conflicting job snapshots")
            jobs[job["id"]] = job
    complete = bool(jobs) and totals == {len(jobs)}
    return list(jobs.values()), complete


def executed_span(jobs):
    executed = [job for job in jobs if job.get("conclusion") != "skipped"]
    if not executed:
        return None
    intervals = []
    for job in executed:
        if (
            job["status"] != "completed"
            or duration(job.get("started_at"), job.get("completed_at")) is None
        ):
            return None
        intervals.append((timestamp(job["started_at"]), timestamp(job["completed_at"])))
    return (max(end for _, end in intervals) - min(start for start, _ in intervals)).total_seconds()


def summarize(evidence):
    seen = set()
    failed_jobs = Counter()
    failed_steps = Counter()
    queue_delays = []
    execution_spans = []
    selected = completed = covered = failed = failed_covered = no_failed_job = 0
    for item in evidence:
        run = item["run"]
        if run["name"] != "NEXUS quality gate" or run["event"] != "pull_request":
            continue
        key = (run["id"], run["run_attempt"])
        if key in seen:
            raise ValueError("Duplicate run attempt; combine pages before analysis")
        seen.add(key)
        selected += 1
        if run["run_attempt"] == 1:
            delay = duration(run.get("created_at"), run.get("run_started_at"))
            if delay is not None:
                queue_delays.append(delay)
        if run["status"] != "completed":
            continue
        completed += 1
        is_failure = run.get("conclusion") == "failure"
        failed += int(is_failure)
        jobs, complete = collect_jobs(run, item["job_pages"])
        if not complete or any(job["status"] != "completed" for job in jobs):
            continue
        covered += 1
        span = executed_span(jobs)
        if span is not None:
            execution_spans.append(span)
        if not is_failure:
            continue
        failed_covered += 1
        errors = [job for job in jobs if job.get("conclusion") == "failure"]
        no_failed_job += int(not errors)
        failed_jobs.update({job["name"] for job in errors})
        failed_steps.update(
            {
                (job["name"], step["name"])
                for job in errors
                for step in job.get("steps", [])
                if step.get("conclusion") == "failure"
            }
        )
    return {
        "scope": "supplied run attempts only; failure locations are not root causes",
        "selected_attempt_count": selected,
        "completed_attempt_count": completed,
        "completed_attempts_with_complete_job_evidence": covered,
        "failure_attempt_count": failed,
        "failure_attempts_with_complete_job_evidence": failed_covered,
        "failure_attempts_without_failed_job_label": no_failed_job,
        "failed_job_attempt_counts": dict(sorted(failed_jobs.items())),
        "failed_step_attempt_counts": [
            {"job": job, "step": step, "count": count}
            for (job, step), count in sorted(failed_steps.items())
        ],
        "first_attempt_creation_to_start": distribution(queue_delays),
        "completed_attempt_observed_job_span": distribution(execution_spans),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    args = parser.parse_args()
    try:
        data = json.loads(args.input.read_text(encoding="utf-8"))
        if not isinstance(data, list):
            raise ValueError("Expected an array of run evidence objects")
        report = summarize(data)
    except (OSError, ValueError, KeyError, TypeError) as error:
        parser.error(str(error))
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
