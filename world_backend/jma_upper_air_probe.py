"""Read-only JMA upper-air station probe. No forecast substitution or DB writes."""

import argparse
import calendar
import datetime as dt
import hashlib
import json
import re
import unicodedata
from html.parser import HTMLParser
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ROOT = "https://www.data.jma.go.jp/stats/etrn/upper/view/daily_usp.php"
JST = dt.timezone(dt.timedelta(hours=9))
STATIONS = {
    "47401": ("稚内", "北海道"),
    "47412": ("札幌", "北海道"),
    "47418": ("釧路", "北海道"),
    "47582": ("秋田", "東北"),
    "47600": ("輪島", "中部"),
    "47646": ("館野", "関東"),
    "47678": ("八丈島", "関東"),
    "47741": ("松江", "中国"),
    "47778": ("潮岬", "近畿"),
    "47807": ("福岡", "九州・沖縄"),
    "47827": ("鹿児島", "九州・沖縄"),
    "47909": ("名瀬", "九州・沖縄"),
    "47918": ("石垣島", "九州・沖縄"),
    "47945": ("南大東島", "九州・沖縄"),
    "47971": ("父島", "関東"),
    "47991": ("南鳥島", "関東"),
}
LEVELS = (925, 850, 700, 500, 300)
FIELDS = (
    ("geopotential_height", "m", 1, 30000),
    ("temperature", "℃", -120, 70),
    ("relative_humidity", "%", 0, 100),
    ("wind_speed", "m/s", 0, 200),
    ("wind_direction", "°", 0, 360),
)


def norm(value):
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", value))


class Table(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.rows = []
        self.text = []
        self.row = None
        self.cell = None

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
            self.cell = None


def parse(raw, station, year, month, hour, level, now):
    """Return individual nominal observation times; skip flagged/missing values."""
    if station not in STATIONS or hour not in (9, 21) or level not in LEVELS:
        raise ValueError("unsupported station/hour/pressure level")
    parser = Table()
    parser.feed(raw.decode("utf-8-sig"))
    name, region = STATIONS[station]
    title = norm("".join(parser.text))
    pattern = rf"{name}(?:/本茶峠)?{year}年0?{month}月0?{hour}時{level}hPa"
    if not re.search(pattern, title):
        raise ValueError("station/month/hour/pressure mismatch")
    header = ["日", "ジオポテンシャル高度(m)", "気温(°C)", "相対湿度(%)", "風速(m/s)", "風向(°)"]
    if not any(row == header for row in parser.rows):
        raise ValueError("unexpected observation columns")
    result = []
    seen = set()
    for row in parser.rows:
        if len(row) != 6 or not re.fullmatch(r"\d{1,2}", row[0]):
            continue
        day = int(row[0])
        if not 1 <= day <= calendar.monthrange(year, month)[1]:
            raise ValueError("invalid observation day")
        if day in seen:
            raise ValueError("duplicate observation day")
        seen.add(day)
        when = dt.datetime(year, month, day, hour, tzinfo=JST)
        if when > now:
            continue
        # JMA uses 0 height with all other columns missing for absent soundings.
        if row[1] == "0" and all(v in ("///", "", "--", "×") for v in row[2:]):
            continue
        values = {}
        for (field, unit, low, high), value in zip(FIELDS, row[1:]):
            if not re.fullmatch(r"-?\d+(?:\.\d+)?", value):
                continue
            number = float(value)
            if not low <= number <= high:
                raise ValueError("out-of-range observation: " + field)
            values[field] = {"value": number, "unit": unit}
        if values:
            result.append(
                {
                    "source_id": "jma_upper_air",
                    "data_type": "OBS",
                    "station_id": station,
                    "station_name": name,
                    "region": region,
                    "nominal_time": when.isoformat(),
                    "pressure_hpa": level,
                    "values": values,
                    "raw_hash": hashlib.sha256(raw).hexdigest(),
                    "quality": "unflagged numeric columns; source may be revised",
                }
            )
    return result


def probe(station, year, month, hour, level, now):
    params = urlencode(
        {
            "atm": level,
            "day": "",
            "hour": hour,
            "month": month,
            "point": station,
            "view": "",
            "year": year,
        }
    )
    url = ROOT + "?" + params
    request = Request(url, headers={"User-Agent": "StudyPortal-NEXUS/1.0"})
    with urlopen(request, timeout=25) as response:
        raw = response.read(2_000_001)
    if len(raw) > 2_000_000:
        raise ValueError("observation table too large")
    result = parse(raw, station, year, month, hour, level, now)
    for row in result:
        row["source_url"] = url
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--region", default="近畿")
    parser.add_argument("--station", choices=STATIONS)
    parser.add_argument("--list", action="store_true")
    now = dt.datetime.now(JST)
    parser.add_argument("--year", type=int, default=now.year)
    parser.add_argument("--month", type=int, default=now.month)
    parser.add_argument("--hour", type=int, choices=(9, 21), default=9)
    parser.add_argument("--level", type=int, choices=LEVELS, default=850)
    args = parser.parse_args()
    selected = {
        key: value
        for key, value in STATIONS.items()
        if (key == args.station if args.station else args.region in ("全国", value[1]))
    }
    if not selected:
        parser.error("no active station in selected region")
    if args.list:
        print(json.dumps(selected, ensure_ascii=False, indent=2))
        return
    if not 1 <= args.month <= 12 or not 1988 <= args.year <= now.year:
        parser.error("invalid year/month")
    # One request per invocation unless the operator selects an explicit station.
    if len(selected) != 1:
        parser.error("select one --station from --list before probing")
    rows = probe(next(iter(selected)), args.year, args.month, args.hour, args.level, now)
    print(json.dumps(rows, ensure_ascii=False, indent=2))
    if not rows:
        parser.exit(1, "no usable observations\n")


if __name__ == "__main__":
    main()
