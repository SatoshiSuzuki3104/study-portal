"""Fixed official Kyoto-area river sample: turbidity and conductivity, read-only."""

import datetime as dt
import hashlib
import json
import re
import subprocess
import tempfile
import unicodedata
import urllib.request
from pathlib import Path

from nexus_core import JST, UTC, iso
from nexus_records import build_record

DOC = "https://www.kkr.mlit.go.jp/yodogawa/know/summary/quality/wq-data.html"
URL = DOC.rsplit("/", 1)[0] + "/nb3uba0000001jjy-att/a1762217965154.pdf"
SOURCE = "mlit_katsura_quality_probe"
LOC = {"id": "katsura-togetsukyo", "name": "桂川・渡月橋流心", "kind": "station"}


def row(text, pattern, count):
    matches = re.findall(r"(?m)^[ \t]*" + pattern + r"[ \t]+(.+)$", text)
    if len(matches) != 1:
        raise ValueError("missing or ambiguous row: " + pattern)
    tokens = matches[0].split()
    if len(tokens) != count:
        raise ValueError("unexpected column count: " + pattern)
    return tokens


def parse(text, digest, now):
    text = unicodedata.normalize("NFKC", text)
    compact = re.sub(r"\s", "", text)
    if "淀川(京都市域)" not in compact or "令和7年9月" not in compact:
        raise ValueError("wrong report scope")
    if "渡月橋西大橋宮前橋" not in compact:
        raise ValueError("column order changed")
    dates = row(text, r"採水日\s+年月日", 3)
    times = row(text, r"K1\s+A1\s+採水時刻\s+時\s*:\s*分", 3)
    turbidity = row(text, r"K242\s+G2\s+濁度\s+度", 3)
    conductivity = row(text, r"K1302\s+X2\s+導電率\s*\(電気伝導率\)\s+mS/m", 3)
    day = dt.datetime.strptime(dates[0], "%Y/%m/%d").date()
    if day != dt.date(2025, 9, 3):
        raise ValueError("fixed source sample date changed")
    sample_time = dt.datetime.strptime(times[0], "%H:%M").time()
    observed = dt.datetime.combine(day, sample_time, JST)
    values = [
        ("RIV.12", float(turbidity[0]), "度", "OBS", LOC, 0, 100000),
        ("RIV.14", float(conductivity[0]), "mS/m", "OBS", LOC, 0, 100000),
    ]
    records = []
    for metric, value, unit, kind, location, lower, upper in values:
        if not lower <= value <= upper or observed > now:
            raise ValueError("invalid value or time")
        records.append(
            build_record(
                SOURCE,
                metric,
                day,
                kind,
                value,
                unit,
                now,
                digest,
                URL,
                location,
                "PROVISIONAL_MONTHLY_SAMPLE",
                docs_url=DOC,
                attribution="国土交通省 近畿地方整備局 淀川河川事務所",
                adapter_version="riv-quality-probe-1",
                extra={
                    "sample_at": iso(observed),
                    "observed_at": iso(observed) if kind == "OBS" else None,
                    "period_label": str(day),
                    "definition": "採水時点の測定値・桂川の観測地点",
                },
            )
        )
    return records


def main():
    req = urllib.request.Request(URL, headers={"User-Agent": "NEXUS monthly report probe/1"})
    with urllib.request.urlopen(req, timeout=30) as response:
        if response.status != 200 or response.geturl() != URL:
            raise ValueError("unexpected PDF response")
        raw = response.read(1_000_001)
    if len(raw) > 1_000_000 or not raw.startswith(b"%PDF-"):
        raise ValueError("invalid PDF")
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "source.pdf"
        path.write_bytes(raw)
        result = subprocess.run(
            ["pdftotext", "-f", "1", "-l", "1", "-layout", str(path), "-"],
            check=True,
            capture_output=True,
            timeout=20,
        )
    rows = parse(
        result.stdout.decode("utf-8"), hashlib.sha256(raw).hexdigest(), dt.datetime.now(UTC)
    )
    # Visually checked original table: 2025-09-03, Togetsukyo first column.
    expected = [1.5, 13.3]
    if [r["value_numeric"] for r in rows] != expected:
        raise ValueError("fixed report does not match visually checked reference")
    print(json.dumps(rows, ensure_ascii=False, indent=2, allow_nan=False))


if __name__ == "__main__":
    main()
