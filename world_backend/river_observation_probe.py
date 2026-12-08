"""Read-only JWA bulletin probe. Never writes DB or fills missing values."""

import argparse
import datetime as dt
import hashlib
import json
import re
import subprocess
import tempfile
import unicodedata
import urllib.request
from decimal import Decimal
from pathlib import Path

from nexus_core import JST, UTC, iso
from nexus_records import build_record

URL = "https://www.water.go.jp/kansai/kansai/html/suigen/kassui.pdf"
DOC = "https://www.water.go.jp/kansai/"
SOURCE = "jwa_river_probe"
VERSION = "riv-probe-2"
NUM = r"(?:[-△▲]\s*)?(?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)(?:\.[0-9]+)?"


def normalize(text):
    return unicodedata.normalize("NFKC", text).replace("−", "-").replace("－", "-")


def numeric(s):
    return Decimal(re.sub(r"\s|,", "", s).replace("△", "-").replace("▲", "-"))


def unique_row(text, label, count):
    # The map on the left of the PDF can precede the table cell on the same line.
    # Match the exact right-hand table suffix, never numbers on other lines.
    pattern = (
        r"(?:^|[ \t]{2,})"
        + label
        + r"[ \t]+"
        + r"[ \t]+".join("(" + NUM + ")" for _ in range(count))
        + r"[ \t]*$"
    )
    matches = [
        match.groups()
        for line in text.splitlines()
        if (match := re.search(pattern, line)) is not None
    ]
    if len(matches) != 1:
        raise ValueError("expected exactly one labeled table row: " + label)
    return [numeric(v) for v in matches[0]]


def parse(text, now, digest):
    text = normalize(text)
    dates = set(re.findall(r"(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日\s*0\s*時\s*現在", text))
    headers = ("貯水量", "貯水率", "放流量", "琵琶湖", "前日水位", "当日水位", "6時")
    compact = re.sub(r"\s", "", text)
    if len(dates) != 1 or not all(h in compact for h in headers):
        raise ValueError("missing unambiguous report date or table headers")
    day = dt.date(*map(int, dates.pop()))
    today = now.astimezone(JST).date()
    if not dt.timedelta(0) <= today - day <= dt.timedelta(days=7):
        raise ValueError("future or stale bulletin; never relabel as today")
    level, volume, rate, _, _, outflow = unique_row(text, r"日吉ダム", 6)
    previous, current, change = unique_row(text, r"琵\s*琶\s*湖", 3)
    if not (
        0 <= level <= 300
        and 0 <= volume <= 100000
        and 0 <= rate <= 100
        and 0 <= outflow <= 10000
        and -5 <= previous <= 5
        and -5 <= current <= 5
        and abs(current - previous - change) <= Decimal("0.01")
    ):
        raise ValueError("source ranges or lake difference inconsistent")
    dam = {"id": "jwa-hiyoshi", "name": "日吉ダム（桂川・淀川水系）", "kind": "dam"}
    lake = {"id": "jwa-biwako", "name": "琵琶湖（B.S.L.）", "kind": "lake"}
    specs = [
        ("RIV.06", current, "m", "OBS", lake, 6, "m", current, "6時水位・B.S.L."),
        ("RIV.07", current - previous, "m", "DERIVED", lake, 6, "m", change, "当日6時−前日6時"),
        ("RIV.08", volume * 1000, "m³", "DERIVED", dam, 0, "千m³", volume, "公表貯水量の単位換算"),
        ("RIV.09", rate, "%", "DERIVED", dam, 0, "%", rate, "公表貯水率・期別利水容量基準"),
        ("RIV.10", outflow, "m³/s", "OBS", dam, 0, "m³/s", outflow, "0時放流量・日平均ではない"),
    ]
    rows = []
    for metric, val, unit, kind, loc, hour, raw_unit, raw, definition in specs:
        observed = dt.datetime.combine(day, dt.time(hour), JST)
        if observed > now:
            raise ValueError("observation time in future")
        rows.append(
            build_record(
                SOURCE,
                metric,
                day,
                kind,
                float(val),
                unit,
                now,
                digest,
                URL,
                loc,
                "PROVISIONAL_SOURCE_BULLETIN",
                docs_url=DOC,
                attribution="独立行政法人水資源機構 淀川本部",
                adapter_version=VERSION,
                raw=str(raw),
                extra={
                    "raw_unit": raw_unit,
                    "observed_at": iso(observed),
                    "definition": definition,
                    "report_date": str(day),
                    "previous_lake_level_m": str(previous) if metric == "RIV.07" else None,
                },
            )
        )
    return rows


def selftest():
    fixture = """2026年12月8日 0時現在
貯水量 貯水率 放流量
日吉ダム 190.00 30,000 80.0 △ 0.5 5.20 4.20
【6時】 前日水位 当日水位 前日比
地図の文字  琵琶湖 -0.30 -0.25 0.05
"""
    now = dt.datetime(2026, 12, 8, 7, tzinfo=JST)
    rows = parse(fixture, now, "a" * 64)
    assert len(rows) == 5
    assert rows[2]["value_numeric"] == 30000000
    assert rows[1]["data_type"] == "DERIVED"
    for invalid in [
        fixture.replace("0.05", "0.25"),
        fixture.replace("30,000", ""),
        fixture.replace("2026年", "2025年"),
        fixture + "\n日吉ダム 190.00 30,000 80.0 0.5 5.20 4.20",
    ]:
        try:
            parse(invalid, now, "a" * 64)
        except ValueError:
            pass
        else:
            raise AssertionError("invalid data accepted")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--selftest", action="store_true")
    args = parser.parse_args()
    if args.selftest:
        selftest()
        print("synthetic parser tests passed")
        return
    req = urllib.request.Request(URL, headers={"User-Agent": "NEXUS public water bulletin probe/1"})
    with urllib.request.urlopen(req, timeout=30) as response:
        if response.status != 200 or response.geturl() != URL:
            raise ValueError("unexpected source response")
        raw = response.read(8_000_001)
    if len(raw) > 8_000_000 or not raw.startswith(b"%PDF-"):
        raise ValueError("invalid source PDF")
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "bulletin.pdf"
        path.write_bytes(raw)
        result = subprocess.run(
            ["pdftotext", "-f", "1", "-l", "1", "-layout", str(path), "-"],
            check=True,
            capture_output=True,
            timeout=20,
        )
    rows = parse(
        result.stdout.decode("utf-8"), dt.datetime.now(UTC), hashlib.sha256(raw).hexdigest()
    )
    print(json.dumps(rows, ensure_ascii=False, indent=2, allow_nan=False))


if __name__ == "__main__":
    main()
