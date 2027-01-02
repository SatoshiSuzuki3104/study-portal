"""Real portal and vendored Sakuga core, with all external network blocked."""

import argparse
import os
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PORTAL = ROOT / "技術資格 Study Portal Ver.2.6.html"
ORIGIN = "https://nexus-sakuga.test"
KEY = "nexus.design.sakuga-vfx"


def run(browser, width, touch=False):
    page = browser.new_page(
        viewport={"width": width, "height": 900},
        has_touch=touch,
        service_workers="block",
    )
    requests = []
    errors = []

    def serve_local(route):
        url = urlsplit(route.request.url)
        path = (ROOT / unquote(url.path).lstrip("/")).resolve()
        if url.netloc != "nexus-sakuga.test" or not path.is_relative_to(ROOT):
            route.abort()
        elif url.path == "/":
            route.fulfill(path=PORTAL, content_type="text/html; charset=utf-8")
        elif path.is_file():
            requests.append(url.path)
            route.fulfill(path=path)
        else:
            route.abort()

    page.route("**/*", serve_local)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(ORIGIN, wait_until="domcontentloaded")
    page.wait_for_function("document.querySelector('#storageStartup').hidden", timeout=20000)
    toggle = page.locator("#nexusSakugaToggle")
    open_settings = page.locator("#themePickerTrigger")
    close_settings = page.locator("#themePickerClose")
    canvas = page.locator("canvas.sakuga-fx")
    vendor = "/frontend/vendor/sakuga-vfx/core.js"
    target = page.locator("#modeQual")

    def activate(locator):
        if touch:
            locator.tap()
        else:
            locator.click()

    activate(open_settings)
    expect(toggle).to_have_text("Sakuga VFX：OFF")
    expect(toggle).to_have_attribute("aria-pressed", "false")
    assert vendor not in requests
    activate(close_settings)
    activate(target)
    expect(target).to_have_attribute("aria-pressed", "true")
    expect(canvas).to_have_count(0)

    activate(open_settings)
    activate(toggle)
    expect(toggle).to_have_attribute("aria-pressed", "true")
    expect(page.locator("#nexusSakugaStatus")).to_have_text("ボタン・選択操作にアニメ演出")
    assert vendor in requests
    assert page.evaluate("(key) => localStorage.getItem(key)", KEY) == "on"
    activate(close_settings)

    # Navigation and its actual native behavior continue, with real rendered effects.
    home = page.locator("#modeHome")
    activate(home)
    expect(home).to_have_attribute("aria-pressed", "true")
    expect(canvas).to_have_count(1)
    expect(canvas).to_have_attribute("aria-hidden", "true")
    assert canvas.evaluate("(el) => getComputedStyle(el).pointerEvents") == "none"
    page.wait_for_function(
        """() => {
            const c = document.querySelector('canvas.sakuga-fx');
            const pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
            return pixels.some((value, index) => index % 4 === 3 && value > 0);
        }"""
    )
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

    # Real native control and keyboard behavior, including an action that moves no data.
    page.evaluate(
        """() => {
            const box = document.createElement('input');
            box.type = 'checkbox'; box.id = 'sakuga-test-checkbox';
            box.style.cssText = 'position:fixed;bottom:20px;left:20px;z-index:9999;width:32px;height:32px';
            document.body.append(box);
            const button = document.createElement('button');
            button.type = 'button'; button.id = 'sakuga-test-primary'; button.className = 'primary';
            button.textContent = 'テスト操作';
            button.style.cssText = 'position:fixed;bottom:20px;left:75px;z-index:9999';
            button.addEventListener('click', () => button.dataset.clicked = 'true');
            document.body.append(button);
        }"""
    )
    page.wait_for_timeout(250)
    check = page.locator("#sakuga-test-checkbox")
    check.focus()
    page.keyboard.press("Space")
    expect(check).to_be_checked()
    expect(canvas).to_have_css("visibility", "visible")
    page.wait_for_timeout(250)
    primary = page.locator("#sakuga-test-primary")
    activate(primary)
    expect(primary).to_have_attribute("data-clicked", "true")
    expect(canvas).to_have_css("visibility", "visible")
    assert page.evaluate("window.SakugaFX.version") == 2

    # The switch must immediately cancel visible effects and persist through reload.
    activate(open_settings)
    activate(toggle)
    expect(toggle).to_have_attribute("aria-pressed", "false")
    expect(canvas).to_have_css("visibility", "hidden")
    assert page.evaluate("(key) => localStorage.getItem(key)", KEY) == "off"
    activate(close_settings)
    activate(target)
    expect(target).to_have_attribute("aria-pressed", "true")
    expect(canvas).to_have_css("visibility", "hidden")
    page.reload(wait_until="domcontentloaded")
    page.wait_for_function("document.querySelector('#storageStartup').hidden", timeout=20000)
    activate(open_settings)
    expect(toggle).to_have_attribute("aria-pressed", "false")
    expect(canvas).to_have_count(0)

    # System-level motion preference wins even when the saved switch is ON.
    page.emulate_media(reduced_motion="reduce")
    activate(toggle)
    expect(toggle).to_have_attribute("aria-pressed", "true")
    expect(page.locator("#nexusSakugaStatus")).to_contain_text("動きを減らす")
    activate(close_settings)
    activate(home)
    expect(canvas).to_have_count(0)
    page.reload(wait_until="domcontentloaded")
    page.wait_for_function("document.querySelector('#storageStartup').hidden", timeout=20000)
    activate(open_settings)
    expect(toggle).to_have_attribute("aria-pressed", "true")
    expect(page.locator("#nexusSakugaStatus")).to_contain_text("動きを減らす")
    expect(canvas).to_have_count(0)
    assert not any("Sakuga" in error or "sakuga" in error for error in errors), errors
    page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--engine", choices=("chromium", "webkit"), default="chromium")
    args = parser.parse_args()
    with sync_playwright() as playwright:
        options = {}
        if args.engine == "chromium" and os.getenv("NEXUS_CHROMIUM_EXECUTABLE"):
            options["executable_path"] = os.environ["NEXUS_CHROMIUM_EXECUTABLE"]
        browser = getattr(playwright, args.engine).launch(**options)
        for viewport_width, touch in ((390, True), (1280, False)):
            run(browser, viewport_width, touch)
            print(
                f"{args.engine} {viewport_width}px: Sakuga VFX on/off, real action and motion passed"
            )
        browser.close()
