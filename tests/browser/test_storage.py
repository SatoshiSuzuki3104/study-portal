"""Run real IndexedDB migration, queued writes and cross-tab conflict tests."""

from pathlib import Path
from urllib.parse import unquote, urlsplit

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


def check_startup_screen(browser):
    html = ROOT / "技術資格 Study Portal Ver.2.6.html"
    origin = "https://startup.nexus.test"
    url = origin + "/startup.html"
    for theme, width in (("light", 1200), ("dark", 390), ("green", 768), ("sepia", 320)):
        context = browser.new_context(
            viewport={"width": width, "height": 844}, service_workers="block"
        )
        page = context.new_page()
        page.add_init_script(
            f"localStorage.setItem('{KEY}', JSON.stringify({{theme: '{theme}'}}));"
        )

        def serve(route):
            address = urlsplit(route.request.url)
            if address.netloc != "startup.nexus.test":
                route.abort()
                return
            name = unquote(address.path).lstrip("/")
            asset = html if name == "startup.html" else ROOT / name
            if not asset.is_file() or not asset.resolve().is_relative_to(ROOT):
                route.abort()
                return
            if name == "storage.js":
                route.fulfill(
                    content_type="application/javascript",
                    body=SCRIPT
                    + """
                    ;(() => {
                        const init = portalDB.init.bind(portalDB);
                        const gate = new Promise(resolve => {
                            window.releaseStartupTest = resolve;
                        });
                        portalDB.init = () => gate.then(init);
                    })();
                    """,
                )
            else:
                route.fulfill(path=asset)

        page.route("**/*", serve)
        page.goto(url, wait_until="domcontentloaded")
        page.wait_for_function("typeof window.releaseStartupTest === 'function'")
        loader = page.locator("#storageStartup")
        assert loader.is_visible(), theme
        assert not page.locator("#startupHelp").is_visible()
        assert loader.evaluate("(node) => getComputedStyle(node).position") == "fixed"
        assert page.locator("header").evaluate(
            "(node) => getComputedStyle(node).opacity"
        ) == "0"
        assert page.locator("main").evaluate(
            "(node) => getComputedStyle(node.closest('.layout')).opacity"
        ) == "0"
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.evaluate("window.releaseStartupTest()")
        loader.wait_for(state="hidden", timeout=60000)
        assert page.evaluate("portalDB.ready && !portalDB.fault"), theme
        assert page.locator("html").get_attribute("data-theme") == theme
        assert page.locator("#themeSelect").input_value() == theme
        assert page.locator("header").evaluate(
            "(node) => getComputedStyle(node).opacity"
        ) == "1"
        assert page.locator("main").evaluate("(node) => !node.inert")
        assert page.evaluate("(key) => portalDB.read(key).theme", KEY) == theme
        context.close()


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
        check_startup_screen(browser)
        browser.close()
    print("PASS: real IndexedDB migration, single initialization, queue, conflict, backup, reload")


if __name__ == "__main__":
    main()
