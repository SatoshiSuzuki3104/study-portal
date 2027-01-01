"""Exercise EXP through Study Portal with mock cloud responses and real IndexedDB."""

import json
import os
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import sync_playwright

from test_storage import ACCOUNT, APP_HOST, AUTH, CFG, PROJECT, backup_state, serve_portal

NOTE = {
    "version": 1,
    "question": "EXP 統合テストの研究ノート",
    "context": "合成データ",
    "findings": ["再読込後も表示する"],
    "unknowns": [],
    "nextSteps": [],
    "sources": [],
}


def check_browser(browser, width):
    remote = {
        "revision": 7,
        "updated_at": "2026-12-11T00:00:00Z",
        "payload": backup_state(1, "synthetic history"),
    }
    remote["payload"].pop("sel")

    def cloud(route):
        address = urlsplit(route.request.url)
        headers = {
            "Access-Control-Allow-Origin": f"https://{APP_HOST}",
            "Access-Control-Allow-Headers": "authorization, apikey, content-type",
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        }
        if route.request.method == "OPTIONS":
            route.fulfill(status=204, headers=headers)
        elif address.path == "/rest/v1/study_portal_state":
            columns = parse_qs(address.query)["select"][0].split(",")
            route.fulfill(json=[{key: remote[key] for key in columns}], headers=headers)
        elif address.path == "/rest/v1/rpc/study_portal_commit":
            body = route.request.post_data_json
            if body["p_expected"] != remote["revision"]:
                route.fulfill(json={"conflict": True}, headers=headers)
            else:
                remote.update(revision=remote["revision"] + 1, payload=body["p_payload"])
                route.fulfill(json={"ok": True, "revision": remote["revision"]}, headers=headers)
        else:
            route.abort()

    context = browser.new_context(
        viewport={"width": width, "height": 844},
        has_touch=True,
        service_workers="block",
    )
    page = context.new_page()
    page.set_default_timeout(10_000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: dialog.accept())
    serve_portal(page, cloud=cloud)
    archive_day = None
    archive_reads = []

    def archive(route):
        assert archive_day is not None, "EX05 archive fetched before explicit action"
        assert route.request.method == "GET"
        assert "authorization" not in route.request.headers
        archive_reads.append(route.request.url)
        route.fulfill(
            json={
                "coverage": {archive_day: 1},
                "items": [
                    {
                        "id": "a" * 24,
                        "source": "meti",
                        "title": "EX05 synthetic <article>",
                        "url": "https://www.meti.go.jp/fixture.html",
                        "day": archive_day,
                        "published": None,
                        "dateKind": "published",
                    }
                ],
            },
            headers={"Access-Control-Allow-Origin": "*"},
        )

    page.route(
        "https://raw.githubusercontent.com/SatoshiSuzuki3104/study-portal/world-intelligence-data/archive.json",
        archive,
    )
    page.locator("#storageStartup").wait_for(state="hidden")
    page.locator("#modePractice").click()
    page.locator("#exp-ojt-open").click()
    page.get_by_text("アカウントと保存状態を確認してください。", exact=True).wait_for()
    assert page.get_by_text("実務判断訓練（架空案件）", exact=True).count() == 0

    config = {"url": PROJECT, "key": "sb_publishable_synthetic"}
    auth = {
        "project": PROJECT,
        "user": {"id": "synthetic", "email": "example@fixture.test"},
        "access": "synthetic",
    }
    page.evaluate(
        """([cfg, auth, config, user]) => {
            localStorage.setItem(cfg, JSON.stringify(config));
            localStorage.setItem(auth, JSON.stringify({...user, expires: Date.now() + 3_600_000}));
        }""",
        [CFG, AUTH, config, auth],
    )
    page.reload(wait_until="domcontentloaded")
    page.wait_for_function("window.portalExpansionAccount?.owner() === 'synthetic'")
    page.locator("#modePractice").click()
    page.locator("#exp-ojt-open").click()
    lab = page.locator("#exp-ojt-open + p + div")
    lab.get_by_role("heading", name="実務判断訓練（架空案件）").wait_for()
    resume = lab.get_by_role("button", name="保存記録から再開：").first
    case = resume.inner_text().split("：", 1)[1]
    lab.get_by_role("button", name=case, exact=True).click()
    lab.get_by_role("heading", name="判断 1/3：", exact=False).wait_for()
    lab.get_by_role("button", name="立入・操作を制限し、責任者に連絡して影響を確認する。").click()
    lab.get_by_role("heading", name="判断 2/3：", exact=False).wait_for()
    with page.expect_response(lambda r: r.url.endswith("/rpc/study_portal_commit")):
        lab.get_by_role("button", name="演習記録を保存する").click()
    lab.get_by_text("保存を照合しました。", exact=True).wait_for()
    page.wait_for_function(
        "key => Object.keys(portalDB.read(key).state.practiceStudy.expCheckpoints).length === 1",
        arg=ACCOUNT,
    )
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

    page.wait_for_function("document.getElementById('syncBadge').textContent === '同期済み'")
    assert remote["payload"]["practiceStudy"]["expCheckpoints"]
    page.reload(wait_until="domcontentloaded")
    page.wait_for_function("window.portalExpansionAccount?.owner() === 'synthetic'")
    page.locator("#modePractice").click()
    page.locator("#exp-ojt-open").click()
    lab.get_by_role("button", name="保存記録から再開：" + case).click()
    lab.get_by_text("保存記録を再開しました。", exact=True).wait_for()
    lab.get_by_text("確認済み保存版：1", exact=True).wait_for()
    lab.get_by_role("heading", name="判断 2/3：", exact=False).wait_for()

    page.locator("#modePaper").click()
    assert lab.get_by_role("heading").count() == 0
    notes = page.locator("#paperResearchNotes")
    notes.locator("summary").click()
    notes.locator("textarea").first.fill(json.dumps(NOTE, ensure_ascii=False))
    notes.get_by_role("button", name="形式検査", exact=False).click()
    with page.expect_response(lambda r: r.url.endswith("/rpc/study_portal_commit"), timeout=25000):
        notes.get_by_role("button", name="研究ライブラリに保存").click()
    notes.get_by_role("button", name="読込：" + NOTE["question"]).wait_for()

    page.wait_for_function("document.getElementById('syncBadge').textContent === '同期済み'")
    assert remote["payload"]["paperStudy"]["researchNotes"]
    page.reload(wait_until="domcontentloaded")
    page.wait_for_function("window.portalExpansionAccount?.owner() === 'synthetic'")
    page.locator("#modePaper").click()
    notes.locator("summary").click()
    notes.get_by_role("button", name="読込：" + NOTE["question"]).click()
    assert NOTE["question"] in notes.locator("textarea").first.input_value()

    research = page.locator("#exp-research")
    research.locator("summary").click()
    research.get_by_role("button", name="教材と関連知識").click()
    research.get_by_role("heading", name="知識相関マップ").wait_for()
    research.get_by_role("button", name="横断復習候補").click()
    research.get_by_role("heading", name="統合復習").wait_for()
    page.locator("#exp-monitor-open").click()
    page.get_by_role("button", name="端末保存状態を確認する").click()
    page.get_by_text("端末全体の概算：", exact=False).wait_for()

    page.locator("#modeDiary").click()
    page.locator("#exp-EX05-open").click()
    timeline = page.locator("#exp-beta-EX05")
    page.wait_for_function(
        "typeof globalThis.nexusIntelligenceReadNewsArchive === 'function' && "
        "window.portalExpansionAccount?.readableOwner() === 'synthetic'"
    )
    # The diary date is initialized by the lazy world bundle.
    page.wait_for_function("document.getElementById('world500Date').value !== ''")
    assert not archive_reads
    archive_day = page.locator("#world500Date").input_value()
    timeline.get_by_role("button", name="保存済みデータを確認").click()
    timeline.get_by_text("一部の記録のみ確認できました。").wait_for()
    article = timeline.get_by_role("link", name="EX05 synthetic <article>")
    article.wait_for()
    assert article.get_attribute("href") == "https://www.meti.go.jp/fixture.html"
    assert timeline.get_by_text("公開: " + archive_day + " JST（時刻未記録）").is_visible()
    assert len(archive_reads) == 1
    timeline.get_by_role("button", name="保存済みデータを確認").click()
    article.wait_for()
    assert len(archive_reads) == 1

    page.locator("#modeHome").click()
    assert page.locator("#homePane #exp-research").count() == 0
    page.locator("#modePaper").click()
    page.locator("#exp-summary-open").click()
    page.get_by_role("button", name="詳細を開く：今日の実務学習").wait_for()
    page.get_by_role("button", name="共通横断検索", exact=True).click()
    assert page.locator("#search40").evaluate("node => node === document.activeElement")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

    page.locator("#modePractice").click()
    page.locator("#exp-ojt-open").click()
    lab.get_by_role("heading", name="実務判断訓練（架空案件）").wait_for()
    page.evaluate(
        """key => {
            localStorage.removeItem(key);
            window.dispatchEvent(new StorageEvent('storage', {key}));
        }""",
        AUTH,
    )
    assert lab.get_by_role("heading").count() == 0
    assert not errors, errors
    context.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        for name in os.environ.get("EXP_BROWSER_ENGINES", "chromium,webkit").split(","):
            executable = os.environ.get("EXP_CHROMIUM_EXECUTABLE") if name == "chromium" else None
            options = {"executable_path": executable} if executable else {}
            with getattr(playwright, name).launch(**options) as browser:
                for width in (320, 390):
                    check_browser(browser, width)
                    print(
                        f"PASS {name} {width}px: auth, OJT and research persistence, research search"
                    )
