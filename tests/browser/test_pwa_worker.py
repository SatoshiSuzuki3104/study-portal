"""Exercise the actual service worker and Cache Storage in Chromium.

The local HTTP origin serves synthetic app assets. No production DB or network.
"""

from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PREFIX = "/study-portal/"
WORKER = (ROOT / "sw.js").read_text(encoding="utf-8")
HTML = (ROOT / "技術資格 Study Portal Ver.2.6.html").read_text(encoding="utf-8")
STUDY_SCRIPT = re.search(r'src="(portal4\.js\?v=[^"]+)"', HTML).group(1)


class FixtureHandler(BaseHTTPRequestHandler):
    def do_GET(self):  # noqa: N802 - BaseHTTPRequestHandler dispatch contract
        path = self.path.split("?", 1)[0]
        if not path.startswith(PREFIX):
            self.send_error(404)
            return
        if path == PREFIX + "sw.js":
            body, mime = WORKER, "application/javascript"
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
        elif path.endswith(".js"):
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


def main():
    server = ThreadingHTTPServer(("127.0.0.1", 0), FixtureHandler)
    server.unavailable = False
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = f"http://127.0.0.1:{server.server_port}{PREFIX}"
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_page()
            page.goto(base + "fixture.html")
            page.evaluate(
                """async () => {
                const old = await caches.open('study-portal-v6.0-stability3');
                await old.put('./portal4.js', new Response('/* old study chart */'));
                await navigator.serviceWorker.register('./sw.js');
                await navigator.serviceWorker.ready;
            }"""
            )
            page.wait_for_function("!!navigator.serviceWorker.controller")
            cached = page.evaluate(
                """async () => {
                const keys = await caches.keys();
                const name = keys.find(k => k.startsWith('study-portal-'));
                const c = await caches.open(name);
                return (await c.keys()).length;
            }"""
            )
            assert cached >= 15, cached
            assert "./" + STUDY_SCRIPT in WORKER
            assert page.evaluate(
                """async () => !(await caches.keys()).includes('study-portal-v6.0-stability3')"""
            )
            server.unavailable = True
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
            for asset in (
                "memory-loader.js?v=1",
                "memory.js?v=6.0-voice11",
                "world-loader.js?v=1",
                "world500-catalog.js?v=6.0",
                "world500.js?v=6.0-regression-8-clock-axis-5",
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
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)
    print("PASS: real service worker install, Cache Storage, HTTP 503 recovery, entry redirect")


if __name__ == "__main__":
    main()
