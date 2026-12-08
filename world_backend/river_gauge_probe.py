"""Read-only Hirakata official hourly gauge probe. No imputation or database writes."""

import datetime as dt
import hashlib
import html
import json
import re
import unicodedata
import urllib.request
from decimal import Decimal

from nexus_core import JST, UTC, iso
from nexus_records import build_record

URL = "https://www.kkr.mlit.go.jp/yodogawa/bousai/suii_pop/21.html"
LOC = {"id": "mlit-306041286606090", "name": "淀川・枚方水位観測所", "kind": "station"}


def clean(text):
    text = html.unescape(re.sub(r"<[^>]+>", "", text))
    return unicodedata.normalize("NFKC", text).strip().replace("−", "-")


def parse(page, now, digest):
    if "枚方(ひらかた)水位観測所" not in re.sub(r"\s+", "", clean(page)):
        raise ValueError("wrong station")
    compact = re.sub(r"\s+", "", clean(page))
    thresholds = re.search(
        r"氾濫注意水位(\d+(?:\.\d+)?)m避難判断水位(\d+(?:\.\d+)?)m"
        r"氾濫危険水位(\d+(?:\.\d+)?)m",
        compact,
    )
    if thresholds is None:
        raise ValueError("official gauge thresholds absent")
    caution, evacuation, danger = map(Decimal, thresholds.groups())
    if not 0 < caution < evacuation < danger:
        raise ValueError("invalid official threshold ordering")
    tables = re.findall(r"<table\b[^>]*>(.*?)</table>", page, re.S | re.I)
    candidates = []
    for table in tables:
        text = re.sub(r"\s+", "", clean(table))
        if "時刻" in text and "水位(m)" in text:
            candidates.append(table)
    if len(candidates) != 2:
        raise ValueError("expected hourly and ten-minute water level tables")
    today = now.astimezone(JST).date()
    current = None
    points = {}
    last = None
    for tr in re.findall(r"<tr\b[^>]*>(.*?)</tr>", candidates[0], re.S | re.I):
        cells = [clean(v) for v in re.findall(r"<td\b[^>]*>(.*?)</td>", tr, re.S | re.I)]
        if not cells:
            continue
        if len(cells) not in (2, 3):
            raise ValueError("unexpected hourly table columns")
        match = re.fullmatch(r"(?:(\d{1,2})/(\d{1,2})\s*)?(\d{1,2}):00", cells[0])
        if not match:
            raise ValueError("unexpected hourly timestamp")
        month, day, hour = match.groups()
        if month:
            choices = [
                today - dt.timedelta(days=i)
                for i in range(4)
                if (today - dt.timedelta(days=i)).month == int(month)
                and (today - dt.timedelta(days=i)).day == int(day)
            ]
            if len(choices) != 1:
                raise ValueError("stale or ambiguous gauge date")
            current = choices[0]
        if current is None:
            raise ValueError("missing initial date")
        stamp = dt.datetime.combine(current, dt.time(int(hour)), JST)
        if stamp > now or (last is not None and stamp - last != dt.timedelta(hours=1)):
            raise ValueError("unexpected hourly sequence")
        last = stamp
        value = re.fullmatch(r"(-?\d+(?:\.\d+)?)\s*[↑↓→]?", cells[1])
        if value:
            number = Decimal(value[1])
            if not -30 <= number <= 40:
                raise ValueError("gauge range")
            points[stamp] = number
    if not points:
        raise ValueError("no observed values")
    rows = []
    for day in sorted({stamp.date() for stamp in points}):
        stamp = max(stamp for stamp in points if stamp.date() == day)
        specs = [("RIV.01", points[stamp], "OBS", "日内最新の正時水位")]
        # Gauge-only threshold comparison, not JMA Kikikuru or evacuation advice.
        level = points[stamp]
        stage = sum(level >= threshold for threshold in (caution, evacuation, danger))
        specs.append(("RIV.15", stage, "DERIVED", "枚方水位基準との比較・キキクルではない"))
        for metric, value, kind, definition in specs:
            rows.append(
                build_record(
                    "mlit_hirakata_gauge_probe",
                    metric,
                    day,
                    kind,
                    float(value),
                    "区分" if metric == "RIV.15" else "m",
                    now,
                    digest,
                    URL,
                    LOC,
                    "PROVISIONAL_HOURLY",
                    docs_url="https://www1.river.go.jp/cgi-bin/SiteInfo.exe?ID=306041286606090",
                    attribution="国土交通省近畿地方整備局淀川河川事務所",
                    adapter_version="riv-gauge-probe-2",
                    extra={
                        "observed_at": iso(stamp),
                        "definition": definition,
                        "datum": "枚方観測所固有の公表水位基準",
                        "hourly_samples": (
                            [
                                {"at": iso(t), "value": float(v), "raw_hash": digest}
                                for t, v in sorted(points.items())
                                if t.date() == day
                            ]
                            if metric == "RIV.01"
                            else None
                        ),
                        "gauge_thresholds_m": [float(caution), float(evacuation), float(danger)]
                        if metric == "RIV.15"
                        else None,
                        "stage_labels": ["注意水位未満", "注意", "避難判断", "危険"]
                        if metric == "RIV.15"
                        else None,
                    },
                )
            )
    return rows


def main():
    req = urllib.request.Request(URL, headers={"User-Agent": "NEXUS official gauge probe/1"})
    with urllib.request.urlopen(req, timeout=30) as response:
        if response.status != 200 or response.geturl() != URL:
            raise ValueError("unexpected source response")
        raw = response.read(1_000_001)
        charset = response.headers.get_content_charset() or "utf-8"
    if len(raw) > 1_000_000:
        raise ValueError("response too large")
    rows = parse(raw.decode(charset), dt.datetime.now(UTC), hashlib.sha256(raw).hexdigest())
    print(json.dumps(rows, ensure_ascii=False, indent=2, allow_nan=False))


if __name__ == "__main__":
    main()
