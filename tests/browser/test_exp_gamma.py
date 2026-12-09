"""Real Chromium/WebKit DOM regression of independent EXP-gamma modules."""

from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
MODULE_ROOT = ROOT / "frontend/expansion/system"
PREFIX = "/frontend/expansion/system/"


def serve_fixture(route):
    parsed = urlparse(route.request.url)
    if parsed.netloc != "fixture.test":
        route.abort()
        return
    if parsed.path == "/":
        route.fulfill(
            content_type="text/html",
            body="""<!doctype html><html lang="ja"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<body><main id="fixture"></main></body></html>""",
        )
        return
    name = parsed.path.removeprefix(PREFIX)
    if parsed.path.startswith(PREFIX) and "/" not in name and name.endswith(".mjs"):
        source = MODULE_ROOT / name
        if source.is_file():
            route.fulfill(
                content_type="text/javascript", body=source.read_text(encoding="utf-8")
            )
            return
    route.abort()


def check_browser(browser):
    page = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/*", serve_fixture)
    page.goto("https://fixture.test/")
    page.evaluate(
        """async () => {
        const {createExpansionHost} = await import(
            '/frontend/expansion/system/exp-gamma-host.mjs');
        window.context = {
          authorized: true, scope: 'synthetic-owner', date: '2026-12-09',
          now: Date.parse('2026-12-09T12:00:00Z'), maxAgeMs: 86400000,
          rows: [['w:ojt-trouble-03', {name: '非常用発電機の始動失敗'}]],
          searchAvailable: true, summaries: [], storage: {estimate: async () => ({
            usage: 123, quota: 1000
          })}
        };
        window.routes = [];
        window.host = createExpansionHost(() => window.context, id => routes.push(id));
        window.openFeature = id => host.open(id, document.querySelector('#fixture'));
      }"""
    )
    for width in (320, 390, 768, 1200):
        page.set_viewport_size({"width": width, "height": 844})
        assert page.evaluate("openFeature('EX04')")
        page.get_by_role("button", name="非常用発電機の始動失敗").click()
        answer = "立入・操作を制限し、責任者に連絡して影響を確認する。"
        page.get_by_role("button", name=answer).click()
        page.get_by_role("button", name="記録を出力する").click()
        assert page.locator("textarea").input_value()
        assert page.evaluate(
            "JSON.parse(document.querySelector('textarea').value)"
            ".record.answers.length === 1"
        )
        assert page.evaluate("openFeature('EX09')")
        page.get_by_role("button", name="ブラウザ容量を計測する").click()
        page.get_by_text("ブラウザ使用量：", exact=False).wait_for()
        assert "123 bytes" in page.get_by_role("status").inner_text()
        assert page.evaluate("openFeature('EX10')")
        page.get_by_role("button", name="共通横断検索").click()
        assert page.evaluate("routes.at(-1) === 'EX01'")
        assert page.locator("h4").count() == 5
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.evaluate("context.scope = 'synthetic-other'; host.refresh()")
    assert page.locator("#fixture").inner_text() == ""
    page.evaluate("context.authorized = false")
    assert not page.evaluate("openFeature('EX10')")
    assert not errors, errors
    page.close()


def main():
    with sync_playwright() as playwright:
        for name in ("chromium", "webkit"):
            browser = getattr(playwright, name).launch(headless=True)
            try:
                check_browser(browser)
                print(f"PASS {name}: 4 viewport sizes, 3 independent features")
            finally:
                browser.close()


if __name__ == "__main__":
    main()
