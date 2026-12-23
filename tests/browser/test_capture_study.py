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
        for sentence in [
            "センサーを日射から保護することと、観測地点を日陰にすることは別である。",
            "気温を観測する際は、温度計を直射日光から保護する。",
            "温度計とは、温度を測る器具である。",
            "測定する場合は、水平に置く。",
            "温度は２０℃以上。",
            "電流の単位はアンペアである。",
        ]:
            source.fill(sentence)
            frame.locator("#advanced").click()
            assert cards.count() == 3
            quiz = frame.locator("article").filter(has_text="四択").first
            choices = quiz.locator(".choices button")
            assert len(set(choices.all_text_contents())) == 4
            assert not quiz.locator("details small").is_visible()
            correct = 0
            for choice in choices.all():
                choice.click()
                feedback = quiz.locator("[role=status]").inner_text()
                correct += feedback.startswith("正解！")
                assert len(feedback) > 8
                assert sentence in quiz.locator("details small").inner_text()
                assert quiz.locator("details p").count() == 4
            assert correct == 1
        source.evaluate("() => { Math.random = () => 0; }")
        for op, total in [("以上", 2), ("以下", 2), ("超", 1), ("未満", 1)]:
            source.fill(f"温度は20℃{op}。")
            frame.locator("#advanced").click()
            assert cards.nth(1).locator(".choices button").first.inner_text() == "正しい"
            assert cards.last.locator(".choices button").first.inner_text() != f"{total}件"
            cards.nth(1).get_by_text("正しい", exact=True).click()
            feedback = cards.nth(1).locator("[role=status]").inner_text()
            assert feedback.startswith("正解！") == (total == 2)
            cards.last.get_by_text(f"{total}件", exact=True).click()
            assert cards.last.locator("[role=status]").inner_text().startswith("正解！")
        cards.first.get_by_text("暗記カードへ").click()
        page.wait_for_function("document.getElementById('sp32CardA').value.includes('境界')")
        source.fill("短い。")
        frame.locator("#advanced").click()
        assert cards.count() == 0
        assert "発展問題を作れる文がありません" in frame.locator("#count").inner_text()
        browser.close()


if __name__ == "__main__":
    main()
