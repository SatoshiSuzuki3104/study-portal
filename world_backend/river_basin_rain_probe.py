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
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

from nexus_core import JST, UTC
from nexus_records import build_record

URL = "https://www.water.go.jp/kansai/hiyoshi/html/damdata/olddata/2026.pdf"
DOC = "https://www.water.go.jp/kansai/hiyoshi/html/damdata/damdata.html"
INDEX = DOC.rsplit("/", 1)[0] + "/olddata/past_data.html"
LOC = {"id": "jwa-hiyoshi-catchment", "name": "日吉ダム上流域", "kind": "basin"}
NUM = r"\d+(?:\.\d+)?"


class ArchiveLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            href = dict(attrs).get("href")
            if href:
                self.links.append(href)


def archive_years(page, today):
    parser = ArchiveLinks()
    parser.feed(page)
    years = {}
    for link in parser.links:
        url = urllib.parse.urljoin(INDEX, link)
        match = re.fullmatch(
            r"https://www\.water\.go\.jp/kansai/hiyoshi/html/damdata/olddata/(\d{4})\.pdf",
            url,
        )
        if match and 2005 <= int(match[1]) <= today.year:
            years[int(match[1])] = url
    if not years:
        raise ValueError("no published Hiyoshi annual archive")
    return years


def discover(now):
    request = urllib.request.Request(INDEX, headers={"User-Agent": "NEXUS basin archive/2"})
    with urllib.request.urlopen(request, timeout=30) as response:
        if response.status != 200 or response.geturl() != INDEX:
            raise ValueError("unexpected archive index response")
        raw = response.read(1_000_001)
        charset = response.headers.get_content_charset() or "utf-8"
    if len(raw) > 1_000_000:
        raise ValueError("archive index too large")
    return archive_years(raw.decode(charset, errors="replace"), now.astimezone(JST).date())


def parse(text, now, digest, year=2026, url=URL):
    rows = []
    seen = set()
    for page in text.split("\f"):
        page = unicodedata.normalize("NFKC", page)
        if not page.strip():
            continue
        month = re.findall(
            rf"{year}年\s*\(令和{year - 2018}年\)\s*(\d{{1,2}})月\s*日吉ダム諸量", page
        )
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
            day = dt.date(year, month, int(parts[0]))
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
                    url,
                    LOC,
                    "PROVISIONAL_SOURCE_BULLETIN",
                    docs_url=DOC,
                    attribution="独立行政法人水資源機構 日吉ダム管理所",
                    adapter_version="riv-basin-rain-probe-2",
                    raw=parts[-1],
                    extra={"definition": "原典公表の日別流域平均雨量・日吉ダム上流域"},
                )
            )
        if len(days) > calendar.monthrange(year, month)[1]:
            raise ValueError("unexpected day count")
    if not rows:
        raise ValueError("no valid rainfall rows")
    return rows


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--all", action="store_true")
    args = parser.parse_args()
    now = dt.datetime.now(UTC)
    years = discover(now)
    year = max(years)
    url = years[year]
    req = urllib.request.Request(url, headers={"User-Agent": "NEXUS public basin report probe/2"})
    with urllib.request.urlopen(req, timeout=30) as response:
        if response.status != 200 or response.geturl() != url:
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
    rows = parse(result.stdout.decode("utf-8"), now, hashlib.sha256(raw).hexdigest(), year, url)
    sample = [r for r in rows if r["local_date"] == "2026-11-15"]
    if year == 2026 and (len(sample) != 1 or sample[0]["value_numeric"] != 47.4):
        raise ValueError("visually checked source sample mismatch")
    if not args.all:
        print("valid dated basin rainfall records:", len(rows))
    selected = rows if args.all else sample or rows[-1:]
    print(json.dumps(selected, ensure_ascii=False, indent=2, allow_nan=False))


if __name__ == "__main__":
    main()
