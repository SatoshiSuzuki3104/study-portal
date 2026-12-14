"""Isolated EXP-alpha browser acceptance with synthetic host and storage."""

from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PREFIX = "https://alpha.fixture.test/"
MODULE_DIR = ROOT / "frontend" / "expansion" / "knowledge"

HOST = """
async () => {
  const { createAlphaRuntime } = await import('/alpha-runtime.mjs');
  let scope = 'synthetic-a';
  const saved = new Map();
  let sequence = 0;
  window.visits = [];
  const runtime = createAlphaRuntime({
    context: () => ({ scope }),
    today: () => '2026-12-09',
    now: () => '2026-12-09T00:00:00Z',
    newId: () => 'id-' + ++sequence,
    confirm: () => true,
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
    storage: {
      read: async key => structuredClone(saved.get(key) ?? null),
      compareAndSwap: async (key, version, snapshot) => {
        if ((saved.get(key)?.version ?? 0) !== version) return false;
        saved.set(key, structuredClone(snapshot));
        return true;
      },
    },
  });
  window.runtime = runtime;
  window.switchAccount = () => {
    runtime.onAccountChange();
    scope = 'synthetic-b';
  };
  await runtime.mount('knowledge', document.querySelector('#knowledge'));
  await runtime.mount('recall', document.querySelector('#recall'));
  await runtime.mount('note', document.querySelector('#note'));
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
                    '<section id="note"></section>'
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
        note = page.locator("#note")
        knowledge.get_by_role("searchbox").fill("気温")
        knowledge.get_by_role("button", name="検索", exact=True).click()
        assert knowledge.get_by_role("button", name="資格問題｜気温問題").count() == 1
        knowledge.get_by_role("button", name="関連知識").first.click()
        assert knowledge.locator("svg").count() == 1
        assert knowledge.locator("svg line").count() == 1
        recall.get_by_role("button", name="資格問題｜気温問題").click()
        assert page.evaluate("visits") == ["q"]
        note.get_by_role("button", name="新規研究").click()
        note.get_by_label("研究テーマ").fill("気温の研究")
        note.get_by_label("関連資料検索").fill("気温")
        note.get_by_role("button", name="資料検索", exact=True).click()
        note.get_by_role("button", name="追加：気温研究").click()
        note.get_by_role("button", name="保存", exact=True).click()
        note.get_by_text("保存しました。", exact=True).wait_for()
        note.get_by_role("button", name="バックアップ出力").click()
        assert "気温の研究" in note.get_by_label("バックアップ JSON").input_value()
        page.evaluate("switchAccount()")
        assert knowledge.locator("*").count() == 0
        assert recall.locator("*").count() == 0
        assert note.locator("*").count() == 0
        page.evaluate("runtime.mount('note', document.querySelector('#note'))")
        page.evaluate("runtime.search('気温')")
        note.get_by_role("button", name="検索実行").click()
        note.get_by_text("研究ノートなし").wait_for()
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
