"""Verify the real Study Portal prompt and inline picture instructions without external requests."""

import argparse
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PORTAL = ROOT / "技術資格 Study Portal Ver.2.6.html"
ORIGIN = "https://study-gallery.test"


def serve_local(route):
    url = urlsplit(route.request.url)
    path = (ROOT / url.path.lstrip("/")).resolve()
    if url.netloc != "study-gallery.test" or not path.is_relative_to(ROOT):
        route.abort()
    elif url.path == "/":
        route.fulfill(path=PORTAL, content_type="text/html; charset=utf-8")
    elif path.is_file():
        route.fulfill(path=path)
    else:
        route.abort()


def verify_layout(browser, width):
    page = browser.new_page(viewport={"width": width, "height": 850}, service_workers="block")
    page.route("**/*", serve_local)
    page.add_init_script("""document.execCommand = command => {
      if(command !== 'copy') return false;
      window.copied = document.querySelector("body > textarea:last-child").value;
      return true;
    }""")
    page.goto(ORIGIN, wait_until="domcontentloaded")
    for attempt in range(2):
        if attempt:
            page.reload(wait_until="domcontentloaded")
        page.wait_for_function(
            "document.querySelector('#prompt')?.value.length > 1000", timeout=15000
        )
        page.evaluate("document.querySelector('#copy').click()")
        prompt = page.evaluate("window.copied")
        assert prompt == page.locator("#prompt").input_value()
        for rule in [
            "回答先はチャット本文のみ",
            "HTMLの生成・出力を禁止",
            "標準40〜50枚",
            "正誤対比図",
            "目標24〜30点",
            "短い思い出し問題を3問",
            "ネイティブ画像ギャラリーを優先",
            "品質上の注記も含めて回答には一切出さない",
            "STUDY_PORTAL_META",
        ]:
            assert rule in prompt, rule
        for obsolete in [
            "HTML教材",
            "HTMLプレビュー",
            "<style",
            "<dialog",
            "sp-gallery",
            "回答末尾で、元問題",
        ]:
            assert obsolete not in prompt, obsolete
    page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--engine", choices=("chromium", "webkit"), default="chromium")
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = getattr(playwright, args.engine).launch()
        for viewport_width in (390, 1280):
            verify_layout(browser, viewport_width)
            print(f"{args.engine} {viewport_width}px: chat-only prompt and image rules passed")
        browser.close()
