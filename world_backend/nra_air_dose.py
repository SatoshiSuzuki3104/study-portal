"""Import NRA published 09:00–10:00 monitoring-post readings, never daily means."""

import argparse
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import unicodedata
import urllib.request

import collect as c
from nexus_core import JST, UTC, iso, number
from nexus_records import build_record

SOURCE = "nra_air_dose_obs"
VERSION = "nra-air-dose-1"
DOC = "https://radioactivity.nra.go.jp/ja/results/air-dose-level-survey/2026-09"
PREFIX = "https://radioactivity.nra.go.jp/cont/en/results/land/prefecture/air-dose-level-survey/"
REPORT = PREFIX + "192_20261126_20261202.pdf"
STATIONS = {
    25: ("Shiga", "Otsu", "滋賀県", "大津市"),
    26: ("Kyoto", "Kyoto", "京都府", "京都市"),
    27: ("Osaka", "Osaka", "大阪府", "大阪市"),
    28: ("Hyogo", "Kobe", "兵庫県", "神戸市"),
    29: ("Nara", "Nara", "奈良県", "奈良市"),
    30: ("Wakayama", "Wakayama", "和歌山県", "和歌山市"),
}
MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
NUM = r"\d+(?:\.\d+)?"


def report_dates(url):
    m = re.fullmatch(re.escape(PREFIX) + r"\d+_(\d{8})_(\d{8})\.pdf", url)
    if not m:
        raise ValueError("not an allowlisted NRA report URL")
    day, published = [dt.datetime.strptime(s, "%Y%m%d").date() for s in m.groups()]
    if published < day:
        raise ValueError("publication precedes observation")
    return day, published


def norm(text):
    return unicodedata.normalize("NFKC", text).replace("−", "-")


def parse_report(first, second, url, now, digest):
    day, published = report_dates(url)
    first, second = norm(first), norm(second)
    if published > now.astimezone(JST).date():
        raise ValueError("future publication")
    if not re.search(
        rf"\b{MONTHS[published.month-1]}\s+{published.day},\s*{published.year}\b", first
    ):
        raise ValueError("publication header mismatch")
    if not re.search(rf"\b{day.day}-{MONTHS[day.month-1]}\b", first):
        raise ValueError("observation header mismatch")
    if not re.search(r"9\s*-\s*10\s*am", first, re.I) or not re.search(
        r"[μµ]Sv\s*/\s*h", first
    ):
        raise ValueError("observation window or unit absent")
    if "47 prefectures" not in first or "47 prefectures" not in second:
        raise ValueError("unexpected report type")
    out = []
    for row_id, (pref, city, jp_pref, jp_city) in STATIONS.items():
        prefix = rf"^\s*{row_id}\s+.*?\[{pref}\s*\({city}\)\]"
        matches = [line for line in first.splitlines() if re.search(prefix, line)]
        if len(matches) != 1:
            raise ValueError("missing or duplicate table row: " + pref)
        # Require the range, separate height and reading columns. Remarks are rejected
        # conservatively rather than interpreting a footnote as a measurement.
        tail = re.split(r"\]", matches[0], maxsplit=1)[1].strip()
        row = re.fullmatch(
            rf"({NUM})\s*[~〜～]\s*({NUM})\s*(?:\(\s*\*1\s*\))?\s+({NUM})\s+({NUM})",
            tail,
        )
        if not row:
            raise ValueError("unknown or missing measurement row: " + pref)
        low, high, height, value = map(float, row.groups())
        if not (0 <= low <= high and number(height, 0.01, 200) and number(value, 0, 10000)):
            raise ValueError("out of range: " + pref)
        site_lines = [
            line for line in second.splitlines() if re.match(rf"^\s*{jp_pref}\s*\[{pref}\]", line)
        ]
        if len(site_lines) != 1:
            raise ValueError("missing or duplicate station metadata: " + pref)
        site = re.fullmatch(
            rf"\s*{jp_pref}\s*\[{pref}\]\s+(.+?)\s+({NUM})\s+({NUM})\s+({NUM})\s*",
            site_lines[0],
        )
        if not site or jp_city not in site[1]:
            raise ValueError("station location mismatch: " + pref)
        name, h, lat, lon = site[1], *map(float, site.groups()[1:])
        if h != height or not (24 <= lat <= 46 and 122 <= lon <= 146):
            raise ValueError("station height/coordinate mismatch: " + pref)
        start = dt.datetime.combine(day, dt.time(9), JST)
        end = start + dt.timedelta(hours=1)
        if end > now:
            raise ValueError("future observation")
        location = {
            "id": f"nra-air-dose:{pref.lower()}:{lat:.6f}:{lon:.6f}:{height:g}",
            "name": f"{jp_pref} {name}",
            "kind": "station",
            "region": jp_pref,
            "lat": lat,
            "lon": lon,
            "height_m": height,
            "timezone": "Asia/Tokyo",
        }
        record = build_record(
            SOURCE,
            "AIR.15",
            day,
            "OBS",
            value,
            "μSv/h",
            now,
            digest,
            url,
            location,
            "原子力規制委員会公表・9〜10時平均（日平均ではない）",
            docs_url=DOC,
            attribution="原子力規制委員会／都道府県報告",
            adapter_version=VERSION,
            coverage={"complete_time_window": False, "observed_hours": 1, "expected": 24},
            extra={
                "aggregation": "09:00–10:00 JST mean; not daily mean",
                "published_date_jst": published.isoformat(),
                "measurement_height_m": height,
                "raw_unit": "μSv/h",
                "source_conversion": "NRA report assumes 1 μGy/h = 1 μSv/h",
                "reported_normal_range": [low, high],
                "source_row": matches[0],
                "source_station_row": site_lines[0],
            },
            raw=row[4],
        )
        record["valid_from"], record["valid_to"] = iso(start), iso(end)
        out.append(record)
    return out


def download(url):
    report_dates(url)
    req = urllib.request.Request(url, headers={"User-Agent": "NEXUS radiation observation"})
    with c.OPENER.open(req, timeout=30) as response:
        raw = response.read(10_000_001)
        if response.status != 200 or len(raw) > 10_000_000 or not raw.startswith(b"%PDF-"):
            raise ValueError("invalid PDF response")
    return raw


def extract(raw):
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "report.pdf"
        path.write_bytes(raw)
        pages = []
        for page in (1, 2):
            pages.append(
                subprocess.run(
                    ["pdftotext", "-layout", "-f", str(page), "-l", str(page), str(path), "-"],
                    check=True,
                    capture_output=True,
                    text=True,
                    timeout=30,
                ).stdout
            )
    return pages


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--url", default=REPORT)
    p.add_argument("--mode", choices=["probe", "collect"], default="probe")
    p.add_argument("--evidence", default="nra_air_dose_evidence")
    args = p.parse_args()
    if args.mode == "collect" and os.getenv("WORLD_NRA_AIR_DOSE_ENABLED") != "true":
        p.error("WORLD_NRA_AIR_DOSE_ENABLED=true required")
    raw = download(args.url)
    now = dt.datetime.now(UTC)
    digest = hashlib.sha256(raw).hexdigest()
    folder = Path(args.evidence)
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "report.pdf").write_bytes(raw)
    first, second = extract(raw)
    (folder / "page1.txt").write_text(first, encoding="utf-8")
    (folder / "page2.txt").write_text(second, encoding="utf-8")
    rows = parse_report(first, second, args.url, now, digest)
    (folder / "records.json").write_text(
        json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print("validated official readings:", len(rows), "SHA256:", digest)
    if args.mode == "collect":
        accepted = json.loads(c.db_request("rpc/world500_ingest", {"p_rows": rows}))
        print("DB inserted/revised:", accepted)


if __name__ == "__main__":
    main()
