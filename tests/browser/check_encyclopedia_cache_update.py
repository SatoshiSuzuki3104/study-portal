"""Verify encyclopedia script replacement through the actual PWA worker.

Only synthetic old/new script bodies are served on an isolated local origin.
No production network, database or storage is accessed.
"""

import hashlib
from http.server import ThreadingHTTPServer
import re
from threading import Thread

from test_pwa_worker import PREFIX, WORKER, FixtureHandler


def check_encyclopedia_cache_update(browser):
    asset = "world-encyclopedia.js?v=6.0-chart-layers-backdrop566"
    asset_path = PREFIX + "world-encyclopedia.js"
    entry = re.search(r"^const ENTRY = '([^']+)';$", WORKER, re.M).group(1)
    old = b"/* synthetic encyclopedia version A */"
    new = b"/* synthetic encyclopedia version B: changed background */"
    state = {"body": old}
    requests = []

    def digest(body):
        return hashlib.sha256(body).hexdigest()

    class EncyclopediaHandler(FixtureHandler):
        def do_GET(self):  # noqa: N802 - BaseHTTPRequestHandler dispatch contract
            if self.path.split("?", 1)[0] != asset_path:
                return super().do_GET()
            if self.server.unavailable:
                requests.append((503, None, 0))
                self.send_error(503)
                return
            body = state["body"]
            etag = '"' + digest(body) + '"'
            validator = self.headers.get("If-None-Match")
            status = 304 if validator == etag else 200
            requests.append((status, validator, len(body) if status == 200 else 0))
            self.send_response(status)
            self.send_header("Content-Type", "application/javascript")
            self.send_header("Cache-Control", "no-store")
            self.send_header("ETag", etag)
            self.send_header("Content-Length", str(len(body) if status == 200 else 0))
            self.end_headers()
            if status == 200:
                self.wfile.write(body)

    server = ThreadingHTTPServer(("127.0.0.1", 0), EncyclopediaHandler)
    server.unavailable = False
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = f"http://127.0.0.1:{server.server_port}{PREFIX}"
    context = browser.new_context()
    try:
        page = context.new_page()
        page.goto(base + entry.removeprefix("./"))
        page.evaluate(
            """async () => {
                await navigator.serviceWorker.register('./sw.js');
                await navigator.serviceWorker.ready;
            }"""
        )
        page.wait_for_function("!!navigator.serviceWorker.controller")

        def read_script(target):
            return target.evaluate(
                """async path => {
                    const response = await fetch('./' + path);
                    const bytes = await response.arrayBuffer();
                    const digest = await crypto.subtle.digest('SHA-256', bytes);
                    return [response.status, Array.from(new Uint8Array(digest),
                        x => x.toString(16).padStart(2, '0')).join('')];
                }""",
                asset,
            )

        def verify(body, status):
            assert read_script(page) == [200, digest(body)]
            assert requests[-1][0] == status, requests

        assert requests == [(200, None, len(old))], requests
        verify(old, 304)
        assert requests[-1][1:] == ('"' + digest(old) + '"', 0), requests
        state["body"] = new
        verify(new, 200)
        assert requests[-1][1] == '"' + digest(old) + '"', requests
        verify(new, 304)
        assert requests[-1][2] == 0, requests

        cached = page.evaluate(
            """async () => {
                const name = (await caches.keys()).find(k => k.startsWith('study-portal-'));
                const cache = await caches.open(name);
                const keys = (await cache.keys()).filter(k =>
                    new URL(k.url).pathname.endsWith('/world-encyclopedia.js'));
                return [keys.map(k => k.url), await (await cache.match(keys[0])).text()];
            }"""
        )
        assert cached == [[base + asset], new.decode("utf-8")], cached
        server.unavailable = True
        verify(new, 503)
        page.close()
        page = context.new_page()
        page.goto(base + entry.removeprefix("./"))
        verify(new, 503)
        print("PASS: encyclopedia script replacement, 304 reuse, unique cache key, 503 reload")
    finally:
        context.close()
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)
