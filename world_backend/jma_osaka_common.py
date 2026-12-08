"""Shared JMA Osaka station metadata and daily table parsing."""

import re
from html.parser import HTMLParser

import collect as c
from jma_temperature_live import norm

SOURCE = "jma_osaka_daily"
ROOT = "https://www.data.jma.go.jp/stats/etrn/view/daily_s1.php"
DOC = "https://www.data.jma.go.jp/stats/etrn/index.php"
LOC = {
    "id": "jma-osaka-47772",
    "name": "気象庁 大阪観測所（47772）",
    "kind": "station",
    "timezone": "Asia/Tokyo",
    "region": "大阪府",
}
c.DOC[SOURCE] = DOC
c.ATTR[SOURCE] = "気象庁 過去の気象データ検索（日別値、後日訂正あり）"

# Exact documented column indices for the two distinct official layouts.
# A bare -- is an explicit no-phenomenon marker only for precipitation/snow.
FIELDS = {
    "main": {
        "WX.03": (6, "℃", -90, 65, 1),
        "WX.01": (7, "℃", -90, 65, 1),
        "WX.02": (8, "℃", -90, 65, 1),
        "WX.08": (9, "%", 0, 100, 1),
        "WX.12": (1, "hPa", 300, 1100, 1),
        "WX.13": (2, "hPa", 800, 1150, 1),
        "WX.15": (11, "m/s", 0, 150, 1),
        "WX.16": (12, "m/s", 0, 150, 1),
        "WX.17": (14, "m/s", 0, 150, 1),
        "WX.19": (3, "mm", 0, 2000, 1),
        "WX.20": (4, "mm", 0, 500, 1),
        "WX.22": (17, "cm", 0, 1000, 1),
        "WX.23": (18, "m", 0, 3000, 0.01),
        "WX.24": (16, "s", 0, 24, 3600),
        "WX.55": (10, "%", 0, 100, 1),
    },
    "detail": {
        "WX.11": (15, "hPa", 0, 100, 1),
        "WX.58": (3, "hPa", 800, 1150, 1),
    },
}
NO_PHENOMENON = {"WX.19", "WX.20", "WX.22", "WX.23"}


class DailyTable(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.rows = []
        self.row = None
        self.cell = None
        self.text = []

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.row = []
        elif tag in ("td", "th") and self.row is not None:
            self.cell = []

    def handle_data(self, data):
        self.text.append(data)
        if self.cell is not None:
            self.cell.append(data)

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None:
            self.row.append(norm("".join(self.cell)))
            self.cell = None
        elif tag == "tr" and self.row is not None:
            self.rows.append(self.row)
            self.row = None


def source_url(day, layout):
    view = "p1" if layout == "main" else "a2s"
    query = f"prec_no=62&block_no=47772&year={day.year}&month={day.month}&day=&view={view}"
    return f"{ROOT}?{query}"


def normal_value(raw, metric, spec):
    _, _, lo, hi, factor = spec
    if raw == "--" and metric in NO_PHENOMENON:
        return 0.0
    # Reject all qualified values, blanks and missing symbols, not just NaN.
    if not re.fullmatch(r"-?\d+(?:\.\d+)?", raw):
        return None
    value = float(raw)
    return value * factor if c.number(value, lo, hi) else None
