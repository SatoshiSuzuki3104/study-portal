"""JEPX day-ahead market daily means; no estimate or missing-slot substitution."""

import argparse
import csv
import datetime as dt
import hashlib
import io
import json
import os
import re
import unicodedata
import urllib.parse
import urllib.request
from decimal import Decimal, InvalidOperation
from pathlib import Path

from nexus_core import JST, UTC
from nexus_records import build_record

DOC = "https://www.jepx.jp/electricpower/market-data/spot/"
DOWNLOAD = "https://www.jepx.jp/_download.php"
SOURCE = "jepx_spot_daily"
UNIT = "円/kWh"
COLUMNS = {
    "PWR.19": "エリアプライス関西(円/kWh)",
    "PWR.20": "システムプライス(円/kWh)",
}
MAX_BYTES = 20_000_000


def normalize(value):
    return unicodedata.normalize("NFKC", value).strip()


def parse(raw, day, now):
    if day >= now.astimezone(JST).date():
        raise ValueError("only completed delivery days are accepted")
    try:
        decoded = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        decoded = raw.decode("cp932")
    reader = csv.reader(io.StringIO(decoded))
    header = [normalize(value) for value in next(reader, [])]
    required = ["受渡日", "時刻コード", *COLUMNS.values()]
    if any(header.count(name) != 1 for name in required):
        raise ValueError("missing or ambiguous JEPX header")
    indices = {name: header.index(name) for name in required}
    slots = {}
    for row in reader:
        if not row or not any(row):
            continue
        if len(row) != len(header):
            raise ValueError("unexpected CSV row width")
        stamp = normalize(row[indices["受渡日"]])
        if not re.fullmatch(r"\d{4}[/\-]\d{1,2}[/\-]\d{1,2}", stamp):
            raise ValueError("invalid delivery date")
        parsed_day = dt.date(*map(int, re.split(r"[/\-]", stamp)))
        if parsed_day != day:
            continue
        code = normalize(row[indices["時刻コード"]])
        if not re.fullmatch(r"\d{1,2}", code):
            raise ValueError("invalid half-hour slot")
        slot = int(code)
        if not 1 <= slot <= 48 or slot in slots:
            raise ValueError("duplicate or invalid half-hour slot")
        try:
            values = {
                metric: Decimal(normalize(row[indices[column]]))
                for metric, column in COLUMNS.items()
            }
        except InvalidOperation as exc:
            raise ValueError("missing or invalid market price") from exc
        if any(not v.is_finite() or abs(v) > 100000 for v in values.values()):
            raise ValueError("invalid market price range")
        slots[slot] = values
    if set(slots) != set(range(1, 49)):
        raise ValueError("incomplete delivery day: expected all 48 slots")
    digest = hashlib.sha256(raw).hexdigest()
    records = []
    for metric in COLUMNS:
        prices = [slots[slot][metric] for slot in range(1, 49)]
        mean = sum(prices) / Decimal(48)
        kansai = metric == "PWR.19"
        location = {
            "id": "jepx-kansai" if kansai else "jepx-system",
            "name": "JEPX 関西エリア" if kansai else "JEPX システム",
            "kind": "market",
            "timezone": "Asia/Tokyo",
        }
        records.append(
            build_record(
                SOURCE,
                metric,
                day,
                "DERIVED",
                float(mean),
                UNIT,
                now,
                digest,
                DOC,
                location,
                "COMPLETE_48_SLOTS",
                docs_url=DOC,
                attribution="一般社団法人 日本卸電力取引所（JEPX）",
                adapter_version="jepx-spot-1",
                coverage={"complete_time_window": True, "valid_slots": 48, "expected": 48},
                extra={
                    "aggregation": "48 half-hour clearing prices, arithmetic mean",
                    "delivery_date": day.isoformat(),
                    "price_column": COLUMNS[metric],
                    "time_code": list(range(1, 49)),
                    "prices": [str(value) for value in prices],
                    "download_endpoint": DOWNLOAD,
                    "not_volume_weighted": True,
                },
            )
        )
    return records


def fetch(day):
    year = day.year if day.month >= 4 else day.year - 1
    payload = urllib.parse.urlencode(
        {"dir": "spot_summary", "file": f"spot_summary_{year}.csv"}
    ).encode()
    request = urllib.request.Request(
        DOWNLOAD,
        data=payload,
        headers={"User-Agent": "NEXUS JEPX verification", "Referer": DOC},
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        raw = response.read(MAX_BYTES + 1)
        if response.status != 200 or response.geturl() != DOWNLOAD:
            raise ValueError("unexpected official download response")
    if not raw or len(raw) > MAX_BYTES:
        raise ValueError("invalid CSV size")
    return raw


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--date", type=dt.date.fromisoformat)
    parser.add_argument("--mode", choices=["probe", "collect"], default="probe")
    parser.add_argument("--evidence", type=Path, default=Path("jepx_evidence"))
    args = parser.parse_args()
    if args.mode == "collect" and os.getenv("WORLD_JEPX_ENABLED") != "true":
        parser.error("WORLD_JEPX_ENABLED=true required after usage terms review")
    now = dt.datetime.now(UTC)
    day = args.date or now.astimezone(JST).date() - dt.timedelta(days=1)
    rows = parse(fetch(day), day, now)
    args.evidence.mkdir(parents=True, exist_ok=True)
    (args.evidence / "records.json").write_text(
        json.dumps(rows, ensure_ascii=False, indent=2, allow_nan=False), encoding="utf-8"
    )
    print("Validated complete delivery day:", day, "records:", len(rows))
    if args.mode == "collect":
        import collect

        print("DB result:", collect.db_request("rpc/world500_ingest", {"p_rows": rows}).decode())


if __name__ == "__main__":
    main()
