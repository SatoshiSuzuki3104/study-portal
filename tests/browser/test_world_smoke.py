"""Isolated browser smoke test of the generated world bundle and real markup."""

import json
from pathlib import Path

from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
HTML = ROOT / "技術資格 Study Portal Ver.2.6.html"


def main():
    document = BeautifulSoup(HTML.read_text(encoding="utf-8"), "html.parser")
    pane_ids = ("diary418Pane", "world527LogPane", "world527StatsPane")
    panes = [document.find(id=pid) for pid in pane_ids]
    assert all(pane is not None for pane in panes), "Required world panes missing"
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1200, "height": 900})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        fixture_url = "https://mock.nexus.test/study-portal/test.html"
        markup = (
            "<!doctype html><html><head></head><body>"
            + "".join(str(pane) for pane in panes)
            + "</body></html>"
        )
        page.route("**/*", lambda route: route.abort())
        page.route(
            fixture_url,
            lambda route: route.fulfill(status=200, content_type="text/html", body=markup),
        )
        page.goto(fixture_url)
        assert page.evaluate("document.baseURI") == fixture_url
        page.evaluate("""() => {
            Object.defineProperty(window,'localStorage',{value:{getItem:()=>null}});
            Object.defineProperty(window,'indexedDB',{value:{open:()=>{throw Error('fixture storage disabled')}}});
        }""")
        for filename in ("world500-catalog.js", "world500.js"):
            page.add_script_tag(content=(ROOT / filename).read_text(encoding="utf-8"))
        assert not errors, f"World initialization exceptions: {errors}"
        assert page.evaluate("typeof window.world500SetDate === 'function'"), (
            "World initialization did not finish"
        )
        count = page.evaluate("WORLD500_CATALOG.length")
        assert count >= len(
            json.loads((ROOT / "world500_catalog.json").read_text(encoding="utf-8"))["metrics"]
        )
        assert page.locator("#world500Metric option").count() > 0

        def enter(tab):
            page.evaluate(
                """tab => {
                const ids = {diary:'diary418Pane',log:'world527LogPane',stats:'world527StatsPane'};
                for (const [key,id] of Object.entries(ids)) document.getElementById(id).hidden = key !== tab;
                world527Enter(tab);
            }""",
                tab,
            )

        enter("diary")
        page.evaluate("world500SetDate('2024-03-01', false)")
        assert page.locator("#world500Date").input_value() == "2024-03-01"
        assert page.locator("#diary418Date").input_value() == "2024-03-01"
        enter("log")
        page.wait_for_function(
            "document.getElementById('world500Status').textContent.includes('接続設定')"
        )
        assert page.locator("#world500LogContent").is_visible()
        assert page.locator(".world517-audit [data-metric-id]").count() == count
        enter("stats")
        page.wait_for_function(
            "document.getElementById('world500ChartStatus').textContent.includes('接続設定')"
        )
        assert page.locator("#world500StatsContent").is_visible()
        page.set_viewport_size({"width": 390, "height": 844})
        enter("diary")
        assert page.locator("#world500DiaryContent").is_visible()
        assert "2024-03-01" in page.locator("#world502DiarySummary").inner_text()
        assert not errors, errors
        browser.close()
    print(
        "PASS: generated world JS, current catalog, date sync, three views, missing DB configuration, mobile DOM; all network requests blocked"
    )


if __name__ == "__main__":
    main()
