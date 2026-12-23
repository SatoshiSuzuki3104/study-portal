"""Stage a previously hash-verified complete projection without changing Git refs."""

import argparse
import json
from pathlib import Path

from import_archive import prepare

ROOT = Path(__file__).parent
ARCHIVE_SHA = "9cf5b22c2b1ea1bdc6a09e89e0d24f092e8fb946abfe124f69c76a3b54a11724"


def install(archive, root=ROOT):
    audit_path = root / "source-audit.json"
    audit = json.loads(audit_path.read_text(encoding="utf-8"))
    if audit.get("archiveSha256") != ARCHIVE_SHA:
        raise ValueError("audit archive identity mismatch")
    projection = prepare(archive, ARCHIVE_SHA)
    expected = {row["lawId"]: row for row in audit["lawCounts"]}
    if len(projection) != 1596 or len(expected) != 5:
        raise ValueError("unexpected projection count")
    destination = root / "original"
    published = []
    for law_id, counts in expected.items():
        prefix = f"{law_id}/"
        manifest = json.loads(projection[prefix + "manifest.json"])
        if (
            manifest["mainArticleCount"] != counts["mainArticles"]
            or manifest["articleCount"] != counts["articleElements"]
            or len(manifest["entries"]) != counts["projectionEntries"]
            or manifest["publicationStatus"] != "complete-projection"
        ):
            raise ValueError("audit count mismatch")
        published.append({"lawId": law_id, "numbers": list(manifest["mainArticles"])})
    for path in destination.rglob("*"):
        if path.is_symlink():
            raise ValueError("symlink not allowed")
        if not path.is_file():
            continue
        relative = path.relative_to(destination).as_posix()
        if relative not in projection:
            raise ValueError("existing original missing from projection")
        if path.name == "manifest.json":
            old = json.loads(path.read_bytes())
            new = json.loads(projection[relative])
            if (
                old["lawId"] != new["lawId"]
                or old["revisionId"] != new["revisionId"]
                or old["rawSha256"] != new["rawSha256"]
                or any(
                    new["mainArticles"].get(number) != filename
                    for number, filename in old["mainArticles"].items()
                )
                or any(entry not in new["entries"] for entry in old["entries"])
            ):
                raise ValueError("existing manifest mismatch")
        elif path.read_bytes() != projection[relative]:
            raise ValueError("existing original byte mismatch")
    # All checks above complete before any writes.
    for relative, raw in projection.items():
        target = destination / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(raw)
    audit["published"] = published
    audit["publishedArticleCount"] = sum(len(row["numbers"]) for row in published)
    audit["publishedProjectionEntries"] = len(projection) - len(published)
    audit_path.write_text(json.dumps(audit, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Staged 5 laws, 901 main articles, 1591 projection entries. Editorial review pending.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", required=True, type=Path)
    args = parser.parse_args()
    install(args.archive)


if __name__ == "__main__":
    main()
