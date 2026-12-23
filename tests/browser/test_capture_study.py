"""Offline screenshot study regression with synthetic material."""

from pathlib import Path
from urllib.parse import unquote, urlparse

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]


def local_only(route):
    url = urlparse(route.request.url)
    path = (ROOT / unquote(url.path).lstrip("/")).resolve()
    if url.hostname == "local" and path.is_relative_to(ROOT) and path.is_file():
        return route.fulfill(path=path)
    return route.abort()


def main():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 390, "height": 844})
        page.set_default_timeout(8000)
        page.route("**/*", local_only)
        page.goto("https://local/技術資格 Study Portal Ver.2.6.html")
        page.get_by_text("技術学習", exact=True).first.click()
        assert page.locator("#captureStudy iframe").count() == 0
        page.locator("#captureStudy summary").click()
        frame = page.frame_locator("#captureStudy iframe")
        source = frame.locator("#source")
        source.fill("センサーを日射から保護することと、観測地点を日陰にすることは別である。")
        frame.locator("#build").click()
        cards = frame.locator("article")
        assert cards.count() == 3
        assert "観測地点" not in cards.first.inner_text()
        cards.first.locator("summary").click()
        assert "観測地点を日陰にすること" in cards.first.inner_text()
        cards.first.locator("button").click()
        page.wait_for_function("document.getElementById('sp32CardQ').value.length > 0")
        cards.last.locator("button").click()
        page.get_by_text("入力中のカードを保存", exact=False).wait_for()
        assert page.input_value("#sp32CardA") == "観測地点を日陰にすること"
        page.click("#sp32CardSave")
        page.wait_for_function("document.getElementById('sp32CardQ').value === ''")
        page.click("#sp32CardReveal")
        assert "観測地点を日陰にすること" in page.inner_text("#sp32CardFace")
        source.fill("温度計とは、温度を測る器具である。")
        assert cards.count() == 0
        frame.locator("#build").click()
        assert "温度計とは何か" in cards.first.inner_text()
        source.evaluate("e => e.setSelectionRange(5, 10)")
        frame.locator("#mask").click()
        assert "【　】" in cards.last.inner_text()
        frame.locator("#clear").click()
        assert not source.input_value() and not cards.count()
        browser.close()


if __name__ == "__main__":
    main()
