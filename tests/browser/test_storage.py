"""Run real IndexedDB migration, queued writes and cross-tab conflict tests."""

from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
URL = "https://mock.nexus.test/storage-fixture.html"
SCRIPT = (ROOT / "storage.js").read_text(encoding="utf-8")
KEY = "techStudyPortal.v1"


def fixture(context):
    page = context.new_page()
    page.route("**/*", lambda route: route.abort())
    page.route(URL, lambda route: route.fulfill(body="<html></html>", content_type="text/html"))
    page.goto(URL)
    return page


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context()
        first = fixture(context)
        first.evaluate("(key) => localStorage.setItem(key, JSON.stringify({count:1}))", KEY)
        first.add_script_tag(content=SCRIPT)
        result = first.evaluate(
            """async key => {
            const a = portalDB.init(), b = portalDB.init();
            const same = a === b;
            await Promise.all([a,b]);
            return {same, data:portalDB.read(key), legacy:localStorage.getItem(key)};
        }""",
            KEY,
        )
        assert result == {"same": True, "data": {"count": 1}, "legacy": None}, result
        first.evaluate(
            """async key => {
            portalDB.put(key,{count:2});
            portalDB.put(key,{count:3});
            await portalDB.flush();
            await portalDB.verify(key);
        }""",
            KEY,
        )
        second = fixture(context)
        second.add_script_tag(content=SCRIPT)
        second.evaluate("() => portalDB.init()")
        assert second.evaluate("key => portalDB.read(key)", KEY) == {"count": 3}
        first.evaluate("key => portalDB.put(key,{count:4})", KEY)
        conflict = second.evaluate(
            """async key => {
            try { await portalDB.put(key,{count:5}); return false; }
            catch (_) { return true; }
        }""",
            KEY,
        )
        assert conflict
        rejected = second.evaluate(
            """key => {
            try { portalDB.put(key,{count:5}); return false; }
            catch (_) { return true; }
        }""",
            KEY,
        )
        assert rejected
        backup = second.evaluate("() => portalDB.exportAll()")
        expected = '{"count":4}'
        assert any(item["key"] == KEY and item["raw"] == expected for item in backup["entries"])
        first.reload()
        first.add_script_tag(content=SCRIPT)
        first.evaluate("() => portalDB.init()")
        assert first.evaluate("key => portalDB.read(key)", KEY) == {"count": 4}
        assert first.evaluate(
            """key => {
            try { portalDB.put(key,undefined); return false; }
            catch (_) { return true; }
        }""",
            KEY,
        )
        context.close()
        browser.close()
    print("PASS: real IndexedDB migration, single initialization, queue, conflict, backup, reload")


if __name__ == "__main__":
    main()
