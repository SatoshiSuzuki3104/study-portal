"""Discover a published monthly report by exact month and region, never by guessed URL."""

import re
import urllib.parse
import urllib.request
from html.parser import HTMLParser

DOC = "https://www.kkr.mlit.go.jp/yodogawa/know/summary/quality/wq-data.html"
PDF_PATH = re.compile(
    r"/yodogawa/know/summary/quality/[a-zA-Z0-9_-]+-att/[a-zA-Z0-9_-]+\.pdf"
)


class ReportRows(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.rows = []
        self.row = None
        self.cell = None

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.row = []
        elif tag in ("td", "th") and self.row is not None:
            self.cell = [[], []]
        elif tag == "a" and self.cell is not None:
            href = dict(attrs).get("href")
            if href:
                self.cell[1].append(href)

    def handle_data(self, data):
        if self.cell is not None:
            self.cell[0].append(data)

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None:
            self.row.append(self.cell)
            self.cell = None
        elif tag == "tr" and self.row is not None:
            self.rows.append(self.row)
            self.row = None
            self.cell = None


def latest_report(page, region, today):
    """Use the Osaka or Kyoto-city PDF column, not the adjacent ZIP or Kyoto-prefecture PDF."""
    column = {"osaka": 1, "kyoto_city": 3}[region]
    parser = ReportRows()
    parser.feed(page)
    candidates = {}
    for cells in parser.rows:
        if len(cells) != 5:
            continue
        label = re.sub(r"\s", "", "".join(cells[0][0]))
        match = re.fullmatch(r"(\d{4})年(\d{1,2})月測定値", label)
        if not match:
            continue
        year, month = map(int, match.groups())
        if not 1 <= month <= 12 or (year, month) > (today.year, today.month):
            continue
        links = cells[column][1]
        if not links:
            continue
        if len(links) != 1:
            raise ValueError("ambiguous report link")
        url = urllib.parse.urljoin(DOC, links[0])
        parts = urllib.parse.urlsplit(url)
        if (
            parts.scheme != "https"
            or parts.netloc != "www.kkr.mlit.go.jp"
            or not PDF_PATH.fullmatch(parts.path)
            or parts.query
            or parts.fragment
        ):
            raise ValueError("unexpected official PDF path")
        key = (year, month)
        if key in candidates and candidates[key] != url:
            raise ValueError("ambiguous report month")
        candidates[key] = url
    if not candidates:
        raise ValueError("no published regional report")
    month = max(candidates)
    return candidates[month], month


def discover(region, today):
    req = urllib.request.Request(DOC, headers={"User-Agent": "NEXUS monthly report collector/2"})
    with urllib.request.urlopen(req, timeout=30) as response:
        if response.status != 200 or response.geturl() != DOC:
            raise ValueError("unexpected report index response")
        raw = response.read(2_000_001)
        charset = response.headers.get_content_charset() or "utf-8"
    if len(raw) > 2_000_000:
        raise ValueError("report index too large")
    return latest_report(raw.decode(charset), region, today)
