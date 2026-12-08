"""Read-only first-pass CI metrics from an explicit JSON history export.

Run: python scripts/ci_quality_report.py history.json
Tests: python -m doctest scripts/ci_quality_report.py

Input: {"cohort_start": ISO timestamp, "cohort_end": ISO timestamp,
"cohort_complete": bool, "prs": [{"number": int, "history_complete": bool,
"runs": [{"id": int, "created_at": ISO timestamp, "attempt": int,
"status": str, "conclusion": str or null, "failed_steps": [str]}]}]}.
Export only main-target NEXUS quality gate pull_request runs. Include PRs
without runs. A complete history must cover all runs from PR creation and
the original attempt, not just the latest HEAD or rerun.
"""

import argparse
from collections import Counter
from datetime import datetime
import json
from pathlib import Path

STEP_CATEGORIES = {
    "Formatting and naming baseline": "style",
    "Collector workflow inventory": "workflow_inventory",
    "Configuration naming and alias compatibility": "configuration",
    "Browser entrypoint parity": "generated_bundle",
    "Catalog parity": "catalog",
    "World view smoke test (no live DB)": "browser",
    "Frontend unit tests": "unit",
    "Python syntax": "syntax",
    "JavaScript syntax": "syntax",
    "Run current provider suites in isolated processes": "provider_fixture",
}


def first_result(pr):
    """Never replace an earlier failed attempt with a later success.

    >>> first_result({"history_complete": False, "runs": []})[0]
    'unknown'
    >>> first_result({"history_complete": True, "runs": []})[0]
    'not_run'
    >>> run = {"id": 1, "created_at": "2026-12-08T00:00:00Z", "attempt": 2}
    >>> first_result({"history_complete": True, "runs": [run]})[0]
    'unknown'
    >>> original = dict(run, attempt=1, status="completed", conclusion="failure")
    >>> retry = dict(run, status="completed", conclusion="success")
    >>> first_result({"history_complete": True, "runs": [retry, original]})[0]
    'failure'
    """
    if pr["history_complete"] is not True:
        return "unknown", []
    runs = pr["runs"]
    if not runs:
        return "not_run", []

    def run_order(row):
        return datetime.fromisoformat(row["created_at"]), row["id"]

    earliest_run = min(runs, key=run_order)
    earliest = earliest_run["id"]
    initial = [row for row in runs if row["id"] == earliest and row["attempt"] == 1]
    if len(initial) != 1:
        return "unknown", []
    run = initial[0]
    if run["status"] != "completed":
        return "pending", []
    conclusion = run.get("conclusion")
    if not conclusion:
        return "unknown", []
    if conclusion == "success":
        return "success", []
    if conclusion == "cancelled":
        return "cancelled", []
    if conclusion == "skipped":
        return "skipped", []
    if conclusion == "failure":
        failed_steps = run.get("failed_steps", [])
        categories = {STEP_CATEGORIES.get(step, "unclassified") for step in failed_steps}
        return "failure", sorted(categories or {"unclassified"})
    return "other_non_success", []


def report(snapshot):
    """Keep unknown histories separate and require complete coverage for the target.

    >>> run = {"id": 1, "created_at": "2026-12-08T00:00:00Z", "attempt": 1}
    >>> ok = dict(run, status="completed", conclusion="success")
    >>> bad = dict(run, status="completed", conclusion="failure",
    ...            failed_steps=["Formatting and naming baseline", "unmapped"])
    >>> prs = [{"number": n, "history_complete": True, "runs": [ok]}
    ...        for n in range(1, 21)]
    >>> prs[-1]["runs"] = [bad]
    >>> snapshot = {"cohort_start": "2026-12-01T00:00:00Z",
    ...             "cohort_end": "2026-12-09T00:00:00Z",
    ...             "cohort_complete": True, "prs": prs}
    >>> result = report(snapshot)
    >>> result["first_pass_rate"], result["target_met"]
    (0.95, True)
    >>> result["failed_step_categories"]
    {'style': 1, 'unclassified': 1}
    >>> prs[0]["history_complete"] = False
    >>> incomplete = report(snapshot)
    >>> incomplete["target_met"] is None
    True
    >>> incomplete["first_pass_rate"] is None
    True
    >>> round(incomplete["observed_completed_first_attempt_success_rate"], 2)
    0.95
    >>> report(dict(snapshot, cohort_complete=False))["first_pass_rate"] is None
    True
    >>> prs[-1]["runs"] = [dict(run, status="queued")]
    >>> report(snapshot)["counts"]["pending"]
    1
    >>> report(dict(snapshot, prs=[]))["first_pass_rate"] is None
    True
    """
    start = datetime.fromisoformat(snapshot["cohort_start"])
    end = datetime.fromisoformat(snapshot["cohort_end"])
    if start.tzinfo is None or end.tzinfo is None or start >= end:
        raise ValueError("Cohort requires ordered, timezone-aware boundaries")
    prs = snapshot["prs"]
    if len({pr["number"] for pr in prs}) != len(prs):
        raise ValueError("Duplicate PR numbers")
    counts = Counter()
    categories = Counter()
    for pr in prs:
        status, failures = first_result(pr)
        counts[status] += 1
        categories.update(failures)
    completed_keys = ("success", "failure", "cancelled", "skipped", "other_non_success")
    completed = sum(counts[key] for key in completed_keys)
    rate = counts["success"] / completed if completed else None
    incomplete = any(counts[key] for key in ("unknown", "not_run", "pending"))
    history_complete = snapshot["cohort_complete"] is True and not incomplete
    eligible = history_complete and completed >= 20
    return {
        "cohort_start": snapshot["cohort_start"],
        "cohort_end": snapshot["cohort_end"],
        "pr_count": len(prs),
        "counts": dict(sorted(counts.items())),
        "completed_first_attempts": completed,
        "observed_completed_first_attempt_success_rate": rate,
        "observed_rate_scope": "completed first attempts in the supplied PR records; may be an incomplete cohort",
        "first_pass_rate": rate if history_complete else None,
        "first_pass_rate_complete": history_complete,
        "target": 0.95,
        "target_evaluable": eligible,
        "target_met": rate >= 0.95 if eligible else None,
        "failed_step_categories": dict(sorted(categories.items())),
        "scope": "PR first workflow attempt; not production data verification",
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path)
    args = parser.parse_args()
    data = json.loads(args.snapshot.read_text(encoding="utf-8"))
    print(json.dumps(report(data), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
