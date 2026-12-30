"""Build the ORIGIN index from every commit reachable from the checked-out main."""

import json
import subprocess
import sys
from datetime import date, timedelta

from origin_summary import summaries


def git(*args):
    return subprocess.check_output(["git", *args], encoding="utf-8", errors="replace").strip()


def previous_notes(version):
    branch = "refs/remotes/origin/origin-history:history.json"
    result = subprocess.run(["git", "show", branch], capture_output=True)
    if result.returncode:
        return {}
    try:
        data = json.loads(result.stdout)
        if data.get("summaryVersion") == version:
            return {
                sha: note
                for _, entries in data["days"]
                for sha, _, _, note in entries
                if isinstance(note, str) and note
            }
    except (ValueError, KeyError, TypeError, AttributeError):
        pass
    return {}


def history():
    if git("rev-parse", "--is-shallow-repository") != "false":
        raise ValueError("ORIGIN requires full history")
    revision = git("rev-parse", "HEAD")
    rows = {}
    version = git("hash-object", "scripts/origin_summary.py")
    notes = previous_notes(version)
    commits = git("rev-list", revision).splitlines()
    notes.update(summaries([sha for sha in commits if sha not in notes]))
    # Keep the committer's local date, including commits on merged branches.
    log = git("log", "-z", "--format=%cs%x00%H%x00%P%x00%s%x00%b", revision)
    fields = iter(log.removesuffix("\0").split("\0"))
    for day, sha, parents, subject, body in zip(*[fields] * 5, strict=True):
        merge = " " in parents
        if merge and subject.startswith("Merge pull request #") and body.strip():
            subject = f"{body.strip().splitlines()[0]} · {subject}"
        rows.setdefault(day, []).append([sha, subject, merge, notes[sha]])
    if sum(map(len, rows.values())) != len(commits):
        raise ValueError("Incomplete history")
    current = date.fromisoformat(min(rows))
    last = date.fromisoformat(max(rows))
    days = []
    while current <= last:
        key = current.isoformat()
        days.append([key, rows.get(key, [])])
        current += timedelta(days=1)
    return {"revision": revision, "summaryVersion": version, "days": days}


if __name__ == "__main__":
    json.dump(history(), sys.stdout, ensure_ascii=False, separators=(",", ":"))
