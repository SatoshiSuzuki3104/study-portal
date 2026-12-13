"""Read-only multi-law probe. Reports evidence, not editorial completion."""

import argparse
import datetime as dt
import json
from pathlib import Path

from export_original import write_projection
from fetch_original import LAW_ID, build_snapshot, fetch

CATALOG = Path(__file__).with_name("laws.json")
MAX_LAWS = 5


def validate_catalog(data):
    if data.get("schemaVersion") != 1 or not isinstance(data.get("laws"), list):
        raise ValueError("invalid catalog")
    seen = set()
    selected = []
    for law in data["laws"]:
        law_id = law["id"]
        if law_id in seen:
            raise ValueError("duplicate law ID")
        seen.add(law_id)
        if law["kind"] == "official-document":
            continue
        if law["kind"] != "egov" or not LAW_ID.fullmatch(law_id):
            raise ValueError("invalid API law ID")
        if law["source"] != "https://laws.e-gov.go.jp/law/" + law_id:
            raise ValueError("source mismatch")
        selected.append(law)
    if not 1 <= len(selected) <= MAX_LAWS:
        raise ValueError("unexpected API law count")
    return selected


def run_probe(data, output, downloader=fetch):
    laws = validate_catalog(data)
    output.mkdir(parents=True, exist_ok=False)
    results = []
    for law in laws:
        law_id = law["id"]
        result = {"lawId": law_id, "title": law["title"]}
        try:
            raw = downloader(law_id)
            fetched_at = dt.datetime.now(dt.timezone.utc)
            snapshot = build_snapshot(raw, law_id, fetched_at)
            folder = output / law_id
            folder.mkdir()
            (folder / "original.json").write_bytes(raw)
            (folder / "index.json").write_text(
                json.dumps(snapshot, ensure_ascii=False, indent=2), encoding="utf-8"
            )
            write_projection(raw, snapshot, folder / "projection")
            result.update(
                {
                    "status": "provider-response-not-editor-reviewed",
                    "revisionId": snapshot["revisionId"],
                    "articleCount": snapshot["articleCount"],
                    "enforcementDate": snapshot["enforcementDate"],
                    "rawSha256": snapshot["rawSha256"],
                }
            )
        except Exception as error:
            result.update({"status": "failed", "error": type(error).__name__, "detail": str(error)})
        results.append(result)
        print(json.dumps(result, ensure_ascii=False), flush=True)
    report = {"schemaVersion": 1, "results": results}
    (output / "report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    data = json.loads(CATALOG.read_text(encoding="utf-8"))
    report = run_probe(data, args.output)
    if any(result["status"] == "failed" for result in report["results"]):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
