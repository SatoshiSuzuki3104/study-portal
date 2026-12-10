"""Chromium checks for isolated NEXUS serving and disposable DB browser login."""

import argparse
import json
import os
from pathlib import Path
import secrets
import subprocess
import sys
import tempfile
import threading
import time
from urllib.parse import quote, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from local_dev_server import API_ORIGIN, APP_HOST, OLD, OLD_ERROR, make_server, tracked_public


def wait_for_startup(page, timeout=60):
    # Playwright wait_for_function uses in-page eval on this version.
    # Keep CSP strict and poll via CDP evaluation instead.
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if page.evaluate(
            """() => Boolean(document.querySelector('#storageStartup')?.hidden
                && window.portalDB?.ready && document.querySelector('#cloudConfig')?.onclick)"""
        ):
            return
        page.wait_for_timeout(100)
    raise AssertionError("NEXUS storage startup did not complete")


def check_policy(page, origin):
    page.goto(origin + "/index.html", wait_until="domcontentloaded")
    page.evaluate(
        """() => {
        window.testViolations = [];
        addEventListener('securitypolicyviolation', e => {
            window.testViolations.push(e.violatedDirective);
        });
    }"""
    )
    blocked = page.evaluate(
        """async () => {
        try { await fetch('https://nexus-fixture.invalid/blocked'); return false; }
        catch (_) { return true; }
    }"""
    )
    assert blocked, "External fetch was not rejected"
    page.wait_for_function("window.testViolations.includes('connect-src')")
    assert page.evaluate(
        """async () => {
        try { await navigator.serviceWorker.register('/sw.js'); return false; }
        catch (_) { return true; }
    }"""
    ), "Service worker registration unexpectedly allowed"
    return 2


def launch(browser_type, executable):
    options = {"headless": True}
    if executable:
        options["executable_path"] = executable
    return browser_type.launch(**options)


def policy_fixture(executable):
    with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
        root = Path(folder).resolve()
        (root / "index.html").write_text("<!doctype html><title>fixture</title>", encoding="utf-8")
        (root / "cloud.js").write_text(OLD + "\n" + OLD_ERROR, encoding="utf-8")
        (root / "sw.js").write_text("", encoding="utf-8")
        with make_server(root, {"index.html", "cloud.js", "sw.js"}, 0) as server:
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                origin = f"http://{APP_HOST}:{server.server_port}"
                browser = launch(pw.chromium, executable)
                try:
                    context = browser.new_context()
                    external = []

                    def route_request(route):
                        if not route.request.url.startswith(origin + "/"):
                            external.append(urlsplit(route.request.url).hostname)
                            route.abort()
                        else:
                            route.continue_()

                    context.route("**/*", route_request)
                    page = context.new_page()
                    count = check_policy(page, origin)
                    response = page.request.get(origin + "/cloud.js")
                    assert response.ok and API_ORIGIN in response.text()
                    assert page.request.get(origin + "/sw.js").status == 404
                    assert not external, "A blocked browser request escaped CSP"
                    print(
                        json.dumps(
                            {
                                "mode": "chromium-policy-fixture",
                                "checks": count + 3,
                                "external_requests": len(external),
                                "result": "PASS",
                            }
                        )
                    )
                finally:
                    browser.close()
            finally:
                server.shutdown()
                thread.join()


def live_app(workdir, executable):
    from local_supabase_fixture import LocalApi, read_status

    if os.environ.get("NEXUS_DISPOSABLE_LOCAL_DB") != "1":
        raise RuntimeError("Explicit disposable DB opt-in required")
    if not (workdir / ".nexus-disposable-fixture").is_file():
        raise RuntimeError("Disposable workdir marker missing")
    status = subprocess.run(
        ["supabase", "status", "-o", "env"],
        cwd=workdir,
        capture_output=True,
        text=True,
        timeout=30,
        check=True,
    )
    config = read_status(status.stdout)
    assert config["API_URL"] == API_ORIGIN, "Unexpected local API origin"
    api = LocalApi(API_ORIGIN)
    anon = config["ANON_KEY"]
    email = "nexus-browser-" + secrets.token_hex(6) + "@example.test"
    password = secrets.token_urlsafe(32)
    user = api.request(
        "/auth/v1/admin/users",
        config["SERVICE_ROLE_KEY"],
        body={"email": email, "password": password, "email_confirm": True},
        expected=(200, 201),
    )
    with make_server(ROOT.resolve(), tracked_public(ROOT), 0) as server, sync_playwright() as pw:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            origin = f"http://{APP_HOST}:{server.server_port}"
            browser = launch(pw.chromium, executable)
            try:
                context = browser.new_context()
                external = []
                auth_posts = []
                api_requests = []

                def route_request(route):
                    url = route.request.url
                    if url.startswith(origin + "/"):
                        route.continue_()
                    elif url.startswith(API_ORIGIN + "/"):
                        api_requests.append(urlsplit(url).path)
                        if urlsplit(url).path == "/auth/v1/token":
                            auth_posts.append(route.request.method)
                        route.continue_()
                    else:
                        external.append(urlsplit(url).hostname)
                        route.abort()

                context.route("**/*", route_request)
                page = context.new_page()
                # Open the actual application, not the meta-refresh entry document.
                app_path = quote("技術資格 Study Portal Ver.2.6.html")
                page.goto(f"{origin}/{app_path}", wait_until="domcontentloaded")
                wait_for_startup(page)
                page.evaluate("document.querySelector('#cloudSettings').open = true")
                page.locator("#cloudUrl").fill(API_ORIGIN)
                page.locator("#cloudKey").fill(anon)
                page.locator("#cloudConfig").click()
                expect(page.locator("#syncBadge")).to_have_text("接続設定済み")
                page.locator("#cloudEmail").fill(email)
                page.locator("#cloudPassword").fill(password)
                page.locator("#cloudLogin").click()
                expect(page.locator("#syncBadge")).to_have_text("同期済み", timeout=60000)
                assert "POST" in auth_posts, "Real browser password login not observed"
                assert "/rest/v1/rpc/study_portal_commit" in api_requests, (
                    "Browser save not observed"
                )
                session = api.request(
                    "/auth/v1/token?grant_type=password",
                    anon,
                    body={"email": email, "password": password},
                )
                rows = api.request(
                    "/rest/v1/study_portal_state?select=user_id,revision",
                    anon,
                    token=session["access_token"],
                )
                assert rows == [{"user_id": user["id"], "revision": 1}], (
                    "Browser DB readback mismatch"
                )
                assert not external, "External browser network attempt escaped CSP"
                print(
                    json.dumps(
                        {
                            "mode": "real-nexus-browser-local-db",
                            "browser_api_requests": len(api_requests),
                            "external_requests": len(external),
                            "revision": 1,
                            "result": "PASS",
                        }
                    )
                )
            finally:
                browser.close()
        finally:
            server.shutdown()
            thread.join()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--executable")
    parser.add_argument("--workdir", type=Path)
    args = parser.parse_args()
    policy_fixture(args.executable)
    if args.workdir:
        live_app(args.workdir.resolve(), args.executable)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
