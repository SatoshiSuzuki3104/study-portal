"""Read-only daily rainfall observation for the upper Katsura at Keihoku."""

import datetime as dt
import hashlib
import html
import json
import re
import unicodedata
import urllib.parse
import urllib.request

from nexus_core import JST, UTC
from nexus_records import build_record

BASE = "https://www.data.jma.go.jp/stats/etrn/view/daily_a1.php"
LOC = {"id": "jma-61251", "name": "京北（京都府・桂川上流）", "kind": "station"}


def clean(value):
    return html.unescape(re.sub(r"<[^>]+>", "", value)).strip()


def parse(page, day, now, digest, url):
    if day >= now.astimezone(JST).date():
        raise ValueError("daily observation not complete")
    title = re.sub(r"\s+", "", unicodedata.normalize("NFKC", clean(page)))
    if f"京北(京都府){day.year}年{day.month}月(日ごとの値)" not in title:
        raise ValueError("station or month mismatch")
    tables = re.findall(r'<table\b[^>]*\bid=["\x27]tablefix1["\x27][^>]*>(.*?)</table>', page, re.S)
    if len(tables) != 1:
        raise ValueError("daily observation table missing")
    table = tables[0]
    if not all(word in clean(table) for word in ("降水量", "合計", "(mm)")):
        raise ValueError("rainfall header mismatch")
    values = []
    for tr in re.findall(r"<tr\b[^>]*>(.*?)</tr>", table, re.S | re.I):
        cells = re.findall(r"<td\b[^>]*>(.*?)</td>", tr, re.S | re.I)
        if len(cells) == 15 and clean(cells[0]) == str(day.day):
            values.append(clean(cells[1]))
    if len(values) != 1 or not re.fullmatch(r"\d+(?:\.\d+)?", values[0]):
        raise ValueError("missing or quality-qualified rainfall; do not fill")
    value = float(values[0])
    if not 0 <= value <= 2000:
        raise ValueError("rainfall range")
    return build_record(
        "jma_keihoku_rain_probe",
        "RIV.05",
        day,
        "OBS",
        value,
        "mm",
        now,
        digest,
        url,
        LOC,
        "PROVISIONAL_DAILY",
        docs_url="https://www.data.jma.go.jp/stats/etrn/",
        attribution="気象庁",
        adapter_version="riv-rain-probe-1",
        raw=values[0],
        extra={"definition": "JST日降水量・桂川上流代表地点（流域平均ではない）"},
    )


def main():
    now = dt.datetime.now(UTC)
    day = now.astimezone(JST).date() - dt.timedelta(days=1)
    params = dict(prec_no=61, block_no="0928", year=day.year, month=day.month, day="", view="a1")
    url = BASE + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": "NEXUS public daily rainfall probe/1"})
    with urllib.request.urlopen(req, timeout=30) as response:
        if response.status != 200 or response.geturl() != url:
            raise ValueError("unexpected response")
        raw = response.read(2_000_001)
    if len(raw) > 2_000_000:
        raise ValueError("response too large")
    rows = []
    page = raw.decode("utf-8")
    digest = hashlib.sha256(raw).hexdigest()
    for offset in range(7):
        target = day - dt.timedelta(days=offset)
        if target.month != day.month:
            break
        try:
            rows.append(parse(page, target, now, digest, url))
        except ValueError as exc:
            if str(exc) != "missing or quality-qualified rainfall; do not fill":
                raise
    if not rows:
        raise ValueError("no valid observations in source window")
    print(json.dumps(rows, ensure_ascii=False, indent=2, allow_nan=False))


if __name__ == "__main__":
    main()
