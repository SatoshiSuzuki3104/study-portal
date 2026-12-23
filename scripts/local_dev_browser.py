"""Chromium checks for isolated NEXUS serving and disposable DB browser login."""

import argparse
from datetime import datetime, timezone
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
        addEventListener('securitypolicyviolation', e => {
            if (e.violatedDirective === 'connect-src') document.documentElement.dataset.fixtureCspBlocked = 'true';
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
    page.locator('html[data-fixture-csp-blocked="true"]').wait_for(state="attached")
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


def check_lost_response(desktop, phone, commit_url, read_remote):
    """Commit once on loopback, then drop only its acknowledgement."""
    from test_storage import add_milestone, sync_device

    before = read_remote()
    lost = []

    def drop(route):
        if route.request.method != "POST" or lost:
            return route.fallback()
        response = route.fetch(max_redirects=0)
        assert response.ok and response.json()["ok"]
        lost.append(response.json()["revision"])
        route.abort("failed")

    phone.context.route(commit_url, drop)
    try:
        add_milestone(phone, "lost-response")
        expect(phone.locator("#syncBadge")).to_contain_text("同期エラー", timeout=20000)
        after = read_remote()
        assert lost == [before["revision"] + 1] == [after["revision"]]
    finally:
        phone.context.unroute(commit_url, drop)

    # Let the app's backoff timer retry, without touching the sync button.
    expect(phone.locator("#syncBadge")).to_have_text("同期済み", timeout=45000)
    assert read_remote() == after
    sync_device(desktop)
    diary = after["payload"]["diaryStudy"]
    assert diary["items"] == before["payload"]["diaryStudy"]["items"]
    assert sorted(m["title"] for m in diary["milestones"].values()) == [
        "desktop",
        "lost-response",
        "phone",
    ]
    assert desktop.evaluate("state.diaryStudy") == phone.evaluate("state.diaryStudy") == diary
    return before, after


def live_app(workdir, executable):
    from local_supabase_fixture import LocalApi, read_status

    sys.path.insert(0, str(ROOT / "tests/browser"))
    from test_storage import check_diary_sync

    if os.environ.get("NEXUS_DISPOSABLE_LOCAL_DB") != "1":
        raise RuntimeError("Explicit disposable DB opt-in required")
    marker = workdir / ".nexus-disposable-fixture"
    if marker.is_symlink() or not marker.is_file():
        raise RuntimeError("Disposable workdir marker missing or unsafe")
    status = subprocess.run(
        ["supabase", "status", "-o", "env"],
        cwd=workdir,
        capture_output=True,
        text=True,
        timeout=30,
        check=True,
    )
    config = read_status(status.stdout)
    if config["API_URL"] != API_ORIGIN:
        raise RuntimeError("Unexpected local API origin")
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
                app_path = quote("技術資格 Study Portal Ver.2.6.html")
                state_path = "/rest/v1/study_portal_state"
                commit_path = "/rest/v1/rpc/study_portal_commit"
                external = []

                def open_device(width, height, *, fail_restore=False):
                    context = browser.new_context(
                        viewport={"width": width, "height": height}, service_workers="block"
                    )
                    requests = []
                    failed_reads = []

                    def route_request(route):
                        url = route.request.url
                        if url.startswith(origin + "/"):
                            route.continue_()
                        elif url.startswith(API_ORIGIN + "/"):
                            request = (route.request.method, urlsplit(url).path)
                            requests.append(request)
                            if fail_restore and request == ("GET", state_path):
                                failed_reads.append(request)
                                route.abort("failed")
                            else:
                                route.continue_()
                        else:
                            external.append(urlsplit(url).hostname)
                            route.abort()

                    def recover():
                        nonlocal fail_restore
                        fail_restore = False

                    context.route("**/*", route_request)
                    page = context.new_page()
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
                    return page, requests, failed_reads, recover

                page, requests, _, _ = open_device(1280, 900)
                expect(page.locator("#syncBadge")).to_have_text("同期済み", timeout=60000)
                assert ("POST", "/auth/v1/token") in requests, "Browser login not observed"
                assert ("POST", commit_path) in requests, "Browser save not observed"
                question = page.evaluate("recordKey()")
                page.context.close()
                session = api.request(
                    "/auth/v1/token?grant_type=password",
                    anon,
                    body={"email": email, "password": password},
                )
                token = session["access_token"]
                endpoint = f"{state_path}?select=user_id,revision,payload"
                rows = api.request(endpoint, anon, token=token)
                assert len(rows) == 1 and rows[0]["user_id"] == user["id"]
                assert rows[0]["revision"] == 1, "Browser DB readback mismatch"
                payload = rows[0]["payload"]
                event_id = "synthetic-p0-512-restore"
                event = {
                    "kind": "register",
                    "key": question,
                    "time": datetime.now(timezone.utc).isoformat(),
                }
                payload["dailyActivity"][event_id] = event
                answer_id = "synthetic-restore-answer"
                answer_url = "https://chatgpt.com/c/synthetic-restore-answer"
                view_id = "synthetic-restore-view"
                view_event = {"kind": "manual", "time": event["time"]}
                payload["answers"][question] = [
                    {"id": answer_id, "title": "Synthetic restore answer", "url": answer_url}
                ]
                payload["answerViews"][question] = {answer_id: {answer_url: {view_id: view_event}}}
                saved = api.request(
                    commit_path, anon, token=token, body={"p_expected": 1, "p_payload": payload}
                )
                assert saved["ok"] is True and saved["revision"] == 2
                expected = [{"user_id": user["id"], "revision": 2, "payload": payload}]

                phone, mobile_requests, failed_reads, recover = open_device(
                    390, 844, fail_restore=True
                )
                badge = phone.locator("#syncBadge")
                reset = phone.locator("#resetStudy")
                sync_now = phone.locator("#syncNow")
                expect(badge).to_have_text("同期エラー・履歴未復元", timeout=60000)
                expect(phone.locator("#syncDetail")).to_contain_text("表示件数は未確定")
                expect(reset).to_be_disabled()
                expect(sync_now).to_be_enabled()
                assert phone.evaluate("""async () => {
                    const prompt = window.prompt;
                    let calls = 0;
                    window.prompt = () => { calls++; return null; };
                    try {
                        await document.querySelector('#resetStudy').onclick();
                        return calls === 0;
                    } finally {
                        window.prompt = prompt;
                    }
                }"""), "Reset prompt reached while history was unrestored"
                assert failed_reads, "Initial restore GET did not fail"
                assert all(path != commit_path for _, path in mobile_requests)
                assert api.request(endpoint, anon, token=token) == expected

                recover()
                sync_now.evaluate("(button) => button.click()")
                expect(badge).to_have_text("同期済み", timeout=60000)
                expect(reset).to_be_enabled()
                assert phone.evaluate("(id) => state.dailyActivity[id]", event_id) == event
                expect(phone.locator("#answerList .view-count")).to_have_text("閲覧 1回")
                assert phone.evaluate("() => state.answerViews") == payload["answerViews"]
                account_key = (
                    f"techStudyPortal.v2.account.{quote(API_ORIGIN, safe='')}.{user['id']}"
                )
                backup = phone.evaluate("() => portalDB.exportAll()")
                assert backup["completeness"] == "complete"
                entry = next(entry for entry in backup["entries"] if entry["key"] == account_key)
                restored = json.loads(entry["raw"])["state"]
                assert restored["dailyActivity"][event_id] == event
                assert restored["answerViews"] == payload["answerViews"]
                assert all(path != commit_path for _, path in mobile_requests)
                assert api.request(endpoint, anon, token=token) == expected

                def read_remote():
                    current = api.request(endpoint, anon, token=token)
                    assert len(current) == 1 and current[0]["user_id"] == user["id"]
                    return current[0]

                desktop, desktop_requests, _, _ = open_device(1280, 900)
                expect(desktop.locator("#syncBadge")).to_have_text("同期済み", timeout=60000)
                for device, log in ((desktop, desktop_requests), (phone, mobile_requests)):
                    assert ("POST", "/auth/v1/token") in log
                    device.on("dialog", lambda dialog: dialog.accept())
                before, during = check_diary_sync(
                    desktop, phone, read_remote, account_key=account_key
                )
                resolved, final = check_lost_response(
                    desktop, phone, API_ORIGIN + commit_path, read_remote
                )
                history = api.request(
                    "/rest/v1/study_portal_history?select=user_id,revision,payload&order=revision.asc",
                    anon,
                    token=token,
                )
                assert [r["revision"] for r in history] == list(range(1, final["revision"]))
                assert history[1:] == [expected[0], before, during, resolved]
                for key in ("answers", "answerViews", "dailyActivity"):
                    assert final["payload"][key] == payload[key]
                desktop.reload(wait_until="domcontentloaded")
                expect(desktop.locator("#syncBadge")).to_have_text("同期済み", timeout=30000)
                assert desktop.evaluate("state.diaryStudy") == final["payload"]["diaryStudy"]
                assert not external, "External browser network attempt escaped CSP"
                print(
                    json.dumps(
                        {
                            "mode": "real-nexus-browser-local-db",
                            "browser_api_requests": len(requests)
                            + len(mobile_requests)
                            + len(desktop_requests),
                            "external_requests": len(external),
                            "restored_activity": 1,
                            "restored_answer_views": 1,
                            "restore_mobile_rpc_writes": 0,
                            "restore_revision": saved["revision"],
                            "history_versions": len(history),
                            "final_revision": final["revision"],
                            "conflict_choices": ["local", "remote"],
                            "lost_ack_recovered": True,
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
