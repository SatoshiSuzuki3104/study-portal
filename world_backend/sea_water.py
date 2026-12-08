"""Official Osaka Prefecture spot sampling: no interpolation or daily duplication."""

import argparse
import datetime as dt
import hashlib
import io
import json
import os
import re
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser

import collect as c

SOURCE = "osaka_pref_sea_water"
DOC = "https://www.pref.osaka.lg.jp/o120070/kankyohozen/osaka-wan/sokuho_sea_r8.html"
VERSION = "sea-water-2"
PAGE_ROOT = DOC.rsplit("/", 1)[0] + "/"
HOST = "www.pref.osaka.lg.jp"
STATIONS = {
    "A-2": "忠岡港沖",
    "A-3": "りんくう沖",
    "A-6": "関空北",
    "A-7": "尾崎沖",
    "A-10": "関空西",
    "A-11": "観音崎沖",
    "B-3": "築港沖",
    "B-4": "泉大津沖",
    "B-5": "二色沖",
    "C-3": "南港西",
    "C-4": "堺泉北港西",
    "C-5": "阪南港西",
    "C-7": "尾崎港内",
    "C-8": "淡輪港内",
    "C-9": "深日港内",
}
LAYERS = {"表": "surface", "底": "bottom", "最下": "lowest"}
METRICS = {"DO": ("SEA.20", "mg/L", 30), "塩分": ("SEA.17", "無次元", 45)}


def norm(value):
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", str(value or "")))


def fiscal_year(day):
    return day.year if day.month >= 4 else day.year - 1


def annual_page(year):
    return PAGE_ROOT + f"sokuho_sea_r{year - 2018}.html"


class WorkbookLinks(HTMLParser):
    """Only links under the Osaka Prefecture heading or matching its distinctive filename."""

    def __init__(self):
        super().__init__()
        self.heading = None
        self.heading_text = ""
        self.section = ""
        self.links = []

    def handle_starttag(self, tag, attrs):
        if tag in ("h2", "h3", "h4"):
            self.heading = tag
            self.heading_text = ""
        if tag == "a":
            href = dict(attrs).get("href", "")
            self.links.append((self.section, href))

    def handle_data(self, data):
        if self.heading:
            self.heading_text += data

    def handle_endtag(self, tag):
        if tag == self.heading:
            self.section = norm(self.heading_text)
            self.heading = None


def workbook_link(html, page, year):
    parser = WorkbookLinks()
    parser.feed(html)
    matches = set()
    for section, href in parser.links:
        url = urllib.parse.urljoin(page, href)
        parsed = urllib.parse.urlsplit(url)
        if (
            parsed.scheme != "https"
            or parsed.netloc != HOST
            or parsed.query
            or parsed.fragment
            or not re.fullmatch(r"/documents/\d+/[A-Za-z0-9_-]+\.xlsx", parsed.path)
        ):
            continue
        filename = parsed.path.rsplit("/", 1)[-1].lower()
        explicit = re.fullmatch(rf"r0?{year - 2018}_osakawan_sea_sokuhou\.xlsx", filename)
        if section == "大阪府" or explicit:
            matches.add(url)
    if len(matches) != 1:
        raise ValueError("official Osaka Prefecture workbook link missing or ambiguous")
    return matches.pop()


def get_official(url):
    parsed = urllib.parse.urlsplit(url)
    if parsed.scheme != "https" or parsed.netloc != HOST:
        raise ValueError("unapproved Osaka source")
    req = urllib.request.Request(url, headers={"User-Agent": "NEXUS Osaka water collector"})
    with c.OPENER.open(req, timeout=30) as response:
        raw = response.read(2_000_001)
        if response.status != 200 or not raw or len(raw) > 2_000_000:
            raise ValueError("invalid Osaka source response")
    return raw


def discover(today, fetch=get_official):
    year = fiscal_year(today)
    page = annual_page(year)
    try:
        html = fetch(page)
    except urllib.error.HTTPError as exc:
        if exc.code != 404 or today.month not in (4, 5, 6):
            raise
        year -= 1
        page = annual_page(year)
        html = fetch(page)
        print("::warning::New fiscal year page not yet published; using previous fiscal year")
    url = workbook_link(html.decode("utf-8"), page, year)
    return page, url, year


def parse_sheet(name, rows, today):
    if not re.fullmatch(r"20\d{4}", name) or len(rows) < 4:
        raise ValueError("unexpected monthly sheet")
    dates = [re.fullmatch(r"調査日:令和(\d+)年(\d+)月(\d+)日", norm(v)) for v in rows[1]]
    dates = [m for m in dates if m]
    if len(dates) != 1:
        raise ValueError("missing or ambiguous sampling date")
    year, month, day = map(int, dates[0].groups())
    date = dt.date(2018 + year, month, day)
    if date.strftime("%Y%m") != name or date > today:
        raise ValueError("sampling date mismatch")
    if norm(rows[2][2]) != "層" or norm(rows[3][0]) != "採取時刻":
        raise ValueError("station header mismatch")
    stations = {i: norm(v) for i, v in enumerate(rows[2]) if norm(v) in STATIONS}
    if len(stations) != len(STATIONS) or set(stations.values()) != set(STATIONS):
        raise ValueError("station identity mismatch")
    result = []
    metric = None
    seen = set()
    for row in rows[4:]:
        label = norm(row[0])
        if label:
            metric = label if label in METRICS else None
            if metric == "DO" and norm(row[1]) != "(mg/L)":
                raise ValueError("DO unit mismatch")
            if metric == "塩分" and norm(row[1]) not in ("", "無次元", "PSU"):
                raise ValueError("salinity unit mismatch")
        layer = norm(row[2])
        if not metric or layer not in LAYERS:
            continue
        mid, unit, upper = METRICS[metric]
        for col, station in stations.items():
            value = row[col]
            if not c.number(value, 0, upper):
                continue
            when = rows[3][col]
            if not isinstance(when, dt.time):
                raise ValueError("sampling time missing")
            key = (mid, station, layer)
            if key in seen:
                raise ValueError("duplicate sampling series")
            seen.add(key)
            result.append((date, mid, station, layer, when, float(value), unit))
    return result


def records(raw, now, url, page, year):
    from openpyxl import load_workbook

    today = now.astimezone(c.JST).date()
    digest = hashlib.sha256(raw).hexdigest()
    c.DOC[SOURCE] = page
    c.ATTR[SOURCE] = "大阪府 大阪湾水質速報"
    result = []
    book = load_workbook(io.BytesIO(raw), read_only=True, data_only=True)
    try:
        for sheet in book:
            values = list(sheet.iter_rows(values_only=True))
            for day, mid, station, layer, when, value, unit in parse_sheet(
                sheet.title, values, today
            ):
                if fiscal_year(day) != year:
                    raise ValueError("workbook fiscal year mismatch")
                loc = {
                    "id": f"osaka-pref-sea:{station}:{LAYERS[layer]}",
                    "name": f"{STATIONS[station]}（{station}・{layer}層）",
                    "kind": "station",
                    "layer": layer,
                }
                row = c.record(
                    SOURCE,
                    mid,
                    day,
                    "OBS",
                    value,
                    unit,
                    now,
                    digest,
                    url,
                    loc,
                    "公式速報・採水時点の実測（連続観測・日平均ではない）",
                    coverage={"valid_samples": 1, "expected_samples": 1},
                    extra={
                        "sample_at": c.iso(dt.datetime.combine(day, when, c.JST)),
                        "sampling_layer": layer,
                        "station_code": station,
                        "sheet": sheet.title,
                        "fiscal_year": year,
                        "raw_unit": "原表単位欄なし" if mid == "SEA.17" else unit,
                        "formula": "原表の採水値、日平均化なし",
                    },
                )
                row["adapter_version"] = VERSION
                result.append(row)
    finally:
        book.close()
    if {row["metric_id"] for row in result} != {"SEA.17", "SEA.20"}:
        raise ValueError("missing official water metrics")
    if len({r["record_id"] for r in result}) != len(result):
        raise ValueError("duplicate record identity")
    return result


def verify_saved(expected, actual):
    """Compare the complete semantic payload; idempotent ingest may retain old fetch metadata."""
    ignored = {"fetched_at", "raw_hash", "source_url"}
    wanted = {r["record_id"]: r for r in expected}
    found = {r["record_id"]: r["payload"] for r in actual}
    if len(actual) != len(found) or set(wanted) != set(found):
        raise ValueError("DB readback identity mismatch")
    for key, row in wanted.items():
        if {k: v for k, v in row.items() if k not in ignored} != {
            k: v for k, v in found[key].items() if k not in ignored
        }:
            raise ValueError("DB readback value or provenance mismatch")
    return len(found)


def readback(rows):
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("DB read credentials not configured")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    count = 0
    for i in range(0, len(rows), 50):
        batch = rows[i : i + 50]
        params = {
            "select": "record_id,payload",
            "record_id": "in.(" + ",".join(r["record_id"] for r in batch) + ")",
        }
        url = root + "/rest/v1/world500_records?" + urllib.parse.urlencode(params)
        req = urllib.request.Request(url, headers=headers)
        with c.OPENER.open(req, timeout=30) as response:
            actual = json.load(response)
        count += verify_saved(batch, actual)
    return count


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=("probe", "collect"), default="probe")
    args = parser.parse_args()
    if args.mode == "collect" and os.getenv("WORLD_SEA_ENABLED") != "true":
        parser.error("WORLD_SEA_ENABLED required")
    now = dt.datetime.now(c.UTC)
    today = now.astimezone(c.JST).date()
    page, url, year = discover(today)
    print("Official workbook", year, url)
    rows = records(get_official(url), now, url, page, year)
    stale = False
    for mid in ("SEA.17", "SEA.20"):
        subset = [r for r in rows if r["metric_id"] == mid]
        latest = max(r["local_date"] for r in subset)
        example = next(r for r in subset if r["local_date"] == latest)
        print(mid, len(subset), "latest", latest, example["location_id"], example["value_numeric"])
        age = (today - dt.date.fromisoformat(latest)).days
        if age > 75:
            stale = True
            print(f"::warning::{mid} latest sampling is {age} days old; check publication schedule")
    if args.mode == "collect":
        accepted = 0
        error = None
        try:
            for i in range(0, len(rows), 100):
                response = c.db_request("rpc/world500_ingest", {"p_rows": rows[i : i + 100]})
                accepted += int(json.loads(response))
            print("DB readback verified", readback(rows))
        except Exception as exc:
            error = type(exc).__name__
            raise
        finally:
            c.db_request(
                "rpc/world500_log",
                {
                    "p_run": {
                        "run_id": c.sha([SOURCE, c.iso(now), args.mode]),
                        "source_id": SOURCE,
                        "start_at": c.iso(now),
                        "end_at": c.iso(dt.datetime.now(c.UTC)),
                        "status": "failed" if error else "partial" if stale else "success",
                        "accepted": accepted,
                        "error": error or ("latest sample older than 75 days" if stale else None),
                        "adapter_version": VERSION,
                    }
                },
            )
        print("DB accepted", accepted)


if __name__ == "__main__":
    main()
