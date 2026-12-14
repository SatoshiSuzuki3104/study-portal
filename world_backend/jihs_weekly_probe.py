"""Read-only JIHS weekly CSV evidence probe; not a disease-value adapter."""

import argparse
from collections import Counter
import csv
import datetime as dt
import hashlib
import io
import json
from pathlib import Path
import urllib.request

MAX_BYTES = 16 * 1024 * 1024
ROOT = "https://id-info.jihs.go.jp/surveillance/idwr/provisional"


def source_url(year, week):
    dt.date.fromisocalendar(year, week, 1)
    return f"{ROOT}/{year}/{week:02d}/{year}-{week:02d}-teiten.csv"


def inspect(raw):
    if not raw or len(raw) > MAX_BYTES:
        raise ValueError("empty or oversized response")
    if raw.lstrip().startswith(b"<"):
        raise ValueError("HTML/XML instead of CSV")
    for encoding in ("utf-8-sig", "cp932"):
        try:
            decoded = raw.decode(encoding, errors="strict")
            break
        except UnicodeDecodeError:
            continue
    else:
        raise ValueError("unsupported encoding")
    if "\x00" in decoded or decoded.lstrip().startswith("<"):
        raise ValueError("unexpected content")
    rows = list(csv.reader(io.StringIO(decoded, newline=""), strict=True))
    nonempty = [row for row in rows if any(cell.strip() for cell in row)]
    if len(nonempty) < 2 or max(map(len, nonempty)) < 2:
        raise ValueError("not a tabular CSV")
    return {
        "sha256": hashlib.sha256(raw).hexdigest(),
        "bytes": len(raw),
        "encoding": encoding,
        "row_count": len(rows),
        "column_histogram": dict(sorted(Counter(map(len, rows)).items())),
        "first_rows": rows[:12],
        "semantic_validation": "not_performed",
    }


def fetch(url):
    request = urllib.request.Request(url, headers={"User-Agent": "NEXUS research CSV probe"})
    with urllib.request.urlopen(request, timeout=30) as response:
        if response.status != 200 or response.geturl() != url:
            raise ValueError("unexpected response or redirect")
        return response.read(MAX_BYTES + 1)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--year", type=int, required=True)
    parser.add_argument("--week", type=int, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    url = source_url(args.year, args.week)
    evidence = inspect(fetch(url))
    evidence.update(
        source_url=url,
        requested_year=args.year,
        requested_week=args.week,
        fetched_at=dt.datetime.now(dt.timezone.utc).isoformat(),
    )
    args.output.write_text(json.dumps(evidence, ensure_ascii=False, indent=2), encoding="utf-8")
    print("CSV structural evidence written; disease values not validated")


if __name__ == "__main__":
    main()
