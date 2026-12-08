"""Summarize a captured GitHub Actions run sample without network access.

Usage: python scripts/ci_run_metrics.py runs.json
Input: one REST list-runs response or a list of paginated responses.
The earliest observed PR run is not necessarily the PR's true first run.
Repeated attempts can replace older conclusions in the REST response.
"""

import argparse
from collections import Counter
import json
from pathlib import Path


def rate(counts):
    denominator = sum(counts.values())
    return round(100 * counts.get("success", 0) / denominator, 2) if denominator else None


def outcome(run):
    if run["status"] != "completed":
        return run["status"]
    return run.get("conclusion") or "unknown_completed"


def summarize(payload):
    pages = payload if isinstance(payload, list) else [payload]
    if not pages:
        raise ValueError("At least one response page is required")
    totals = set()
    unique = {}
    for page in pages:
        totals.add(page["total_count"])
        for run in page["workflow_runs"]:
            run_id = run["id"]
            revision = (run.get("run_attempt", 1), run["updated_at"])
            previous = unique.get(run_id)
            if previous is None or revision > previous[0]:
                unique[run_id] = (revision, run)
            elif revision == previous[0] and run != previous[1]:
                raise ValueError(f"Conflicting snapshots of run {run_id}")
    selected = [
        run
        for _, run in unique.values()
        if run["name"] == "NEXUS quality gate" and run["event"] == "pull_request"
    ]
    selected.sort(key=lambda run: (run["created_at"], run["id"]))
    states = Counter(outcome(run) for run in selected)
    completed = Counter(
        outcome(run) for run in selected if run["status"] == "completed"
    )
    observed = {}
    unlinked = 0
    for run in selected:
        links = run.get("pull_requests") or []
        if len(links) != 1 or links[0].get("base", {}).get("ref") != "main":
            unlinked += 1
            continue
        number = links[0]["number"]
        observed.setdefault(number, run)
    earliest = Counter(outcome(run) for run in observed.values())
    return {
        "scope": "captured run sample; not a complete first-pass PR metric",
        "sample_run_count": len(unique),
        "reported_total_counts": sorted(totals),
        "reported_count_matches_sample": totals == {len(unique)},
        "selected_run_count": len(selected),
        "selected_created_at_start": selected[0]["created_at"] if selected else None,
        "selected_created_at_end": selected[-1]["created_at"] if selected else None,
        "run_outcomes": dict(sorted(states.items())),
        "completed_run_count": sum(completed.values()),
        "completed_success_percent": rate(completed),
        "observed_main_pr_count": len(observed),
        "unlinked_or_ambiguous_selected_runs": unlinked,
        "earliest_observed_pr_outcomes": dict(sorted(earliest.items())),
        "earliest_observed_pr_run_attempt_gt_one": sum(
            run.get("run_attempt", 1) > 1 for run in observed.values()
        ),
        "true_first_pass_percent": None,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    args = parser.parse_args()
    try:
        report = summarize(json.loads(args.input.read_text(encoding="utf-8")))
    except (OSError, ValueError, KeyError, TypeError) as error:
        parser.error(str(error))
    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
