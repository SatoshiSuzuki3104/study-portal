"""Build the ORIGIN index from every commit reachable from the checked-out main."""

import json
import subprocess
import sys
from origin_summary import article_titles, changes, describe, release_notes
from datetime import date, timedelta


def git(*args):
    return subprocess.check_output(["git", *args], encoding="utf-8", errors="replace").strip()


def history():
    if git("rev-parse", "--is-shallow-repository") != "false":
        raise ValueError("ORIGIN requires full history")
    revision = git("rev-parse", "HEAD")
    rows = {}
    diffs = changes(revision)
    titles = article_titles()
    notes = release_notes(revision)
    # Keep the committer's local date, including commits on merged branches.
    log = git("log", "-z", "--format=%cs%x00%H%x00%P%x00%s%x00%b", revision)
    fields = iter(log.removesuffix("\0").split("\0"))
    for day, sha, parents, subject, body in zip(*[fields] * 5, strict=True):
        merge = " " in parents
        if merge and subject.startswith("Merge pull request #") and body.strip():
            subject = f"{body.strip().splitlines()[0]} · {subject}"
        rows.setdefault(day, []).append(
            [sha, subject, merge, describe(subject, merge, diffs[sha], titles, notes.get(sha))]
        )
    if sum(map(len, rows.values())) != int(git("rev-list", "--count", revision)):
        raise ValueError("Incomplete history")
    current = date.fromisoformat(min(rows))
    last = date.fromisoformat(max(rows))
    days = []
    while current <= last:
        key = current.isoformat()
        days.append([key, rows.get(key, [])])
        current += timedelta(days=1)
    return {"revision": revision, "days": days}


if __name__ == "__main__":
    json.dump(history(), sys.stdout, ensure_ascii=False, separators=(",", ":"))
