"""Read annual meteor peak forecasts from NAOJ's dated monthly calendar tables."""

import datetime as dt
import hashlib
import re
import unicodedata
import urllib.request
from html.parser import HTMLParser

import collect as c

ROOT = "https://www.nao.ac.jp/astro/sky/"


def normalize(value):
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", value))


class CalendarTable(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.rows = []
        self.headings = []
        self.row = None
        self.cell = None
        self.heading = None

    def handle_starttag(self, tag, attrs):
        if tag in ("title", "h1"):
            self.heading = []
        if tag == "tr":
            self.row = []
        if tag in ("th", "td") and self.row is not None:
            self.cell = []

    def handle_data(self, data):
        if self.cell is not None:
            self.cell.append(data)
        if self.heading is not None:
            self.heading.append(data)

    def handle_endtag(self, tag):
        if tag in ("title", "h1") and self.heading is not None:
            self.headings.append(normalize("".join(self.heading)))
            self.heading = None
        if tag in ("td", "th") and self.cell is not None:
            self.row.append(normalize("".join(self.cell)))
            self.cell = None
        if tag == "tr" and self.row is not None:
            self.rows.append(self.row)
            self.row = None
            self.cell = None


def month_url(year, month):
    dt.date(year, month, 1)
    return f"{ROOT}{year}/{month:02}.html"


def parse_month(raw, year, month, names):
    parser = CalendarTable()
    parser.feed(raw.decode("utf-8", errors="strict"))
    expected = f"{year}年{month}月"
    if not any("東京の星空・カレンダー・惑星" in h and expected in h for h in parser.headings):
        raise ValueError("NAOJ calendar heading/date mismatch")
    dates = 0
    result = {}
    for cells in parser.rows:
        if len(cells) < 2 or not re.fullmatch(r"\d{1,2}日", cells[0]):
            continue
        day = dt.date(year, month, int(cells[0][:-1]))
        dates += 1
        text = "".join(cells[1:])
        text = re.sub(r"\((?:エータ|デルタ)\)", "", text)
        for name in names:
            pattern = r"(?<!\d)(\d{1,2})時(?:(\d{1,2})分)?頃[、,]?" + re.escape(name)
            pattern += r"流星群が極大"
            for match in re.finditer(pattern, text):
                hour, minute = int(match[1]), int(match[2] or 0)
                if hour > 24 or minute > 59:
                    raise ValueError("invalid calendar peak time")
                peak = dt.datetime.combine(day, dt.time()) + dt.timedelta(
                    hours=hour, minutes=minute
                )
                value = {
                    "name": name + "流星群",
                    "peak_approx_jst": peak.strftime("%Y-%m-%d %H:%M"),
                    "source_url": month_url(year, month),
                    "source_sha256": hashlib.sha256(raw).hexdigest(),
                    "kind": "published_annual_forecast_reference",
                    "observed": False,
                }
                if name in result and result[name] != value:
                    raise ValueError("ambiguous annual peak")
                result[name] = value
    if dates < 3:
        raise ValueError("NAOJ calendar rows missing")
    return result


def fetch_month(year, month):
    url = month_url(year, month)
    request = urllib.request.Request(
        url,
        headers={"User-Agent": "StudyPortal-WorldLog/5.1.1", "Accept": "text/html"},
    )
    with c.OPENER.open(request, timeout=15) as response:
        raw = response.read(2_000_001)
        if response.status != 200 or not raw or len(raw) > 2_000_000:
            raise ValueError("invalid NAOJ response")
        return raw


def load_references(today, days, showers, fetcher=None):
    fetcher = fetch_month if fetcher is None else fetcher
    months = {}
    for offset in range(1 - days, 8):
        day = today + dt.timedelta(days=offset)
        md = (day.month, day.day)
        for name, start, end, peak in showers:
            if start <= md <= end if start <= end else md >= start or md <= end:
                year = day.year + int(start > end and md >= start and peak[0] < start[0])
                months.setdefault((year, peak[0]), set()).add(name)
    references = {}
    statuses = {}
    for (year, month), names in sorted(months.items()):
        key = f"{year}-{month:02}"
        try:
            data = parse_month(fetcher(year, month), year, month, names)
            references.update({(year, name): value for name, value in data.items()})
            statuses[key] = "calendar_checked"
        except (OSError, ValueError) as exc:
            statuses[key] = "calendar_unavailable"
            print("NAOJ annual calendar", key, type(exc).__name__, "not verified")
    return references, statuses
