"""Project checked local evidence into per-article JSON without publishing it."""

import argparse
import datetime as dt
import hashlib
import json
from pathlib import Path

from fetch_original import build_snapshot, digest, walk


def project(raw, index):
    rebuilt = build_snapshot(raw, index["lawId"], dt.datetime.fromisoformat(index["fetchedAt"]))
    if rebuilt != index:
        raise ValueError("evidence index mismatch")
    tree = json.loads(raw)["law_full_text"]
    entries = {entry["path"]: entry for entry in index["entries"]}
    payloads = {}
    lookup = {}
    for node, path in walk(tree, ("Law[1]",)):
        key = "/".join(path)
        if key not in entries:
            continue
        entry = entries[key]
        if digest(node) != entry["sha256"]:
            raise ValueError("article hash mismatch")
        filename = hashlib.sha256(key.encode()).hexdigest() + ".json"
        if filename in payloads:
            raise ValueError("duplicate projection filename")
        payloads[filename] = {
            "lawId": index["lawId"],
            "revisionId": index["revisionId"],
            "entry": entry,
            "tree": node,
        }
        if entry["tag"] == "Article" and any(p.startswith("MainProvision[") for p in path):
            number = entry["number"]
            if not isinstance(number, str) or not number or number in lookup:
                raise ValueError("missing or duplicate main article number")
            lookup[number] = filename
    if len(payloads) != len(entries):
        raise ValueError("projection is incomplete")
    manifest = {
        "schemaVersion": 1,
        "status": index["status"],
        "lawId": index["lawId"],
        "revisionId": index["revisionId"],
        "enforcementDate": index["enforcementDate"],
        "fetchedAt": index["fetchedAt"],
        "rawSha256": index["rawSha256"],
        "articleCount": index["articleCount"],
        "mainArticles": lookup,
        "entries": index["entries"],
    }
    return manifest, payloads


def write_projection(raw, index, output):
    manifest, payloads = project(raw, index)
    output.mkdir(parents=True, exist_ok=False)
    for filename, payload in payloads.items():
        (output / filename).write_text(
            json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
        )
    (output / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--evidence", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    raw = (args.evidence / "original.json").read_bytes()
    index = json.loads((args.evidence / "index.json").read_text(encoding="utf-8"))
    write_projection(raw, index, args.output)


if __name__ == "__main__":
    main()
