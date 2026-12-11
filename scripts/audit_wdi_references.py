"""Read-only World Bank WDI source metadata audit. Not an applicability verdict."""

import concurrent.futures
import hashlib
import json
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "docs" / "wdi-reference-candidates.json"


def fetch(row):
    result = dict(row)
    try:
        request = urllib.request.Request(
            row["metadata_url"], headers={"User-Agent": "NEXUS-WDI-reference-audit/1.0"}
        )
        with urllib.request.urlopen(request, timeout=15) as response:
            raw = response.read(2_000_000)
        payload = json.loads(raw)
        item = next(
            x
            for x in payload[1]
            if x.get("id") == row["code"] and str(x.get("source", {}).get("id")) == "2"
        )
        if not item.get("name") or not item.get("sourceNote"):
            raise ValueError("missing title or definition")
        result.update(
            fetch_status="metadata_received",
            official_title=item["name"],
            official_definition=item["sourceNote"],
            official_source=item.get("sourceOrganization", ""),
            api_unit=item.get("unit", ""),
            response_sha256=hashlib.sha256(raw).hexdigest(),
        )
    except Exception as exc:
        result.update(fetch_status="metadata_unconfirmed", error=str(exc)[:200])
    return result


def main():
    rows = json.loads(MANIFEST.read_text(encoding="utf-8"))["candidates"]
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(fetch, rows))
    Path("wdi-reference-audit.json").write_text(
        json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    for result in results:
        print(
            result["id"],
            result["code"],
            result["fetch_status"],
            result.get("official_title", result.get("error", "")),
        )
    received = sum(x["fetch_status"] == "metadata_received" for x in results)
    print(f"METADATA_RECEIVED {received}/{len(results)}; applicability not evaluated")
    if received != len(results):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
