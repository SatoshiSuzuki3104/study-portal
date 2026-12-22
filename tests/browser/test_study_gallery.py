"""Exercise the shipped standalone HTML gallery with synthetic ICP-MS images."""

import argparse
import re
from pathlib import Path
from urllib.parse import unquote

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PORTAL = ROOT / "技術資格 Study Portal Ver.2.6.html"
ORIGIN = "https://study-gallery.test"


def lesson_html():
    template = (
        re.search(r"^const studyGalleryExample=`([\s\S]*?)`;", PORTAL.read_text(), re.M)
        .group(1)
        .replace(r"<\/script>", "</script>")
    )
    thumbnail = re.search(r"  <button[^>]+data-pending>.*?</button>", template, re.S).group()

    def gallery(theme, count):
        images = "".join(
            thumbnail.replace("画像本体URL", f"/images/{theme}-{index}.svg")
            .replace("画像の内容", f"{theme} {index}")
            .replace("資料の種類と解説", f"合成図 {theme} {index}")
            .replace("出典名", "合成資料")
            .replace("原典のHTTPS URL", f"{ORIGIN}/sources/{theme}-{index}")
            for index in range(1, count + 1)
        )
        return (
            f'<section class="sp-lesson"><h2>{theme}</h2><div class="sp-gallery">{images}</div>'
            f"<p>照合済みの教材本文と全選択肢の解説</p></section>"
        )

    sample = re.search(r'<div class="sp-gallery">.*?</div>', template, re.S).group()
    return (
        '<!doctype html><html lang="ja"><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1">'
        + template.replace(
            sample,
            gallery("ICP-MS", 8)
            + gallery("破損混在", 8)
            + '<p><a href="/original">確認済み原典</a>と独自の模式図で代替</p>'
            + gallery("画像なし", 1),
        )
    )


def swipe(page, horizontal_delta, vertical_delta=0):
    page.locator(".sp-lightbox img").evaluate(
        """(img, [dx, dy]) => {
          const Touch = (x, y) => ({clientX:x, clientY:y});
          const send = (type, points) => {
            const event = new Event(type, {bubbles:true});
            Object.defineProperties(event, {
              touches: {value: type === 'touchstart' ? points : []},
              changedTouches: {value: points},
            });
            img.dispatchEvent(event);
          };
          send('touchstart', [Touch(150, 150)]);
          send('touchend', [Touch(150 + dx, 150 + dy)]);
        }""",
        [horizontal_delta, vertical_delta],
    )


def verify_layout(browser, width):
    page = browser.new_page(
        viewport={"width": width, "height": 900}, has_touch=width == 390, service_workers="block"
    )
    errors = []
    requests = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def respond(route):
        url = route.request.url
        if url == ORIGIN + "/":
            route.fulfill(content_type="text/html", body=lesson_html())
        elif url.startswith(ORIGIN + "/images/"):
            requests.append(url)
            if unquote(url).endswith(("破損混在-2.svg", "画像なし-1.svg")):
                route.fulfill(status=404)
            else:
                route.fulfill(
                    content_type="image/svg+xml",
                    body='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">'
                    '<rect width="1200" height="800" fill="#1e40af"/></svg>',
                )
        else:
            route.abort()

    page.route("**/*", respond)
    page.goto(ORIGIN)
    normal = page.locator(".sp-lesson").filter(has=page.get_by_role("heading", name="ICP-MS"))
    mixed = page.locator(".sp-lesson").filter(has=page.get_by_role("heading", name="破損混在"))
    empty = page.locator(".sp-lesson").filter(has=page.get_by_role("heading", name="画像なし"))
    expect(normal.get_by_role("button")).to_have_count(8)
    mixed.scroll_into_view_if_needed()
    expect(mixed.get_by_role("button")).to_have_count(7)
    empty.scroll_into_view_if_needed()
    expect(empty.locator(".sp-gallery")).to_have_count(0)
    expect(empty.get_by_text("照合済みの教材本文と全選択肢の解説")).to_be_visible()
    expect(page.get_by_role("link", name="確認済み原典")).to_be_visible()

    viewer = page.get_by_role("dialog")
    counter = viewer.locator("output")
    first = normal.get_by_role("button", name="ICP-MS 1", exact=True)
    if width == 390:
        first.tap()
    else:
        first.click()
    expect(viewer).to_be_visible()
    expect(counter).to_have_text("1 / 8")
    expect(viewer.locator("img")).to_have_attribute("alt", "ICP-MS 1")
    expect(viewer.get_by_text("合成図 ICP-MS 1")).to_be_visible()
    expect(viewer.get_by_role("link", name="出典 合成資料")).to_have_attribute(
        "href", ORIGIN + "/sources/ICP-MS-1"
    )
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    assert viewer.evaluate("element => element.scrollWidth <= element.clientWidth")
    assert viewer.locator("img").bounding_box()["width"] <= width

    viewer.get_by_role("button", name="前の画像").click()
    expect(counter).to_have_text("8 / 8")
    page.keyboard.press("ArrowRight")
    expect(counter).to_have_text("1 / 8")
    if width == 390:
        swipe(page, -100)
        expect(counter).to_have_text("2 / 8")
        swipe(page, 100)
        expect(counter).to_have_text("1 / 8")
        swipe(page, -50, 100)
        expect(counter).to_have_text("1 / 8")
        viewer.get_by_role("button", name="閉じる").tap()
    else:
        page.keyboard.press("Escape")
    expect(viewer).not_to_be_visible()
    expect(first).to_be_focused()

    mixed.get_by_role("button", name="破損混在 1", exact=True).click()
    expect(counter).to_have_text("1 / 7")
    viewer.get_by_role("button", name="次の画像").click()
    expect(counter).to_have_text("2 / 7")
    expect(viewer.locator("img")).to_have_attribute("alt", "破損混在 3")
    assert len(requests) == len(set(requests)) == 17
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--engine", choices=("chromium", "webkit"), default="chromium")
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = getattr(playwright, args.engine).launch()
        for viewport_width in (390, 1280):
            verify_layout(browser, viewport_width)
            print(f"{args.engine} {viewport_width}px: standalone Study Portal gallery passed")
        browser.close()
