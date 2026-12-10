"""Run real IndexedDB migration, queued writes and cross-tab conflict tests."""

import json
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


def check_device_download(page):
    button = page.locator("#deviceExport")
    with page.expect_download() as event:
        button.evaluate("node => node.click()")
    download = event.value
    assert download.suggested_filename == "study-portal-device-backup.json"
    backup = json.loads(download.path().read_text(encoding="utf-8"))
    assert backup["format"] == "study-portal-device-v1"
    assert backup["completeness"] == "complete"
    assert any(entry["key"] == KEY for entry in backup["entries"])

    page.evaluate("""() => {
        const transaction = IDBDatabase.prototype.transaction;
        IDBDatabase.prototype.transaction = function (...args) {
            if (args[1] === 'readonly') throw new DOMException('Injected', 'InvalidStateError');
            return transaction.apply(this, args);
        };
        window.restoreBackupTestTransaction = () => {
            IDBDatabase.prototype.transaction = transaction;
        };
    }""")
    try:
        with page.expect_download() as event:
            button.evaluate("node => node.click()")
        download = event.value
        assert download.suggested_filename == "study-portal-device-PARTIAL.json"
        backup = json.loads(download.path().read_text(encoding="utf-8"))
        assert backup["completeness"] == "partial"
        assert "indexeddb-read-failed" in backup["reasons"]
        assert backup["current"]["theme"] == "light"
        assert "部分バックアップ" in page.locator("#toast").inner_text()
    finally:
        page.evaluate("window.restoreBackupTestTransaction()")


def check_startup_screen(browser):
    html = ROOT / "技術資格 Study Portal Ver.2.6.html"
    origin = "https://startup.nexus.test"
    url = origin + "/startup.html"
    delay_script = """
    ;(() => {
        const init = portalDB.init.bind(portalDB);
        const gate = new Promise(resolve => {
            window.releaseStartupTest = resolve;
        });
        portalDB.init = () => gate.then(init);
    })();
    """
    for theme, width in (("light", 1200), ("dark", 390), ("green", 768), ("sepia", 320)):
        viewport = {"width": width, "height": 844}
        context = browser.new_context(viewport=viewport, service_workers="block")
        page = context.new_page()
        seed = f"localStorage.setItem('{KEY}', JSON.stringify({{theme: '{theme}'}}));"
        page.add_init_script(seed)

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
                body = SCRIPT + delay_script
                route.fulfill(content_type="application/javascript", body=body)
            else:
                route.fulfill(path=asset)

        page.route("**/*", serve)
        page.goto(url, wait_until="domcontentloaded")
        page.wait_for_function("typeof window.releaseStartupTest === 'function'")
        loader = page.locator("#storageStartup")
        header = page.locator("header")
        main = page.locator("main")
        opacity = "(node) => getComputedStyle(node).opacity"
        layout_opacity = "(node) => getComputedStyle(node.closest('.layout')).opacity"
        assert loader.is_visible(), theme
        assert not page.locator("#startupHelp").is_visible()
        assert loader.evaluate("(node) => getComputedStyle(node).position") == "fixed"
        assert header.evaluate(opacity) == "0"
        assert main.evaluate(layout_opacity) == "0"
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.evaluate("window.releaseStartupTest()")
        loader.wait_for(state="hidden", timeout=60000)
        assert page.evaluate("portalDB.ready && !portalDB.fault"), theme
        assert page.locator("html").get_attribute("data-theme") == theme
        assert page.locator("#themeSelect").input_value() == theme
        assert header.evaluate(opacity) == "1"
        assert main.evaluate("(node) => !node.inert")
        assert page.evaluate("(key) => portalDB.read(key).theme", KEY) == theme
        if theme == "light":
            check_device_download(page)
        context.close()


def check_concurrent_legacy_backup(page):
    for operation in ("add", "change", "delete", "auth"):
        result = page.evaluate(
            """async ({key, operation}) => {
            const iframe = document.createElement('iframe');
            document.body.append(iframe);
            const other = iframe.contentWindow.localStorage;
            const before = '{"count":4}', after = '{"count":99}';
            const authKey = 'synthetic-auth-only';
            const original = IDBObjectStore.prototype.getAll;
            let fired = false;
            try {
                if (operation === 'change' || operation === 'delete')
                    localStorage.setItem(key, before);
                IDBObjectStore.prototype.getAll = function (...args) {
                    if (!fired && this.transaction.mode === 'readonly') {
                        fired = true;
                        if (operation === 'delete') other.removeItem(key);
                        else if (operation === 'auth') other.setItem(authKey, 'synthetic');
                        else other.setItem(key, after);
                    }
                    return original.apply(this, args);
                };
                const backup = await portalDB.exportAll();
                return {fired, backup};
            } finally {
                IDBObjectStore.prototype.getAll = original;
                localStorage.removeItem(key);
                localStorage.removeItem(authKey);
                iframe.remove();
            }
        }""",
            {"key": KEY, "operation": operation},
        )
        assert result["fired"], operation
        backup = result["backup"]
        before = backup.get("legacyAtExportStart")
        after = backup["legacyStillLocal"]
        if operation == "auth":
            assert backup["completeness"] == "complete"
            assert before is None
            assert not backup["reasons"]
            assert all(item["key"] != "synthetic-auth-only" for item in backup["entries"] + after)
        else:
            assert backup["completeness"] == "partial", operation
            assert "legacy-changed-during-export" in backup["reasons"]
            assert before == ([] if operation == "add" else [{"key": KEY, "raw": '{"count":4}'}])
            assert after == ([] if operation == "delete" else [{"key": KEY, "raw": '{"count":99}'}])
        assert any(
            item["key"] == KEY and item["raw"] == '{"count":4}' for item in backup["entries"]
        )
    clean = page.evaluate("() => portalDB.exportAll()")
    assert clean["completeness"] == "complete"
    assert "legacyAtExportStart" not in clean
    assert page.evaluate("key => portalDB.read(key)", KEY) == {"count": 4}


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
        assert backup["completeness"] == "partial"
        assert "writes-unconfirmed" in backup["reasons"]
        first.reload()
        first.add_script_tag(content=SCRIPT)
        first.evaluate("() => portalDB.init()")
        assert first.evaluate("key => portalDB.read(key)", KEY) == {"count": 4}
        clean = first.evaluate("() => portalDB.exportAll()")
        assert clean["completeness"] == "complete"
        assert not clean["reasons"]
        competing = first.evaluate(
            """async key => {
                localStorage.setItem(key, JSON.stringify({count: 99}));
                try {
                    return await portalDB.exportAll();
                } finally {
                    localStorage.removeItem(key);
                }
            }""",
            KEY,
        )
        assert competing["completeness"] == "partial"
        assert "legacy-snapshot-conflict" in competing["reasons"]
        assert any(item["key"] == KEY and item["raw"] == expected for item in competing["entries"])
        assert any(
            item["key"] == KEY and item["raw"] == '{"count":99}'
            for item in competing["legacyStillLocal"]
        )
        failure = first.evaluate(
            """async key => {
                const original = IDBDatabase.prototype.transaction;
                localStorage.setItem(key, JSON.stringify({count: 99}));
                try {
                    IDBDatabase.prototype.transaction = function (...args) {
                        if (args[1] === 'readonly') {
                            throw new DOMException('Injected read failure', 'InvalidStateError');
                        }
                        return original.apply(this, args);
                    };
                    return await portalDB.exportAll();
                } finally {
                    IDBDatabase.prototype.transaction = original;
                    localStorage.removeItem(key);
                }
            }""",
            KEY,
        )
        assert failure["completeness"] == "partial"
        assert "indexeddb-read-failed" in failure["reasons"]
        assert any(
            item["key"] == KEY and item["raw"] == '{"count":99}'
            for item in failure["legacyStillLocal"]
        )
        recovered = first.evaluate("() => portalDB.exportAll()")
        assert recovered["completeness"] == "complete"
        assert any(item["key"] == KEY and item["raw"] == expected for item in recovered["entries"])
        check_concurrent_legacy_backup(first)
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
