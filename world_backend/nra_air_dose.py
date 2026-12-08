"""Import NRA published 09:00–10:00 monitoring-post readings, never daily means."""

import argparse
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
from html.parser import HTMLParser
import re
import subprocess
import tempfile
import unicodedata
import urllib.request
import urllib.parse
import urllib.error

import collect as c
from nexus_core import JST, UTC, iso, number, sha
from nexus_records import build_record

SOURCE = "nra_air_dose_obs"
VERSION = "nra-air-dose-1"
DOC = "https://radioactivity.nra.go.jp/ja/results/air-dose-level-survey/2026-09"
PREFIX = "https://radioactivity.nra.go.jp/cont/en/results/land/prefecture/air-dose-level-survey/"
JA_PREFIX = "https://radioactivity.nra.go.jp/cont/ja/results/air-dose-level-survey/"
INDEX = "https://radioactivity.nra.go.jp/ja/results/air-dose-level-survey/"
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
    prefixes = "|".join(map(re.escape, (PREFIX, JA_PREFIX)))
    m = re.fullmatch(rf"(?:{prefixes})\d+_(\d{{8}})_(\d{{8}})\.pdf", url)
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
        rf"\b{MONTHS[published.month - 1]}\s+{published.day},\s*{published.year}\b", first
    ):
        raise ValueError("publication header mismatch")
    if not re.search(rf"\b{day.day}-{MONTHS[day.month - 1]}\b", first):
        raise ValueError("observation header mismatch")
    if not re.search(r"9\s*-\s*10\s*am", first, re.I) or not re.search(r"[μµ]Sv\s*/\s*h", first):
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


class LinkParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            href = dict(attrs).get("href")
            if href:
                self.links.append(href)


def index_links(html, base):
    parser = LinkParser()
    parser.feed(html)
    pdfs, details = set(), set()
    for href in parser.links:
        url, _ = urllib.parse.urldefrag(urllib.parse.urljoin(base, href))
        try:
            report_dates(url)
        except ValueError:
            if re.fullmatch(re.escape(INDEX) + r"\d{4}-\d{2}/\d+/?", url):
                details.add(url.rstrip("/"))
        else:
            pdfs.add(url)
    return pdfs, details


def read_index(url):
    if not re.fullmatch(re.escape(INDEX) + r"\d{4}-\d{2}(?:/\d+)?", url):
        raise ValueError("not an allowlisted NRA index URL")
    req = urllib.request.Request(url, headers={"User-Agent": "NEXUS radiation observation"})
    with c.OPENER.open(req, timeout=30) as response:
        data = response.read(2_000_001)
        if response.status != 200 or len(data) > 2_000_000:
            raise ValueError("invalid index response")
        return data.decode("utf-8")


def rendered_discovery(today, days):
    # RAMDAS renders archive entries client-side. Keep the same link allowlist,
    # use an isolated browser, and never pass DB credentials to the page.
    from playwright.sync_api import sync_playwright

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        try:
            page = browser.new_page()

            def filter_resource(route):
                if route.request.resource_type in ("image", "font", "media"):
                    route.abort()
                else:
                    route.continue_()

            page.route("**/*", filter_resource)

            def fetch(url):
                html = read_index(url)
                if any(index_links(html, url)):
                    return html
                response = page.goto(url, wait_until="domcontentloaded", timeout=30000)
                if response is None or response.status != 200:
                    raise ValueError("archive navigation failed")
                page.wait_for_timeout(2500)
                page.wait_for_function(
                    r"""() => Array.from(document.querySelectorAll('a[href]')).some(
                    a => /air-dose-level-survey\/\d{4}-\d{2}\/\d+|192_\d{8}_\d{8}\.pdf/
                    .test(a.href))""",
                    timeout=12000,
                )
                result = page.content()
                print("rendered archive:", url, "links:", len(page.locator("a[href]").all()))
                return result

            return discover(today, days, fetch)
        finally:
            browser.close()


def discover(today, days, fetch=read_index):
    earliest = today - dt.timedelta(days=days - 1)
    months = {(earliest + dt.timedelta(days=i)).strftime("%Y-%m") for i in range(days)}
    pdfs, details = set(), set()
    for month in sorted(months, reverse=True):
        index = INDEX + month
        try:
            html = fetch(index)
        except urllib.error.HTTPError as exc:
            if exc.code == 404 and month == today.strftime("%Y-%m"):
                continue
            raise
        found, pages = index_links(html, index)
        pdfs.update(found)
        details.update(pages)
    # A publication page can link to PDFs directly or via individual entries.
    # Do not synthesize a PDF filename from a date.
    if len(details) > 100:
        raise ValueError("too many NRA detail pages")
    for detail in sorted(details):
        found, _ = index_links(fetch(detail), detail)
        pdfs.update(found)
    by_day = {}
    for url in sorted(pdfs):
        day, published = report_dates(url)
        if earliest <= day <= today and published <= today:
            old = by_day.get(day)
            if old is None or (published, url.startswith(PREFIX)) > (
                report_dates(old)[1],
                old.startswith(PREFIX),
            ):
                by_day[day] = url
    if not by_day:
        raise ValueError("no recent published NRA reports discovered")
    return [by_day[day] for day in sorted(by_day, reverse=True)]


def collect_report(url, now, folder):
    raw = download(url)
    digest = hashlib.sha256(raw).hexdigest()
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "report.pdf").write_bytes(raw)
    first, second = extract(raw)
    (folder / "page1.txt").write_text(first, encoding="utf-8")
    (folder / "page2.txt").write_text(second, encoding="utf-8")
    rows = parse_report(first, second, url, now, digest)
    (folder / "records.json").write_text(
        json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print("validated official readings:", len(rows), "SHA256:", digest)
    return rows


def read_saved_rows(rows):
    """Read only the six expected public observation IDs, never personal tables."""
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("server configuration missing")
    ids = [row["record_id"] for row in rows]
    if not ids or len(ids) > 100 or any(not re.fullmatch(r"[a-f0-9]{64}", i) for i in ids):
        raise ValueError("invalid readback IDs")
    params = urllib.parse.urlencode(
        {
            "select": "record_id,metric_id,source_id,location_id,local_date,data_type,payload",
            "record_id": "in.(" + ",".join(ids) + ")",
            "limit": len(ids),
        }
    )
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    req = urllib.request.Request(root + "/rest/v1/world500_records?" + params, headers=headers)
    with c.OPENER.open(req, timeout=30) as response:
        data = response.read(2_000_001)
        if response.status != 200 or len(data) > 2_000_000:
            raise ValueError("invalid readback response")
    return json.loads(data)


def verify_saved_rows(expected, saved):
    """Compare the original parsed payload with persisted values, not write counts."""
    if not isinstance(saved, list) or len(saved) != len(expected):
        raise ValueError("readback record count mismatch")
    by_id = {row["record_id"]: row for row in saved}
    if len(by_id) != len(expected):
        raise ValueError("duplicate readback IDs")
    keys = ("record_id", "metric_id", "source_id", "location_id", "local_date", "data_type")
    for row in expected:
        actual = by_id.get(row["record_id"])
        if actual is None or any(actual.get(k) != row[k] for k in keys):
            raise ValueError("readback identity mismatch")
        payload = actual.get("payload")
        if not isinstance(payload, dict):
            raise ValueError("readback payload absent")
        # An identical existing record retains the previous fetch timestamp.
        # Every other field, including original source URL and hash, must agree.
        if {k: v for k, v in payload.items() if k != "fetched_at"} != {
            k: v for k, v in row.items() if k != "fetched_at"
        }:
            raise ValueError("readback payload mismatch")
    return len(expected)


def ingest_verified(rows):
    changed = json.loads(c.db_request("rpc/world500_ingest", {"p_rows": rows}))
    if type(changed) is not int or not 0 <= changed <= len(rows):
        raise ValueError("invalid ingest count")
    return changed, verify_saved_rows(rows, read_saved_rows(rows))


def log_run(now, verified, error):
    c.db_request(
        "rpc/world500_log",
        {
            "p_run": {
                "run_id": sha([SOURCE, iso(now), "collect"]),
                "source_id": SOURCE,
                "start_at": iso(now),
                "end_at": iso(dt.datetime.now(UTC)),
                "status": "failed" if error else "success",
                "accepted": verified,
                "error": error,
                "adapter_version": VERSION,
            }
        },
    )


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--url", default=REPORT)
    p.add_argument("--auto", action="store_true")
    p.add_argument("--days", type=int, default=21)
    p.add_argument("--mode", choices=["probe", "collect"], default="probe")
    p.add_argument("--evidence", default="nra_air_dose_evidence")
    args = p.parse_args()
    if not 1 <= args.days <= 31:
        p.error("days must be 1–31")
    if args.mode == "collect" and os.getenv("WORLD_NRA_AIR_DOSE_ENABLED") != "true":
        p.error("WORLD_NRA_AIR_DOSE_ENABLED=true required")
    now = dt.datetime.now(UTC)
    today = now.astimezone(JST).date()
    folder = Path(args.evidence)
    folder.mkdir(parents=True, exist_ok=True)
    errors = []
    urls = []
    validated = accepted = verified = 0
    observed = []
    try:
        urls = rendered_discovery(today, args.days) if args.auto else [args.url]
        (folder / "discovered.json").write_text(json.dumps(urls, indent=2), encoding="utf-8")
        for url in urls:
            day, published = report_dates(url)
            try:
                rows = collect_report(url, now, folder / f"{day}_{published}")
                validated += len(rows)
                if args.mode == "collect":
                    changed, confirmed = ingest_verified(rows)
                    accepted += changed
                    verified += confirmed
                observed.append(day)
            except Exception as exc:
                # Avoid leaking credentials or URLs from exception messages.
                errors.append(f"{day}: {type(exc).__name__}")
    except Exception as exc:
        errors.append("discovery: " + type(exc).__name__)
    if args.mode == "collect":
        try:
            log_run(now, verified, "; ".join(errors) or None)
        except Exception as exc:
            errors.append("run log: " + type(exc).__name__)
    latest = max(observed) if observed else None
    summary = {
        "mode": args.mode,
        "status": "failed" if errors else "success",
        "source_id": SOURCE,
        "reports": len(urls),
        "parsed_records": validated,
        "inserted_or_revised": accepted,
        "verified_in_database": verified if args.mode == "collect" else None,
        "latest_observation_date": latest.isoformat() if latest else None,
        "latest_observation_age_days": (today - latest).days if latest else None,
        "errors": errors,
    }
    (folder / "quality_summary.json").write_text(
        json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(json.dumps(summary, ensure_ascii=False))
    if errors:
        raise SystemExit("; ".join(errors))


if __name__ == "__main__":
    main()
