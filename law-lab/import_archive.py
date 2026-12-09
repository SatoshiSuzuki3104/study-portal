"""Verify a pinned LAW LAB evidence ZIP and prepare a static original tree."""

import argparse
import hashlib
import json
import re
import zipfile
from pathlib import Path

LAW_ID = re.compile(r"[0-9A-Z]{15}")
FILE_NAME = re.compile(r"[a-f0-9]{64}\.json")
MAX_EXPANDED = 128 * 1024 * 1024


def digest(data):
    return hashlib.sha256(data).hexdigest()


def tree_digest(node):
    return digest(
        json.dumps(node, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()
    )


def prepare(archive, expected_sha256):
    if digest(archive.read_bytes()) != expected_sha256:
        raise ValueError("archive hash mismatch")
    output = {}
    with zipfile.ZipFile(archive) as source:
        infos = source.infolist()
        names = {item.filename for item in infos}
        if len(names) != len(infos) or sum(item.file_size for item in infos) > MAX_EXPANDED:
            raise ValueError("duplicate or oversized archive")
        report = json.loads(source.read("report.json"))
        seen = set()
        for result in report["results"]:
            law_id = result["lawId"]
            if not LAW_ID.fullmatch(law_id) or law_id in seen:
                raise ValueError("invalid or duplicate law ID")
            seen.add(law_id)
            if result["status"] != "provider-response-not-editor-reviewed":
                raise ValueError("source acquisition incomplete")
            raw = source.read(f"{law_id}/original.json")
            index = json.loads(source.read(f"{law_id}/index.json"))
            manifest = json.loads(source.read(f"{law_id}/projection/manifest.json"))
            tree = json.loads(raw)["law_full_text"]
            if not (
                digest(raw) == result["rawSha256"] == index["rawSha256"] == manifest["rawSha256"]
                and tree_digest(tree) == index["treeSha256"]
                and law_id == index["lawId"] == manifest["lawId"]
                and result["revisionId"] == index["revisionId"] == manifest["revisionId"]
                and index["entries"] == manifest["entries"]
                and result["articleCount"] == index["articleCount"] == manifest["articleCount"]
            ):
                raise ValueError("source identity mismatch")
            entry_by_file = {}
            expected_main = {}
            for entry in index["entries"]:
                filename = digest(entry["path"].encode()) + ".json"
                if filename in entry_by_file:
                    raise ValueError("duplicate projection path")
                entry_by_file[filename] = entry
                if entry["tag"] == "Article" and "/MainProvision[" in entry["path"]:
                    number = entry["number"]
                    if number in expected_main:
                        raise ValueError("duplicate main article")
                    expected_main[number] = filename
            if expected_main != manifest["mainArticles"]:
                raise ValueError("main article index mismatch")
            prefix = f"{law_id}/projection/"
            present = {name[len(prefix) :] for name in names if name.startswith(prefix)}
            if present != {*entry_by_file, "manifest.json"}:
                raise ValueError("projection coverage mismatch")
            for filename, entry in entry_by_file.items():
                if not FILE_NAME.fullmatch(filename):
                    raise ValueError("invalid projection name")
                content = source.read(prefix + filename)
                shard = json.loads(content)
                if not (
                    shard["lawId"] == law_id
                    and shard["revisionId"] == manifest["revisionId"]
                    and shard["entry"] == entry
                    and tree_digest(shard["tree"]) == entry["sha256"]
                ):
                    raise ValueError("projection integrity mismatch")
                output[f"{law_id}/{filename}"] = content
            manifest.update(
                {
                    "publicationStatus": "complete-projection",
                    "mainArticleCount": len(expected_main),
                    "publishedArticleCount": len(expected_main),
                    "archiveSha256": expected_sha256,
                }
            )
            output[f"{law_id}/manifest.json"] = json.dumps(
                manifest, ensure_ascii=False, separators=(",", ":")
            ).encode()
        if len(seen) != 5:
            raise ValueError("expected five laws")
    return output


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, required=True)
    parser.add_argument("--sha256", required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    output = prepare(args.archive, args.sha256)
    args.output.mkdir(parents=True, exist_ok=False)
    for relative, content in output.items():
        path = args.output / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)
    print(f"Prepared {len(output)} verified files; no Git or database writes")


if __name__ == "__main__":
    main()
