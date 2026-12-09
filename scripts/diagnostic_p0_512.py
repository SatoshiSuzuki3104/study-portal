"""Isolated P0 #512 reproduction; synthetic account only, no hosted DB."""
import argparse
import json
import os
import secrets
import subprocess
import threading
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote, urlsplit

from playwright.sync_api import expect, sync_playwright
from local_dev_browser import APP_HOST, API_ORIGIN, ROOT, launch, make_server, tracked_public, wait_for_startup
from local_supabase_fixture import LocalApi, read_status


def run(workdir):
    assert os.environ.get("NEXUS_DISPOSABLE_LOCAL_DB") == "1"
    assert (workdir / ".nexus-disposable-fixture").is_file()
    status = subprocess.run(["supabase", "status", "-o", "env"], cwd=workdir,
                            capture_output=True, text=True, check=True, timeout=30)
    cfg = read_status(status.stdout)
    assert cfg["API_URL"] == API_ORIGIN
    api = LocalApi(API_ORIGIN)
    anon = cfg["ANON_KEY"]
    email = "nexus-p0-512-" + secrets.token_hex(6) + "@example.test"
    password = secrets.token_urlsafe(32)
    user = api.request("/auth/v1/admin/users", cfg["SERVICE_ROLE_KEY"],
                       body={"email": email, "password": password, "email_confirm": True},
                       expected=(200, 201))
    auth = api.request("/auth/v1/token?grant_type=password", anon,
                       body={"email": email, "password": password})
    token = auth["access_token"]
    endpoint = "/rest/v1/study_portal_state?select=user_id,revision,payload"
    rpc = "/rest/v1/rpc/study_portal_commit"
    external = []
    with make_server(ROOT.resolve(), tracked_public(ROOT), 0) as server, sync_playwright() as pw:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        browser = launch(pw.chromium, None)
        try:
            origin = f"http://{APP_HOST}:{server.server_port}"
            app = origin + "/" + quote("技術資格 Study Portal Ver.2.6.html")

            def open_device(width, height, fail):
                ctx = browser.new_context(viewport={"width": width, "height": height})
                calls = []
                def route_request(route):
                    url = route.request.url
                    if url.startswith(origin + "/"):
                        route.continue_()
                    elif url.startswith(API_ORIGIN + "/"):
                        path = urlsplit(url).path
                        calls.append((route.request.method, path))
                        if fail[0] and path == "/rest/v1/study_portal_state":
                            route.abort("failed")
                        else:
                            route.continue_()
                    else:
                        external.append(urlsplit(url).hostname)
                        route.abort()
                ctx.route("**/*", route_request)
                page = ctx.new_page()
                page.goto(app, wait_until="domcontentloaded")
                wait_for_startup(page)
                page.evaluate("document.querySelector('#cloudSettings').open = true")
                page.locator("#cloudUrl").fill(API_ORIGIN)
                page.locator("#cloudKey").fill(anon)
                page.locator("#cloudConfig").click()
                expect(page.locator("#syncBadge")).to_have_text("接続設定済み")
                page.locator("#cloudEmail").fill(email)
                page.locator("#cloudPassword").fill(password)
                page.locator("#cloudLogin").click()
                return ctx, page, calls

            desktop, pc, _ = open_device(1280, 900, [False])
            expect(pc.locator("#syncBadge")).to_have_text("同期済み", timeout=60000)
            question = pc.evaluate("""() => {
                const s = state.sel;
                return [s.id, data.find(q => q.id === s.id).subjects[s.sub].n, s.year, s.q].join('|');
            }""")
            desktop.close()
            rows = api.request(endpoint, anon, token=token)
            assert len(rows) == 1 and rows[0]["user_id"] == user["id"]
            payload = rows[0]["payload"]
            event_id = "synthetic-p0-512-restore"
            event = {"kind": "register", "key": question,
                     "time": datetime.now(timezone.utc).isoformat()}
            payload["dailyActivity"][event_id] = event
            saved = api.request(rpc, anon, token=token,
                                body={"p_expected": rows[0]["revision"], "p_payload": payload})
            assert saved["ok"] is True
            revision = saved["revision"]

            fail = [True]
            mobile, phone, calls = open_device(390, 844, fail)
            expect(phone.locator("#syncBadge")).to_have_text("同期エラー・履歴未復元", timeout=60000)
            expect(phone.locator("#syncDetail")).to_contain_text("表示件数は未確定")
            expect(phone.locator("#resetStudy")).to_be_disabled()
            # Call the handler directly: its guard must work even if UI disabling is bypassed.
            guard = phone.evaluate("""async () => {
                const original = window.prompt;
                let calls = 0;
                window.prompt = () => { calls++; return null; };
                try {
                    await document.querySelector('#resetStudy').onclick();
                    return calls;
                } finally { window.prompt = original; }
            }""")
            assert guard == 0, "Reset prompt reached while restore was pending"
            assert ("GET", "/rest/v1/study_portal_state") in calls, "Failed GET not reproduced"
            assert not any(p == rpc for _, p in calls), "Write during failed restore"
            before = api.request(endpoint, anon, token=token)
            assert before[0]["revision"] == revision and before[0]["payload"] == payload
            initial_badge = phone.locator("#syncBadge").inner_text()
            initial_activity = phone.evaluate("() => Object.keys(state.dailyActivity || {}).length")

            fail[0] = False
            phone.evaluate("document.querySelector('#cloudSettings').open = true")
            phone.locator("#syncNow").evaluate("(el) => el.click()")
            expect(phone.locator("#syncBadge")).to_have_text("同期済み", timeout=60000)
            expect(phone.locator("#resetStudy")).to_be_enabled()
            actual = phone.evaluate("(id) => state.dailyActivity[id]", event_id)
            assert actual == event, "Existing activity not restored on second device"
            # Actual UI export, not a manually assembled imitation.
            phone.evaluate("""() => {
                document.querySelector('#cloudSettings').open = true;
                document.querySelector('#dataManagement').open = true;
            }""")
            with phone.expect_download(timeout=30000) as info:
                phone.locator("#deviceExport").click()
            exported = info.value
            assert exported.suggested_filename == "study-portal-device-backup.json"
            backup = json.loads(exported.path().read_text(encoding="utf-8"))
            assert backup["format"] == "study-portal-device-v1"
            assert backup["current"]["dailyActivity"][event_id] == event
            assert any(
                json.loads(item["raw"]).get("state", {}).get("dailyActivity", {}).get(event_id) == event
                for item in backup["entries"]
                if item["key"].startswith("techStudyPortal.v2.account.")
            ), "Restored event missing from durable account entry"
            # Publish only sanitized synthetic test evidence, never the raw export.
            report = {
                "synthetic_test_only": True,
                "backup_format": backup["format"],
                "filename": exported.suggested_filename,
                "event_id": event_id,
                "current_event_matches": True,
                "durable_event_matches": True,
                "raw_backup_uploaded": False,
            }
            (Path(os.environ["RUNNER_TEMP"]) / "nexus-backup-test.json").write_text(
                json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
            )
            print("SYNTHETIC_JSON_EXPORT_PASS " + json.dumps(report, ensure_ascii=False))
            after = api.request(endpoint, anon, token=token)
            assert after[0]["revision"] == revision and after[0]["payload"] == payload
            assert not any(p == rpc for _, p in calls), "Unexpected write on fresh-device restore"
            assert not external, "External communication attempted"
            print(json.dumps({"result": "PASS", "failed_get_badge": initial_badge,
                              "failed_get_activity_count": initial_activity,
                              "restored_activity": 1, "reset_guard_passed": True, "mobile_rpc_writes": 0,
                              "unchanged_remote_revision": revision,
                              "external_requests": len(external)}, ensure_ascii=False))
            mobile.close()
        finally:
            browser.close()
            server.shutdown()
            thread.join()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--workdir", required=True, type=Path)
    run(parser.parse_args().workdir)
