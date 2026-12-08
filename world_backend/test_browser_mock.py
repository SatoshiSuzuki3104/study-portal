from pathlib import Path
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
s = BeautifulSoup((root / "技術資格 Study Portal Ver.2.6.html").read_text(), "html.parser")
pane = s.find(id="diary418Pane")
assert pane
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--no-sandbox"])
    page = b.new_page(viewport={"width": 1100, "height": 800})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_content(str(pane))
    page.evaluate(
        """()=>{document.getElementById('diary418Pane').hidden=false; Object.defineProperty(window,'localStorage',{value:{getItem:()=>null}}); Object.defineProperty(window,'indexedDB',{value:{open:()=>{throw Error('mock storage')}}});}"""
    )
    page.add_script_tag(content=(root / "world500-catalog.js").read_text())
    page.add_script_tag(content=(root / "world500.js").read_text())
    page.locator("#world500LogTab").click()
    page.wait_for_timeout(300)
    assert page.locator("#world500Catalog .world500-item").count() == 263
    assert "未実装" in page.locator("#world500Catalog").text_content()
    page.locator("#world500DiaryTab").click()
    page.wait_for_timeout(300)
    assert page.locator("#world502DiarySummary .world500-item").count() == 263
    assert "263" in page.locator("#world502DiarySummary").text_content()
    assert not errors, errors
    print(
        "Mock browser: catalog 263, diary 263, mode navigation, no uncaught errors; real navigation blocked"
    )
    b.close()
