"""Browser smoke test against generated production JS, with no live database."""
import json
from pathlib import Path

from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
HTML = ROOT / "技術資格 Study Portal Ver.2.6.html"


def main():
    pane = BeautifulSoup(HTML.read_text(encoding="utf-8"), "html.parser").find(id="diary418Pane")
    assert pane is not None, "World observation pane missing"
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1200, "height": 900})
        errors = []
        unexpected = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        def reject_request(route):
            unexpected.append(route.request.url)
            route.abort()
        page.route("**/*", reject_request)
        page.set_content(str(pane))
        page.evaluate("""() => {
            document.getElementById('diary418Pane').hidden=false;
            Object.defineProperty(window,'localStorage',{value:{getItem:()=>null}});
            Object.defineProperty(window,'indexedDB',{value:{open:()=>{throw Error('fixture storage disabled')}}});
        }""")
        for filename in ("world500-catalog.js", "world500.js"):
            page.add_script_tag(content=(ROOT / filename).read_text(encoding="utf-8"))
        page.wait_for_function("typeof window.world500SetDate === 'function'")
        count = page.evaluate("WORLD500_CATALOG.length")
        assert count >= len(json.loads((ROOT / "world500_catalog.json").read_text(encoding="utf-8"))["metrics"])
        assert page.locator("#world500Metric option").count() > 0
        page.evaluate("world500SetDate('2024-03-01', false)")
        assert page.locator("#world500Date").input_value() == "2024-03-01"
        assert page.locator("#diary418Date").input_value() == "2024-03-01"
        page.evaluate("world527Enter('log')")
        page.wait_for_function("document.getElementById('world500Status').textContent.includes('接続設定')")
        assert not page.locator("#world500LogContent").evaluate("e=>e.hidden")
        assert page.locator(".world517-audit [data-metric-id]").count() == count
        page.evaluate("world527Enter('stats')")
        page.wait_for_function("document.getElementById('world500ChartStatus').textContent.includes('接続設定')")
        assert not page.locator("#world500StatsContent").evaluate("e=>e.hidden")
        page.set_viewport_size({"width": 390, "height": 844})
        page.evaluate("world527Enter('diary')")
        assert not page.locator("#world500DiaryContent").evaluate("e=>e.hidden")
        assert "2024-03-01" in page.locator("#world502DiarySummary").inner_text()
        assert not errors, errors
        # No successful external requests are allowed. Local images may be attempted
        # by the static markup; aborting them is intentional in this isolated test.
        browser.close()
    print("PASS: generated world JS, current catalog, date sync, three views, missing DB configuration, mobile DOM; all network requests blocked")


if __name__ == "__main__":
    main()
