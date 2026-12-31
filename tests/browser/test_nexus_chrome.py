"""Load the real MV3 extension in Chromium with isolated ChatGPT and Supabase fixtures."""

from copy import deepcopy
from datetime import datetime, timedelta, timezone
import hashlib
from html import escape
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import parse_qs, unquote, urlsplit

from playwright.sync_api import TimeoutError as BrowserTimeoutError, expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
EXTENSION = ROOT / "extensions/nexus-chrome"
PORTAL_HOST = "satoshisuzuki3104.github.io"
PORTAL_PATH = "/study-portal/"
PORTAL = f"https://{PORTAL_HOST}{PORTAL_PATH}"
CHAT = "https://chatgpt.com"
PROJECT = "https://restore-fixture.supabase.co"
JST = timezone(timedelta(hours=9))
TODAY = datetime.now(JST).replace(hour=0, minute=0, second=0, microsecond=0)
QUAL = "pe|電気電子部門|2024"
HEAD = "学習解説・ここから回答"


def diary(day, title):
    return {
        "version": 1,
        "type": "dailyDiary",
        "mode": "explain",
        "rows": [
            {
                "date": day,
                "verified": True,
                "summary": {
                    "one": title,
                    "five": ["前半"] * 5,
                    "ten": ["後半"] * 10,
                    "full": title,
                },
                "coverage": "合成履歴",
                "questions": [],
            }
        ],
    }


def qualification(*questions):
    return {
        "scope": QUAL,
        "rows": [{"q": q, "genre": "回路", "topic": "合成問題"} for q in questions],
    }


def turn(meta=None, *, role="assistant", timestamp=TODAY, heading=HEAD, long=False):
    if role == "assistant":
        label = "STUDY_PORTAL_DIARY_META" if meta and "type" in meta else "STUDY_PORTAL_META"
    else:
        label = "STUDY_PORTAL_META"
    time = f'<time datetime="{timestamp.isoformat()}"></time>' if timestamp else ""
    code = f"<pre><code>{label} {escape(json.dumps(meta))}</code></pre>" if meta else ""
    body = "<p>" + ("長文　" * 55000) + "</p>" if long else ""
    return (
        f'<article data-testid="conversation-turn-fixture">{time}'
        f'<div data-message-author-role="{role}"><h2>{heading}</h2>{body}{code}</div></article>'
    )


def run_extension(playwright):
    old_day = (TODAY - timedelta(days=1)).date().isoformat()
    diary_day = TODAY.date().isoformat()
    old_diary = {
        **diary(old_day, "編集後の個人記録")["rows"][0],
        "self": {"mood": 6},
        "scores": {},
        "good": [],
        "bad": [],
        "tomorrow": [],
        "revisions": [{"summary": {"one": "旧版", "full": "以前の日記本文"}}],
        "url": f"{CHAT}/c/older-diary",
    }
    old_link = {"id": "previous", "url": f"{CHAT}/c/old-qual", "title": "編集済"}
    old_record = {"note": "既存ノート", "stage": 3, "newerUnknownField": "preserve"}
    remote = {
        "revision": 7,
        "updated_at": "2026-12-01T00:00:00Z",
        "payload": {
            "diaryStudy": {"items": {old_day: old_diary}},
            "answers": {QUAL + "|2": [old_link]},
            "records": {QUAL + "|3": old_record},
            "legacyField": {"retain": ["元データ"]},
            "v15": {
                "sp32": {
                    "meta": {QUAL + "|2": {"tags": ["既存"], "unknown": "keep"}},
                    "cards": {
                        "saved": {
                            "key": QUAL + "|2",
                            "q": "既存",
                            "a": "答",
                            "viewCounts": {"phone": 4, "pc": 1},
                        }
                    },
                    "cardReviews": {
                        "old": {"key": "saved", "date": "2026-12-15", "correct": False}
                    },
                    "reviews": {"r": {"key": QUAL + "|2", "date": "2026-12-16", "correct": True}},
                }
            },
        },
    }
    exams = qualification(1, 2, 3)
    exams["rows"][0]["cards"] = [
        {"q": f"質問{i}", "a": "答え", "difficulty": ["基礎", "応用", "難問"][i % 3]}
        for i in range(15)
    ]
    originals = [
        {"kind": "exam", "q": "原文の問い", "a": "正答"},
        {"kind": "reference", "q": "計算（一部省略）", "a": "解説参照"},
    ]
    exams["rows"][0]["cards"] = originals + exams["rows"][0]["cards"]
    mixed = qualification(12)
    mixed["rows"][0]["cards"] = originals + [
        {"q": f"合成{i}", "a": "答え", "difficulty": "基礎"} for i in range(30)
    ]
    fixtures = {
        "exams": turn(exams, timestamp=TODAY - timedelta(days=4), long=True),
        "duplicate": turn(qualification(1)),
        "diaries": turn(diary(old_day, "別の日記")) + turn(diary(diary_day, "新規日記")),
        "before": turn(qualification(4), timestamp=TODAY - timedelta(days=4, seconds=1)),
        "gate": turn(qualification(5), heading="事前照合で停止"),
        "user-only": turn(qualification(6), role="user") + turn(),
        "missing-date": turn(qualification(7), timestamp=None),
        "streaming": turn(qualification(8)) + '<button data-testid="stop-button">Stop</button>',
        "offline": turn(qualification(9)),
        "one-diary": turn(diary("2020-02-29", "個別日記")),
        "one-exam": turn(qualification(10)),
        "mixed": turn(mixed).replace("</div></article>", turn(qualification(13)).split("</h2>")[1]),
        "diary-success": turn(diary("2020-03-01", "日記の個別登録と遷移")),
        "draft": turn(qualification(11))
        + '<form><textarea id="prompt-textarea">重要な未送信</textarea></form>',
    }
    listing = list(fixtures)[:9]
    requests = []
    visits = []
    commits = []
    sent_additions = []
    faults = {"offline": True, "drop_write_response": False}

    def serve_cloud(route, address):
        request = route.request
        headers = {
            "Access-Control-Allow-Origin": f"https://{PORTAL_HOST}",
            "Access-Control-Allow-Headers": "authorization, apikey, content-type",
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        }
        if request.method == "OPTIONS":
            route.fulfill(status=204, headers=headers)
            return
        if address.path == "/rest/v1/study_portal_state":
            columns = parse_qs(address.query)["select"][0].split(",")
            body = json.dumps([{key: remote[key] for key in columns}], ensure_ascii=False)
            requests.append(("read" if "payload" in columns else "verify", len(body.encode())))
            route.fulfill(headers=headers, body=body, content_type="application/json")
        elif address.path == "/rest/v1/rpc/study_portal_append":
            body = request.post_data_json
            assert body.keys() == {"p_expected", "p_updated_at", "p_additions"}
            requests.append(("write", len(request.post_data.encode())))
            commits.append(body["p_expected"])
            sent_additions.append(deepcopy(body["p_additions"]))
            assert body["p_expected"] == remote["revision"]
            assert body["p_updated_at"] == remote["updated_at"]

            def additions(current, patch):
                for key, value in patch.items():
                    if key in current:
                        assert isinstance(current[key], dict) and isinstance(value, dict)
                        additions(current[key], value)
                    else:
                        current[key] = value

            additions(remote["payload"], body["p_additions"])
            remote.update(
                revision=remote["revision"] + 1,
                updated_at=f"2026-12-01T00:00:{remote['revision']:02d}Z",
            )
            if faults["drop_write_response"]:
                faults["drop_write_response"] = False
                route.abort("internetdisconnected")
            else:
                route.fulfill(
                    headers=headers,
                    json={key: remote[key] for key in ("revision", "updated_at")} | {"ok": True},
                )
        else:
            route.abort()

    def serve(route):
        address = urlsplit(route.request.url)
        if address.scheme == "chrome-extension" and address.path == "/history.js":
            return route.continue_()
        if address.netloc == urlsplit(PROJECT).netloc:
            return serve_cloud(route, address)
        if address.netloc == "chatgpt.com":
            if address.path == "/":
                sidebar = "".join(f'<a href="/c/{name}">{name}</a>' for name in listing)
                sidebar += '<a href="/g/project/c/exams">同じ会話の別リンク</a>'
                return route.fulfill(
                    body=f'<nav id="history">{sidebar}</nav><main></main>', content_type="text/html"
                )
            name = address.path.removeprefix("/c/")
            if name not in fixtures or (name == "offline" and faults["offline"]):
                return route.abort("internetdisconnected")
            visits.append(name)
            return route.fulfill(
                body=f'<!doctype html><meta charset="utf-8"><main>{fixtures[name]}</main>',
                content_type="text/html",
            )
        if address.netloc != PORTAL_HOST or not address.path.startswith(PORTAL_PATH):
            return route.abort()
        name = unquote(address.path.removeprefix(PORTAL_PATH))
        path = ROOT / (name or "技術資格 Study Portal Ver.2.6.html")
        if not path.resolve().is_relative_to(ROOT) or not path.is_file() or name == "sw.js":
            return route.abort()
        if name == "cloud.js":
            return route.fulfill(
                body=path.read_text().replace(
                    "0335fc01dd0cca2cb3629f5206e77adf9e3b8199b42ddf2a46f80a74ea7f93a7",
                    hashlib.sha256(PROJECT.encode()).hexdigest(),
                ),
                content_type="application/javascript",
            )
        return route.fulfill(path=path)

    with TemporaryDirectory() as profile:
        browser = playwright.chromium.launch_persistent_context(
            profile,
            executable_path=os.environ.get("NEXUS_CHROMIUM_EXECUTABLE"),
            channel="chromium",
            ignore_default_args=["--disable-extensions"],
            args=[f"--disable-extensions-except={EXTENSION}", f"--load-extension={EXTENSION}"],
            headless=True,
        )
        try:
            worker = (
                browser.service_workers[0]
                if browser.service_workers
                else browser.wait_for_event("serviceworker")
            )
            assert worker.evaluate("chrome.runtime.getManifest().version") == "1.7.0"
            assert worker.evaluate("recentPeriod(new Date('2026-01-01T14:59:59Z'))") == {
                "start": "2025-12-28",
                "end": "2026-01-01",
            }
            assert worker.evaluate("recentPeriod(new Date('2026-01-01T15:00:00Z'))") == {
                "start": "2025-12-29",
                "end": "2026-01-02",
            }
            browser.route("**/*", serve)
            portal = browser.pages[0]
            portal.add_init_script(f"""if (location.hostname === '{PORTAL_HOST}') {{
              // Isolate extension-triggered traffic from the portal's automatic
              // polling, including focus/visibility events caused by opening tabs.
              // The exact read/write/verify contract below is still asserted.
              const nativeInterval = window.setInterval;
              window.setInterval = (callback, delay, ...args) =>
                delay === 20000 ? 0 : nativeInterval(callback, delay, ...args);
              window.addEventListener('focus', event => event.stopImmediatePropagation(), true);
              document.addEventListener('visibilitychange',
                event => event.stopImmediatePropagation(), true);
              // Grove startup sync also reads the account row asynchronously.
              // Its real replica/CAS behaviour is covered by the roadmap and
              // storage regressions, not this extension's HTTP-count fixture.
              Object.defineProperty(window, 'portalGroveStore', {{
                configurable: true,
                get: () => undefined,
                set: () => {{}}
              }});
              localStorage.setItem('techStudyPortal.v2.config', JSON.stringify({{
                url:'{PROJECT}', key:'sb_publishable_synthetic'
              }}));
              localStorage.setItem('techStudyPortal.v2.session', JSON.stringify({{
                project:'{PROJECT}', user:{{id:'synthetic',email:'fixture@example.test'}},
                access:'synthetic', expires:Date.now()+3600000
              }}));
            }}""")
            portal.goto(PORTAL)
            expect(portal.locator("#syncBadge")).to_have_text("同期済み", timeout=20000)
            requests.clear()

            def toolbar(path, auto_close=False):
                page = browser.new_page()
                page.goto(CHAT + path)
                page.bring_to_front()
                worker.evaluate(
                    "async url => launch((await chrome.tabs.query({})).find(tab => tab.url === url))",
                    CHAT + path,
                )
                if not auto_close:
                    expect(page.locator("#sp263-panel")).to_be_visible()
                return page

            source = toolbar("/")
            start = source.get_by_role("button", name="直近5日分を一括同期")
            retry = source.get_by_role("button", name="失敗分・未処理分を再試行")
            progress = source.locator("#sp263-panel [role=status]")
            start.click()
            expect(start).to_be_disabled()
            expect(start).to_be_enabled(timeout=45000)
            expect(progress).to_contain_text("新規登録 3件")
            expect(progress).to_contain_text("登録済みスキップ 3件")
            assert [name for name, _ in requests] == ["read", "write", "verify"], requests
            print(f"5-day fixture requests and JSON bytes: {requests}")
            assert visits.count("exams") == 1
            delta = sent_additions[0]
            cards = delta["v15"]["sp32"]["cards"]
            stored = delta["v15"]["sp32"]["meta"][QUAL + "|1"]["exam"]
            assert [item["a"] for item in stored] == ["正答", ""]
            assert all(item["url"] == CHAT + "/c/exams" for item in stored)
            assert len(cards) == 15
            assert sum(c["difficulty"] == "難問" for c in cards.values()) == 5
            assert "legacyField" not in delta
            assert set(delta["answers"]) == {QUAL + "|1", QUAL + "|3"}
            assert set(delta["diaryStudy"]["items"]) == {diary_day}
            assert QUAL + "|3" not in delta.get("records", {})
            assert remote["payload"]["diaryStudy"]["items"][old_day] == old_diary
            assert remote["payload"]["records"][QUAL + "|3"] == old_record
            assert remote["payload"]["answers"][QUAL + "|2"] == [old_link]
            assert remote["payload"]["legacyField"] == {"retain": ["元データ"]}
            assert set(remote["payload"]["answers"]) == {QUAL + "|1", QUAL + "|2", QUAL + "|3"}
            assert {page.url for page in browser.pages} == {PORTAL, CHAT + "/"}

            # One aborted read, one incomplete answer and one response with unknown time.
            faults["offline"] = False
            requests.clear()
            retry.click()
            expect(start).to_be_disabled()
            expect(retry).to_be_enabled(timeout=45000)
            expect(progress).to_contain_text("新規登録 4件")
            assert len(commits) == 2
            assert visits.count("exams") == 1
            assert [name for name, _ in requests] == ["verify", "write", "verify"], requests
            requests.clear()
            start.click()
            expect(start).to_be_disabled()
            expect(start).to_be_enabled(timeout=45000)
            expect(progress).to_contain_text("新規登録 0件")
            assert [name for name, _ in requests] == ["verify"], requests
            print(f"duplicate fixture requests and JSON bytes: {requests}")
            assert len(commits) == 2

            start.click()
            source.get_by_role("button", name="同期を中断").click()
            expect(progress).to_contain_text("中断", timeout=15000)
            expect(start).to_be_enabled(timeout=15000)
            assert len(commits) == 2

            # Save succeeds on server but the response is lost. Reopening the
            # individual toolbar must recognize the committed diary by date.
            faults["drop_write_response"] = True
            individual = toolbar("/c/one-diary")
            expect(individual.locator("#sp263-panel")).to_contain_text(
                "登録完了を確認できませんでした"
            )
            assert "2020-02-29" in remote["payload"]["diaryStudy"]["items"]
            worker.evaluate(
                "async url => launch((await chrome.tabs.query({})).find(tab => tab.url === url))",
                individual.url,
            )
            expect(individual.locator("#sp263-panel")).to_contain_text("登録済み 1件")
            assert len(commits) == 3
            individual.close()

            preview = toolbar("/c/mixed")
            expect(preview.locator("#sp263-panel")).to_contain_text("過去問2件 基礎30")
            preview.close()
            single_exam = toolbar("/c/one-exam", auto_close=True)
            if not single_exam.is_closed():
                single_exam.wait_for_event("close")
            assert portal.evaluate("recordKey()") == QUAL + "|10"
            assert len(commits) == 4

            draft = toolbar("/c/draft")
            expect(draft.locator("#sp263-panel")).to_contain_text("未送信")
            expect(draft.locator("#prompt-textarea")).to_have_value("重要な未送信")
            assert QUAL + "|11" in remote["payload"]["answers"]
            assert not source.is_closed()
            individual = toolbar("/c/diary-success", auto_close=True)
            if not individual.is_closed():
                try:
                    individual.wait_for_event("close", timeout=7000)
                except BrowserTimeoutError as error:
                    raise AssertionError(individual.locator("#sp263-panel").inner_text()) from error
            assert portal.evaluate("mode40") == "diary"
            assert (
                remote["payload"]["diaryStudy"]["items"]["2020-03-01"]["summary"]["one"]
                == "日記の個別登録と遷移"
            )
            # Only registered links are visited. Existing answers and reviews must survive.
            previous = deepcopy(remote["payload"])
            for links in previous["answers"].values():
                for entry in links:
                    name = entry["url"].split("/")[-1]
                    fixtures[name] = turn(heading="問題文：水の化学式は？<br>正答：H2O")
            mixed = qualification(10)
            # Synthetic five-choice packet repeated twice in the same response.
            choices = [
                {
                    "kind": "exam",
                    "q": f"次の記述で誤りはどれか。（{i}）{i}は5未満である。",
                    "a": f"正しい。{i}は5より小さい。"
                    if i < 5
                    else "誤り。5は5と等しく、5未満ではない。",
                }
                for i in range(1, 6)
            ]
            mixed["rows"][0]["cards"] = choices + choices + [{"q": "復習", "a": "混ぜない"}]
            fixtures["one-exam"] = turn(mixed)
            page = browser.new_page()
            page.goto(worker.evaluate("chrome.runtime.getURL('history.html')"))
            page.on("dialog", lambda dialog: dialog.accept())
            status = page.locator("#status")
            page.locator("#scan").click()
            expect(status).to_contain_text("候補", timeout=90000)
            old = page.locator("section").filter(has=page.locator("a[href$='/old-qual']"))
            old.locator("input").check(timeout=5000)
            page.locator("#select").click()
            expect(page.locator("input:checked")).to_have_count(6)
            save = page.locator("#save")
            count = len(commits)

            # Simulate changes on the other device after preview, before the append.
            for change in ("deleted", "added"):
                remote["revision"] += 1
                if change == "deleted":
                    del remote["payload"]["answers"][QUAL + "|10"]
                else:
                    remote["payload"]["v15"]["sp32"]["meta"][QUAL + "|10"] = {
                        "exam": [{"q": "他端末", "a": "既存"}]
                    }
                concurrent = deepcopy(remote["payload"])
                save.click()
                expect(status).to_contain_text("登録状況が変化", timeout=15000)
                assert len(commits) == count and remote["payload"] == concurrent
                remote["payload"] = deepcopy(previous)

            remote["revision"] += 1
            save.click()
            expect(status).to_contain_text("2 大問に6枚追加", timeout=15000)
            assert len(commits) == count + 1
            actual = deepcopy(remote["payload"])
            meta = actual["v15"]["sp32"]["meta"]
            assert meta[QUAL + "|2"].pop("exam") == [
                {"q": "水の化学式は？", "a": "H2O", "url": old_link["url"]}
            ]
            assert meta.pop(QUAL + "|10")["exam"] == [
                {"q": item["q"], "a": item["a"], "url": CHAT + "/c/one-exam"} for item in choices
            ]
            assert actual == previous
            # A new crawl must exclude both saved questions.
            visits.clear()
            page.locator("#scan").click()
            expect(status).to_contain_text("候補", timeout=90000)
            assert "old-qual" not in visits and "one-exam" not in visits
            expect(page.locator("input:checked")).to_have_count(0)
            # Lost acknowledgement after commit must not append twice on retry.
            faults["drop_write_response"] = True
            page.locator("section").filter(has=page.locator("a[href$='/draft']")).locator(
                "input"
            ).check()
            save.click()
            expect(status).to_contain_text("再試行前", timeout=15000)
            saved = deepcopy(remote["payload"])
            assert saved["v15"]["sp32"]["meta"][QUAL + "|11"]["exam"][0]["a"] == "H2O"
            save.click()
            expect(status).to_contain_text("登録状況が変化", timeout=15000)
            assert remote["payload"] == saved and len(commits) == count + 2
            print("PASS: registrations, restart safety, data preservation, and owned-tab cleanup")
        finally:
            browser.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        run_extension(playwright)
