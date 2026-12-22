"""Isolated EXP-alpha browser acceptance with a synthetic host."""

from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PREFIX = "https://alpha.fixture.test/"
MODULE_DIR = ROOT / "frontend" / "expansion" / "knowledge"

HOST = """
async () => {
  const { createAlphaRuntime } = await import('/alpha-runtime.mjs');
  let scope = 'synthetic-a';
  window.visits = [];
  const runtime = createAlphaRuntime({
    context: () => ({ scope }),
    today: () => '2026-12-09',
    study: {
      reviewRows: () => [{ k: 'q', due: '2026-12-09', weak: true }],
      learn: () => ({ topics: ['気温'] }),
      label: () => '気温問題',
      navigate: id => visits.push(id),
    },
    paper: {
      rows: () => [['p', { title: '気温研究', explanations: { e: {} } }]],
      keywords: () => ['気温'],
      due: () => true,
      navigate: id => visits.push(id),
    },

  });
  window.runtime = runtime;
  window.switchAccount = () => {
    runtime.onAccountChange();
    scope = 'synthetic-b';
  };
  await runtime.mount('knowledge', document.querySelector('#knowledge'));
  await runtime.mount('recall', document.querySelector('#recall'));
}
"""


def run(browser, width):
    page = browser.new_page(viewport={"width": width, "height": 850})
    errors = []
    external = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def handle(route):
        url = route.request.url
        if url == PREFIX:
            route.fulfill(
                content_type="text/html",
                body=(
                    '<meta name="viewport" content="width=device-width,initial-scale=1">'
                    '<section id="knowledge"></section><section id="recall"></section>'
                ),
            )
            return
        if url.startswith(PREFIX):
            name = url.removeprefix(PREFIX)
            path = MODULE_DIR / name
            if path.parent == MODULE_DIR and path.suffix == ".mjs" and path.is_file():
                route.fulfill(content_type="text/javascript", body=path.read_text("utf-8"))
                return
        external.append(url)
        route.abort()

    page.route("**/*", handle)
    try:
        page.goto(PREFIX)
        page.evaluate(HOST)
        knowledge = page.locator("#knowledge")
        recall = page.locator("#recall")
        knowledge.get_by_role("searchbox").fill("気温")
        knowledge.get_by_role("button", name="検索", exact=True).click()
        assert knowledge.get_by_role("button", name="資格問題｜気温問題").count() == 1
        knowledge.get_by_role("button", name="関連知識").first.click()
        assert knowledge.locator("svg").count() == 1
        assert knowledge.locator("svg line").count() == 1
        recall.get_by_role("button", name="資格問題｜気温問題").click()
        assert page.evaluate("visits") == ["q"]
        page.evaluate("switchAccount()")
        assert knowledge.locator("*").count() == 0
        assert recall.locator("*").count() == 0
        assert not errors, errors
        assert not external, external
    finally:
        page.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        try:
            for width in (390, 768, 1440):
                run(browser, width)
                print(f"EXP-alpha isolated Chromium {width}px: PASS")
        finally:
            browser.close()
