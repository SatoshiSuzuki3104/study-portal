"""Isolated daily calendar shortlist/layout regression, with synthetic public facts only."""

import argparse
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
DATE = "2027-01-01"
WIKITEXT = """== できごと ==
* 100年 - 皇帝が即位した。
* 200年 - 王位継承が行われた。
* 300年 - 教皇が就任した。
* 1801年 - 小惑星ケレスを発見した。
* 1900年 - 発電所が完成した。
* 1900年 - 発電所が完成した。
* 1901年 - 新しいワクチンを開発した。
* 1902年 - 鉄道が開通した。
* 1903年 - 新通貨が導入された。
* 1904年 - 新しい食品を発売した。
== 誕生日 ==
* 科学者の誕生日
== 記念日・年中行事 ==
* 元日（元旦）
* 歳旦祭（各社寺）
"""


def run(engine_name):
    with sync_playwright() as playwright:
        options = {}
        if engine_name == "chromium" and os.getenv("NEXUS_CHROMIUM_EXECUTABLE"):
            options["executable_path"] = os.environ["NEXUS_CHROMIUM_EXECUTABLE"]
        browser = getattr(playwright, engine_name).launch(**options)
        page = browser.new_page(viewport={"width": 390, "height": 844})
        requests = []
        page.add_init_script("Date.now = () => Date.parse('2027-01-01T01:00:00Z');")
        html = """<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width">
        <style> *{box-sizing:border-box} body{margin:0;font:15px sans-serif}
        :root{--panel:#fff;--field:#f8fafc;--line:#cbd3dc;--accent:#087b6d;--chart-warm:#a66813}
        .home-station{width:min(100%,440px);padding:12px}
        .card{border:1px solid var(--line);padding:16px;border-radius:12px}
        h2{font-size:17px;margin:0 0 12px} .muted{font-size:12px}
        </style><main id="homePane"><div class="home-station"></div></main>
        <script type="module" src="/frontend/home/today.mjs"></script></html>"""

        def fixture(route):
            url = route.request.url
            if url == "https://fixture.invalid/":
                route.fulfill(content_type="text/html", body=html)
            elif url == "https://fixture.invalid/frontend/home/today.mjs":
                route.fulfill(path=ROOT / "frontend/home/today.mjs")
            elif url == "https://fixture.invalid/frontend/home/today-events.mjs":
                route.fulfill(path=ROOT / "frontend/home/today-events.mjs")
            elif url in (
                "https://fixture.invalid/assets/home-koyomi/event-atlas-0.webp",
                "https://fixture.invalid/assets/home-koyomi/event-atlas-1.webp",
            ):
                route.fulfill(path=ROOT / "assets/home-koyomi" / url.rsplit("/", 1)[-1])
            elif url == "https://fixture.invalid/assets/home-koyomi/season-00.webp":
                route.fulfill(path=ROOT / "assets/home-koyomi/season-00.webp")
            elif url.startswith("https://ja.wikipedia.org/w/api.php?"):
                requests.append(url)
                route.fulfill(json={"parse": {"revid": 12345, "wikitext": WIKITEXT}})
            else:
                route.abort()

        page.route("**/*", fixture)
        page.goto("https://fixture.invalid/")
        card = page.locator("#homeTodayFacts")
        expect(card.locator(".nx-day-event:visible")).to_have_count(1)
        expect(card.locator(".nx-day-event-title:visible")).to_have_text("元日")
        expect(card.locator("[data-holiday]")).to_be_hidden()
        expect(card.locator("[data-heading-date]")).to_have_text("1月1日 金曜日")
        expect(card.locator("[data-calendar]")).to_contain_text("雪下出麦")
        expect(card.locator("[data-calendar]")).to_contain_text("雪の下で麦が芽を出し")
        photo = card.locator(".nx-calendar-photo img")
        expect(photo).to_be_visible()
        expect(photo).to_have_attribute("alt", "雪下出麦の季節イメージ")
        page.wait_for_function("document.querySelector('.nx-calendar-photo img').naturalWidth > 0")
        expect(card.locator(".nx-calendar-photo figcaption")).to_have_text("季節イメージ（AI）")
        details = card.locator(".nx-calendar-details")
        detail_cards = details.locator(".nx-calendar-detail-card")
        expect(details.locator("summary")).to_have_text("暦の詳細を見る")
        expect(detail_cards).to_have_count(9)
        expect(details.locator(".nx-calendar-detail-grid")).to_be_hidden()
        details.locator("summary").focus()
        page.keyboard.press("Enter")
        expect(details.locator("summary")).to_have_text("暦の詳細を閉じる")
        expect(details.locator(".nx-calendar-detail-grid")).to_be_visible()
        expect(detail_cards.filter(has_text="仏滅")).to_contain_text("ぶつめつ")
        expect(detail_cards.filter(has_text="庚辰")).to_contain_text("かのえたつ")
        expect(detail_cards.filter(has_text="鬼宿")).to_contain_text("きしゅく")
        expect(detail_cards.filter(has_text="天恩日")).to_contain_text("てんおんにち")
        expect(card.locator(".nx-day-event:visible")).to_have_count(1)
        expect(card.locator(".nx-day-event")).to_have_count(3)
        more = card.locator(".nx-day-event-more")
        expect(more.locator("summary")).to_have_text("ほかの2件を見る")
        more.locator("summary").focus()
        page.keyboard.press("Enter")
        expect(card.locator(".nx-day-event:visible")).to_have_count(3)
        expect(more.locator("summary")).to_have_text("ほかの2件を閉じる")
        expect(card.locator("[data-legacy]")).to_be_hidden()
        assert len(requests) == 0
        for width in (320, 390, 820, 1280):
            page.set_viewport_size({"width": width, "height": 900})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert page.evaluate(
                """() => {
                    const picture = document.querySelector('.nx-calendar-photo img').getBoundingClientRect();
                    const text = document.querySelector('.nx-calendar-explanation').getBoundingClientRect();
                    return picture.width > 0 && Math.abs(picture.width - picture.height) < 2 &&
                        picture.right <= text.left && text.width > 0;
                }"""
            )
        details.locator("summary").click()
        expect(details.locator(".nx-calendar-detail-grid")).to_be_hidden()
        details.locator("summary").click()
        expect(details.locator(".nx-calendar-detail-grid")).to_be_visible()
        assert len(requests) == 0
        page.reload()
        expect(details.locator(".nx-calendar-detail-grid")).to_be_hidden()
        expect(card.locator(".nx-day-event:visible")).to_have_count(1)
        assert len(requests) == 0
        page.evaluate(
            """() => {
                Date.now = () => Date.parse('2027-01-02T01:00:00Z');
                document.dispatchEvent(new Event('visibilitychange'));
            }"""
        )
        expect(card.locator("[data-calendar]")).to_contain_text("大安")
        expect(card.locator("[data-calendar]")).to_contain_text("巳の日")
        expect(card.locator("[data-calendar]")).to_contain_text("月齢 24.1")
        expect(card.locator("[data-calendar]")).to_contain_text("書き初め")
        expect(details.locator(".nx-calendar-detail-grid")).to_be_hidden()
        details.locator("summary").click()
        expect(detail_cards.filter(has_text="大安")).to_contain_text("だいあん")
        expect(detail_cards.filter(has_text="辛巳")).to_contain_text("かのとみ")
        expect(detail_cards.filter(has_text="書き初め")).to_contain_text("初夢")
        expect(detail_cards.filter(has_text="巳の日")).to_contain_text("弁財天")
        expect(detail_cards.filter(has_text="月齢")).to_contain_text("24.1")
        expect(card.locator("[data-heading-date]")).to_have_text("1月2日 土曜日")
        expect(card.locator("[data-heading-date]")).to_have_attribute("data-weekday", "6")
        expect(card.locator("[data-heading-date]")).to_have_css("color", "rgb(35, 101, 173)")
        expect(card.locator(".nx-day-event-title:visible")).to_have_text("書き初め")
        expect(card.locator(".nx-day-event:visible")).to_have_count(1)
        expect(card.locator(".nx-day-event").nth(1)).to_contain_text("初夢")
        expect(card.locator(".nx-day-event").nth(2)).to_contain_text("お正月の遊び")
        more.locator("summary").click()
        expect(card.locator(".nx-day-event:visible")).to_have_count(3)
        for index in range(3):
            art = card.locator(".nx-day-event-art").nth(index)
            expect(art).to_be_visible()
            assert "event-atlas-0.webp" in art.evaluate(
                "(node) => getComputedStyle(node).backgroundImage"
            )
        assert page.evaluate(
            """() => new Promise(resolve => {
                const image = new Image();
                image.onload = () => resolve(image.naturalWidth === 800);
                image.onerror = () => resolve(false);
                image.src = '/assets/home-koyomi/event-atlas-0.webp';
            })"""
        )
        if os.getenv("NEXUS_TODAY_SCREENSHOT"):
            page.screenshot(path=os.environ["NEXUS_TODAY_SCREENSHOT"], full_page=True)
        page.evaluate(
            """() => {
                Date.now = () => Date.parse('2027-01-03T01:00:00Z');
                document.dispatchEvent(new Event('visibilitychange'));
            }"""
        )
        expect(card.locator("[data-heading-date]")).to_have_text("1月3日 日曜日")
        expect(card.locator("[data-heading-date]")).to_have_attribute("data-weekday", "0")
        expect(card.locator("[data-heading-date]")).to_have_css("color", "rgb(189, 38, 58)")
        expect(card.locator(".nx-day-event:visible")).to_have_count(1)
        expect(card.locator(".nx-day-event-title:visible")).to_have_text("箱根駅伝")
        assert len(requests) == 0
        page.context.set_offline(True)
        page.evaluate(
            """() => {
                Date.now = () => Date.parse('2027-01-05T01:00:00Z');
                document.dispatchEvent(new Event('visibilitychange'));
            }"""
        )
        expect(card.locator("[data-calendar]")).to_contain_text("芹乃栄")
        expect(card.locator("[data-calendar]")).not_to_contain_text("雪下出麦")
        expect(card.locator(".nx-calendar-photo img")).to_have_attribute(
            "src", "https://fixture.invalid/assets/home-koyomi/season-01.webp"
        )
        expect(card.locator(".nx-calendar-photo")).to_be_hidden()
        expect(card.locator(".nx-calendar-explanation")).to_be_visible()
        expect(details.locator(".nx-calendar-detail-grid")).to_be_hidden()
        details.locator("summary").click()
        expect(details.locator(".nx-calendar-detail-grid")).to_be_visible()
        expect(card.locator(".nx-day-event-title:visible")).to_have_text("囲碁の日")
        expect(card.locator(".nx-day-event")).to_have_count(3)
        assert len(requests) == 0
        page.context.set_offline(False)
        page.evaluate(
            """() => {
                Date.now = () => Date.parse('2026-01-01T01:00:00Z');
                document.dispatchEvent(new Event('visibilitychange'));
            }"""
        )
        expect(card.locator("[data-events]")).to_be_hidden()
        expect(card.locator("[data-holiday]")).to_contain_text("元日")
        expect(card.locator(".nx-today-item:visible")).to_have_count(1)
        expect(card).not_to_contain_text("皇帝")
        expect(card).not_to_contain_text("歳旦祭")
        expect(card.locator(".nx-today-item").filter(has_text="発電所")).to_have_count(1)
        expect(card.get_by_text("Wikipedia 当日ページ")).to_have_attribute(
            "href", "https://ja.wikipedia.org/w/index.php?oldid=12345"
        )
        card.locator(".nx-today-more summary").click()
        expect(card.locator(".nx-today-item:visible")).to_have_count(3)
        assert len(requests) == 1
        page.evaluate(
            """() => {
                const key = 'nexus.home.today.v1';
                const entry = JSON.parse(localStorage.getItem(key));
                delete entry.selectionVersion;
                entry.sections.history = ['1801年 - 小惑星ケレスを発見した。'];
                localStorage.setItem(key, JSON.stringify(entry));
                Date.now = () => Date.parse('2026-01-02T01:00:00Z');
                document.dispatchEvent(new Event('visibilitychange'));
            }"""
        )
        page.wait_for_function("!document.querySelector('[data-retry]').disabled")
        page.evaluate(
            """() => {
                Date.now = () => Date.parse('2026-01-01T01:00:00Z');
                document.dispatchEvent(new Event('visibilitychange'));
            }"""
        )
        expect(card.locator(".nx-today-item:visible")).to_have_count(1)
        card.get_by_role("button", name="参考情報を再取得").click()
        expect(card.locator(".nx-today-item:visible")).to_have_count(1)
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--engine", choices=["chromium", "webkit"], default="chromium")
    run(parser.parse_args().engine)
