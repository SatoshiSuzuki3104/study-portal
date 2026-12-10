"""Export real GitHub CI history and a standalone daily trend report.

Requires authenticated GitHub CLI (gh), read-only Actions access.
python scripts/ci_history_export.py --output-dir /tmp/nexus-ci
No repository, Actions settings or production data are modified.
"""

import argparse
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
import html
import json
from pathlib import Path
import statistics
import subprocess

if __package__:
    from .ci_job_metrics import collect_jobs
else:
    from ci_job_metrics import collect_jobs

REPO = "SatoshiSuzuki3104/study-portal"
WORKFLOW = "nexus-quality.yml"


def api(endpoint, paginate=False):
    command = ["gh", "api", endpoint]
    if paginate:
        command.extend(["--paginate", "--slurp"])
    result = subprocess.run(command, capture_output=True, text=True, check=False)
    if result.returncode:
        raise RuntimeError(f"GitHub API request failed: {endpoint}")
    return json.loads(result.stdout)


def original_attempt(run, get):
    if run.get("run_attempt") == 1:
        return run
    if not isinstance(run.get("run_attempt"), int) or run["run_attempt"] < 2:
        return None
    try:
        original = get(f"repos/{REPO}/actions/runs/{run['id']}/attempts/1")
    except (RuntimeError, ValueError):
        return None
    if original.get("id") != run["id"] or original.get("run_attempt") != 1:
        return None
    return original


def daily_trend(runs):
    """Group first attempts of RUNS, not first runs of PRs, by UTC creation date.

    >>> sample = {"created_at": "2026-12-08T01:00:00Z", "run_attempt": 1,
    ...           "status": "completed", "conclusion": "success"}
    >>> rows = daily_trend([sample, dict(sample, conclusion="failure")])
    >>> rows[0]["success_percent"], rows[0]["completed"]
    (50.0, 2)
    >>> daily_trend([dict(sample, status="queued")])[0]["success_percent"] is None
    True
    >>> daily_trend([dict(sample, run_attempt=None)])[0]["unknown"]
    1
    """
    groups = defaultdict(list)
    for run in runs:
        day = datetime.fromisoformat(run["created_at"]).astimezone(timezone.utc)
        groups[day.date().isoformat()].append(run)
    rows = []
    for day, group in sorted(groups.items()):
        counts = Counter()
        queue = []
        for run in group:
            if run.get("run_attempt") != 1:
                counts["unknown"] += 1
                continue
            if run.get("status") != "completed":
                counts["pending"] += 1
            elif not run.get("conclusion"):
                counts["unknown"] += 1
            else:
                counts[run["conclusion"]] += 1
            if run.get("run_started_at"):
                start = datetime.fromisoformat(run["run_started_at"])
                created = datetime.fromisoformat(run["created_at"])
                seconds = (start - created).total_seconds()
                if seconds >= 0:
                    queue.append(seconds)
        completed = len(group) - counts["pending"] - counts["unknown"]
        success_percent = round(100 * counts["success"] / completed, 2) if completed else None
        queue_median = statistics.median(queue) if queue else None
        rows.append(
            {
                "day": day,
                "runs": len(group),
                "completed": completed,
                "success": counts["success"],
                "pending": counts["pending"],
                "unknown": counts["unknown"],
                "cancelled": counts["cancelled"],
                "success_percent": success_percent,
                "queue_median_seconds": queue_median,
                "queue_sample_count": len(queue),
            }
        )
    return rows


def capture(start, end, get=api):
    endpoint = (
        f"repos/{REPO}/actions/workflows/{WORKFLOW}/runs"
        f"?event=pull_request&created={start}..{end}&per_page=100"
    )
    pages = get(endpoint, paginate=True)
    unique = {}
    conflicts = False
    totals = set()
    for page in pages:
        totals.add(page["total_count"])
        for run in page["workflow_runs"]:
            quality_gate = run.get("name") == "NEXUS quality gate"
            pull_request = run.get("event") == "pull_request"
            if not quality_gate or not pull_request:
                conflicts = True
                continue
            previous = unique.get(run["id"])
            if previous is not None and previous != run:
                conflicts = True
            unique[run["id"]] = run
    originals = []
    for run in unique.values():
        original = original_attempt(run, get)
        if original is None:
            original = {
                "id": run["id"],
                "created_at": run["created_at"],
                "pull_requests": run.get("pull_requests", []),
                "run_attempt": None,
            }
        originals.append(original)
    complete_count = totals == {len(unique)}
    coverage = bool(pages) and complete_count and len(unique) < 1000 and not conflicts
    unavailable = sum(run.get("run_attempt") != 1 for run in originals)
    return (
        pages,
        originals,
        {
            "scope": "observed workflow runs, attempt 1; not true first-pass PR rate",
            "window_utc": [start, end],
            "captured_at": datetime.now(timezone.utc).isoformat(),
            "reported_totals": sorted(totals),
            "listed_runs": len(unique),
            "list_coverage_verified": coverage,
            "unavailable_original_attempts": unavailable,
            "true_first_pass_pr_percent": None,
            "daily": daily_trend(originals),
        },
    )


def capture_job_evidence(originals, get=api):
    """Capture exact attempt-one job pages for ci_job_metrics.summarize.

    Failed requests remain explicit empty evidence; never substitute latest jobs.
    """
    evidence = []
    unavailable = []
    for run in originals:
        if run.get("run_attempt") != 1:
            unavailable.append({"run_id": run["id"], "reason": "original_attempt_unavailable"})
            continue
        pages = []
        if run.get("status") == "completed":
            endpoint = f"repos/{REPO}/actions/runs/{run['id']}/attempts/1/jobs?per_page=100"
            try:
                pages = get(endpoint, paginate=True)
                if not isinstance(pages, list) or not pages:
                    raise ValueError("Missing job pages")
                jobs, complete = collect_jobs(run, pages)
                if not complete or sum(len(page["jobs"]) for page in pages) != len(jobs):
                    raise ValueError("Incomplete or duplicate job evidence")
                if any(job.get("status") != "completed" for job in jobs):
                    raise ValueError("Job evidence is not terminal")
            except (RuntimeError, ValueError, KeyError, TypeError):
                pages = []
                unavailable.append({"run_id": run["id"], "reason": "job_evidence_unavailable"})
        evidence.append({"run": run, "job_pages": pages})
    return evidence, unavailable


def capture_pr_snapshot(start, end, originals, evidence, get=api):
    """Build an observed PR cohort without claiming historical completeness.

    REST pages cannot establish that deleted or unlinked historical runs never existed.
    """
    endpoint = (
        f"repos/{REPO}/pulls?state=all&base=main"
        "&sort=created&direction=desc&per_page=100"
    )
    pages = []
    prs = {}
    previous = None
    page_number = 1
    while True:
        page = get(f"{endpoint}&page={page_number}")
        if not isinstance(page, list) or len(page) > 100:
            raise ValueError("Invalid PR page")
        pages.append(page)
        for pr in page:
            created = datetime.fromisoformat(pr["created_at"])
            if previous is not None and created > previous:
                raise ValueError("PR pages are not sorted by descending creation time")
            previous = created
            if start <= created < end:
                number = pr["number"]
                prs[number] = {"number": number, "history_complete": False, "runs": []}
        # Once the ordered prefix crosses the cohort start, older pages cannot add PRs.
        # This is an observed prefix, not proof of a complete historical cohort.
        if len(page) < 100 or (previous is not None and previous < start):
            break
        page_number += 1
    jobs_by_run = {item["run"]["id"]: item["job_pages"] for item in evidence}
    unlinked = []
    link_diagnostics = []
    for run in originals:
        links = run.get("pull_requests") or []
        if len(links) != 1 or links[0].get("base", {}).get("ref") != "main":
            unlinked.append(run["id"])
            if not links:
                reason = "missing_pr_links"
            elif len(links) != 1:
                reason = "multiple_pr_links"
            else:
                reason = "non_main_or_missing_base"
            link_diagnostics.append({"run_id": run["id"], "reason": reason})
            continue
        number = links[0]["number"]
        if number not in prs:
            continue
        created = datetime.fromisoformat(run["created_at"])
        if not start <= created < end:
            continue
        failed_steps = set()
        for page in jobs_by_run.get(run["id"], []):
            for job in page["jobs"]:
                if job.get("conclusion") == "failure":
                    failed_steps.update(
                        step["name"]
                        for step in job.get("steps", [])
                        if step.get("conclusion") == "failure"
                    )
        prs[number]["runs"].append(
            {
                "id": run["id"],
                "created_at": run["created_at"],
                "attempt": run.get("run_attempt"),
                "status": run.get("status"),
                "conclusion": run.get("conclusion"),
                "failed_steps": sorted(failed_steps),
            }
        )
    return {
        "cohort_start": start.isoformat(),
        "cohort_end": end.isoformat(),
        "cohort_complete": False,
        "completeness_reason": "REST observations do not prove all historical runs are retained",
        "unlinked_run_ids": sorted(unlinked),
        "unlinked_diagnostics": sorted(link_diagnostics, key=lambda item: item["run_id"]),
        "unlinked_reason_counts": dict(
            sorted(Counter(item["reason"] for item in link_diagnostics).items())
        ),
        "prs": sorted(prs.values(), key=lambda pr: pr["number"]),
        "pr_pages": pages,
    }


def render(report):
    parts = [
        "<!doctype html><html lang='ja'><meta charset='utf-8'>",
        "<title>NEXUS CI daily trend</title>",
        "<style>body{font:16px system-ui;margin:2rem;color:#17202a}",
        "table{border-collapse:collapse;width:100%;max-width:1000px}",
        "td,th{padding:.6rem;border-bottom:1px solid #ddd;text-align:left}",
        "meter{width:180px}</style>",
        "<h1>NEXUS CI 日別推移</h1>",
        "<p>観測されたworkflow runの初回attempt。PRの真の初回合格率ではない。</p>",
        "<p>UTC日付。取消・skipは非成功完了。未確認・待機は別集計。</p>",
        f"<p>一覧件数照合: {html.escape(str(report['list_coverage_verified']))}</p>",
        "<table><tr><th>日付</th><th>完了/取得</th><th>成功率</th>",
        "<th>待機/不明</th><th>キュー中央値（秒）</th></tr>",
    ]
    for row in report["daily"]:
        rate = row["success_percent"]
        bar = "未確認"
        if rate is not None:
            bar = f'<meter min="0" max="100" value="{rate}"></meter> {rate}%'
        queue = row["queue_median_seconds"]
        queue_text = "未確認"
        if queue is not None:
            queue_text = f"{queue:g} (n={row['queue_sample_count']})"
        parts.append(
            f"<tr><td>{row['day']}</td><td>{row['completed']}/{row['runs']}</td>"
            f"<td>{bar}</td><td>{row['pending']}/{row['unknown']}</td>"
            f"<td>{queue_text}</td></tr>"
        )
    parts.append("</table></html>")
    return "\n".join(parts)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--days", type=int, default=7)
    parser.add_argument("--jobs", action="store_true", help="Capture exact attempt-one job pages")
    parser.add_argument("--prs", action="store_true", help="Export observed PR cohort")
    args = parser.parse_args()
    if not 1 <= args.days <= 30:
        parser.error("--days must be 1 through 30")
    today = datetime.now(timezone.utc).date()
    start = (today - timedelta(days=args.days - 1)).isoformat()
    try:
        pages, originals, report = capture(start, today.isoformat())
        args.output_dir.mkdir(parents=True, exist_ok=True)
        for name, data in (
            ("runs.json", pages),
            ("first_attempts.json", originals),
            ("daily.json", report),
        ):
            path = args.output_dir / name
            payload = json.dumps(data, ensure_ascii=False, indent=2)
            path.write_text(payload, encoding="utf-8")
        (args.output_dir / "daily.html").write_text(render(report), encoding="utf-8")
        if args.jobs or args.prs:
            evidence, unavailable = capture_job_evidence(originals)
            for name, data in (
                ("job_evidence.json", evidence),
                ("job_evidence_unavailable.json", unavailable),
            ):
                (args.output_dir / name).write_text(
                    json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8"
                )
        if args.prs:
            cohort_start = datetime.fromisoformat(start).replace(tzinfo=timezone.utc)
            cohort_end = datetime.now(timezone.utc)
            snapshot = capture_pr_snapshot(cohort_start, cohort_end, originals, evidence)
            (args.output_dir / "pr_snapshot.json").write_text(
                json.dumps(snapshot, ensure_ascii=False, indent=2), encoding="utf-8"
            )
    except (OSError, RuntimeError, ValueError, KeyError, TypeError) as error:
        parser.error(str(error))
    print(f"Captured {report['listed_runs']} runs; outputs: {args.output_dir}")


if __name__ == "__main__":
    main()
