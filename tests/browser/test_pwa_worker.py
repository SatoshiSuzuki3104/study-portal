"""Exercise the actual service worker and Cache Storage in Chromium.

The local HTTP origin serves synthetic app assets. No production DB or network.
"""

import argparse
import base64
from collections import Counter
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import hashlib
import json
from pathlib import Path
import re
from threading import Lock, Thread
from urllib.parse import unquote, urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PREFIX = "/study-portal/"
WORKER = (ROOT / "sw.js").read_text(encoding="utf-8")
HTML = (ROOT / "技術資格 Study Portal Ver.2.6.html").read_text(encoding="utf-8")
STUDY_SCRIPT = re.search(r'src="(portal4\.js\?v=[^"]+)"', HTML).group(1)
STUDY_STYLE = re.search(r'href="(portal4\.css\?v=[^"]+)"', HTML).group(1)
INTELLIGENCE_SCRIPT = re.search(
    r'src="(frontend/intelligence/intelligence\.js\?v=[^"]+)"', HTML
).group(1)
DISCOVERY_SCRIPT = re.search(r'src="(nexus-discovery\.js\?v=[^"]+)"', HTML).group(1)
HOME_ASSETS = re.findall(r'(?:src|href)="(frontend/home/observatory\.(?:css|js)\?v=[^"]+)"', HTML)
BIRD_ASSETS = re.findall(r'(?:src|href)="(frontend/home/hidden-birds\.(?:css|mjs)\?v=[^"]+)"', HTML)
BIRD_ART = "frontend/home/" + re.search(
    r"from ['\"]\./(hidden-bird-art\.mjs\?v=[^'\"]+)['\"]",
    (ROOT / "frontend/home/hidden-birds.mjs").read_text(encoding="utf-8"),
).group(1)
BIRD_ASSETS.append(BIRD_ART)
WORLD_LOADER = re.findall(r'src="(world-loader\.js\?v=[^"]+)"', HTML)
WORLD_BUNDLE = re.findall(
    r"'(world500\.js\?v=[^']+)'", (ROOT / "world-loader.js").read_text(encoding="utf-8")
)
CACHE_NAME = re.search(r"^const CACHE =\s*'([^']+)';", WORKER, re.M).group(1)
PREVIOUS_CACHE = "study-portal-pre-home-fixture"
PORTRAIT = "assets/startup/labo.webp"


def world_asset_urls():
    assert len(WORLD_LOADER) == len(WORLD_BUNDLE) == 1, (WORLD_LOADER, WORLD_BUNDLE)
    loader, bundle = WORLD_LOADER[0], WORLD_BUNDLE[0]
    for asset in (loader, bundle):
        assert WORKER.count(f"'./{asset}'") == 1, asset
    return loader, bundle


class FixtureHandler(BaseHTTPRequestHandler):
    def do_GET(self):  # noqa: N802 - BaseHTTPRequestHandler dispatch contract
        path = self.path.split("?", 1)[0]
        if not path.startswith(PREFIX):
            self.send_error(404)
            return
        if path == PREFIX + "sw.js":
            body = getattr(self.server, "worker", WORKER)
            mime = "application/javascript"
        elif self.server.unavailable:
            self.send_error(503)
            return
        elif path.endswith(".html") or path == PREFIX:
            body, mime = "<!doctype html><title>NEXUS fixture</title>", "text/html"
        elif path == PREFIX + "portal4.js":
            body = (
                "/* current study chart */"
                if self.path == PREFIX + STUDY_SCRIPT
                else "/* old study chart */"
            )
            mime = "application/javascript"
        elif path.endswith((".js", ".mjs")):
            body, mime = "/* offline fixture asset */", "application/javascript"
        else:
            body, mime = "fixture", "text/plain"
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Cache-Control", "no-store")
        data = body.encode("utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, format, *args):
        pass


def check_portrait_quota_retry(browser, server, base):
    """Exercise quota injection over real Cache Storage and a later worker activation."""
    server.unavailable = False
    server.worker = WORKER.replace(CACHE_NAME, PREVIOUS_CACHE)
    context = browser.new_context()
    page = context.new_page()
    try:
        page.goto(base + "fixture.html")
        page.evaluate(
            "async () => { await navigator.serviceWorker.register('./sw.js'); await navigator.serviceWorker.ready; }"
        )
        page.wait_for_function("!!navigator.serviceWorker.controller")
        data = base64.b64encode((ROOT / PORTRAIT).read_bytes()).decode("ascii")
        page.evaluate(
            """async ([name, path, encoded]) => {
                const cache = await caches.open(name);
                const bytes = Uint8Array.from(atob(encoded), ch => ch.charCodeAt(0));
                await cache.put('./' + path, new Response(bytes, {headers: {'Content-Type': 'image/webp'}}));
                await cache.put('./assets/startup/asto.webp', new Response('wrong revision'));
            }""",
            [PREVIOUS_CACHE, PORTRAIT, data],
        )

        def update(source):
            page.evaluate("() => { window.previousWorker = navigator.serviceWorker.controller; }")
            server.worker = source
            page.evaluate("async () => (await navigator.serviceWorker.ready).update()")
            page.wait_for_function(
                """() => navigator.serviceWorker.controller !== window.previousWorker &&
                    navigator.serviceWorker.controller?.state === 'activated'"""
            )

        def assert_portrait():
            server.unavailable = True
            actual = page.evaluate(
                """async path => {
                    const response = await fetch('./' + path);
                    const digest = await crypto.subtle.digest('SHA-256', await response.arrayBuffer());
                    return [response.status, Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')];
                }""",
                PORTRAIT,
            )
            assert actual == [200, hashlib.sha256((ROOT / PORTRAIT).read_bytes()).hexdigest()]
            assert page.evaluate(
                "() => fetch('./assets/startup/asto.webp').then(r => !r.ok).catch(() => true)"
            )

        quota = """
        const __originalPut = Cache.prototype.put;
        Cache.prototype.put = function(request, response) {
            if (new URL(typeof request === 'string' ? request : request.url).pathname.endsWith('/assets/startup/labo.webp'))
                return Promise.reject(new DOMException('injected quota', 'QuotaExceededError'));
            return __originalPut.call(this, request, response);
        };
        """
        update(quota + WORKER)
        assert page.evaluate("async name => (await caches.keys()).includes(name)", PREVIOUS_CACHE)
        assert_portrait()
        server.unavailable = False
        update(WORKER.replace(CACHE_NAME, CACHE_NAME + "-retry-fixture"))
        assert page.evaluate("async name => !(await caches.keys()).includes(name)", PREVIOUS_CACHE)
        assert_portrait()
    finally:
        server.unavailable = False
        context.close()


def check_asset_payload_traffic(browser, validators=False):
    """Measure real tracked asset bodies on a local no-store origin, not wire bytes."""
    entry = re.search(r"^const ENTRY = '([^']+)';$", WORKER, re.M).group(1)
    declaration = re.search(r"^const ASSETS = \[(.*?)\];$", WORKER, re.M | re.S).group(1)
    urls = []
    for token in declaration.split(","):
        token = token.strip()
        if not token:
            continue
        if token == "ENTRY":
            urls.append(entry)
        else:
            assert re.fullmatch(r"'[^']+'", token), token
            urls.append(token[1:-1])
    assert len(urls) == len(set(urls))
    for asset in (
        "roadmap.css?v=3",
        "roadmap.mjs?v=4",
        "roadmap-core.mjs",
        "grove-catalog.mjs",
        "grove-tree-catalog.mjs",
        "grove-cuisine-catalog.mjs",
        "grove-ecosystem.mjs",
        "grove-mvp.mjs",
        "grove-ui.mjs",
        "grove-scene.mjs",
        "grove-explore.mjs",
        "grove-log.mjs",
        "grove-backup.mjs",
        "grove-planting.mjs",
        "grove-paper-art.mjs",
        "grove-paper-trial.mjs",
    ):
        assert "./frontend/study/" + asset in urls, asset

    bodies = {}
    for url in urls:
        path = unquote(urlsplit(url).path.removeprefix("./"))
        assert ".." not in Path(path).parts and not Path(path).is_absolute()
        bodies[PREFIX + path] = (ROOT / path).read_bytes()
    assert len(bodies) == len(urls)
    # Offline must load the same dialogue UI and authenticated transport as the entry page.
    html = (ROOT / unquote(entry.removeprefix("./"))).read_text(encoding="utf-8")
    for script in ("nexus-discovery.js", "cloud.js"):
        match = re.search(r'src="(' + re.escape(script) + r'\?v=[^"]+)"', html)
        assert match and "./" + match.group(1) in urls, script
    # Test the exact catalog URL requested by the current Discovery module.
    discovery = (ROOT / "nexus-discovery.js").read_text(encoding="utf-8")
    catalog_urls = re.findall(
        r"""fetch\(\s*['"](\./nexus-discovery-catalog\.json\?v=\d+)['"]""", discovery
    )
    assert len(catalog_urls) == 1, catalog_urls
    assert catalog_urls[0] in urls, (catalog_urls, urls)
    _, world_bundle = world_asset_urls()
    startup_weather = re.search(r'src="(nexus-startup-weather\.js\?v=[^"]+)" async', HTML).group(1)
    assert ("./" + startup_weather) in urls, (startup_weather, urls)
    home_script = re.search(r'src="(frontend/home/conversation\.mjs\?v=[^"]+)"', HTML).group(1)
    home_style = re.search(r'href="(frontend/home/conversation\.css\?v=[^"]+)"', HTML).group(1)
    home_dialogue_import = re.search(
        r"from ['\"]\./(conversations\.mjs\?v=[^'\"]+)['\"]",
        (ROOT / home_script.split("?")[0]).read_text(encoding="utf-8"),
    ).group(1)
    home_dialogue = "frontend/home/" + home_dialogue_import
    home_assets = (home_script, home_style, home_dialogue, "assets/startup/observers.webp")
    assert all("./" + asset in urls for asset in home_assets), home_assets
    observatory_assets = re.findall(r'(?:href|src)="(frontend/home/observatory\.[^"]+)"', HTML)
    assert len(observatory_assets) == 2, observatory_assets
    offline_scene_assets = (
        *observatory_assets,
        "assets/startup/observatory.webp",
        "assets/startup/observers.webp",
        re.search(r'src="(frontend/home/character-art\.js\?v=[^"]+)"', HTML).group(1),
    )
    assert all("./" + asset in urls for asset in offline_scene_assets)
    assert len(BIRD_ASSETS) == 3 and all("./" + asset in urls for asset in BIRD_ASSETS)
    targets = (
        "world500-catalog.js?v=6.0",
        world_bundle,
        "world-encyclopedia.js?v=6.0-chart-layers-backdrop566",
        "memory.js?v=6.0-voice11",
        "nexus-discovery-lab.mjs?v=1",
        catalog_urls[0].removeprefix("./"),
        "chart-layers.js?v=3",
        "nexus-dialog-backdrop.js?v=1",
        startup_weather,
        *(
            (*home_assets, *observatory_assets, "assets/startup/observatory.webp")
            if not validators
            else ()
        ),
    )
    expected = {
        asset: [
            len(bodies[PREFIX + asset.split("?")[0]]),
            hashlib.sha256(bodies[PREFIX + asset.split("?")[0]]).hexdigest(),
        ]
        for asset in targets
    }
    lock = Lock()
    requests = Counter()
    payload = Counter()
    not_modified = Counter()
    phase = "install"

    class PayloadHandler(BaseHTTPRequestHandler):
        def do_GET(self):  # noqa: N802 - HTTP server dispatch contract
            path = unquote(urlsplit(self.path).path)
            etag = None
            if path == PREFIX + "fixture.html":
                body, mime = b"<!doctype html><title>Payload fixture</title>", "text/html"
            elif path == PREFIX + "sw.js":
                body, mime = WORKER.encode("utf-8"), "application/javascript"
            elif path in bodies:
                with lock:
                    requests[(phase, path)] += 1
                    offline = phase == "offline"
                    body = bodies[path]
                    etag = '"' + hashlib.sha256(body).hexdigest() + '"' if validators else None
                    unchanged = not offline and etag and self.headers.get("If-None-Match") == etag
                    if unchanged:
                        not_modified[(phase, path)] += 1
                    elif not offline:
                        payload[(phase, path)] += len(body)
                if unchanged:
                    self.send_response(304)
                    self.send_header("ETag", etag)
                    self.send_header("Cache-Control", "no-store")
                    self.end_headers()
                    return
                if offline:
                    self.send_response(503)
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                    return
                mime = (
                    {
                        ".html": "text/html",
                        ".css": "text/css",
                        ".mjs": "text/javascript",
                        ".webp": "image/webp",
                        ".jpg": "image/jpeg",
                    }.get(Path(path).suffix, "application/octet-stream")
                    if path.startswith(PREFIX + "cosmos/") or "/assets/cosmos/" in path
                    else "image/webp"
                    if path.endswith("/eso1821a.webp")
                    else "application/octet-stream"
                )
            else:
                self.send_error(404)
                return
            self.send_response(200)
            self.send_header("Content-Type", mime)
            self.send_header("Cache-Control", "no-store")
            if etag:
                self.send_header("ETag", etag)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, format, *args):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", 0), PayloadHandler)
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = f"http://127.0.0.1:{server.server_port}{PREFIX}"
    page = browser.new_page()
    try:
        page.goto(base + "fixture.html")
        page.evaluate(
            """async () => {
                await navigator.serviceWorker.register('./sw.js');
                await navigator.serviceWorker.ready;
            }"""
        )
        page.wait_for_function("!!navigator.serviceWorker.controller")
        cached = page.evaluate(
            """async () => {
                const name = (await caches.keys()).find(k => k.startsWith('study-portal-'));
                const c = await caches.open(name);
                return (await c.keys()).length;
            }"""
        )
        assert cached == len(urls), (cached, len(urls))
        with lock:
            assert all(requests[("install", path)] == 1 for path in bodies)
            phase = "online_first"

        def verify_targets():
            for asset, wanted in expected.items():
                actual = page.evaluate(
                    """async path => {
                        const response = await fetch('./' + path, {mode: 'no-cors'});
                        if (!response.ok) throw Error('HTTP ' + response.status);
                        const data = await response.arrayBuffer();
                        const digest = await crypto.subtle.digest('SHA-256', data);
                        return [data.byteLength, Array.from(new Uint8Array(digest),
                            x => x.toString(16).padStart(2, '0')).join('')];
                    }""",
                    asset,
                )
                assert actual == wanted, (asset, actual, wanted)

        verify_targets()
        with lock:
            phase = "online_repeat"
        verify_targets()
        if validators:
            with lock:
                phase = "changed"
                asset = targets[3]
                path = PREFIX + asset.split("?")[0]
                bodies[path] += b"\n/* fixture update */"
                expected[asset] = [
                    len(bodies[path]),
                    hashlib.sha256(bodies[path]).hexdigest(),
                ]
            verify_targets()
        with lock:
            phase = "offline"
        for asset in offline_scene_assets:
            body = bodies[PREFIX + asset.split("?")[0]]
            expected[asset] = [len(body), hashlib.sha256(body).hexdigest()]
        verify_targets()
        with lock:
            report = {
                "scope": "local no-store origin; uncompressed successful asset response bodies",
                "validators": validators,
                "phases": {
                    name: {
                        "requests": sum(n for (p, _), n in requests.items() if p == name),
                        "body_bytes": sum(n for (p, _), n in payload.items() if p == name),
                        "not_modified": sum(n for (p, _), n in not_modified.items() if p == name),
                    }
                    for name in ("install", "online_first", "online_repeat", "changed", "offline")
                },
                "assets": {
                    asset: {
                        "bytes": wanted[0],
                        "online_first_requests": requests[
                            ("online_first", PREFIX + asset.split("?")[0])
                        ],
                        "online_repeat_requests": requests[
                            ("online_repeat", PREFIX + asset.split("?")[0])
                        ],
                    }
                    for asset, wanted in expected.items()
                },
                "offline_hash_matches": len(expected),
            }
        assert report["phases"]["install"]["requests"] == len(urls)
        assert report["phases"]["offline"]["body_bytes"] == 0
        if validators:
            assert report["phases"]["online_first"] == {
                "requests": len(targets),
                "body_bytes": 0,
                "not_modified": len(targets),
            }, report
            assert report["phases"]["online_repeat"]["body_bytes"] == 0, report
            assert report["phases"]["online_repeat"]["not_modified"] == len(targets), report
            assert report["phases"]["changed"]["body_bytes"] == expected[targets[3]][0], report
            assert report["phases"]["changed"]["not_modified"] == len(targets) - 1, report
        else:
            assert report["phases"]["install"]["body_bytes"] == sum(map(len, bodies.values()))
            assert report["phases"]["online_repeat"]["body_bytes"] == sum(
                expected[asset][0] for asset in targets
            )
        print("PWA_PAYLOAD_AUDIT " + json.dumps(report, ensure_ascii=False, sort_keys=True))
        if not validators:
            # Use the actual COSMOS HTML, modules and photographs under the installed worker.
            for cosmos_path in ("cosmos/index.html", "cosmos/"):
                response = page.goto(base + cosmos_path)
                assert response.ok
                page.locator("#count").get_by_text("37件", exact=True).wait_for()
                assert page.locator("#primary option").count() == 17
                page.get_by_role("button", name="地球の詳細を見る", exact=True).click()
                photo = page.get_by_role("dialog").locator("img")
                assert (
                    photo.evaluate(
                        "async image => { await image.decode(); return image.naturalWidth }"
                    )
                    > 0
                )
                page.keyboard.press("Escape")
                page.get_by_role("button", name="金星の詳細を見る", exact=True).click()
                assert (
                    photo.evaluate(
                        "async image => { await image.decode(); return image.naturalWidth }"
                    )
                    == 640
                )
                page.keyboard.press("Escape")
    finally:
        page.close()
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)


def main(executable_path=None):
    server = ThreadingHTTPServer(("127.0.0.1", 0), FixtureHandler)
    server.unavailable = False
    server.worker = (
        WORKER.replace(CACHE_NAME, PREVIOUS_CACHE)
        .replace(STUDY_SCRIPT, "portal4.js?v=pre-home")
        .replace("const ASSETS = [", f"const ASSETS = [\n  './{PORTRAIT}',", 1)
    )
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = f"http://127.0.0.1:{server.server_port}{PREFIX}"
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, executable_path=executable_path)
            page = browser.new_page()
            page.goto(base + "fixture.html")
            page.evaluate(
                """async () => {
                await navigator.serviceWorker.register('./sw.js');
                await navigator.serviceWorker.ready;
            }"""
            )
            page.wait_for_function("!!navigator.serviceWorker.controller")
            assert page.evaluate(
                "async name => (await caches.keys()).includes(name)", PREVIOUS_CACHE
            )
            # Simulate real visited images left by an older, unversioned SW cache.
            grove_assets = [
                "assets/grove-worlds/meadow.webp",
                "assets/grove-worlds/meadow-small.webp",
                "assets/grove-kitchen/recipe-art-0.webp",
            ]
            changed_art = "assets/grove-worlds/abyss.webp"
            old_images = [
                [asset, base64.b64encode((ROOT / asset).read_bytes()).decode("ascii")]
                for asset in [*grove_assets, PORTRAIT]
            ]
            old_images.append(
                [changed_art, base64.b64encode(b"old image revision").decode("ascii")]
            )
            page.evaluate(
                """async ([name, entries]) => {
                    const cache = await caches.open(name);
                    for (const [asset, encoded] of entries) {
                        const bytes = Uint8Array.from(atob(encoded), ch => ch.charCodeAt(0));
                        await cache.put('./' + asset, new Response(bytes, {headers: {'Content-Type': 'image/webp'}}));
                    }
                }""",
                [PREVIOUS_CACHE, old_images],
            )
            page.evaluate("() => { window.previousWorker = navigator.serviceWorker.controller; }")
            server.worker = WORKER
            page.evaluate("async () => (await navigator.serviceWorker.ready).update()")
            page.wait_for_function(
                """() => navigator.serviceWorker.controller !== window.previousWorker &&
                    navigator.serviceWorker.controller?.state === 'activated'"""
            )
            assert page.evaluate(
                "async name => !(await caches.keys()).includes(name)", PREVIOUS_CACHE
            )
            cached = page.evaluate(
                """async () => {
                const keys = await caches.keys();
                const name = keys.find(k => k.startsWith('study-portal-'));
                const c = await caches.open(name);
                return (await c.keys()).length;
            }"""
            )
            assert cached >= 15, cached
            for asset in (STUDY_SCRIPT, STUDY_STYLE, INTELLIGENCE_SCRIPT, DISCOVERY_SCRIPT):
                assert WORKER.count(f"'./{asset}'") == 1, asset
            assert f"\n  './{PORTRAIT}'," not in WORKER
            server.unavailable = True
            portrait = page.evaluate(
                """async path => {
                    const response = await fetch('./' + path);
                    const digest = await crypto.subtle.digest('SHA-256', await response.arrayBuffer());
                    return [response.status, Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')];
                }""",
                PORTRAIT,
            )
            assert portrait == [200, hashlib.sha256((ROOT / PORTRAIT).read_bytes()).hexdigest()], (
                portrait
            )
            for asset in grove_assets:
                actual = page.evaluate(
                    """async path => {
                        const response = await fetch('./' + path);
                        const digest = await crypto.subtle.digest('SHA-256', await response.arrayBuffer());
                        const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
                        return [response.status, hash];
                    }""",
                    asset,
                )
                assert actual == [200, hashlib.sha256((ROOT / asset).read_bytes()).hexdigest()], (
                    asset
                )
            assert page.evaluate(
                "async path => !(await (await caches.open(await caches.keys().then(keys => keys.find(key => key.startsWith('study-portal-'))))).match('./' + path))",
                changed_art,
            )
            assert page.evaluate(
                "async path => fetch('./' + path).then(response => !response.ok).catch(() => true)",
                changed_art,
            )

            assert len(HOME_ASSETS) == 2, HOME_ASSETS
            for asset in (*HOME_ASSETS, *BIRD_ASSETS):
                assert WORKER.count(f"'./{asset}'") == 1, asset
            server.unavailable = True
            assert page.evaluate(
                "(async paths => (await Promise.all(paths.map(path => fetch('./' + path))))"
                ".every(response => response.ok))",
                [
                    *HOME_ASSETS,
                    *BIRD_ASSETS,
                    "assets/startup/observatory.webp",
                    "assets/paper-discovery-atlas.webp",
                    "frontend/ui/sakuga-vfx.mjs?v=1",
                    "frontend/vendor/sakuga-vfx/core.js",
                ],
            )
            study_content = page.evaluate(
                """async path => {
                    const r = await fetch('./' + path);
                    return [r.status, await r.text()];
                }""",
                STUDY_SCRIPT,
            )
            assert study_content == [200, "/* current study chart */"], study_content
            content = page.evaluate(
                """async () => {
                const r = await fetch('./world500.js?v=6.0');
                return [r.status, await r.text()];
            }"""
            )
            assert content == [200, "/* offline fixture asset */"], content
            world_loader, world_bundle = world_asset_urls()
            for asset in (
                INTELLIGENCE_SCRIPT,
                DISCOVERY_SCRIPT,
                "chart-layers.js?v=3",
                "frontend/study/grove-catalog.mjs",
                "frontend/study/grove-tree-catalog.mjs",
                "frontend/study/grove-cuisine-catalog.mjs",
                "frontend/study/grove-ecosystem.mjs",
                "frontend/study/grove-mvp.mjs",
                "frontend/study/grove-ui.mjs",
                "frontend/study/grove-scene.mjs",
                "frontend/study/grove-explore.mjs",
                "frontend/study/grove-log.mjs",
                "frontend/study/grove-backup.mjs",
                "frontend/study/grove-sync.mjs",
                "frontend/study/roadmap.mjs?v=4",
                "frontend/study/grove-planting.mjs",
                "frontend/study/grove-paper-art.mjs",
                "frontend/study/grove-paper-trial.mjs",
                "memory-loader.js?v=1",
                "memory.js?v=6.0-voice11",
                world_loader,
                "world-loader.js?v=21",
                "world500-catalog.js?v=6.0",
                world_bundle,
            ):
                content = page.evaluate(
                    """async path => {
                    const r = await fetch('./' + path);
                    return [r.status, await r.text()];
                }""",
                    asset,
                )
                assert content == [200, "/* offline fixture asset */"], content
            page.goto(base)
            assert page.title() == "NEXUS fixture"
            assert "Ver.2.6.html" in page.url
            check_asset_payload_traffic(browser)
            check_asset_payload_traffic(browser, validators=True)
            check_portrait_quota_retry(browser, server, base)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)
    print("PASS: real service worker install, Cache Storage, HTTP 503 recovery, entry redirect")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--executable-path", default=None)
    main(parser.parse_args().executable_path)
