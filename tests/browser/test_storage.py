"""Run real IndexedDB migration, queued writes and cross-tab conflict tests."""

from copy import deepcopy
import hashlib
import json
from datetime import datetime
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

from playwright.sync_api import expect, sync_playwright

from test_research_workspace import check_workspace

ROOT = Path(__file__).resolve().parents[2]
URL = "https://mock.nexus.test/storage-fixture.html"
SCRIPT = (ROOT / "storage.js").read_text(encoding="utf-8")
KEY = "techStudyPortal.v1"
GALLERY = "nexus.startup.gallery.v1"
APP_HOST = "startup.nexus.test"
APP_URL = f"https://{APP_HOST}/startup.html"
PROJECT = "https://restore-fixture.supabase.co"
AUTH = "techStudyPortal.v2.session"
CFG = "techStudyPortal.v2.config"
ACCOUNT = "techStudyPortal.v2.account.https%3A%2F%2Frestore-fixture.supabase.co.synthetic"


def fixture(context):
    page = context.new_page()
    page.route("**/*", lambda route: route.abort())
    page.route(URL, lambda route: route.fulfill(body="<html></html>", content_type="text/html"))
    page.goto(URL)
    return page


def serve_portal(page, storage_override=None, cloud=None):
    def serve(route):
        address = urlsplit(route.request.url)
        if address.netloc == urlsplit(PROJECT).netloc and cloud:
            cloud(route)
            return
        if address.netloc != APP_HOST:
            route.abort()
            return
        name = unquote(address.path).lstrip("/")
        asset = ROOT / ("技術資格 Study Portal Ver.2.6.html" if name == "startup.html" else name)
        if not asset.is_file() or not asset.resolve().is_relative_to(ROOT):
            route.abort()
        elif name == "cloud.js" and cloud:
            # Map only the deployment fingerprint to the isolated test origin.
            script = asset.read_text().replace(
                "0335fc01dd0cca2cb3629f5206e77adf9e3b8199b42ddf2a46f80a74ea7f93a7",
                hashlib.sha256(PROJECT.encode()).hexdigest(),
            )
            route.fulfill(content_type="application/javascript", body=script)
        elif name == "storage.js" and storage_override:
            route.fulfill(content_type="application/javascript", body=storage_override)
        else:
            route.fulfill(path=asset)

    page.route("**/*", serve)
    page.goto(APP_URL, wait_until="domcontentloaded")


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


def check_home_touch(browser):
    page = browser.new_page(
        viewport={"width": 390, "height": 844},
        is_mobile=True,
        has_touch=True,
        service_workers="block",
    )
    page.clock.set_fixed_time(datetime.fromisoformat("2027-01-01T10:00:00+09:00"))
    serve_portal(page)
    sliders = page.locator("#homeTodo input[type=range]")
    expect(sliders).to_have_count(12)
    for index, ratio in enumerate((0.01, 0.5, 0.99)):
        slider = sliders.nth(index)
        box = slider.bounding_box()
        slider.tap(position={"x": box["width"] * ratio, "y": box["height"] / 2})
    page.evaluate("portalDB.flush()")
    page.reload()
    expect(page.locator("#homeTodo output")).to_have_text(["0", "5", "10"] + ["—"] * 9)
    # A fresh launch must shuffle after IndexedDB restoration, not the empty startup state.
    seed = page.evaluate("""() => {
      for (const id of ['onehand-a', 'onehand-b'])
        sp32Write('cards', id, {key: 'den|理論|2024|7', q: id, a: '確認解答'});
      let seed = 1;
      while (homeCardPosition('onehand-b', seed) < homeCardPosition('onehand-a', seed)) seed++;
      state.homeReviewProgress = {seed, position: homeCardPosition('onehand-a', seed),
        revealed: null, updated: Date.now()};
      persist();
      let next = 1;
      while (next === seed || homeCardPosition('onehand-a', next) < homeCardPosition('onehand-b', next)) next++;
      return next;
    }""")
    saved = page.evaluate("state.homeReviewProgress")
    page.evaluate("portalDB.flush()")
    page.add_init_script(f"Math.random = () => {seed} / 4294967296")
    page.reload()
    question = page.locator("#homeReview > .sp32Face h3")
    expect(question).to_have_text("onehand-b")
    assert page.evaluate("state.homeReviewProgress") == saved
    dock = page.locator(".homeReviewDock")
    launch = page.locator("#nx-roadmap-launch")
    launch.press("Enter")
    wheel = page.locator(".nx-roadmap-wheel")
    expect(wheel).to_be_visible()
    assert dock.bounding_box()["y"] + dock.bounding_box()["height"] < wheel.bounding_box()["y"]
    dock_top = dock.bounding_box()["y"]
    question.scroll_into_view_if_needed()
    assert dock.bounding_box()["y"] == dock_top
    expect(wheel).to_be_visible()
    launch.press("Escape")
    dock.get_by_role("button", name="フリック操作を閉じる").tap()
    expect(dock.locator(".homeReviewPad")).to_be_hidden()
    dock.get_by_role("button", name="フリック操作を開く").tap()
    page.locator("#homeReview > .homeReviewControls .homeReviewSwipe").tap()
    expect(page.locator("#homeReview > .sp32Face strong")).to_have_text("確認解答")
    page.evaluate("portalDB.flush()")
    page.reload()
    expect(question).to_have_text("onehand-b")
    expect(page.locator("#homeReview > .sp32Face strong")).to_have_text("確認解答")
    page.evaluate("""() => {
      sp32Write('meta', 'den|理論|2024|7', {exam:[{q:'確認問題', a:'正しい。逆は誤りです。'}]});
      refreshHomeReview();
    }""")
    face = page.locator("#pastExamFace")
    swipe = face.locator(".homeReviewSwipe")
    expect(swipe).to_be_visible()
    swipe.tap()
    answer = face.locator("p").filter(has_text="正しい")
    assert answer.inner_text() == "正しい。逆は誤りです。"
    expect(answer.locator("strong")).to_have_text(["正しい", "誤り"])
    # Flashcard ratings float while past-exam ratings stay with their question.
    for width in (320, 390, 430, 768, 1024, 1366):
        page.set_viewport_size({"width": width, "height": 844})
        for pad in (
            page.locator("#homeReview > .homeReviewControls .homeReviewPad"),
            face.locator(".homeReviewPad"),
        ):
            center = pad.locator(".homeReviewSwipe")
            center.scroll_into_view_if_needed()
            box = center.bounding_box()
            assert box and box["width"] >= 76 and box["height"] >= 76
            assert box["x"] >= 0 and box["x"] + box["width"] <= width
            assert box["y"] >= 0 and box["y"] + box["height"] <= 844
            assert center.evaluate("e => getComputedStyle(e).borderRadius") == "50%"
            assert center.inner_text() == "フリック"
            grades = pad.locator(".homeReviewGrade")
            expect(grades).to_have_count(4)
            expect(pad.get_by_role("button", name="分からない", exact=True)).to_have_attribute(
                "data-direction", "inward"
            )
            for grade in grades.all():
                label = grade.get_attribute("data-direction")
                target = grade.bounding_box()
                assert target and target["height"] >= 44
                assert target["x"] >= 0 and target["x"] + target["width"] <= width
                if label == "up":
                    assert target["y"] + target["height"] <= box["y"]
                elif label == "down":
                    assert target["y"] >= box["y"] + box["height"]
                elif label == "inward":
                    assert target["x"] + target["width"] <= box["x"]
                else:
                    assert target["x"] >= box["x"] + box["width"]
            if pad.locator("xpath=ancestor::*[@id='pastExamFace']").count():
                assert box["y"] + box["height"] <= face.locator("h3").bounding_box()["y"]
    expect(face.get_by_role("button", name="理解してる", exact=True)).to_be_enabled()
    page.set_viewport_size({"width": 390, "height": 844})
    swipe.scroll_into_view_if_needed()
    box = swipe.bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    session = page.context.new_cdp_session(page)
    for kind, points in (
        ("touchStart", [{"x": x, "y": y}]),
        ("touchMove", [{"x": x + 60, "y": y}]),
        ("touchEnd", []),
    ):
        session.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": points})
    session.detach()
    expect(face).to_contain_text("期限が来た過去問はありません")
    review = page.evaluate("Object.values(sp32Read('cardReviews'))")
    assert len(review) == 1 and review[0]["result"] == "理解してる"
    assert (
        page.evaluate("sp32CardSchedule(Object.values(sp32Read('cardReviews'))[0].key, {}).due")
        == "2027-01-04"
    )
    page.context.close()


def check_home_diary_todo(browser):
    context = browser.new_context(
        viewport={"width": 390, "height": 844}, service_workers="block", timezone_id="UTC"
    )
    page = context.new_page()
    page.clock.set_fixed_time(datetime.fromisoformat("2027-01-01T18:59:59+00:00"))
    rows = {
        "2026-12-30": {"tomorrow": ["古い予定"]},
        "2026-12-31": {
            "tomorrow": ["昨年の日記から引き継いだ予定", "<em>文字として表示</em>"],
            "good": ["良かったこと"],
        },
        "2027-01-01": {"tomorrow": ["今日の日記から登録した予定"]},
        "2027-01-02": {"tomorrow": ["削除済みの予定"], "deleted": True},
        "2027-01-03": {"summary": {"one": "旧形式の記録"}},
    }
    for date, row in rows.items():
        rows[date] = (
            dict(
                date=date,
                summary={"one": "記録"},
                questions=[],
                coverage="",
                good=[],
                bad=[],
                tomorrow=[],
                scores={},
                self={},
            )
            | row
        )
    seed = json.dumps({"diaryStudy": {"items": rows}})
    page.add_init_script("""window.voiceStarts = 0;
        window.SpeechRecognition = class { start() { window.voiceStarts++; } };""")
    page.add_init_script(f"localStorage.setItem('{KEY}', {json.dumps(seed)});")
    serve_portal(page)
    page.locator("#storageStartup").wait_for(state="hidden")

    todo = page.locator("#homeTodo")
    assert "毎朝4時更新（日本時間）" in page.locator("#homeTodoTitle").inner_text()
    headings = todo.locator("h3")
    expect(todo.get_by_role("slider")).to_have_count(12)
    expect(headings).to_have_text(
        ["今日 1月1日（金）", "明日 1月2日（土）", "感情・生活の自己評価"]
    )
    assert todo.locator("li").all_text_contents() == [
        "昨年の日記から引き継いだ予定",
        "<em>文字として表示</em>",
        "今日の日記から登録した予定",
    ]
    assert todo.locator("em").count() == 0
    boxes = todo.get_by_role("checkbox")
    assert boxes.count() == 2
    boxes.first.check()
    assert "1 / 2 件達成" in todo.inner_text()
    expect(todo.locator("span").first).to_have_css("text-decoration-line", "line-through")
    shortcut = page.get_by_role("button", name="今日の日記を音声で入力")
    hint = page.locator("#homeDiaryVoice + #homeDiaryVoiceHint")
    expect(hint).to_be_visible()
    expect(hint).to_contain_text("1月1日（金）の日記を開きます。")
    expect(hint).to_contain_text("朝4時までは前日の日記が開きます。")
    expect(shortcut).to_have_attribute("aria-describedby", "homeDiaryVoiceHint")
    shortcut.click()
    review = page.locator("#diaryTodoReview")
    review.wait_for(state="visible")
    assert review.locator("input").first.is_checked()
    notes = page.locator("#diary418VoiceNotes")
    page.wait_for_function("typeof window.world500SetDate === 'function'")
    expect(notes).to_be_in_viewport()
    mic = page.get_by_role("button", name="マイク入力開始")
    expect(mic).to_be_in_viewport()
    expect(mic).to_be_focused()
    assert page.evaluate("window.voiceStarts") == 0
    notes.fill("下書き")
    expect(
        page.locator("#diary418Pane").get_by_text("朝4時までは、前日の日付が自動で選ばれます")
    ).to_be_visible()
    expect(
        page.locator("#diary418Pane").get_by_text(
            "「前日・翌日」は選択中の日付を基準に、1日ずつ移動します。"
            "「昨日・今日・明日」の日付は毎朝4時（日本時間）に切り替わります。"
            "選択中の日付が「昨日・今日・明日」のいずれかに当てはまると、"
            "日付の横に該当するラベルが表示され、そのボタンの色が変わります。"
        )
    ).to_be_visible()
    expect(
        page.locator("#diary418Pane").get_by_text(
            "画面を開いたまま朝4時になると、日付は自動で当日に切り替わります。入力途中（音声入力中を含む）や、手動で日付を選んだ場合は切り替わりません。"
        )
    ).to_be_visible()
    shared_date = page.locator("#world500Date")
    assert shared_date.input_value() == "2027-01-01"
    assert page.locator("#diary418Date").input_value() == "2027-01-01"
    page.clock.set_fixed_time(datetime.fromisoformat("2027-01-01T19:00:00+00:00"))
    page.locator("#modeHome").click()
    expect(hint).to_contain_text("1月1日（金）の下書きを開きます。")
    shortcut.click()
    assert shared_date.input_value() == "2027-01-01"
    assert notes.input_value() == "下書き"
    assert "下書きが残っている" in page.locator("#diary418Pane").inner_text()
    page.locator("#modeHome").click()
    page.locator("#modeDiary").click()
    assert shared_date.input_value() == "2027-01-01"
    assert notes.input_value() == "下書き"
    page.evaluate("world500SetDate('2026-12-31')")
    page.locator("#modeHome").click()
    page.locator("#modeDiary").click()
    assert shared_date.input_value() == "2026-12-31"
    assert "古い予定" in review.inner_text()
    page.evaluate("world500SetDate('2027-01-01')")
    assert notes.input_value() == "下書き"
    prompt = page.evaluate("diary418BuildPrompt()")
    assert '達成 "昨年の日記から引き継いだ予定"' in prompt
    assert '未チェック "<em>文字として表示</em>"' in prompt
    assert "今日の日記から登録した予定" not in prompt
    page.evaluate("document.getElementById('diary418Include').checked = false")
    assert "昨年の日記から引き継いだ予定" not in page.evaluate("diary418BuildPrompt()")
    page.clock.set_fixed_time(datetime.fromisoformat("2027-01-01T15:00:00+00:00"))
    review.locator("input").first.uncheck()
    page.locator("#modeHome").click()
    assert not boxes.first.is_checked()
    boxes.first.check()
    page.reload()
    page.locator("#storageStartup").wait_for(state="hidden")
    assert boxes.first.is_checked()
    page.locator("#modeDiary").click()
    page.wait_for_function("typeof window.world500SetDate === 'function'")
    assert shared_date.input_value() == "2027-01-01"
    page.locator("#modeHome").click()
    page.clock.set_fixed_time(datetime.fromisoformat("2027-01-01T19:00:00+00:00"))
    page.locator("#modeDiary").click()
    assert shared_date.input_value() == "2027-01-02"
    assert page.locator("#diary418Date").input_value() == "2027-01-02"

    selected = page.locator("#diarySelectedDate")
    expect(selected).to_be_visible()

    def check_active_day(name=None):
        active = page.locator("#world527DateNav button[aria-pressed=true]")
        expect(active).to_have_count(1 if name else 0)
        if name:
            expect(active).to_have_id("world500" + name)

    def check_date_buttons(yesterday, today, tomorrow):
        for button, expected in (
            ("Tomorrow", tomorrow),
            ("Yesterday", yesterday),
            ("Today", today),
        ):
            page.locator("#world500" + button).click()
            check_active_day(button if selected.is_visible() else None)
            assert shared_date.input_value() == expected
            assert page.locator("#diary418Date").input_value() == expected
            day = datetime.fromisoformat(expected)
            weekday = "月火水木金土日"[day.weekday()]
            label = f"{day.month}月{day.day}日（{weekday}）"
            relative = {"Yesterday": "昨日", "Today": "今日", "Tomorrow": "明日"}[button]
            expect(selected).to_have_text(f"{label} {relative}" if selected.is_visible() else label)
            if expected == "2026-12-30":
                expect(review.locator("h3")).to_have_count(0)
            else:
                expect(review.locator("h3")).to_have_text(f"この日のTODO {label}")

    page.clock.set_fixed_time(datetime.fromisoformat("2026-12-31T18:59:59+00:00"))
    check_date_buttons("2026-12-30", "2026-12-31", "2027-01-01")
    prev_date = page.locator("#world500Prev .diary-button-date")
    next_date = page.locator("#world500Next .diary-button-date")
    expect(prev_date).to_have_text("12月30日（水）")
    expect(next_date).to_have_text("1月1日（金）")
    page.locator("#world500Prev").click()
    assert shared_date.input_value() == "2026-12-30"
    expect(prev_date).to_have_text("12月29日（火）")
    expect(next_date).to_have_text("12月31日（木）")
    page.locator("#world500Next").click()
    expect(next_date).to_have_text("1月1日（金）")
    assert shared_date.input_value() == "2026-12-31"
    page.clock.set_fixed_time(datetime.fromisoformat("2026-12-31T19:00:00+00:00"))
    check_date_buttons("2026-12-31", "2027-01-01", "2027-01-02")
    shared_date.fill("2026-12-31")
    check_active_day("Yesterday")
    expect(review.locator("h3")).to_have_text("この日のTODO 12月31日（木）")
    expect(review).to_contain_text("古い予定")
    page.locator("#modeWorld").click()
    check_active_day()
    expect(prev_date).to_be_hidden()
    expect(next_date).to_be_hidden()
    expect(page.locator("#world500Today .diary-button-date")).to_be_hidden()
    page.clock.set_fixed_time(datetime.fromisoformat("2026-12-31T15:00:00+00:00"))
    check_date_buttons("2026-12-31", "2027-01-01", "2027-01-02")

    page.locator("#modeQual").click()
    page.clock.install(time=datetime.fromisoformat("2026-12-31T14:59:00+00:00"))
    page.clock.pause_at(datetime.fromisoformat("2026-12-31T14:59:59+00:00"))
    page.locator("#modeHome").click()
    expect(headings).to_have_text(
        ["今日 12月31日（木）", "明日 1月1日（金）", "感情・生活の自己評価"]
    )
    page.clock.fast_forward(86400000)
    page.clock.fast_forward(1000)  # Midnight JST
    page.evaluate("window.dispatchEvent(new PageTransitionEvent('pageshow'))")
    assert boxes.first.is_checked()
    page.clock.fast_forward(4 * 3600000 - 1)
    assert "1 / 2 件達成" in todo.inner_text()
    expect(hint).to_contain_text("1月1日（金）の日記を開きます。")
    expect(headings).to_have_text(
        ["今日 1月1日（金）", "明日 1月2日（土）", "感情・生活の自己評価"]
    )
    page.clock.fast_forward(1)  # 04:00 JST, without navigation
    expect(page.locator("#homePane textarea")).to_have_count(0)
    expect(page.get_by_text("昨日（2027-01-01）の日記が未登録です")).to_be_hidden()
    expect(hint).to_contain_text("1月2日（土）の日記を開きます。")
    expect(headings).to_have_text(["今日 1月2日（土）"])
    expect(todo.get_by_role("slider")).to_have_count(0)
    assert todo.locator("li").all_text_contents() == ["今日の日記から登録した予定"]

    page.clock.set_fixed_time(datetime.fromisoformat("2027-01-02T19:00:00+00:00"))
    page.evaluate("window.dispatchEvent(new PageTransitionEvent('pageshow'))")
    expect(page.get_by_text("昨日（2027-01-02）の日記が未登録です")).to_be_visible()
    expect(hint).to_contain_text("1月3日（日）の日記を開きます。")
    assert todo.locator("li").count() == 0
    assert "登録された予定はありません" in todo.inner_text()
    shortcut.click()
    assert shared_date.input_value() == "2027-01-03"
    expect(notes).to_be_in_viewport()
    context.close()

    # Simulate a cached diary script from before the 04:00 helper was introduced.
    context = browser.new_context(service_workers="block", timezone_id="UTC")
    page = context.new_page()
    page.add_init_script(f"localStorage.setItem('{KEY}', {json.dumps(seed)});")
    page.clock.set_fixed_time(datetime.fromisoformat("2027-01-01T16:00:00+00:00"))
    serve_portal(page)
    page.locator("#storageStartup").wait_for(state="hidden")
    legacy = (
        (ROOT / "diary418.js")
        .read_text()
        .replace("diaryDefaultDate()", "diary418Today()")
        .replace("function diaryDefaultDate(", "function unusedDate(")
    )
    page.route(
        "**/diary418.js*",
        lambda route: route.fulfill(content_type="application/javascript", body=legacy),
    )
    page.reload()
    page.locator("#storageStartup").wait_for(state="hidden")
    assert page.evaluate("typeof unusedDate") == "function"
    assert "昨年の日記から引き継いだ予定" in page.locator("#homeTodo").inner_text()
    page.locator("#modeDiary").click()
    page.wait_for_function("typeof window.world500SetDate === 'function'")
    assert page.locator("#world500Date").input_value() == "2027-01-01"
    context.close()

    # Stay on the diary across 04:00 JST, including a sleeping tab and protected input.
    context = browser.new_context(service_workers="block", timezone_id="UTC")
    page = context.new_page()
    page.add_init_script(f"localStorage.setItem('{KEY}', {json.dumps(seed)});")
    page.clock.install(time=datetime.fromisoformat("2027-01-01T18:58:00+00:00"))
    serve_portal(page)
    page.locator("#storageStartup").wait_for(state="hidden")
    page.locator("#modeDiary").click()
    page.wait_for_function("typeof window.world500SetDate === 'function'")
    page.clock.pause_at(datetime.fromisoformat("2027-01-01T18:59:59+00:00"))
    date = page.locator("#world500Date")
    notes = page.locator("#diary418VoiceNotes")
    assert date.input_value() == "2027-01-01"
    selected = page.locator("#diarySelectedDate")
    expect(selected).to_have_text("1月1日（金） 今日")
    labels = page.locator("#world527DiaryDate .diary-button-date")
    expect(labels.first).to_be_visible()
    expect(labels).to_have_text(
        ["12月31日（木）", "12月31日（木）", "1月1日（金）", "1月2日（土）", "1月2日（土）"]
    )
    page.clock.fast_forward(1000)
    expect(labels).to_have_text(
        ["1月1日（金）", "1月1日（金）", "1月2日（土）", "1月3日（日）", "1月3日（日）"]
    )
    check_active_day("Today")
    expect(selected).to_have_text("1月2日（土） 今日")
    expect(page.locator("#diaryTodoReview h3")).to_have_text("この日のTODO 1月2日（土）")
    assert date.input_value() == "2027-01-02"
    assert page.locator("#diary418Date").input_value() == "2027-01-02"
    assert "今日の日記から登録した予定" in page.locator("#diaryTodoReview").inner_text()
    assert "2027-01-02" in page.locator("#world502DiarySummary").inner_text()
    notes.fill("入力途中")
    page.clock.fast_forward(86400000)
    assert date.input_value() == "2027-01-02"
    assert notes.input_value() == "入力途中"
    check_active_day("Yesterday")
    expect(selected).to_have_text("1月2日（土） 昨日")
    expect(labels).to_have_text(
        ["1月1日（金）", "1月2日（土）", "1月3日（日）", "1月4日（月）", "1月3日（日）"]
    )
    notes.fill("")
    notes.evaluate("e => e.readOnly = true")
    page.clock.fast_forward(86400000)
    assert date.input_value() == "2027-01-02"
    notes.evaluate("e => e.readOnly = false")
    page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    assert date.input_value() == "2027-01-04"
    page.locator("#world500Yesterday").click()
    page.clock.fast_forward(86400000)
    assert date.input_value() == "2027-01-03"
    expect(
        page.locator("#diary418Pane").get_by_text(
            "「今日」を押すと、朝4時の自動切り替えが再開します。"
        )
    ).to_be_visible()
    page.clock.fast_forward(86400000 - 1000)
    page.locator("#world500Today").click()
    assert date.input_value() == "2027-01-05"
    page.clock.fast_forward(1000)
    assert date.input_value() == "2027-01-06"
    assert page.locator("#diary418Date").input_value() == "2027-01-06"
    date.fill("2027-01-07")
    check_active_day("Tomorrow")
    expect(selected).to_have_text("1月7日（木） 明日")
    date.fill("2026-12-01")
    check_active_day()
    expect(selected).to_have_text("12月1日（火）")
    page.clock.fast_forward(86400000)
    assert date.input_value() == "2026-12-01"
    expect(labels).to_have_text(
        ["11月30日（月）", "1月6日（水）", "1月7日（木）", "1月8日（金）", "12月2日（水）"]
    )
    expect(selected).to_have_text("12月1日（火）")
    page.locator("#world500Today").click()
    assert date.input_value() == "2027-01-07"
    notes.fill("下書き")
    page.clock.fast_forward(86400000)
    assert date.input_value() == "2027-01-07"
    assert notes.input_value() == "下書き"
    notes.fill("")
    page.clock.fast_forward(86400000)
    assert date.input_value() == "2027-01-09"
    context.close()


def check_startup_screen(browser):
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

        serve_portal(page, storage_override=SCRIPT + delay_script)
        page.wait_for_function("typeof window.releaseStartupTest === 'function'")
        loader = page.locator("#storageStartup")
        header = page.locator("header")
        main = page.locator("main")
        opacity = "(node) => getComputedStyle(node).opacity"
        layout_opacity = "(node) => getComputedStyle(node.closest('.layout')).opacity"
        assert loader.is_visible(), theme
        artwork = loader.locator(".nx-launch-art")
        artwork.wait_for(state="visible")
        assert not page.locator("#startupHelp").is_visible()
        assert loader.evaluate("(node) => getComputedStyle(node).position") == "fixed"
        assert header.evaluate(opacity) == "0"
        assert main.evaluate(layout_opacity) == "0"
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.evaluate("window.releaseStartupTest()")
        loader.wait_for(state="hidden", timeout=60000)
        artwork.wait_for(state="detached")
        assert page.evaluate("portalDB.ready && !portalDB.fault"), theme
        assert page.locator("html").get_attribute("data-theme") == theme
        assert page.locator("#themeSelect").input_value() == theme
        assert header.evaluate(opacity) == "1"
        assert main.evaluate("(node) => !node.inert")
        assert page.evaluate("(key) => portalDB.read(key).theme", KEY) == theme
        if theme == "light":
            check_device_download(page)
        context.close()


def check_startup_gallery(browser):
    context = browser.new_context(
        viewport={"width": 390, "height": 844}, reduced_motion="reduce", service_workers="block"
    )
    try:
        first = context.new_page()
        first.add_init_script(f"""
            localStorage.setItem('{GALLERY}', JSON.stringify({{
                history: Array.from({{length: 30}}, (_, i) => ({{theme: i, fact: 0, time: 30 - i}})),
                discovered: Array.from({{length: 105}}, (_, i) => i)
            }}));
        """)
        serve_portal(first)
        first.wait_for_function(
            "key => JSON.parse(localStorage.getItem(key)).history[0].time > 30", arg=GALLERY
        )
        first.locator("#storageStartup").wait_for(state="hidden")
        opener = first.locator("#nx-launch-gallery-button")
        opener.click()
        gallery = first.locator("#nx-launch-gallery")
        assert "105 / 105" in gallery.locator("[data-count]").inner_text()
        assert gallery.locator("[data-history] button").count() == 30
        assert gallery.evaluate("node => node.scrollWidth <= node.clientWidth")
        before = first.evaluate("key => localStorage.getItem(key)", GALLERY)
        gallery.locator("[data-history] button").nth(1).click()
        assert gallery.locator("[data-panel] .nx-art-fact-status").inner_text() == "旧履歴の豆知識"
        assert gallery.locator("[data-panel]").evaluate("node => node === document.activeElement")
        assert gallery.evaluate("node => node.scrollTop < 200")
        # Use the gallery's normal handlers for all stored scene IDs, including the ten rare ones.
        assert gallery.evaluate("""node => {
            const buttons = [...node.querySelectorAll('[data-collection] button')];
            let rare = 0;
            const allDrawn = buttons.every((button, index) => {
                button.click();
                const art = node.querySelector('[data-panel] .nx-launch-art');
                if (art.querySelector('.nx-rare')) rare++;
                const motion = art.querySelector('[class^="nx-ob-"]');
                return Number(art.dataset.theme) === index + 1 &&
                    art.querySelector('svg')?.getBoundingClientRect().width > 0 &&
                    motion && getComputedStyle(motion).animationName === 'none';
            });
            return allDrawn && rare === 10;
        }""")
        assert first.evaluate("key => localStorage.getItem(key)", GALLERY) == before
        first.keyboard.press("Escape")
        gallery.wait_for(state="hidden")
        assert opener.evaluate("node => node === document.activeElement")

        first.evaluate(
            """key => {
            navigator.locks.request(key, () => new Promise(resolve => { window.releaseGallery = resolve; }));
        }""",
            GALLERY,
        )
        first.wait_for_function("typeof window.releaseGallery === 'function'")
        tabs = [context.new_page(), context.new_page()]
        for tab in tabs:
            serve_portal(tab)
        first.wait_for_function(
            """async key => (await navigator.locks.query()).pending
            .filter(lock => lock.name === key).length === 2""",
            arg=GALLERY,
        )
        assert first.evaluate("key => localStorage.getItem(key)", GALLERY) == before
        first.evaluate("window.releaseGallery()")
        old = json.loads(before)
        first.wait_for_function(
            """([key, previous]) => {
            const saved = JSON.parse(localStorage.getItem(key));
            return saved.history[2].time === previous;
        }""",
            arg=[GALLERY, old["history"][0]["time"]],
            polling=100,  # The first tab is now in the background.
        )
        saved = first.evaluate("key => JSON.parse(localStorage.getItem(key))", GALLERY)
        assert saved["history"][2:] == old["history"][:28]
        assert len(saved["discovered"]) == 105
        opener.click()
        assert (
            gallery.locator("[data-history] button")
            .nth(2)
            .inner_text()
            .endswith(
                gallery.locator("[data-collection] button")
                .nth(old["history"][0]["theme"])
                .inner_text()
            )
        )
    finally:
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


def backup_state(question, note):
    return {
        "sel": {"id": "den", "sub": 0, "year": "2024", "q": 1},
        "records": {f"den|0|2024|{question}": {"note": note}},
        "prompts": {},
    }


def device_backup(key, state, **fields):
    return {
        "format": "study-portal-device-v1",
        "completeness": "complete",
        "reasons": [],
        "entries": [{"key": key, "raw": json.dumps(state)}],
        "legacyStillLocal": [],
        **fields,
    }


def saved_records(page, key=KEY):
    return page.evaluate(
        """key => {
        const saved = portalDB.read(key);
        return (saved?.state ?? saved)?.records;
    }""",
        key,
    )


def hold_restore(page, payload):
    page.evaluate(
        """o => {
        const archive = portalDB.archive;
        delete window.releaseRestoreArchive;
        portalDB.archive = (data) => new Promise((resolve) => {
            window.releaseRestoreArchive = () => {
                portalDB.archive = archive;
                resolve(archive(data));
            };
        });
        window.pendingRestoreTest = portalImport(o);
    }""",
        payload,
    )
    page.wait_for_function("typeof window.releaseRestoreArchive === 'function'")


def release_restore(page):
    page.evaluate("() => { window.releaseRestoreArchive(); return window.pendingRestoreTest; }")


def check_guest_restore(browser):
    context = browser.new_context(service_workers="block")
    page = context.new_page()
    dialogs = []

    def confirm(dialog):
        dialogs.append(dialog.message)
        dialog.accept()

    page.on("dialog", confirm)
    original = backup_state(1, "synthetic previous note")
    incoming = backup_state(2, "synthetic incoming note")
    page.add_init_script(
        f"localStorage.setItem({json.dumps(KEY)}, {json.dumps(json.dumps(original))})"
    )
    serve_portal(page)
    page.locator("#storageStartup").wait_for(state="hidden")
    page.locator(".sp41brand").evaluate("node => { for(let i=0; i<7; i++) node.click(); }")
    assert "ログインしてください" in page.locator("#toast").inner_text()
    assert not page.locator("#nx-origin").count()
    invalid = [
        {},
        {**incoming, "records": {}},
        {**incoming, "records": {"bad": 42}},
        {**incoming, "format": "unrecognized"},
        {**incoming, "historyEpoch": "invalid"},
        device_backup(KEY, incoming, completeness="partial"),
        device_backup(KEY, incoming, completeness=None),
        device_backup(KEY, incoming, reasons=["indexeddb-read-failed"]),
        device_backup(KEY, incoming, legacyAtExportStart=[]),
        device_backup(ACCOUNT, {"state": incoming}),
        device_backup(
            KEY, {**incoming, "v15": {"sp32": {"reviews": {"broken-attempt": {"correct": "true"}}}}}
        ),
        device_backup(KEY, incoming, legacyStillLocal=[{"key": KEY, "raw": json.dumps(original)}]),
    ]
    for sp32 in (
        {"cards": {}, "cardReviews": {}, "reviews": {}},
        {"cards": {"broken-card": {"q": "missing answer and problem key"}}},
        {"cardReviews": {"broken-review": {"correct": "true"}}},
    ):
        invalid.append(
            device_backup(
                KEY,
                {**incoming, "records": {}, "v15": {"sp32": sp32}},
            )
        )
    for payload in invalid:
        page.evaluate("o => portalImport(o)", payload)
        assert saved_records(page) == original["records"], payload
    assert not dialogs
    file_input = page.locator("#importFile")
    file_input.set_input_files(
        {"name": "broken.json", "mimeType": "application/json", "buffer": b"{"}
    )
    page.get_by_text("バックアップファイルを読み込めません", exact=True).wait_for()
    assert not dialogs
    file_input.set_input_files(
        {
            "name": "device.json",
            "mimeType": "application/json",
            "buffer": json.dumps(device_backup(KEY, incoming)).encode(),
        }
    )
    page.get_by_text("記録を統合しました", exact=True).wait_for()
    expected = {**original["records"], **incoming["records"]}
    assert saved_records(page) == expected and "ゲスト" in dialogs[-1]
    legacy = backup_state(4, "synthetic old-format note")
    page.evaluate("o => portalImport(o)", legacy)
    expected.update(legacy["records"])
    assert saved_records(page) == expected

    card_id = "synthetic-card"
    card = {
        "key": "den|理論|2024|1",
        "q": "Synthetic question",
        "a": "Synthetic answer",
        "created": "2026-12-07T03:00:00Z",
    }
    review = {
        "key": card_id,
        "correct": True,
        "date": "2026-12-07",
        "time": "2026-12-07T04:00:00Z",
    }
    study_packs = {
        "cards": {card_id: card},
        "cardReviews": {"synthetic-review": review},
        "reviews": {"synthetic-attempt": {**review, "key": card["key"], "correct": False}},
    }
    for field, entries in study_packs.items():
        study_state = {
            "sel": original["sel"],
            "records": {},
            "prompts": {},
            "v15": {"sp32": {field: entries}},
        }
        dialog_count = len(dialogs)
        page.evaluate("o => portalImport(o)", device_backup(KEY, study_state))
        assert len(dialogs) == dialog_count + 1, field
        assert (
            page.evaluate("field => portalDB.read('techStudyPortal.v1')?.v15?.sp32?.[field]", field)
            == entries
        )
        assert saved_records(page) == expected
    persisted_study = page.evaluate("() => portalDB.exportAll()")
    raw = next(entry["raw"] for entry in persisted_study["entries"] if entry["key"] == KEY)
    assert json.loads(raw)["v15"]["sp32"] == study_packs

    # Delay the safety archive to exercise a concurrent edit and a duplicate restore attempt.
    extra = backup_state(3, "synthetic must not be restored")
    hold_restore(page, extra)
    dialog_count = len(dialogs)
    page.evaluate("o => portalImport(o)", extra)
    assert len(dialogs) == dialog_count
    page.evaluate("""() => {
        state.records['den|0|2024|1'].note = 'synthetic concurrent local edit';
        portalStore(state);
    }""")
    release_restore(page)
    expected["den|0|2024|1"] = {"note": "synthetic concurrent local edit"}
    assert saved_records(page) == expected

    conflicted = backup_state(1, "synthetic chosen replacement")
    page.evaluate("o => portalImport(o)", conflicted)
    assert saved_records(page) == expected
    page.locator("#conflictList select").select_option("remote")
    page.evaluate("() => document.querySelector('#conflictApply').onclick()")
    expected.update(conflicted["records"])
    assert page.locator("#syncConflict").is_hidden() and saved_records(page) == expected

    # A declined archive and a real IndexedDB transaction abort cannot publish the new view.
    page.evaluate(
        """async o => {
        const archive = portalDB.archive;
        try {
            portalDB.archive = async () => false;
            await portalImport(o);
        } finally {
            portalDB.archive = archive;
        }
    }""",
        extra,
    )
    assert saved_records(page) == expected
    page.evaluate(
        """async o => {
        const put = IDBObjectStore.prototype.put;
        try {
            IDBObjectStore.prototype.put = function (value, key) {
                if (key === 'techStudyPortal.v1') return this.transaction.abort();
                return put.call(this, value, key);
            };
            await portalImport(o);
        } finally {
            IDBObjectStore.prototype.put = put;
        }
    }""",
        extra,
    )
    assert page.evaluate("Boolean(portalDB.fault)")
    assert page.evaluate("state.records") == expected
    assert saved_records(page) == expected
    persisted = page.evaluate("() => portalDB.exportAll()")
    raw = next(entry["raw"] for entry in persisted["entries"] if entry["key"] == KEY)
    assert json.loads(raw)["records"] == expected
    context.close()


def check_study_navigation_drafts(browser):
    draft_title = "Synthetic explanation title"
    draft_url = "https://chatgpt.com/c/synthetic-study-draft"
    for width in (320, 390):
        with browser.new_context(
            viewport={"width": width, "height": 844}, service_workers="block"
        ) as context:
            page = context.new_page()
            dialogs = []
            accept = False

            def confirm(dialog):
                dialogs.append(dialog.message)
                dialog.accept() if accept else dialog.dismiss()

            page.on("dialog", confirm)
            serve_portal(page)
            page.locator("#storageStartup").wait_for(state="hidden")
            assert page.locator("#modeHome").get_attribute("aria-pressed") == "true"
            page.locator("#modeQual").click()
            page.locator("#next").click()
            selection = page.evaluate("({...state.sel})")
            assert selection["q"] == 2 and not dialogs
            page.locator("#answerTitle").fill(draft_title)
            page.locator("#answerUrl").fill(draft_url)
            for selector in (
                "#prev",
                "#next",
                "#questions button:not(.current)",
                "#subject",
                "#year",
            ):
                control = page.locator(selector).first
                if selector in ("#subject", "#year"):
                    other = control.evaluate(
                        "select => [...select.options].find(o => o.value !== select.value).value"
                    )
                    control.focus()
                    control.select_option(other)
                    expected = selection["sub" if selector == "#subject" else "year"]
                    assert control.input_value() == str(expected)
                else:
                    control.click()
                assert page.evaluate("state.sel") == selection
                assert page.locator("#answerTitle").input_value() == draft_title
                assert page.locator("#answerUrl").input_value() == draft_url
            assert len(dialogs) == 5 and all("未保存の入力" in message for message in dialogs)
            page.locator("#questions button.current").click()
            assert len(dialogs) == 5
            accept = True
            page.locator("#next").click()
            assert len(dialogs) == 6
            assert page.evaluate("state.sel.q") == 3
            assert page.locator("#answerUrl").input_value() == ""
            subject = page.locator("#subject")
            subject.focus()
            subject.select_option("1")
            assert len(dialogs) == 6 and page.evaluate("state.sel.sub") == 1


def check_origin(page):
    brand = page.locator(".sp41brand")
    dialog = page.locator("#nx-origin")
    tap = "(node,n) => { for(let i=0; i<n; i++) node.click(); }"
    brand.evaluate(tap, 6)
    brand.press("Control+Enter")
    assert not dialog.count() and brand.get_attribute("aria-busy") is None
    with page.expect_response(lambda r: r.url.endswith("/functions/v1/nexus-origin")):
        brand.press("Enter")
    page.get_by_text("本人確認の応答を確認できませんでした。", exact=True).wait_for()
    assert not dialog.count()
    page.evaluate("""() => {
        const fetch = window.fetch;
        window.fetch = async (...args) => {
            const response = await fetch(...args);
            if (!response.url.endsWith('/functions/v1/nexus-origin')) return response;
            window.fetch = fetch;
            const data = await response.json();
            window.abandonedOriginSignal = args[1].signal;
            await new Promise(resolve => { window.releaseOrigin = resolve; });
            return { ok: response.ok, status: response.status, json: async () => data };
        };
    }""")
    brand.evaluate(tap, 7)
    page.wait_for_function("typeof window.releaseOrigin === 'function'")
    page.locator("#modeQual").click()
    page.locator("#homePane").wait_for(state="hidden")
    page.locator("#modeHome").click()
    page.locator("#homePane").wait_for(state="visible")
    assert page.evaluate("window.abandonedOriginSignal.aborted")
    assert brand.get_attribute("aria-busy") is None
    assert not dialog.count()
    for _ in range(7):
        brand.click()
    dialog.wait_for()
    # The abandoned response completes after the new dialog has opened.
    page.evaluate("""async () => {
        window.releaseOrigin();
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }""")
    assert dialog.count() == 1
    assert "1 問" in dialog.inner_text()
    assert dialog.locator(".origin-day").count() == 14
    for width in (390, 820, 1200):
        page.set_viewport_size({"width": width, "height": 844})
        assert dialog.evaluate("node => node.scrollWidth <= node.clientWidth")
    fields = dialog.locator('input[type="number"]')
    for amount in ("960万円", "2,304万円", "4,800万円"):
        assert dialog.get_by_text(amount, exact=True).is_visible()
    assert not fields.first.is_visible()
    dialog.get_by_text("標準の内訳と試算の根拠").click()
    assert "130人日" in dialog.inner_text()
    dialog.get_by_text("条件を変えて試算する（任意）").click()
    assert fields.first.input_value() == "2880" and fields.last.input_value() == "8000"
    fields.first.fill("0")
    assert "整数を入力" in dialog.inner_text()
    fields.first.fill("20")
    fields.last.fill("3000")
    assert "60,000" in dialog.inner_text()
    dialog.locator("textarea").fill("synthetic letter")
    dialog.locator('input[type="password"]').fill("synthetic phrase")
    dialog.get_by_text("暗号化して保存", exact=True).click()
    dialog.get_by_text("この端末に保存しました。").wait_for()
    assert "synthetic letter" not in json.dumps(page.evaluate("portalDB.exportAll()"))
    page.keyboard.press("Escape")
    dialog.wait_for(state="detached")
    brand.evaluate(tap, 7)
    dialog.locator('input[type="password"]').fill("synthetic phrase")
    dialog.get_by_text("手紙を開く", exact=True).click()
    dialog.locator("textarea").wait_for()
    assert dialog.locator("textarea").input_value() == "synthetic letter"
    dialog.get_by_text("閉じる", exact=True).click()
    dialog.wait_for(state="detached")


def sync_device(page):
    expect(page.locator("#syncNow")).to_be_enabled(timeout=30000)
    with page.expect_response(lambda r: "/rest/v1/study_portal_state?" in r.url):
        page.evaluate("document.querySelector('#syncNow').click()")
    expect(page.locator("#syncBadge")).to_have_text("同期済み", timeout=30000)


def add_milestone(page, title):
    page.evaluate("document.querySelector('#modeDiary').click()")
    panel = page.locator("#chronicleMilestones")
    panel.locator("summary").click()
    panel.get_by_label("出来事").fill(title)
    panel.get_by_role("button", name="重要な出来事を登録").click()


def check_diary_sync(desktop, phone, read_remote, *, account_key=None):
    choices = {"2025-02-01": "local"}
    if account_key:
        choices["2025-02-02"] = "remote"
    history = [{"summary": {"full": "earlier"}, "updated": "2025-02-01T09:00:00Z"}]
    row = {
        "summary": {"one": "fixture", "full": "fixture", "five": [], "ten": []},
        "self": {"mood": 0},
        "scores": {},
        "questions": [],
        "coverage": "",
        "good": [],
        "bad": [],
        "tomorrow": [],
        "revisions": history,
        "updated": "2025-02-01T10:00:00Z",
    }

    rows = {day: dict(row, date=day) for day in choices}
    desktop.evaluate("rows => {Object.assign(state.diaryStudy.items, rows); persist()}", rows)
    sync_device(desktop)
    sync_device(phone)
    assert phone.evaluate("state.diaryStudy.items") == rows
    before = read_remote()
    if account_key:
        phone.context.set_offline(True)

    add_milestone(desktop, "desktop")
    for day in choices:
        card = desktop.locator(f'#diary418List [data-date="{day}"]')
        card.get_by_text("日記を一覧から削除", exact=True).evaluate("b => b.click()")
    sync_device(desktop)
    during = read_remote()
    deleted = during["payload"]["diaryStudy"]["items"]
    for day in choices:
        assert deleted[day]["deleted"] and deleted[day]["revisions"] == history

    add_milestone(phone, "phone")
    phone.evaluate("""() => {
        for (const r of Object.values(state.diaryStudy.items)) {
            r.self.mood = 7;
            r.updated = r.date + 'T12:00:00Z';
        }
        persist();
    }""")
    edited = phone.evaluate("state.diaryStudy.items")
    if account_key:
        phone.evaluate("document.querySelector('#syncNow').click()")
        expect(phone.locator("#syncBadge")).to_contain_text("オフライン")
        phone.evaluate("portalDB.flush()")
        assert phone.evaluate("k => portalDB.read(k).state.diaryStudy.items", account_key) == edited
        assert read_remote() == during
        phone.context.set_offline(False)
    else:
        phone.evaluate("document.querySelector('#syncNow').click()")
    expect(phone.locator("#syncConflict")).to_be_visible(timeout=30000)
    assert read_remote() == during
    assert phone.locator("#conflictList select").count() == len(choices)
    selected = {}
    for day, choice in choices.items():
        phone.locator("#conflictList .conflict-row").filter(
            has=phone.locator("strong", has_text=day)
        ).locator("select").select_option(choice)
        selected[day] = edited[day] if choice == "local" else deleted[day]
    with phone.expect_response(lambda r: r.url.endswith("/rpc/study_portal_commit")):
        phone.evaluate("document.querySelector('#conflictApply').click()")
    expect(phone.locator("#syncConflict")).to_be_hidden()
    assert phone.evaluate("state.diaryStudy.items") == selected
    expect(phone.locator("#syncBadge")).to_have_text("同期済み", timeout=30000)
    sync_device(desktop)
    diary = read_remote()["payload"]["diaryStudy"]
    assert diary["items"] == selected
    assert sorted(m["title"] for m in diary["milestones"].values()) == ["desktop", "phone"]
    assert desktop.evaluate("state.diaryStudy") == diary
    phone.reload(wait_until="domcontentloaded")
    expect(phone.locator("#syncBadge")).to_have_text("同期済み", timeout=30000)
    assert phone.evaluate("state.diaryStudy") == diary
    backups = phone.evaluate("portalDB.recovery()")
    conflicts = [entry["data"]["conflict"] for entry in backups if "conflict" in entry["data"]]
    assert any(
        c["remote"]["diaryStudy"]["items"] == deleted
        and c["local"]["diaryStudy"]["items"] == edited
        for c in conflicts
        if c.get("kind") == "sync"
    )
    return before, during


def check_concurrent_filter_sync(desktop, phone, read_remote):
    for page in (desktop, phone):
        page.context.set_offline(True)
    for page, level, key in (
        (desktop, "難問", "den|理論|2024|3"),
        (phone, "基礎", "den|理論|2024|4"),
    ):
        box = page.get_by_role("checkbox", name=level, exact=True)
        box.set_checked(level == "基礎")
        page.evaluate("key => { state.records[key] = {status: 'done'}; persist(); }", key)
    for page in (desktop, phone):
        page.context.set_offline(False)
        sync_device(page)
    sync_device(desktop)
    for page in (desktop, phone):
        expect(page.locator("#syncConflict")).to_be_hidden()
        assert page.evaluate("state.homeReviewFilters.levels") == ["基礎"]
    payload = read_remote()["payload"]
    assert payload["homeReviewFilters"]["levels"] == ["基礎"]
    for key in ("den|理論|2024|3", "den|理論|2024|4"):
        assert payload["records"][key]["status"] == "done"


def check_filter_sync(desktop, phone):
    key = "techStudyPortal.homeReviewFilters.v1"
    for page, levels in [(desktop, ["難問"]), (phone, ["基礎"])]:
        page.evaluate(
            "([key, levels]) => localStorage.setItem(key, JSON.stringify({levels, excluded: []}))",
            [key, levels],
        )
        sync_device(page)
        assert page.evaluate("state.homeReviewFilters.levels") == ["難問"]
        assert page.evaluate("key => localStorage.getItem(key)", key) is None

    desktop.evaluate("""() => {
        sp32Write('cards', 'sample', {key:'den|理論|2024|1', difficulty:'難問', q:'Question', a:'Answer'});
        sp32RenderCards();
    }""")
    selector = '#homeReview > .reviewMenus button[value="den"]'
    for label in ("資格", "難易度"):
        desktop.locator("#homeReview > .reviewMenus summary").filter(has_text=label).click()
    desktop.locator(selector).click()
    with desktop.expect_response(lambda r: r.url.endswith("/rpc/study_portal_commit")):
        desktop.get_by_role("checkbox", name="難問", exact=True).uncheck()
    expect(desktop.locator("#syncBadge")).to_have_text("同期済み")
    sync_device(phone)
    for label in ("資格", "難易度"):
        phone.locator("#homeReview > .reviewMenus summary").filter(has_text=label).click()
    qualification = phone.locator(selector)
    hard = phone.get_by_role("checkbox", name="難問", exact=True)
    expect(qualification).to_have_attribute("aria-pressed", "false")
    expect(hard).not_to_be_checked()
    expect(phone.locator("#homeReview")).to_contain_text("難易度を選んでください")
    qualification.click()
    hard.check()
    sync_device(phone)
    sync_device(desktop)
    expect(desktop.locator(selector)).to_have_attribute("aria-pressed", "true")
    expect(desktop.get_by_role("checkbox", name="難問", exact=True)).to_be_checked()
    expect(desktop.locator("#homeReview")).to_contain_text("Question")


def check_card_view_sync(desktop, phone, read_remote):
    for page, device, count in [(desktop, "pc", 1), (phone, "phone", 4)]:
        page.context.set_offline(True)
        page.evaluate(
            """([device, count]) => {
              sp32Write('cards', 'counter', {
                key: 'den|理論|2024|1', q: 'Synthetic', a: 'Answer', retired: true,
                viewCounts: {shared: count, [device]: 2}
              });
              sp32Write('cardReviews', device, {
                key: 'counter', correct: device === 'pc', date: '2026-12-29', time: '12:00'
              });
              persist();
            }""",
            [device, count],
        )
    for page in (desktop, phone):
        page.context.set_offline(False)
        sync_device(page)
    sync_device(desktop)
    for page in (desktop, phone):
        expect(page.locator("#syncConflict")).to_be_hidden()
        assert page.evaluate("sp32Read('cards').counter.viewCounts") == {
            "shared": 4,
            "pc": 2,
            "phone": 2,
        }
    history = read_remote()["payload"]["v15"]["sp32"]["cardReviews"]
    assert history["pc"]["correct"] is True and history["phone"]["correct"] is False


def check_concurrent_review_modes(desktop, phone, read_remote):
    for page in (desktop, phone):
        page.context.set_offline(True)
    for page, label, key, updated in (
        (desktop, "期限到来", "den|理論|2024|8", 1001),
        (phone, "今日の再挑戦", "den|理論|2024|9", 1002),
    ):
        page.locator("#homeReview > .row, #homeReview > .sp32Face").get_by_role(
            "button", name=label
        ).click()
        page.evaluate(
            "([key, updated]) => { state.homeReviewProgress.updated = updated; "
            "state.records[key] = {status: 'done'}; persist(); }",
            [key, updated],
        )
    expected = phone.evaluate("state.homeReviewProgress")
    for page in (desktop, phone):
        page.context.set_offline(False)
        sync_device(page)
    sync_device(desktop)
    for page in (desktop, phone):
        expect(page.locator("#syncConflict")).to_be_hidden()
        assert page.evaluate("state.homeReviewMode") == "retry"
        assert page.evaluate("state.homeReviewProgress") == expected
    payload = read_remote()["payload"]
    assert payload["homeReviewMode"] == "retry"
    assert payload["homeReviewProgress"] == expected
    for key in ("den|理論|2024|8", "den|理論|2024|9"):
        assert payload["records"][key]["status"] == "done"


def check_concurrent_review_filters(desktop, phone, read_remote):
    desktop.evaluate("""() => {
        state.homeReviewFilters = {levels: ['難問'], excluded: []};
        state.homeReviewProgress = {seed: 5, position: 1, revealed: null, updated: 3000};
        persist();
    }""")
    sync_device(desktop)
    sync_device(phone)
    for page in (desktop, phone):
        page.context.set_offline(True)
    desktop.evaluate("""() => {
        state.homeReviewFilters.levels = ['基礎', '難問'];
        state.homeReviewProgress = {seed: 6, position: 0, revealed: null, updated: 3001};
        state.records['den|理論|2024|10'] = {status: 'done'};
        persist();
    }""")
    phone.evaluate("""() => {
        state.homeReviewProgress = {seed: 5, position: 54321, revealed: null, updated: 3002};
        state.records['den|理論|2024|11'] = {status: 'done'};
        persist();
    }""")
    for page in (desktop, phone):
        page.context.set_offline(False)
        sync_device(page)
    sync_device(desktop)
    payload = read_remote()["payload"]
    assert payload["homeReviewFilters"]["levels"] == ["基礎", "難問"]
    assert payload["homeReviewProgress"] == {
        "seed": 6,
        "position": 0,
        "revealed": None,
        "updated": 3001,
    }
    for page in (desktop, phone):
        expect(page.locator("#syncConflict")).to_be_hidden()
        assert page.evaluate("state.homeReviewProgress") == payload["homeReviewProgress"]
    for key in ("den|理論|2024|10", "den|理論|2024|11"):
        assert payload["records"][key]["status"] == "done"


def check_review_navigation(desktop, phone):
    def button(page, name):
        return page.locator("#homeReview > .row, #homeReview > .sp32Face").get_by_role(
            "button", name=name, exact=True
        )

    desktop.evaluate("""() => {
        sp32Write('cards', 'other', {key:'den|理論|2024|7', difficulty:'難問', q:'Other', a:'Second'});
        sp32RenderCards();
    }""")
    for source, destination, label in (
        (desktop, phone, "全カード"),
        (phone, desktop, "今日の再挑戦 0"),
        (desktop, phone, "期限到来 2"),
        (phone, desktop, "全カード"),
    ):
        button(source, label).click()
        sync_device(source)
        sync_device(destination)
        expect(button(destination, label)).to_have_attribute("aria-pressed", "true")

    for page in (phone, desktop):
        home = page.locator("#homeReview")
        if home.locator("h3").last.inner_text() != "Other":
            button(page, "次へ").click()
        expect(home.get_by_text("Other", exact=True)).to_be_visible()
        button(page, "答えを表示").click()
        button(page, "元の問題へ").click()
        expect(page.locator("#questions .current")).to_have_attribute("aria-current", "true")
        expect(page.locator("#questions .current")).to_be_in_viewport()
        assert page.evaluate("recordKey()") == "den|理論|2024|7"
        page.locator("#modeHome").click()
        expect(button(page, "全カード")).to_have_attribute("aria-pressed", "true")
        expect(home.get_by_text("Other", exact=True)).to_be_visible()
        expect(home.get_by_text("Second", exact=True)).to_be_visible()


def check_review_resume(desktop, phone):
    def click(page, label):
        page.locator("#homeReview > .row, #homeReview > .sp32Face").get_by_role(
            "button", name=label, exact=True
        ).click()

    def current(page):
        return page.locator("#homeReview .sp32Face h3").inner_text()

    desktop.evaluate("""() => {
        for (let i = 0; i < 5; i++) {
            sp32Write('cards', 'resume' + i, {
                key:'den|理論|2024|1', difficulty:'基礎', q:'Resume ' + i, a:'Answer'
            });
        }
        persist();
        sp32RenderCards();
    }""")
    order = []
    for _ in range(5):
        order.append(current(desktop))
        click(desktop, "次へ")
    assert len(set(order)) == 5 and current(desktop) == order[0]
    click(desktop, "次へ")
    sync_device(desktop)
    sync_device(phone)
    assert current(phone) == order[1]
    for expected in order[2:]:
        click(phone, "次へ")
        assert current(phone) == expected
    click(phone, "前へ")
    sync_device(phone)
    sync_device(desktop)
    assert current(desktop) == order[3]
    click(desktop, "答えを表示")
    sync_device(desktop)
    sync_device(phone)
    expect(phone.locator("#homeReview .sp32Face strong")).to_have_text("Answer")
    click(phone, "答えを隠す")
    sync_device(phone)
    sync_device(desktop)
    expect(desktop.locator("#homeReview .sp32Face strong")).to_have_count(0)
    click(phone, "答えを表示")
    sync_device(phone)
    sync_device(desktop)
    expect(desktop.locator("#homeReview .sp32Face strong")).to_have_text("Answer")
    click(desktop, "理解してる")
    assert current(desktop) == order[4]
    sync_device(desktop)
    sync_device(phone)
    assert current(phone) == order[4]
    expect(phone.locator("#homeReview .sp32Face strong")).to_have_count(0)
    click(phone, "非表示にする")
    sync_device(phone)
    sync_device(desktop)
    assert current(phone) == current(desktop) == order[0]


def check_exam_sync(desktop, phone, read_remote):
    # Old device ledgers remain separate. Only the signed-in owner's results migrate.
    desktop.evaluate(
        """async account => {
          const {createLedgerRepository} = await import('./frontend/study/roadmap-core.mjs');
          const db = createLedgerRepository(indexedDB);
          for (const scope of [account,'guest']) await db.update(scope, saved => {
            saved.sessions = [{id:scope==='guest'?'private':'legacy',qualification:'met',
              start:Date.parse('2024-02-01T10:00:00+09:00'),end:Date.parse('2024-02-01T11:00:00+09:00'),
              subject:'旧端末の学習',mode:'external',review:false}];
            saved.examResults = [{id:scope==='guest'?'private':'legacy',qualification:'met',
              year:2023,passed:false}];
          });
        }""",
        ACCOUNT,
    )
    desktop.reload(wait_until="domcontentloaded")
    desktop.wait_for_function("state.examHistory?.['exam:legacy']?.year === 2023")
    sync_device(desktop)
    sync_device(phone)

    def open_results(page):
        page.locator("#nx-roadmap-launch").click(timeout=10000)
        dialog = page.locator("#nx-roadmap-dialog")
        dialog.get_by_text("気象士", exact=True).click()
        results = dialog.locator("details").filter(has_text="受験履歴・登録")
        results.locator("summary").click()
        return results

    def record(page, outcome):
        results = open_results(page)
        results.get_by_label("受験年（西暦）").fill("2024")
        results.get_by_text(outcome, exact=True).click()
        expect(results.get_by_text("2024年 " + outcome, exact=True)).to_be_visible()
        page.locator("#nx-roadmap-dialog").get_by_text("閉じる", exact=True).click()

    record(desktop, "❌ 不合格")
    record(phone, "⭕ 合格")
    sync_device(desktop)
    sync_device(phone)
    sync_device(desktop)
    rows = read_remote()["payload"]["examHistory"]
    assert len(rows) == 3 and "exam:private" not in rows
    assert all(set(row) == {"id", "qualification", "year", "passed"} for row in rows.values())
    results = open_results(phone)
    expect(results.get_by_text("削除")).to_have_count(3)
    results.get_by_text("2023年 ❌ 不合格", exact=True).locator("..").get_by_text("削除").click()
    expect(results.get_by_text("削除")).to_have_count(2)
    phone.locator("#nx-roadmap-dialog").get_by_text("閉じる", exact=True).click()
    sync_device(phone)
    sync_device(desktop)
    desktop.reload(wait_until="domcontentloaded")
    sync_device(desktop)
    results = open_results(desktop)
    expect(results.get_by_text("削除")).to_have_count(2)
    assert read_remote()["payload"]["examHistory"]["exam:legacy"] is None
    desktop.locator("#nx-roadmap-dialog").get_by_text("閉じる", exact=True).click()


def check_timer_sync(desktop, phone, read_remote):
    def history(page):
        page.locator("#nx-roadmap-launch").click(timeout=10000)
        dialog = page.locator("#nx-roadmap-dialog")
        dialog.get_by_role("button", name="学習履歴", exact=True).click()
        return dialog

    def close(dialog):
        dialog.get_by_text("閉じる", exact=True).click()

    dialog = history(phone)
    expect(dialog.get_by_text("旧端末の学習", exact=False)).to_have_count(1)
    expect(dialog.get_by_text("修正", exact=True)).to_have_count(1)
    dialog.get_by_text("修正", exact=True).click()
    dialog.get_by_label("科目・内容").fill("スマホで修正")
    dialog.get_by_label("終了（JST）").fill("2024-02-01T11:30")
    dialog.get_by_text("修正を保存", exact=True).click()
    expect(dialog.get_by_text("スマホで修正", exact=False)).to_have_count(1)
    close(dialog)
    sync_device(phone)
    sync_device(desktop)
    dialog = history(desktop)
    expect(dialog).to_contain_text("累計 1.5時間")
    expect(dialog).to_contain_text("スマホで修正")
    dialog.get_by_label("開始（JST）").fill("2024-02-02T10:00")
    dialog.get_by_label("終了（JST）").fill("2024-02-02T11:00")
    dialog.get_by_label("科目・内容").fill("PCの手入力")
    dialog.get_by_text("学習時間を追加", exact=True).click()
    expect(dialog).to_contain_text("累計 2.5時間")
    close(dialog)
    sync_device(desktop)
    sync_device(phone)
    dialog = history(phone)
    expect(dialog).to_contain_text("累計 2.5時間")
    expect(dialog).to_contain_text("PCの手入力")
    dialog.get_by_role("button", name="タイマー", exact=True).click()
    dialog.get_by_text("NEXUS内だけで計測（画面を離れると停止）", exact=True).click()
    dialog.get_by_text("停止・登録", exact=True).click()
    expect(dialog).to_contain_text("学習時間を保存しました")
    close(dialog)
    sync_device(phone)
    sync_device(desktop)
    desktop.reload(wait_until="domcontentloaded")
    sync_device(desktop)
    dialog = history(desktop)
    expect(dialog.get_by_text("修正", exact=True)).to_have_count(3)
    expect(dialog).to_contain_text("スマホで修正")
    close(dialog)
    records = read_remote()["payload"]["timerHistory"]
    assert len(records) == 3 and "session:private" not in records
    assert len(records["session:legacy"]["revisions"]) == 1
    assert any(row["mode"] == "nexus" for row in records.values())
    assert all("owner" not in row and "active" not in row for row in records.values())

    # A second device has an overlapping, previously offline timer.
    phone.evaluate(
        """async account => {
          const {createLedgerRepository} = await import('./frontend/study/roadmap-core.mjs');
          await createLedgerRepository(indexedDB).update(account, saved => {
            saved.sessions.push({id:'parallel',qualification:'met',subject:'同期前の学習',
              start:Date.parse('2024-02-01T11:00:00+09:00'),end:Date.parse('2024-02-01T12:00:00+09:00'),
              mode:'external',review:false});
          });
        }""",
        ACCOUNT,
    )
    phone.reload(wait_until="domcontentloaded")
    phone.wait_for_function("state.timerHistory?.['session:parallel']")
    sync_device(phone)
    sync_device(desktop)
    dialog = history(desktop)
    expect(dialog).to_contain_text("累計 3.0時間")
    with desktop.expect_download() as event:
        dialog.get_by_text("端末学習記録をJSONで書き出す", exact=True).click()
    exported = event.value.path().read_bytes()
    close(dialog)
    fresh = desktop.context.browser.new_context(service_workers="block")
    try:
        page = fresh.new_page()
        serve_portal(page)
        page.locator("#storageStartup").wait_for(state="hidden")
        for _ in range(2):
            dialog = history(page)
            dialog.get_by_label("バックアップを追加復元").set_input_files(
                {"name": "sync.json", "mimeType": "application/json", "buffer": exported}
            )
            page.once("dialog", lambda prompt: prompt.accept())
            dialog.get_by_text("選択したJSONを追加（既存データ保持）", exact=True).click()
            expect(dialog).to_contain_text("追加復元しました")
            expect(dialog).to_contain_text("累計 3.0時間")
            expect(dialog.get_by_text("修正", exact=True)).to_have_count(4)
            with page.expect_download() as again:
                dialog.get_by_text("端末学習記録をJSONで書き出す", exact=True).click()
            assert (
                json.loads(again.value.path().read_bytes())["sessions"]
                == json.loads(exported)["sessions"]
            )
            close(dialog)
            page.reload(wait_until="domcontentloaded")
    finally:
        fresh.close()

    # Reconnect a device with its own correction of the same original record.
    desktop.evaluate(
        """async account => {
          const {createLedgerRepository,saveManualSession} = await import('./frontend/study/roadmap-core.mjs');
          await createLedgerRepository(indexedDB).update(account, saved => {
            const original = saved.sessions.find(row => row.id === 'legacy');
            saveManualSession(saved, {...original, subject:'PCのオフライン修正', edit:true, now:Date.now()});
          });
        }""",
        ACCOUNT,
    )
    desktop.reload(wait_until="domcontentloaded")
    sync_device(desktop)
    dialog = history(desktop)
    expect(dialog).to_contain_text("学習履歴の競合")
    expect(dialog).to_contain_text("PCのオフライン修正")
    expect(dialog).to_contain_text("スマホで修正")
    with desktop.expect_download() as event:
        dialog.get_by_text("端末学習記録をJSONで書き出す", exact=True).click()
    fork = json.loads(event.value.path().read_bytes())
    assert len(fork["sessions"]) == 4
    pair = fork["timerConflicts"][0]
    assert pair["local"]["subject"] == "PCのオフライン修正"
    assert pair["shared"]["subject"] == "スマホで修正"
    for choice, key in [("1", "local"), ("2", "shared")]:
        fresh = desktop.context.browser.new_context(service_workers="block")
        try:
            page = fresh.new_page()
            page.on(
                "dialog",
                lambda prompt: prompt.accept(choice)
                if prompt.type == "prompt"
                else prompt.accept(),
            )
            serve_portal(page)
            previous = None
            for _ in range(2):
                page.locator("#storageStartup").wait_for(state="hidden")
                restored = history(page)
                restored.get_by_label("バックアップを追加復元").set_input_files(
                    {
                        "name": "fork.json",
                        "mimeType": "application/json",
                        "buffer": json.dumps(fork).encode(),
                    }
                )
                restored.get_by_text("選択したJSONを追加（既存データ保持）", exact=True).click()
                expect(restored).to_contain_text("追加復元しました")
                with page.expect_download() as repeat:
                    restored.get_by_text("端末学習記録をJSONで書き出す", exact=True).click()
                sessions = json.loads(repeat.value.path().read_bytes())["sessions"]
                assert len(sessions) == 4
                chosen = next(row for row in sessions if row["id"] == "legacy")
                assert chosen["subject"] == pair[key]["subject"]
                assert {rev["subject"] for rev in chosen["revisions"]} >= {
                    "旧端末の学習",
                    "PCのオフライン修正",
                    "スマホで修正",
                }
                assert previous is None or previous == sessions
                previous = sessions
                page.reload(wait_until="domcontentloaded")
        finally:
            fresh.close()
    dialog.get_by_text("この端末を採用", exact=True).click()
    expect(dialog.get_by_text("この端末を採用", exact=True)).to_have_count(0)
    close(dialog)
    sync_device(desktop)
    sync_device(phone)
    dialog = history(phone)
    expect(dialog).to_contain_text("PCのオフライン修正")
    expect(dialog.get_by_text("この端末を採用", exact=True)).to_have_count(0)
    close(dialog)
    resolved = read_remote()["payload"]["timerHistory"]["session:legacy"]
    assert any(rev["subject"] == "スマホで修正" for rev in resolved["revisions"])


def check_cloud_restore(browser):
    checks = []
    remote = {
        "revision": 7,
        "updated_at": "2026-12-11T00:00:00Z",
        "payload": backup_state(1, "synthetic cloud history"),
    }
    remote["payload"].pop("sel")
    remote["payload"]["v15"] = {
        "learning": {"den|理論|2024|1": {"completed": True, "completedDate": "2026-12-11"}}
    }
    commits = []
    reads = []
    response_sizes = {}
    unavailable = True

    def cloud(route):
        path = urlsplit(route.request.url).path
        headers = {
            "Access-Control-Allow-Origin": f"https://{APP_HOST}",
            "Access-Control-Allow-Headers": "authorization, apikey, content-type",
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        }
        if route.request.method == "OPTIONS":
            route.fulfill(status=204, headers=headers)
        elif path == "/functions/v1/nexus-origin":
            checks.append(True)
            route.fulfill(
                headers=headers,
                json={
                    "owner": "synthetic" if len(checks) > 1 else "another",
                    "days": [[16, "synthetic", "fixture"]],
                },
            )
        elif path == "/rest/v1/study_portal_state":
            columns = parse_qs(urlsplit(route.request.url).query)["select"][0].split(",")
            reads.append(columns)
            if unavailable:
                route.fulfill(status=503, json={"message": "synthetic outage"}, headers=headers)
            else:
                body = json.dumps([{column: remote[column] for column in columns}]).encode()
                response_sizes[tuple(columns)] = len(body)
                route.fulfill(body=body, content_type="application/json", headers=headers)
        elif path == "/rest/v1/rpc/study_portal_commit":
            body = route.request.post_data_json
            commits.append(body["p_expected"])
            if body["p_expected"] != remote["revision"]:
                route.fulfill(json={"conflict": True}, headers=headers)
            else:
                remote.update(revision=remote["revision"] + 1, payload=body["p_payload"])
                route.fulfill(json={"ok": True, "revision": remote["revision"]}, headers=headers)
        else:
            route.abort()

    def open_device(width):
        context = browser.new_context(
            viewport={"width": width, "height": 844},
            has_touch=width < 600,
            service_workers="block",
        )
        page = context.new_page()
        page.on("dialog", lambda dialog: dialog.accept())
        config = {"url": PROJECT, "key": "sb_publishable_synthetic"}
        auth = {
            "project": PROJECT,
            "user": {"id": "synthetic", "email": "example@fixture.test"},
            "access": "synthetic",
        }
        page.add_init_script(f"""
            const setInterval = window.setInterval;
            window.setInterval = (callback, delay, ...args) => {{
                if (delay === 20000) {{
                    window.runSyncPoll = callback;
                    return 0;
                }}
                return setInterval(callback, delay, ...args);
            }};
            localStorage.setItem({json.dumps(CFG)}, {json.dumps(json.dumps(config))});
            localStorage.setItem({json.dumps(AUTH)}, JSON.stringify({{
                ...{json.dumps(auth)}, expires: Date.now() + 3_600_000
            }}));
        """)
        serve_portal(page, cloud=cloud)
        page.locator("#storageStartup").wait_for(state="hidden")
        return context, page

    desktop_context, desktop = open_device(1200)
    try:
        desktop.wait_for_function(
            "document.querySelector('#syncBadge').textContent.includes('同期エラー')"
        )
        assert "履歴未復元" in desktop.locator("#syncBadge").inner_text()
        assert desktop.evaluate("portalDiscoveryContext()") == {"scope": ACCOUNT, "completed": None}
        assert (
            desktop.locator("#guestImport").is_disabled()
            and desktop.locator("#resetStudy").is_disabled()
        )
        extra = backup_state(2, "synthetic restored from device")
        desktop.evaluate("o => portalImport(o)", extra)
        assert not saved_records(desktop, ACCOUNT) and not commits

        unavailable = False
        desktop.evaluate("() => document.querySelector('#syncNow').click()")
        desktop.wait_for_function("document.querySelector('#syncBadge').textContent === '同期済み'")
        assert saved_records(desktop, ACCOUNT) == remote["payload"]["records"]
        desktop.wait_for_function("portalDiscoveryContext()?.completed === 1")
        sync_time = desktop.locator("#syncTime")
        expect(sync_time).to_be_hidden()
        summary = desktop.locator("#cloudPanel summary", has_text="最終同期")
        summary.click()
        expect(sync_time).to_be_visible()
        expect(sync_time).to_contain_text("最終同期：")
        summary.click()
        expect(sync_time).to_be_hidden()
        check_origin(desktop)
        assert len(checks) == 4
        # Background polls may have completed during check_origin.
        full_body = response_sizes["revision", "payload", "updated_at"]

        def poll():
            start = len(reads)
            with desktop.expect_response(
                lambda response: "/rest/v1/study_portal_state?" in response.url
            ):
                desktop.evaluate("window.runSyncPoll()")
            desktop.wait_for_function(
                "document.querySelector('#syncBadge').textContent === '同期済み'"
            )
            return reads[start:]

        assert poll() == [["revision", "updated_at"]]
        unchanged = response_sizes["revision", "updated_at"]
        assert unchanged < full_body
        print(f"SYNC_POLL_BODY_BYTES full={full_body} unchanged={unchanged}")
        assert saved_records(desktop, ACCOUNT) == remote["payload"]["records"]
        # A replaced or restored row can have the same revision and a different timestamp.
        remote["updated_at"] = "2026-12-11T01:00:00Z"
        remote["payload"]["records"] = backup_state(1, "synthetic remote revision reuse")["records"]
        assert poll() == [["revision", "updated_at"], ["revision", "payload", "updated_at"]]
        assert saved_records(desktop, ACCOUNT) == remote["payload"]["records"]
        with desktop.expect_response(
            lambda response: "/rest/v1/study_portal_state?" in response.url
        ):
            desktop.evaluate("() => document.querySelector('#syncNow').click()")
        desktop.wait_for_function("document.querySelector('#syncBadge').textContent === '同期済み'")
        assert reads[-1] == ["revision", "payload", "updated_at"]
        assert not commits
        desktop.evaluate(
            "o => portalImport(o)", device_backup(ACCOUNT + "-another", {"state": extra})
        )
        assert saved_records(desktop, ACCOUNT) == remote["payload"]["records"]
        scoped = device_backup(ACCOUNT, {"state": extra})
        hold_restore(desktop, scoped)
        original_auth = desktop.evaluate("key => localStorage.getItem(key)", AUTH)
        desktop.evaluate(
            "key => { const auth = JSON.parse(localStorage.getItem(key)); auth.user.id = 'another'; localStorage.setItem(key, JSON.stringify(auth)); }",
            AUTH,
        )
        release_restore(desktop)
        desktop.evaluate("([key, raw]) => localStorage.setItem(key, raw)", [AUTH, original_auth])
        assert saved_records(desktop, ACCOUNT) == remote["payload"]["records"] and not commits
        hold_restore(desktop, scoped)
        read_count = len(reads)
        desktop.evaluate("() => document.querySelector('#syncNow').click()")
        assert len(reads) == read_count and not commits
        with desktop.expect_response(
            lambda response: response.url.endswith("/rpc/study_portal_commit")
        ):
            release_restore(desktop)
        desktop.wait_for_function("document.querySelector('#syncBadge').textContent === '同期済み'")
        assert commits == [7] and remote["revision"] == 8
        assert saved_records(desktop, ACCOUNT) == remote["payload"]["records"]

        phone_context, phone = open_device(390)
        try:
            phone.wait_for_function(
                "document.querySelector('#syncBadge').textContent === '同期済み'"
            )
            assert saved_records(phone, ACCOUNT) == saved_records(desktop, ACCOUNT)
            assert len(saved_records(phone, ACCOUNT)) == 2 and commits == [7]
            for _ in range(7):
                phone.locator(".sp41brand").tap()
            archive = phone.locator("#nx-origin")
            archive.wait_for()
            assert archive.evaluate("node => node.scrollWidth <= node.clientWidth")
            archive.get_by_text("閉じる", exact=True).tap()
            archive.wait_for(state="detached")
            check_exam_sync(desktop, phone, lambda: deepcopy(remote))
            check_timer_sync(desktop, phone, lambda: deepcopy(remote))
            check_filter_sync(desktop, phone)
            check_review_navigation(desktop, phone)
            check_concurrent_filter_sync(desktop, phone, lambda: deepcopy(remote))
            check_review_resume(desktop, phone)
            check_concurrent_review_modes(desktop, phone, lambda: deepcopy(remote))
            check_concurrent_review_filters(desktop, phone, lambda: deepcopy(remote))
            check_card_view_sync(desktop, phone, lambda: deepcopy(remote))
            check_diary_sync(desktop, phone, lambda: deepcopy(remote))
        finally:
            phone_context.close()
    finally:
        desktop_context.close()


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
        check_home_touch(browser)
        check_home_diary_todo(browser)
        check_startup_screen(browser)
        check_startup_gallery(browser)
        check_guest_restore(browser)
        check_study_navigation_drafts(browser)
        check_cloud_restore(browser)
        browser.close()
        for engine in (p.chromium, p.webkit):
            check_workspace(engine, serve_portal)
    print("PASS: real IndexedDB migration, single initialization, queue, conflict, backup, reload")


if __name__ == "__main__":
    main()
