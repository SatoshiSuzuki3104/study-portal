"""Read-only e-Gov v2 evidence collection; no database or publication writes."""

import argparse
import datetime as dt
import hashlib
import json
import re
import urllib.request
from pathlib import Path

BASE = "https://laws.e-gov.go.jp/api/2/law_data/"
LAW_ID = re.compile(r"[0-9A-Z]{15}")
MAX_BYTES = 32 * 1024 * 1024
INDEX_TAGS = {
    "Article",
    "Appdx",
    "AppdxTable",
    "AppdxStyle",
    "AppdxFig",
    "AppdxNote",
    "AppdxFormat",
}


def digest(value):
    encoded = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def source_url(law_id):
    if not LAW_ID.fullmatch(law_id):
        raise ValueError("invalid law ID")
    return BASE + law_id + "?response_format=json&law_full_text_format=json&json_format=full"


def walk(node, path=()):
    if not isinstance(node, dict) or not isinstance(node.get("tag"), str):
        raise ValueError("invalid law tree node")
    children = node.get("children", [])
    if not isinstance(children, list):
        raise ValueError("invalid law tree children")
    yield node, path
    counts = {}
    for child in children:
        if isinstance(child, str):
            continue
        if not isinstance(child, dict) or not isinstance(child.get("tag"), str):
            raise ValueError("invalid child")
        tag = child["tag"]
        counts[tag] = counts.get(tag, 0) + 1
        yield from walk(child, path + (f"{tag}[{counts[tag]}]",))


def text_content(node):
    return "".join(
        child if isinstance(child, str) else text_content(child)
        for child in node.get("children", [])
    )


def build_snapshot(raw, law_id, fetched_at):
    url = source_url(law_id)
    if not raw or len(raw) > MAX_BYTES:
        raise ValueError("empty or oversized response")
    if fetched_at.tzinfo is None:
        raise ValueError("timestamp must be offset-aware")
    response = json.loads(raw)
    info = response["law_info"]
    revision = response["revision_info"]
    tree = response["law_full_text"]
    if info["law_id"] != law_id:
        raise ValueError("law ID mismatch")
    revision_id = revision["law_revision_id"]
    if not isinstance(revision_id, str) or not revision_id.startswith(law_id + "_"):
        raise ValueError("revision ID mismatch")
    if tree.get("tag") != "Law":
        raise ValueError("full Law root required")
    if not any(
        child.get("tag") == "LawBody"
        for child in tree.get("children", [])
        if isinstance(child, dict)
    ):
        raise ValueError("LawBody missing")
    entries = []
    for node, path in walk(tree, ("Law[1]",)):
        if node["tag"] not in INDEX_TAGS:
            continue
        attrs = node.get("attr", {})
        if not isinstance(attrs, dict):
            raise ValueError("invalid attributes")
        scope = (
            "supplementary"
            if any(part.startswith("SupplProvision[") for part in path)
            else "main-or-appendix"
        )
        title = next(
            (
                text_content(child)
                for child in node.get("children", [])
                if isinstance(child, dict)
                and child.get("tag") in ("ArticleTitle", "AppdxTableTitle", "AppdxStyleTitle")
            ),
            "",
        )
        entries.append(
            {
                "path": "/".join(path),
                "tag": node["tag"],
                "number": attrs.get("Num"),
                "scope": scope,
                "title": title,
                "deleted": attrs.get("Delete") == "true",
                "sha256": digest(node),
            }
        )
    if not any(entry["tag"] == "Article" for entry in entries):
        raise ValueError("no articles found")
    return {
        "schemaVersion": 1,
        "status": "provider-response-not-editor-reviewed",
        "source": url,
        "fetchedAt": fetched_at.isoformat(),
        "lawId": law_id,
        "revisionId": revision_id,
        "enforcementDate": revision.get("amendment_enforcement_date"),
        "rawSha256": hashlib.sha256(raw).hexdigest(),
        "treeSha256": digest(tree),
        "articleCount": sum(entry["tag"] == "Article" for entry in entries),
        "entries": entries,
    }


def compare_snapshots(old, new):
    if old["lawId"] != new["lawId"]:
        raise ValueError("cannot compare different laws")
    before = {entry["path"]: entry["sha256"] for entry in old["entries"]}
    after = {entry["path"]: entry["sha256"] for entry in new["entries"]}
    return {
        "oldRevision": old["revisionId"],
        "newRevision": new["revisionId"],
        "treeChanged": old["treeSha256"] != new["treeSha256"],
        "addedPaths": sorted(after.keys() - before.keys()),
        "removedPaths": sorted(before.keys() - after.keys()),
        "changedPaths": sorted(
            key for key in before.keys() & after.keys() if before[key] != after[key]
        ),
        "requiresReview": old["treeSha256"] != new["treeSha256"]
        or old["revisionId"] != new["revisionId"],
    }


def fetch(law_id):
    url = source_url(law_id)
    request = urllib.request.Request(
        url,
        headers={"Accept": "application/json", "User-Agent": "NEXUS LAW LAB read-only evidence"},
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        if response.status != 200 or response.geturl() != url:
            raise ValueError("unexpected provider response")
        return response.read(MAX_BYTES + 1)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--law-id", required=True)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--previous", type=Path)
    args = parser.parse_args()
    raw = fetch(args.law_id)
    snapshot = build_snapshot(raw, args.law_id, dt.datetime.now(dt.timezone.utc))
    previous = json.loads(args.previous.read_text(encoding="utf-8")) if args.previous else None
    delta = compare_snapshots(previous, snapshot) if previous else None
    # Exclusive directory: never overwrite an existing evidence snapshot.
    args.output.mkdir(parents=True, exist_ok=False)
    (args.output / "original.json").write_bytes(raw)
    (args.output / "index.json").write_text(
        json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    if delta is not None:
        (args.output / "delta.json").write_text(
            json.dumps(delta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
    print(
        snapshot["lawId"],
        snapshot["revisionId"],
        snapshot["articleCount"],
        "articles; editorial review pending",
    )


if __name__ == "__main__":
    main()
