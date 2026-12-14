#!/usr/bin/env python3
"""Read-only, deliberately scoped contract index; not a parser or deployment audit."""

import argparse
from collections import defaultdict
import json
import re
import subprocess
import sys
from urllib.parse import quote

PATHS = (
    "cloud.js",
    "frontend/world/observation-repository.js",
    "nexus-ai/server.cjs",
    "supabase/functions/nexus-ai-insight/index.ts",
    "tests/fixtures/isolated_study_portal_schema.sql",
    "world_backend/collect.py",
    "world_backend/migration_502.sql",
    "world_backend/nexus_ai_quota.sql",
    "world_backend/setup.sql",
)
SQL = re.compile(
    r"^\s*create\s+(table|(?:or\s+replace\s+)?function)\s+(?:if\s+not\s+exists\s+)?([a-z_][\w]*(?:\.[a-z_][\w]*)?)\s*\(",
    re.I | re.M,
)
ENDPOINT = re.compile(
    r"""['"]((?:/(?:auth|rest|functions)/v1/|/v1/)[^'"\s]*|rpc/[a-z_][a-z_0-9]*)['"]"""
)


def git(root, *args):
    return subprocess.run(
        ["git", "-C", root, *args], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE
    ).stdout


def scan(path, source):
    rows = []
    if path.endswith(".sql"):
        clean = re.sub(r"--[^\n]*", lambda m: " " * len(m[0]), source)
        for m in SQL.finditer(clean):
            start = m.start() + re.search("create", m[0], re.I).start()
            rows.append(
                dict(
                    kind="table" if m[1].lower() == "table" else "rpc",
                    name=m[2],
                    line=clean.count("\n", 0, start) + 1,
                )
            )
    else:
        for m in ENDPOINT.finditer(source):
            rows.append(
                dict(
                    kind="dynamic" if m[1].endswith(("/v1/", "=eq.")) else "literal",
                    name=m[1],
                    line=source.count("\n", 0, m.start()) + 1,
                )
            )
    return rows


def snapshot(root, ref):
    sha = git(root, "rev-parse", "--verify", "--end-of-options", ref + "^{commit}").decode().strip()
    files = []
    for path in PATHS:
        scope = "fixture" if path.startswith("tests/") else "source"
        try:
            blob = git(root, "rev-parse", "--verify", f"{sha}:{path}").decode().strip()
            source = git(root, "cat-file", "blob", blob).decode("utf-8")
            files.append(dict(path=path, scope=scope, blob=blob, rows=scan(path, source)))
        except (subprocess.CalledProcessError, UnicodeError):
            files.append(dict(path=path, scope=scope, blob=None, rows=[], status="unknown"))
    return dict(commit=sha, files=files)


def grouped(rows):
    result = defaultdict(list)
    for row in rows:
        result[row["kind"], row["name"]].append(row["line"])
    return result


def compare(old, new):
    a, b = ({x["path"]: x for x in s["files"]} for s in (old, new))
    result = []
    for path in sorted(a.keys() | b.keys()):
        p, q = a.get(path), b.get(path)
        if not p or not q or not p["blob"] or not q["blob"]:
            result.append(dict(path=path, status="unknown", changes=[]))
            continue
        x, y = grouped(p["rows"]), grouped(q["rows"])
        changes = []
        for kind, name in sorted(x.keys() | y.keys()):
            before, after = x.get((kind, name), []), y.get((kind, name), [])
            if before == after:
                continue
            status = (
                "added"
                if not before
                else "removed"
                if not after
                else "count_changed"
                if len(before) != len(after)
                else "line_moved"
            )
            changes.append(dict(kind=kind, name=name, status=status, before=before, after=after))
        result.append(
            dict(
                path=path,
                status="unchanged" if p["blob"] == q["blob"] else "source_changed_review",
                changes=changes,
            )
        )
    return result


def escape(value):
    return str(value).replace("|", r"\|").replace("\n", " ").replace("\r", " ")


def markdown(snap, repo_url):
    lines = [
        "# Static API / DB contract index",
        "",
        f"Commit: `{snap['commit']}`",
        "",
        "Fixed scope; source declarations and fixture only. Not a deployment or permission audit.",
        "",
        "| Kind | Name | Evidence | Scope |",
        "|---|---|---|---|",
    ]
    for file in sorted(snap["files"], key=lambda f: f["path"]):
        path = file["path"]
        if not file["blob"]:
            lines.append(f"| unknown | unreadable | {escape(path)} | {file['scope']} |")
            continue
        for row in file["rows"]:
            label = f"{path}:{row['line']}"
            link = f"{repo_url.rstrip('/')}/blob/{snap['commit']}/{quote(path, safe='/')}#L{row['line']}"
            lines.append(
                f"| {row['kind']} | {escape(row['name'])} | [{label}]({link}) | {file['scope']} |"
            )
    return "\n".join(lines)


def check_document(root, current, path, repo_url):
    """Verify committed generated index and its reviewed source snapshot; no writes."""
    result = dict(head=current["commit"], document=path, baseline=None, changed_paths=[])
    if (
        not path.startswith("docs/")
        or not path.endswith(".md")
        or any(part in ("", ".", "..") for part in path.split("/"))
    ):
        return dict(result, status="unknown", reason="invalid_document_path"), 2
    try:
        raw = git(root, "show", f"{current['commit']}:{path}").decode("utf-8")
        refs = re.findall(r"^Commit: `([0-9a-f]{40}|[0-9a-f]{64})`$", raw, re.M)
        if len(refs) != 1:
            return dict(result, status="unknown", reason="invalid_baseline"), 2
        baseline = snapshot(root, refs[0])
        result["baseline"] = baseline["commit"]
        git(root, "merge-base", "--is-ancestor", baseline["commit"], current["commit"])
    except (subprocess.CalledProcessError, UnicodeError):
        return dict(result, status="unknown", reason="document_or_ancestor_unavailable"), 2
    changes = compare(baseline, current)
    if any(x["status"] == "unknown" for x in changes):
        return dict(result, status="unknown", reason="source_unavailable"), 2
    result["changed_paths"] = [x["path"] for x in changes if x["status"] != "unchanged"]
    # Accept the CLI's single trailing newline, not arbitrary document alterations.
    expected = markdown(baseline, repo_url) + "\n"
    result["document_matches_baseline"] = raw == expected
    if not result["document_matches_baseline"] or result["changed_paths"]:
        return dict(result, status="review_required"), 1
    return dict(result, status="current"), 0


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--root", default=".")
    p.add_argument("--ref", default="HEAD")
    p.add_argument("--base")
    p.add_argument("--check-doc", metavar="PATH", help="Check a committed generated Markdown index")
    p.add_argument("--format", choices=["json", "markdown"], default="json")
    p.add_argument("--repo-url", default="https://github.com/SatoshiSuzuki3104/study-portal")
    args = p.parse_args()
    if args.check_doc and (args.base or args.format != "json"):
        p.error("--check-doc cannot be combined with --base or Markdown output")
    if args.base and args.format == "markdown":
        p.error("--base requires JSON format")
    try:
        current = snapshot(args.root, args.ref)
        old = snapshot(args.root, args.base) if args.base else None
    except (subprocess.CalledProcessError, UnicodeError):
        print("Cannot resolve requested local Git commit.", file=sys.stderr)
        return 2
    if args.check_doc:
        result, status = check_document(args.root, current, args.check_doc, args.repo_url)
        print(json.dumps(result, ensure_ascii=False, indent=2, sort_keys=True))
        return status
    if old:
        result = dict(base=old["commit"], head=current["commit"], files=compare(old, current))
    else:
        result = current
    print(
        markdown(current, args.repo_url)
        if args.format == "markdown"
        else json.dumps(result, ensure_ascii=False, indent=2, sort_keys=True)
    )
    return (
        2
        if any(not f["blob"] for s in [current] + ([old] if old else []) for f in s["files"])
        else 0
    )


if __name__ == "__main__":
    sys.exit(main())
