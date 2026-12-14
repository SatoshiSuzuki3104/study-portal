"""Serve an isolated NEXUS development origin; never proxy production traffic."""

import argparse
import functools
import http.client
import mimetypes
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path, PurePosixPath
import subprocess
import tempfile
import threading
import unittest
from urllib.parse import unquote, urlsplit

APP_HOST = "127.0.0.1"
APP_PORT = 8765
API_ORIGIN = "http://127.0.0.1:54321"
CSP = (
    "default-src 'self'; script-src 'self' 'unsafe-inline'; "
    "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
    "font-src 'self' data:; media-src 'self' blob: data:; "
    f"connect-src 'self' {API_ORIGIN}; worker-src 'none'; frame-src 'none'; "
    "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
)
SUFFIXES = {
    ".html",
    ".js",
    ".css",
    ".json",
    ".webmanifest",
    ".svg",
    ".png",
    ".jpg",
    ".jpeg",
    ".webp",
    ".gif",
    ".ico",
    ".woff",
    ".woff2",
    ".csv",
    ".avif",
}
OLD = """      u.protocol !== 'https:' ||
      !u.hostname.endsWith('.supabase.co') ||
      u.port ||"""
NEW = f"      u.origin !== '{API_ORIGIN}' ||"
OLD_ERROR = "https://xxxxx.supabase.co のProject URLを入力してください"
NEW_ERROR = f"開発専用: {API_ORIGIN} を入力してください"


def patch_cloud(source):
    if source.count(OLD) != 1 or source.count(OLD_ERROR) != 1:
        raise ValueError("Cloud URL validator changed; review local-only patch before serving")
    return source.replace(OLD, NEW).replace(OLD_ERROR, NEW_ERROR)


def public_path(name):
    path = PurePosixPath(name)
    if not path.parts or path.is_absolute() or any(p.startswith(".") for p in path.parts):
        return False
    if path.name == "sw.js" or path.suffix.lower() not in SUFFIXES:
        return False
    return len(path.parts) == 1 or path.parts[0] == "assets"


def tracked_public(root):
    result = subprocess.check_output(["git", "ls-files", "-z"], cwd=root)
    return {name for name in result.decode("utf-8").split("\0") if public_path(name)}


class DevHandler(BaseHTTPRequestHandler):
    def __init__(self, *args, root, allowed, **kwargs):
        self.root = root
        self.allowed = allowed
        super().__init__(*args, **kwargs)

    def send_content(self, status, body, content_type="text/plain; charset=utf-8"):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def serve(self):
        if self.headers.get("Host") != f"{APP_HOST}:{self.server.server_port}":
            self.send_content(403, b"Loopback Host required")
            return
        parsed = urlsplit(self.path)
        name = unquote(parsed.path).lstrip("/") or "index.html"
        if parsed.netloc or parsed.scheme or not public_path(name) or name not in self.allowed:
            self.send_content(404, b"Not an allowed public asset")
            return
        path = self.root / name
        if path.resolve() != path or not path.is_file():
            self.send_content(404, b"Invalid asset path")
            return
        if name == "cloud.js":
            try:
                body = patch_cloud(path.read_text(encoding="utf-8")).encode("utf-8")
            except ValueError:
                self.send_content(503, b"Review changed cloud validator before local development")
                return
        else:
            body = path.read_bytes()
        content_type = mimetypes.guess_type(name)[0] or "application/octet-stream"
        if path.suffix in {".js", ".html", ".css", ".json", ".webmanifest", ".csv"}:
            content_type += "; charset=utf-8"
        self.send_content(200, body, content_type)

    def do_GET(self):  # noqa: N802 - stdlib HTTP method
        self.serve()

    def do_HEAD(self):  # noqa: N802 - stdlib HTTP method
        self.serve()

    def log_message(self, *_args):
        pass


def make_server(root, allowed, port=APP_PORT):
    handler = functools.partial(DevHandler, root=root, allowed=allowed)
    return ThreadingHTTPServer((APP_HOST, port), handler)


class DevServerTests(unittest.TestCase):
    def test_patch_fail_closed(self):
        source = OLD + "\n" + OLD_ERROR
        patched = patch_cloud(source)
        self.assertIn(NEW, patched)
        self.assertNotIn(".supabase.co", patched)
        with self.assertRaises(ValueError):
            patch_cloud("different validator")
        with self.assertRaises(ValueError):
            patch_cloud(source + source)

    def test_public_paths(self):
        for path in (
            ".git/config",
            "../cloud.js",
            "scripts/test.js",
            "sw.js",
            "assets/.env",
            "supabase/config.toml",
            "assets/../cloud.js",
            "/index.html",
        ):
            self.assertFalse(public_path(path), path)
        for path in ("index.html", "assets/a/b.webp", "cloud.js", "world500_catalog.json"):
            self.assertTrue(public_path(path), path)

    def test_real_http(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder).resolve()
            source = OLD + "\n" + OLD_ERROR
            (root / "cloud.js").write_text(source, encoding="utf-8")
            (root / "index.html").write_text("fixture", encoding="utf-8")
            (root / "sw.js").write_text("fixture", encoding="utf-8")
            (root / "untracked.json").write_text("fixture", encoding="utf-8")
            with make_server(root, {"index.html", "cloud.js", "sw.js"}, 0) as server:
                thread = threading.Thread(target=server.serve_forever, daemon=True)
                thread.start()
                try:
                    conn = http.client.HTTPConnection(APP_HOST, server.server_port, timeout=3)
                    conn.request("GET", "/cloud.js?v=1")
                    response = conn.getresponse()
                    self.assertEqual(response.status, 200)
                    self.assertEqual(response.getheader("Content-Security-Policy"), CSP)
                    self.assertEqual(response.getheader("Cache-Control"), "no-store")
                    self.assertIn(API_ORIGIN, response.read().decode())
                    self.assertEqual((root / "cloud.js").read_text(), source)
                    for target in ("/sw.js", "/untracked.json", "/%2e%2e/cloud.js", "/.git/config"):
                        conn.request("GET", target)
                        response = conn.getresponse()
                        self.assertEqual(response.status, 404, target)
                        response.read()
                    conn.request("GET", "/", headers={"Host": "external.example"})
                    response = conn.getresponse()
                    self.assertEqual(response.status, 403)
                    response.read()
                    (root / "cloud.js").write_text("changed", encoding="utf-8")
                    conn.request("GET", "/cloud.js")
                    response = conn.getresponse()
                    self.assertEqual(response.status, 503)
                    response.read()
                    conn.close()
                finally:
                    server.shutdown()
                    thread.join()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--self-test", action="store_true")
    parser.add_argument("--local-only", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        suite = unittest.defaultTestLoader.loadTestsFromTestCase(DevServerTests)
        return 0 if unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful() else 1
    if not args.local_only:
        parser.error("Explicit --local-only required; use a fresh browser profile and fixture keys")
    root = Path(__file__).resolve().parents[1]
    allowed = tracked_public(root)
    if not {"cloud.js", "index.html"} <= allowed:
        parser.error("Run in a NEXUS Git checkout")
    patch_cloud((root / "cloud.js").read_text(encoding="utf-8"))
    print(f"Isolated development: http://{APP_HOST}:{APP_PORT}/; DB: {API_ORIGIN}")
    print("External requests and service workers blocked; use synthetic data only.")
    with make_server(root, allowed) as server:
        server.serve_forever()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
