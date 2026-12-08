"""Inspect official archive controls and attempt one station-file download.

No database credentials, no bulk requests, no guessed download URLs.
A successful acquisition must pass the station-file parser.
"""

import hashlib
import json
from pathlib import Path
import zipfile

from air_station_coordinates import match_catalog, parse_station_file

NIES = "https://www.nies.go.jp/igreen/tm_down.html"
MODERN = "https://tenbou.nies.go.jp/download/"
OSAKA = "https://taiki.kankyo.pref.osaka.jp/download/"
YEAR = 2024
TARGET = "TM20240027.txt"


def controls(page):
    return page.locator("select, button, input[type=submit], input[type=button]").evaluate_all(
        """nodes => nodes.map(e => ({
            tag:e.tagName, id:e.id, name:e.name || '', text:(e.innerText || e.value || '').trim(),
            options:e.tagName === 'SELECT'
                ? Array.from(e.options).map(o=>({text:o.textContent.trim(),value:o.value}))
                : []
        }))"""
    )


def select_exact(page, labels):
    page.wait_for_load_state("domcontentloaded", timeout=30000)
    page.locator("select").first.wait_for(state="attached", timeout=20000)
    selects = page.locator("select")
    choices = []
    for i in range(selects.count()):
        select = selects.nth(i)
        options = select.locator("option").evaluate_all(
            "nodes => nodes.map(o => ({text:o.textContent.trim(), value:o.value}))"
        )
        for option in options:
            if option["text"] in labels:
                choices.append((select, option["value"]))
    if len(choices) != 1:
        raise ValueError("unique archive choice not available")
    choices[0][0].select_option(value=choices[0][1])
    page.wait_for_load_state("domcontentloaded", timeout=30000)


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


def main():
    from playwright.sync_api import sync_playwright

    out = Path("air_archive_evidence")
    out.mkdir(exist_ok=True)
    evidence = {}
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        try:
            page = browser.new_page(accept_downloads=True)
            pages = ((MODERN, "nies_current"), (OSAKA, "osaka_archive"), (NIES, "nies_legacy"))
            for url, label in pages:
                try:
                    response = page.goto(url, wait_until="domcontentloaded", timeout=30000)
                    if response is None or response.status != 200:
                        raise ValueError("archive page unavailable")
                    page.wait_for_timeout(1500)
                    evidence[label] = {"status": response.status, "controls": controls(page)}
                except Exception as exc:
                    evidence[label] = {"error": type(exc).__name__}
            (out / "official_controls.json").write_text(
                json.dumps(evidence, ensure_ascii=False, indent=2), encoding="utf-8"
            )
            page.goto(NIES, wait_until="load", timeout=30000)
            select_exact(page, ("大阪府", "大阪"))
            select_exact(page, ("2024", "2024年度", "2024年", "令和6年度", "令和６年度"))
            button = page.get_by_text("ダウンロード開始", exact=True)
            button.wait_for(state="visible", timeout=20000)
            if button.count() != 1:
                raise ValueError("unique official download control not found")
            with page.expect_download(timeout=30000) as event:
                button.click()
            download = event.value
            file = out / "download.bin"
            download.save_as(file)
            raw = original_file(file)
            rows = parse_station_file(raw, YEAR)
            (out / TARGET).write_bytes(raw)
            catalog = json.loads(Path(__file__).with_name("air07_regions.json").read_text())
            summary = {
                "source": NIES,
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
