"""Verify the latest published Yodo monthly report without relabeling sample dates."""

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
from river_monthly_index import discover

DOC = "https://www.kkr.mlit.go.jp/yodogawa/know/summary/quality/wq-data.html"
URL = DOC.rsplit("/", 1)[0] + "/nb3uba0000001jjy-att/a1793165561460.pdf"
SOURCE = "mlit_yodo_sample_probe"
LOC = {"id": "yodo-hirakata-center", "name": "淀川・枚方大橋中央", "kind": "station"}
FLOW = {"id": "yodo-takahama", "name": "淀川・高浜観測所（H-Q暫定値）", "kind": "station"}


def row(text, pattern, count):
    matches = re.findall(r"(?m)^[ \t]*" + pattern + r"[ \t]+(.+)$", text)
    if len(matches) != 1:
        raise ValueError("missing or ambiguous row: " + pattern)
    tokens = matches[0].split()
    if len(tokens) != count:
        raise ValueError("unexpected column count: " + pattern)
    return tokens


def parse(text, digest, now, url=URL, report_month=(2026, 9)):
    text = unicodedata.normalize("NFKC", text)
    compact = re.sub(r"\s", "", text)
    year, month = report_month
    if "淀川(大阪府域)" not in compact or f"令和{year - 2018}年{month}月" not in compact:
        raise ValueError("wrong report scope")
    if "枚方大橋左岸枚方大橋中央枚方大橋右岸" not in compact:
        raise ValueError("column order changed")
    dates = row(text, r"採水日\s+年月日", 7)
    times = row(text, r"K1\s+A1\s+採水時刻\s+時\s*:\s*分", 7)
    temp = row(text, r"K9\s+A9\s+水温\s+°C", 7)
    ph = row(text, r"K21\s+B1\s+pH", 7)
    flow = row(text, r"K5\s+A5\s+流量\s+m3/sec", 4)
    if "H-Q式" not in compact or "高浜観測所" not in compact:
        raise ValueError("flow definition changed")
    if len(set(flow[:3])) != 1:
        raise ValueError("flow column consistency failed")
    day = dt.datetime.strptime(dates[1], "%Y/%m/%d").date()
    if (day.year, day.month) != report_month:
        raise ValueError("sample date does not match published report month")
    observed = dt.datetime.combine(day, dt.time.fromisoformat(times[1]), JST)
    values = [
        ("RIV.11", float(temp[1]), "℃", "OBS", LOC, -5, 50),
        ("RIV.13", float(ph[1]), "pH", "OBS", LOC, 0, 14),
        ("RIV.03", float(flow[1]), "m³/s", "DERIVED", FLOW, 0, 100000),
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
                url,
                location,
                "PROVISIONAL_MONTHLY_SAMPLE",
                docs_url=DOC,
                attribution="国土交通省 近畿地方整備局 淀川河川事務所",
                adapter_version="riv-sample-probe-2",
                extra={
                    "sample_at": iso(observed),
                    "observed_at": iso(observed) if kind == "OBS" else None,
                    "period_label": str(day),
                    "definition": "採水時点の測定値" if kind == "OBS" else "高浜観測所H-Q式暫定値",
                    "flow_measurement_time": None,
                },
            )
        )
    return records


def main():
    now = dt.datetime.now(UTC)
    url, month = discover("osaka", now.astimezone(JST).date())
    req = urllib.request.Request(url, headers={"User-Agent": "NEXUS monthly report probe/1"})
    with urllib.request.urlopen(req, timeout=30) as response:
        if response.status != 200 or response.geturl() != url:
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
        result.stdout.decode("utf-8"), hashlib.sha256(raw).hexdigest(), now, url, month
    )
    # Independently read source table (2026-09-02): center 29.5 C, pH 7.9, flow 161.81.
    expected = [29.5, 7.9, 161.81]
    if url == URL and [r["value_numeric"] for r in rows] != expected:
        raise ValueError("fixed report does not match visually checked reference")
    print(json.dumps(rows, ensure_ascii=False, indent=2, allow_nan=False))


if __name__ == "__main__":
    main()
