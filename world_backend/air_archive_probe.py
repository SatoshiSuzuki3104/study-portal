"""Inspect official archive controls and attempt one station-file download.

No database credentials, no bulk requests, no guessed download URLs.
A successful acquisition must pass the station-file parser.
"""

import hashlib
import json
from pathlib import Path
import re
import unicodedata
import zipfile
from urllib.error import URLError
from urllib.request import Request, urlopen

from air_station_coordinates import match_catalog, parse_station_file

NIES = "https://www.nies.go.jp/igreen/tm_down.html"
MODERN = "https://tenbou.nies.go.jp/download/index.html"
OSAKA = "https://taiki.kankyo.pref.osaka.jp/download/"
YEAR = 2024
TARGET = "TM20240027.txt"


def controls(page):
    return page.locator(
        "select, button, input[type=submit], input[type=button], input[type=checkbox]"
    ).evaluate_all(
        """nodes => nodes.map(e => ({
            tag:e.tagName, id:e.id, name:e.name || '', text:(e.innerText || e.value || '').trim(),
            labels:Array.from(e.labels || []).map(l=>l.textContent.trim()),
            checked:e.checked || false,
            visible:!!e.getClientRects().length,
            options:e.tagName === 'SELECT'
                ? Array.from(e.options).map(o=>({text:o.textContent.trim(),value:o.value}))
                : []
        }))"""
    )


def normalize(value):
    return " ".join(unicodedata.normalize("NFKC", value).split())


def station_search_scope(page):
    # The observed modern page has four search sections. Never use the
    # monthly/hourly/other sections as a substitute for station metadata.
    button = page.locator("#ms_search_button")
    button.wait_for(state="visible", timeout=30000)
    scope = button.locator("..")
    for _ in range(12):
        if scope.locator('button[id$="_search_button"]').count() != 1:
            break
        inputs = scope.locator('input[type="checkbox"], input[type="radio"]')
        choices = inputs.evaluate_all(
            """nodes => nodes.map(e => ({
                id:e.id, value:e.value, type:e.type,
                label:Array.from(e.labels || []).map(l=>l.textContent.trim()).join(' ')
            }))"""
        )
        region = [
            i for i, item in enumerate(choices) if normalize(item["label"]) in ("大阪府", "大阪")
        ]
        years = [
            i
            for i, item in enumerate(choices)
            if re.fullmatch(r"2024(?:年度|年)?(?:\s*\([^)]*\))?", normalize(item["label"]))
        ]
        if len(region) == len(years) == 1:
            return inputs, region[0], years[0]
        scope = scope.locator("..")
    raise ValueError("modern station search choices not uniquely identified")


def select_station_search(page):
    inputs, region, year = station_search_scope(page)
    targets = {region, year}
    if len(targets) != 2:
        raise ValueError("station search controls overlap")
    for i in range(inputs.count()):
        control = inputs.nth(i)
        if i not in targets and control.is_checked():
            if control.get_attribute("type") != "checkbox":
                raise ValueError("unexpected selected radio in station search")
            control.uncheck()
    for i in targets:
        inputs.nth(i).check()
    actual = {i for i in range(inputs.count()) if inputs.nth(i).is_checked()}
    if actual != targets:
        raise ValueError("station search is not limited to one prefecture and year")
    page.locator("#ms_search_button").click()


def download_station_file(page, out):
    # Match only the official returned filename; do not construct a URL.
    pattern = re.compile(r"(?i)\bTM20240027(?:\.txt|\.zip)?\b")
    row = page.locator("tr").filter(has_text=pattern)
    row.first.wait_for(state="visible", timeout=30000)
    if row.count() != 1:
        raise ValueError("station file result is not unique")
    (out / "station_search_result.txt").write_text(row.inner_text(), encoding="utf-8")
    checkbox = row.locator('input[type="checkbox"], input[type="radio"]')
    if checkbox.count() != 1:
        raise ValueError("station result selection control not unique")
    # Exclude additional selections in the same result table.
    table = row.locator("xpath=ancestor::table[1]")
    for selected in table.locator('input[type="checkbox"]:checked').all():
        selected.uncheck()
    checkbox.check()
    if table.locator("input:checked").count() != 1:
        raise ValueError("station download must contain only one file")
    with page.expect_download(timeout=30000) as event:
        page.locator("#ms_download_file").click()
    download = event.value
    file = out / "download.bin"
    download.save_as(file)
    return file


def original_file(path):
    if path.stat().st_size > 20_000_000:
        raise ValueError("unexpected archive size")
    if zipfile.is_zipfile(path):
        with zipfile.ZipFile(path) as archive:
            matches = [
                i for i in archive.infolist() if Path(i.filename).name.upper() == TARGET.upper()
            ]
            if len(matches) != 1 or matches[0].file_size > 5_000_000:
                raise ValueError("expected exactly one bounded Osaka station member")
            return archive.read(matches[0])
    return path.read_bytes()



def probe_http_transport(out):
    """Compare Python HTTP connectivity with the Chromium navigation path."""
    result = {
        "url": MODERN,
        "client": "urllib.request",
        "timeout_seconds": 20,
        "max_body_bytes": 2_000_000,
    }
    request = Request(
        MODERN,
        headers={
            "User-Agent": "Mozilla/5.0 (compatible; NEXUS-AIR-archive-probe/1.0)",
            "Accept": "text/html,application/xhtml+xml",
        },
    )
    try:
        with urlopen(request, timeout=20) as response:
            body = response.read(2_000_001)
            result.update(
                {
                    "status": response.status,
                    "final_url": response.geturl(),
                    "content_type": response.headers.get("Content-Type"),
                    "body_bytes_read": len(body),
                    "body_truncated": len(body) > 2_000_000,
                    "body_sha256": hashlib.sha256(body).hexdigest(),
                }
            )
    except (OSError, URLError, TimeoutError) as exc:
        result.update(
            {
                "error_type": type(exc).__name__,
                "detail": str(exc)[:400],
            }
        )
    (out / "http_transport.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print("Python HTTP transport probe:", result.get("status", result.get("error_type")))
    return result


def main():
    from playwright.sync_api import Error, sync_playwright

    out = Path("air_archive_evidence")
    out.mkdir(exist_ok=True)
    evidence = {"python_http_transport": probe_http_transport(out)}

    def save_controls():
        (out / "official_controls.json").write_text(
            json.dumps(evidence, ensure_ascii=False, indent=2), encoding="utf-8"
        )

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        try:
            # Use separate pages for diagnostics, preserving the modern page for
            # the actual search. Do not reload a successful navigation.
            for url, label in ((OSAKA, "osaka_archive"), (NIES, "nies_legacy")):
                page = browser.new_page()
                try:
                    response = page.goto(url, wait_until="domcontentloaded", timeout=30000)
                    if response is None or response.status != 200:
                        raise ValueError("archive page unavailable")
                    evidence[label] = {"status": response.status, "controls": controls(page)}
                except (Error, ValueError) as exc:
                    evidence[label] = {"error": type(exc).__name__, "detail": str(exc)[:400]}
                finally:
                    page.close()
                    save_controls()
            attempts = []
            evidence["nies_current"] = {"attempts": attempts}
            page = browser.new_page(accept_downloads=True)
            for attempt in range(2):
                try:
                    response = page.goto(MODERN, wait_until="domcontentloaded", timeout=30000)
                except Error as exc:
                    attempts.append({"error": type(exc).__name__, "detail": str(exc)[:400]})
                    save_controls()
                    # One bounded retry only for transport failure; never retry
                    # HTTP denial or attempt to circumvent access restrictions.
                    if attempt or "ERR_CONNECTION_RESET" not in str(exc):
                        raise
                    page.wait_for_timeout(3000)
                    continue
                if response is None or response.status != 200:
                    attempts.append({"status": response.status if response else None})
                    save_controls()
                    raise ValueError("modern archive page unavailable")
                attempts.append({"status": response.status, "url": page.url})
                save_controls()
                break
            try:
                page.locator("#ms_search_button").wait_for(state="attached", timeout=30000)
                evidence["nies_current"]["controls"] = controls(page)
                save_controls()
                page.locator("#ms_search_button").wait_for(state="visible", timeout=10000)
            finally:
                evidence["nies_current"]["controls"] = controls(page)
                evidence["nies_current"]["page_title"] = page.title()
                evidence["nies_current"]["page_url"] = page.url
                save_controls()
            select_station_search(page)
            file = download_station_file(page, out)
            raw = original_file(file)
            rows = parse_station_file(raw, YEAR)
            (out / TARGET).write_bytes(raw)
            catalog = json.loads(Path(__file__).with_name("air07_regions.json").read_text())
            summary = {
                "source": MODERN,
                "year": YEAR,
                "original_sha256": hashlib.sha256(raw).hexdigest(),
                "station_rows": len(rows),
                "candidates": match_catalog(catalog, rows),
                "scope": "historical metadata only; no automatic approval or DB writes",
            }
            (out / "station_candidates.json").write_text(
                json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8"
            )
            print("Validated official station rows:", len(rows))
        finally:
            browser.close()


if __name__ == "__main__":
    main()
