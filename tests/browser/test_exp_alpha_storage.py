"""Research note storage acceptance using actual portalDB at a synthetic origin."""

from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PREFIX = "https://alpha-storage.fixture.test/"
MODULE_DIR = ROOT / "frontend" / "expansion" / "knowledge"

SETUP = """
async () => {
  const {createNoteStateStorage} = await import('/note-state-storage.mjs');
  const {createNoteRepository} = await import('/note-repository.mjs');
  const key = 'techStudyPortal.v2.account.synthetic-alpha';
  let scope = key;
  await portalDB.init();
  if (!portalDB.read(key)) {
    await portalDB.put(key, {
      state: {answers: {q: 'preserved'}, practiceStudy: {items: {}}},
      stamp: 'synthetic'
    });
    await portalDB.flush();
  }
  const storage = createNoteStateStorage({
    field: 'fixtureNotes',
    activeScope: () => scope,
    readState: async id => {
      await portalDB.flush();
      await portalDB.verify(id);
      return portalDB.read(id)?.state;
    },
    compareAndSwapState: async (id, expected, next) => {
      if (scope !== id) return false;
      const record = portalDB.read(id);
      if (JSON.stringify(record.state) !== JSON.stringify(expected)) return false;
      // Test-only owner; actual cloud stamp, merge and render require integration.
      await portalDB.put(id, {...record, state: next});
      await portalDB.flush();
      await portalDB.verify(id);
      return JSON.stringify(portalDB.read(id).state) === JSON.stringify(next);
    }
  });
  window.repo = createNoteRepository({scope, activeScope: () => scope, ...storage});
  window.input = {id: 'n', scope, theme: '研究ノート'};
  window.meta = {
    expectedRevision: 0, operationId: 'op1', now: '2026-12-09T00:00:00Z'
  };
  window.readFixture = () => portalDB.read(key);
  window.switchScope = () => { scope = 'different-synthetic-account'; };
}
"""


def run(browser):
    context = browser.new_context()
    page = context.new_page()

    def route_request(route):
        url = route.request.url
        if url == PREFIX:
            route.fulfill(content_type="text/html", body="<main>synthetic storage</main>")
        elif url == PREFIX + "storage.js":
            route.fulfill(
                content_type="text/javascript",
                body=(ROOT / "storage.js").read_text("utf-8"),
            )
        elif url.startswith(PREFIX):
            path = MODULE_DIR / url.removeprefix(PREFIX)
            if path.parent == MODULE_DIR and path.suffix == ".mjs" and path.is_file():
                route.fulfill(content_type="text/javascript", body=path.read_text("utf-8"))
            else:
                route.abort()
        else:
            route.abort()

    page.route("**/*", route_request)

    def setup():
        page.add_script_tag(url=PREFIX + "storage.js")
        page.evaluate(SETUP)

    try:
        page.goto(PREFIX)
        setup()
        assert page.evaluate("async () => (await repo.save(input, meta)).revision") == 1
        assert page.evaluate("readFixture().state.answers.q") == "preserved"
        page.reload()
        setup()
        assert page.evaluate("async () => (await repo.list())[0].theme") == "研究ノート"
        assert page.evaluate("async () => (await repo.save(input, meta)).revision") == 1
        assert page.evaluate(
            """async () => {
                try {
                    await repo.save({...input, theme: 'stale'}, {...meta, operationId: 'op2'});
                    return false;
                } catch (_) { return true; }
            }"""
        )
        assert page.evaluate("readFixture().state.fixtureNotes.version") == 1
        assert page.evaluate("readFixture().state.answers.q") == "preserved"
        page.evaluate("switchScope()")
        assert page.evaluate(
            "async () => { try { await repo.list(); return false; } catch (_) { return true; } }"
        )
        print("EXP-alpha actual portalDB isolated persistence: PASS")
    finally:
        context.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        try:
            run(browser)
        finally:
            browser.close()
