"""Read-only probe of dated official Hiyoshi catchment daily precipitation."""

import argparse
import calendar
import datetime as dt
import hashlib
import json
import re
import subprocess
import tempfile
import unicodedata
import urllib.request
from pathlib import Path

from nexus_core import JST, UTC
from nexus_records import build_record

URL = "https://www.water.go.jp/kansai/hiyoshi/html/damdata/olddata/2026.pdf"
DOC = "https://www.water.go.jp/kansai/hiyoshi/html/damdata/damdata.html"
LOC = {"id": "jwa-hiyoshi-catchment", "name": "日吉ダム上流域", "kind": "basin"}
NUM = r"\d+(?:\.\d+)?"


def parse(text, now, digest):
    rows = []
    seen = set()
    for page in text.split("\f"):
        page = unicodedata.normalize("NFKC", page)
        if not page.strip():
            continue
        month = re.findall(r"2026年\s*\(令和8年\)\s*(\d{1,2})月\s*日吉ダム諸量", page)
        if len(month) != 1 or "流域平均雨量" not in page or "[mm]" not in page.replace(" ", ""):
            raise ValueError("unexpected year/month or rainfall column")
        month = int(month[0])
        if month in seen or not 1 <= month <= 12:
            raise ValueError("duplicate or invalid month")
        seen.add(month)
        days = set()
        for line in page.splitlines():
            parts = line.split()
            if len(parts) != 7 or not all(re.fullmatch(NUM, x) for x in parts):
                continue
            day = dt.date(2026, month, int(parts[0]))
            if day in days or day >= now.astimezone(JST).date():
                raise ValueError("duplicate or incomplete observation day")
            days.add(day)
            rain = float(parts[-1])
            if not 0 <= rain <= 2000:
                raise ValueError("rainfall range")
            rows.append(
                build_record(
                    "jwa_hiyoshi_rain_probe",
                    "RIV.04",
                    day,
                    "DERIVED",
                    rain,
                    "mm",
                    now,
                    digest,
                    URL,
                    LOC,
                    "PROVISIONAL_SOURCE_BULLETIN",
                    docs_url=DOC,
                    attribution="独立行政法人水資源機構 日吉ダム管理所",
                    adapter_version="riv-basin-rain-probe-1",
                    raw=parts[-1],
                    extra={"definition": "原典公表の日別流域平均雨量・日吉ダム上流域"},
                )
            )
        if len(days) > calendar.monthrange(2026, month)[1]:
            raise ValueError("unexpected day count")
    if not rows:
        raise ValueError("no valid rainfall rows")
    return rows


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--all", action="store_true")
    args = parser.parse_args()
    req = urllib.request.Request(URL, headers={"User-Agent": "NEXUS public basin report probe/1"})
    with urllib.request.urlopen(req, timeout=30) as response:
        if response.status != 200 or response.geturl() != URL:
            raise ValueError("unexpected source response")
        raw = response.read(8_000_001)
    if len(raw) > 8_000_000 or not raw.startswith(b"%PDF-"):
        raise ValueError("invalid source PDF")
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "source.pdf"
        path.write_bytes(raw)
        result = subprocess.run(
            ["pdftotext", "-layout", str(path), "-"],
            check=True,
            capture_output=True,
            timeout=20,
        )
    rows = parse(
        result.stdout.decode("utf-8"), dt.datetime.now(UTC), hashlib.sha256(raw).hexdigest()
    )
    sample = [r for r in rows if r["local_date"] == "2026-11-15"]
    if len(sample) != 1 or sample[0]["value_numeric"] != 47.4:
        raise ValueError("visually checked source sample mismatch")
    if not args.all:
        print("valid dated basin rainfall records:", len(rows))
    print(json.dumps(rows if args.all else sample, ensure_ascii=False, indent=2, allow_nan=False))


if __name__ == "__main__":
    main()
