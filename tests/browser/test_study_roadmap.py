"""Real Study Portal roadmap and timer, with network blocked and synthetic time only."""

from pathlib import Path
from urllib.parse import unquote, urlsplit
import argparse
import json

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PORTAL = ROOT / "技術資格 Study Portal Ver.2.6.html"
ORIGIN = "https://study-roadmap.test"


def serve_local(route):
    url = urlsplit(route.request.url)
    path = (ROOT / unquote(url.path).lstrip("/")).resolve()
    if url.netloc != "study-roadmap.test" or not path.is_relative_to(ROOT):
        route.abort()
    elif url.path == "/":
        route.fulfill(path=PORTAL, content_type="text/html; charset=utf-8")
    elif path.is_file():
        route.fulfill(path=path)
    else:
        route.abort()


def run_exam_countdown(browser, width):
    context = browser.new_context(viewport={"width": width, "height": 850}, service_workers="block")
    context.route("**/*", serve_local)
    page = context.new_page()
    page.goto(ORIGIN, wait_until="domcontentloaded")
    page.locator("#nx-roadmap-launch").wait_for(timeout=30000)
    page.evaluate("""() => {
      window.portalDiscoveryContext = () => ({scope: 'exam-countdown-fixture'});
      window.testClock = Date.parse('2027-01-02T08:00:00+09:00');
      Date.now = () => window.testClock;
      window.dispatchEvent(new Event('nexus-discovery-context'));
    }""")
    card = page.locator("#homeExamCountdown")
    radio = card.locator('[data-qualification="radio"]')
    radio.wait_for(state="attached")
    assert card.locator(".nx-exam-count").inner_text() == "30日以内 3件"
    assert card.locator(":scope > .nx-exam-grid > article").evaluate_all(
        "items => items.map(item => item.dataset.qualification)"
    ) == ["radio", "met", "telechief"]
    assert radio.locator("time").inner_text() == "2027/01/19（火）"
    assert radio.locator(".nx-exam-remaining strong").inner_text() == "17"
    art = radio.locator(".nx-exam-art")
    art.scroll_into_view_if_needed()
    assert art.get_attribute("src").endswith("/exam-icons/radio.webp")
    assert art.get_attribute("alt") == ""
    art.evaluate("image => image.decode()")
    assert art.evaluate("image => image.naturalWidth") == 196
    assert (
        card.locator('[data-qualification="met"] img')
        .get_attribute("src")
        .endswith("/exam-icons/met.webp")
    )
    more = card.locator("details")
    assert more.get_attribute("open") is None
    more.locator("summary").evaluate("summary => summary.click()")
    saturday = card.locator('[data-qualification="den"] [data-weekday="6"]')
    sunday = card.locator('[data-qualification="met"] [data-weekday="0"]')
    assert saturday.inner_text() == "（土）"
    assert sunday.inner_text() == "（日）"
    assert saturday.evaluate("el => getComputedStyle(el).color") != sunday.evaluate(
        "el => getComputedStyle(el).color"
    )
    assert card.evaluate("el => el.scrollWidth <= el.clientWidth + 1")
    for date, phase, remaining in (
        ("2027-01-05", "soon", "14"),
        ("2027-01-12", "final", "7"),
        ("2027-01-18", "tomorrow", "1"),
        ("2027-01-19", "today", "本日"),
    ):
        page.evaluate("date => { window.testClock = Date.parse(date + 'T08:00:00+09:00'); }", date)
        card.locator(f'[data-qualification="radio"][data-phase="{phase}"]').wait_for(
            state="attached"
        )
        assert radio.locator(".nx-exam-remaining strong").inner_text() == remaining
        assert more.get_attribute("open") is not None
    page.evaluate("window.testClock = Date.parse('2027-01-19T17:59:59+09:00')")
    assert radio.get_attribute("data-phase") == "today"
    page.evaluate("window.testClock += 1000")
    card.locator('[data-qualification="radio"][data-phase="celebration"]').wait_for(
        state="attached"
    )
    assert radio.get_by_text("試験お疲れ様でした！", exact=True).is_visible()
    assert radio.locator(".nx-exam-art").get_attribute("src").endswith("/exam-icons/radio.webp")
    assert more.get_attribute("open") is not None
    page.evaluate("window.testClock = Date.parse('2027-01-20T08:00:00+09:00')")
    card.locator('details [data-qualification="radio"][data-phase="planned"]').wait_for(
        state="attached"
    )
    assert radio.locator("time").inner_text() == "2027/07/06（火）"
    assert card.locator(".nx-exam-count").inner_text() == "30日以内 2件"
    context.close()


def run_browser(browser, width):
    context = browser.new_context(viewport={"width": width, "height": 850}, service_workers="block")
    context.route("**/*", serve_local)
    page = context.new_page()
    page.goto(ORIGIN, wait_until="domcontentloaded")
    launch = page.locator("#nx-roadmap-launch")
    launch.wait_for(timeout=30000)
    launch.click()
    dialog = page.locator("#nx-roadmap-dialog")
    dialog.get_by_role("button", name="MEMO", exact=True).click()
    dialog.get_by_label("メモ内容").fill("復習ノート")
    dialog.get_by_role("button", name="メモを追加", exact=True).click()
    dialog.get_by_text("復習ノート").wait_for()
    home = page.locator("#homeMemos")
    for days in (4, 3, 0):
        due = page.evaluate(
            "d => new Date(Date.now()+d*86400000+32400000).toISOString().slice(0,10)", days
        )
        dialog.get_by_label("いつまでに").fill(due)
        dialog.get_by_label("何をする").fill(f"課題{days}")
        dialog.get_by_role("button", name="期日付きメモを追加").click()
        dialog.get_by_text(f"課題{days}").wait_for()
    page.reload(wait_until="domcontentloaded")
    home.get_by_text("課題3").wait_for(state="attached")
    assert "課題0" in home.text_content()
    assert "課題4" not in home.text_content() and "復習ノート" not in home.text_content()
    launch.click()
    dialog.get_by_role("button", name="MEMO", exact=True).click()
    dialog.get_by_text("復習ノート").wait_for()
    dialog.get_by_role("button", name="タイマー", exact=True).click()
    picker = dialog.get_by_role("group", name="学習する資格")
    labels = picker.get_by_role("button").all_text_contents()
    assert len(labels) == len(set(labels)) and all(1 <= len(label) <= 3 for label in labels)
    assert picker.locator("fieldset").count() == 7
    assert picker.evaluate("group => group.scrollWidth <= group.clientWidth")
    for label in ("一建学", "気象士"):
        picker.get_by_text(label, exact=True).click()
    results = dialog.locator("details").filter(has_text="受験履歴・登録")
    results.locator("summary").click()
    results.get_by_label("受験年（西暦）").fill("2024")
    for outcome in ("❌ 不合格", "⭕ 合格"):
        results.get_by_text(outcome, exact=True).click()
        results.get_by_text("2024年 " + outcome, exact=True).wait_for()
    picker.get_by_text("一建学", exact=True).click()
    assert results.get_by_text("削除").count() == 0
    picker.get_by_text("気象士", exact=True).click()
    assert results.get_by_text("削除").count() == 2
    page.once("dialog", lambda prompt: prompt.accept())
    results.get_by_text("削除").first.click()
    results.get_by_text("2024年 ⭕ 合格", exact=True).wait_for(state="detached")
    for label in ("高甲機", "二建製"):
        choice = picker.get_by_text(label, exact=True)
        choice.click()
        assert choice.get_attribute("aria-pressed") == "true"
        assert picker.locator('[aria-pressed="true"]').count() == 1
    assert dialog.get_by_label("1番目の島に成木が0本").is_visible()
    dialog.get_by_text("NEXUS内だけで計測（画面を離れると停止）", exact=True).click()
    page.wait_for_function(
        "document.querySelector('#nx-roadmap-launch').classList.contains('is-running')"
    )
    page.wait_for_timeout(1300)
    dialog.get_by_text("停止・登録", exact=True).click()
    dialog.get_by_text("学習時間を保存しました", exact=True).wait_for()
    dialog.get_by_role("button", name="学習履歴", exact=True).click()
    assert dialog.get_by_text("最新の記録（30件）", exact=True).is_visible()
    assert dialog.get_by_role("button", name="修正", exact=True).count() == 1
    dialog.get_by_role("button", name="ロードマップ", exact=True).click()
    assert dialog.get_by_text("推定準備中", exact=True).count() >= 9
    assert dialog.get_by_text("二級建築士・製図", exact=True).first.is_visible()
    dialog.get_by_text("試験日・計画・取得状況を編集", exact=True).click()
    dialog.get_by_label("試験日", exact=True).fill("2030-01-20")
    dialog.get_by_label("計画開始日", exact=True).fill("2026-12-01")
    dialog.get_by_label("計画上の目標得点率（%）", exact=True).fill("75")
    dialog.get_by_text("計画を保存", exact=True).click()
    dialog.get_by_text("計画を保存しました", exact=True).wait_for()
    dialog.get_by_text("実力測定を登録", exact=True).click()
    dialog.get_by_label("得点率・評価率（%）", exact=True).fill("60")
    dialog.get_by_label("問題数／評価項目数", exact=True).fill("15")
    dialog.get_by_label("同じ試験段階の初見・制限時間付き模試、または同一条件の製図評価").check()
    dialog.get_by_text("測定結果を保存", exact=True).click()
    dialog.get_by_text("実力測定を保存しました", exact=True).wait_for()
    assert dialog.get_by_role("img", name="実測得点と計画上の目標得点率の推移").is_visible()
    bounds = dialog.bounding_box()
    assert bounds and bounds["width"] <= width
    dialog.get_by_role("button", name="タイマー", exact=True).click()
    dialog.get_by_text("学習を開始（アプリ移動後も継続）", exact=True).click()
    page.wait_for_function(
        "document.querySelector('#nx-roadmap-launch').classList.contains('is-running')"
    )
    page.reload(wait_until="domcontentloaded")
    launch.wait_for(timeout=30000)
    launch.click()
    dialog.get_by_text("外部学習中（アプリ移動後も開始時刻から計算）").wait_for()
    page.once("dialog", lambda prompt: prompt.accept())
    dialog.get_by_text("停止・登録", exact=True).click()
    page.wait_for_function(
        "!document.querySelector('#nx-roadmap-launch').classList.contains('is-running')"
    )
    dialog.get_by_text("閉じる", exact=True).click()
    # Pointer gesture: long press and slide into the timer item.
    rect = launch.bounding_box()
    page.mouse.move(rect["x"] + rect["width"] / 2, rect["y"] + rect["height"] / 2)
    page.mouse.down()
    page.wait_for_timeout(450)
    item = page.locator('[data-quick-action="4"]')
    item.wait_for()
    target = item.bounding_box()
    page.mouse.move(target["x"] + target["width"] / 2, target["y"] + target["height"] / 2)
    page.mouse.up()
    page.wait_for_function(
        "document.querySelector('#nx-roadmap-launch').classList.contains('is-running')"
    )
    page.wait_for_timeout(1100)
    # The quick action now starts a continuous session; leaving does not finalize it.
    page.evaluate("window.dispatchEvent(new Event('pagehide'))")
    page.wait_for_function(
        "document.querySelector('#nx-roadmap-launch').classList.contains('is-running')"
    )
    launch.click()
    dialog.get_by_text("外部学習中（アプリ移動後も開始時刻から計算）").wait_for()
    page.once("dialog", lambda prompt: prompt.accept())
    dialog.get_by_text("停止・登録", exact=True).click()
    dialog.get_by_text("学習時間を保存しました", exact=True).wait_for()
    # The opt-in foreground-only mode retains its previous auto-stop behavior.
    dialog.get_by_text("NEXUS内だけで計測（画面を離れると停止）", exact=True).click()
    page.wait_for_function(
        "document.querySelector('#nx-roadmap-launch').classList.contains('is-running')"
    )
    page.wait_for_timeout(1100)
    page.evaluate("window.dispatchEvent(new Event('pagehide'))")
    page.wait_for_function(
        "!document.querySelector('#nx-roadmap-launch').classList.contains('is-running')"
    )
    # Separate DB records survive navigation without modifying the old keys.
    page.reload(wait_until="domcontentloaded")
    launch.wait_for(timeout=30000)
    launch.click()
    dialog.get_by_role("button", name="学習履歴", exact=True).click()
    assert dialog.get_by_role("button", name="修正", exact=True).count() == 4
    context.close()


def run_hls_timer(browser):
    # Exercise Safari's media selection and native captions without relying on a desktop HLS decoder.
    context = browser.new_context(service_workers="block")
    context.route("**/*", serve_local)
    page = context.new_page()
    page.goto(ORIGIN, wait_until="domcontentloaded")
    page.locator("#nx-roadmap-launch").click()
    page.evaluate("""() => {
      Object.defineProperty(navigator, 'platform', {value:'MacIntel'});
      Object.defineProperty(navigator, 'maxTouchPoints', {value:5});
      Object.defineProperty(window, 'documentPictureInPicture', {value:undefined});
      HTMLVideoElement.prototype.canPlayType = type => type.includes("mpegurl") ? "maybe" : "";
      HTMLVideoElement.prototype.webkitSetPresentationMode = () => {};
      Object.defineProperty(HTMLVideoElement.prototype,'src',{
        set(url){this.dataset.playlist=url;}, get(){return this.dataset.playlist;}
      });
      window.testClock = Date.now();
      Date.now = () => window.testClock;
    }""")
    dialog = page.locator("#nx-roadmap-dialog")
    dialog.get_by_role("group", name="学習する資格").get_by_text("一建学", exact=True).click()
    subjects = dialog.get_by_label("学習する科目", exact=True)
    dialog.locator("button[value=design2]").click()
    assert not subjects.is_visible()
    dialog.locator("button[value=sekoE]").click()
    assert subjects.locator("option").all_text_contents()[-2:] == ["A問題", "B問題"]
    subjects.select_option(label="B問題")
    dialog.locator("button[value=sekoP]").click()
    assert subjects.input_value() != "B問題"
    dialog.locator("button[value=arch]").click()
    subjects.select_option(label="構造")
    dialog.locator("summary").filter(has_text="学習BGM").click()
    music = dialog.get_by_label("学習BGM", exact=True)
    assert music.input_value() == "" and music.locator("option").count() == 4
    if page.evaluate("!!document.createElement('audio').canPlayType('audio/mpeg')"):
        music.select_option("piano")
        dialog.get_by_role("button", name="一時停止", exact=True).click(timeout=12000)
        music.select_option("")
        assert dialog.get_by_role("button", name="再生", exact=True).is_disabled()
    dialog.get_by_text("ポモドーロで開始（集中25分・休憩5分）", exact=True).click()
    video = dialog.locator("video")
    video.wait_for()
    assert video.evaluate(
        "v=>v.loop && v.dataset.playlist.endsWith('/study-hls/exams/arch-3.m3u8')"
    )
    assert video.evaluate("v=>v.title.includes('一級建築士 ／ 構造') && !v.textTracks.length")
    cycle = dialog.locator("[data-study-cycle]")
    assert "集中 25:00" in cycle.inner_text()
    page.evaluate("testClock+=1500000")
    dialog.get_by_text("休憩 05:00", exact=False).wait_for()
    page.evaluate("testClock+=300000")
    dialog.get_by_text("2セット目", exact=False).wait_for()
    assert "集中累計 00:25:00" in cycle.inner_text()
    panel = dialog.locator("[data-adjustment]")
    panel.locator("summary").click()
    minutes = panel.locator('input[type="number"]')
    apply = panel.get_by_text("差し引いて登録", exact=True)
    minutes.fill("31")
    assert apply.is_disabled()
    minutes.fill("7")
    panel.get_by_role("checkbox").check()
    panel.get_by_text("差引 00:12:00　登録 00:18:00", exact=True).wait_for()
    page.once("dialog", lambda prompt: prompt.dismiss())
    apply.click()
    assert page.locator("#nx-roadmap-launch.is-running").count() == 1
    page.once("dialog", lambda prompt: prompt.accept())
    apply.click()
    dialog.get_by_text("学習時間を保存しました", exact=True).wait_for()
    saved = page.evaluate("""async () => {
      const core = await import('/frontend/study/roadmap-core.mjs');
      return core.createLedgerRepository(indexedDB).read(window.portalDiscoveryContext().scope)
    }""")
    assert not saved["active"] and len(saved["sessions"]) == 1
    row = saved["sessions"][0]
    assert row["subject"] == "構造" and row["end"] - row["start"] == 18 * 60000
    dialog.locator("button[value=arch]").click()
    subjects.select_option(label="構造")
    dialog.get_by_text("学習を開始（アプリ移動後も継続）", exact=True).click()
    dialog.locator("[data-study-mini]").click()
    assert video.evaluate("v=>v.dataset.playlist.endsWith('/study-hls/elapsed/arch-3.m3u8')")
    video.evaluate("v=>{v.addTextTrack('subtitles','試験名・科目','ja')}")
    page.wait_for_function(
        "document.querySelector('video[aria-label*=小窓]').textTracks[0].mode === 'showing'"
    )
    page.evaluate("testClock+=120000")
    page.once("dialog", lambda d: d.accept())
    dialog.get_by_text("NEXUSで停止・登録", exact=True).click()
    dialog.get_by_text("学習時間を保存しました", exact=True).wait_for()
    dialog.locator("button[value=met]").click()
    subjects.select_option(label="学科専門")
    dialog.get_by_text("学習を開始（アプリ移動後も継続）", exact=True).click()
    dialog.locator("[data-study-mini]").click()
    assert video.evaluate(
        "v=>!v.loop && v.dataset.playlist.endsWith('/study-hls/elapsed/met-1.m3u8')"
    )
    assert video.evaluate("v=>v.title === '気象予報士 ／ 学科専門'")
    page.once("dialog", lambda d: d.dismiss())
    dialog.get_by_text("NEXUSで停止・登録", exact=True).click()
    video.evaluate("v=>v.dispatchEvent(new Event('error'))")
    assert video.evaluate("v=>v.dataset.playlist.endsWith('/study-hls/clock.m3u8')")
    dialog.get_by_text("小窓表示を終了", exact=True).click()
    assert page.locator("#nx-roadmap-launch.is-running").count() == 1
    context.close()


def run_ipad_timer(browser):
    context = browser.new_context(service_workers="block")
    context.route("**/*", serve_local)
    page = context.new_page()
    if not page.evaluate(
        """document.createElement('video').canPlayType('video/mp4; codecs="avc1.4D401F"')"""
    ):
        context.close()
        print("iPad clock playback skipped (H.264 unavailable)")
        return
    page.goto(ORIGIN, wait_until="domcontentloaded")
    page.locator("#nx-roadmap-launch").click()
    page.evaluate("""() => {
      Object.defineProperty(navigator, 'platform', {value:'MacIntel'});
      Object.defineProperty(navigator, 'maxTouchPoints', {value:5});
      Object.defineProperty(window, 'documentPictureInPicture', {value:undefined});
      // Retain real MP4 playback coverage on a browser without native HLS.
      HTMLVideoElement.prototype.canPlayType = () => '';
      HTMLCanvasElement.prototype.captureStream = undefined;
      HTMLVideoElement.prototype.webkitSupportsPresentationMode = () => true;
      HTMLVideoElement.prototype.webkitSetPresentationMode = function(mode) {
        window.testMode = mode;
      };
    }""")
    dialog = page.locator("#nx-roadmap-dialog")
    assert dialog.get_by_text("小窓で学習を開始", exact=True).is_visible()
    dialog.get_by_text("学習を開始（アプリ移動後も継続）", exact=True).click()
    mini = dialog.locator("[data-study-mini]")
    mini.wait_for()
    page.evaluate("window.realNow = Date.now; Date.now = () => realNow() + 3661000")
    mini.click()
    dialog.get_by_text("小窓を開く", exact=True).click(timeout=12000)
    assert page.evaluate("window.testMode") == "picture-in-picture"
    video = dialog.locator("video")
    assert video.evaluate("v => !v.srcObject && v.duration === 86400")
    page.wait_for_function("document.querySelector('#nx-roadmap-dialog video').currentTime >= 3661")
    start = video.evaluate("v => v.currentTime")
    # Block JS ticks while the native video clock continues.
    assert (
        video.evaluate("""async v => {
      const end = performance.now() + 2100;
      while (performance.now() < end) {}
      await new Promise(resolve => setTimeout(resolve, 50));
      return v.currentTime;
    }""")
        >= start + 1
    )
    dialog.get_by_text("小窓表示を終了", exact=True).click()
    assert video.count() == 0
    assert page.locator("#nx-roadmap-launch.is-running").count() == 1
    context.close()


def run_mini_timer(browser, width):
    # The OS PiP surface is mocked; the actual app, browser document, IDB and
    # interval logic run. Physical iOS/Android PiP remains a separate manual test.
    context = browser.new_context(viewport={"width": width, "height": 850}, service_workers="block")
    context.route("**/*", serve_local)
    page = context.new_page()
    page.goto(ORIGIN, wait_until="domcontentloaded")
    launch = page.locator("#nx-roadmap-launch")
    launch.wait_for(timeout=30000)
    page.evaluate("""async () => {
      const core = await import('/frontend/study/roadmap-core.mjs');
      window.testLedger = core.createLedgerRepository(indexedDB);
      window.testScope = 'mini-timer-fixture';
      window.portalDiscoveryContext = () => ({scope: window.testScope});
      window.testClock = Date.now();
      Date.now = () => window.testClock;
      window.dispatchEvent(new Event('nexus-discovery-context'));
      Object.defineProperty(window, 'documentPictureInPicture', {configurable: true, value: {
        requestWindow: async () => (window.testPip = window.open('', 'nexus-test-pip'))
      }});
    }""")
    launch.wait_for()
    launch.click()
    dialog = page.locator("#nx-roadmap-dialog")
    dialog.get_by_text("小窓で学習を開始", exact=True).click()
    dialog.get_by_text("外部学習中（アプリ移動後も開始時刻から計算）").wait_for()
    page.wait_for_function("async () => !!(await testLedger.read(testScope)).active")
    first = page.evaluate("async () => (await testLedger.read(testScope)).active")
    page.wait_for_function("window.testPip && testPip.document.title === 'NEXUS 学習タイマー'")
    page.evaluate("""() => {
      window.testClock += 6 * 60 * 1000;
      Object.defineProperty(document, 'hidden', {configurable: true, value: true});
      document.dispatchEvent(new Event('visibilitychange'));
    }""")
    page.wait_for_function(
        "testPip.document.querySelector('[aria-label=学習経過時間]').textContent === '00:06:00'"
    )
    page.evaluate("testPip.close()")
    page.wait_for_function("testPip.closed")
    assert page.evaluate("async () => (await testLedger.read(testScope)).active.id") == first["id"]
    page.evaluate("""() => {
      delete document.hidden;
      window.testClock += 4 * 60 * 1000;
      document.dispatchEvent(new Event('visibilitychange'));
    }""")
    page.wait_for_function(
        "document.querySelector('#nx-roadmap-launch').textContent === '00:10:00'"
    )
    # Stopping uses the existing ledger exactly once, not the mini window clock.
    page.once("dialog", lambda prompt: prompt.accept())
    dialog.get_by_text("停止・登録", exact=True).click()
    dialog.get_by_text("学習時間を保存しました", exact=True).wait_for()
    saved = page.evaluate("() => testLedger.read(testScope)")
    assert saved["active"] is None
    assert len(saved["sessions"]) == 1
    assert saved["sessions"][0]["id"] == first["id"]
    assert saved["sessions"][0]["end"] - saved["sessions"][0]["start"] == 10 * 60 * 1000
    # Exercise the mobile video path with an API stub, not an OS PiP claim.
    # Canvas capture and track cleanup still use the browser's real APIs.
    page.evaluate("""() => {
      Object.defineProperty(window, 'documentPictureInPicture', {value: undefined});
      Object.defineProperty(document, 'pictureInPictureEnabled', {value: true});
      HTMLMediaElement.prototype.play = async function () {};
      HTMLMediaElement.prototype.pause = function () {};
      HTMLVideoElement.prototype.requestPictureInPicture = async function () {
        window.testVideo = this;
        window.testVideoTracks = this.srcObject.getTracks();
        this.dispatchEvent(new Event('enterpictureinpicture'));
      };
      window.testClock += 1000;
    }""")
    dialog.get_by_text("学習を開始（アプリ移動後も継続）", exact=True).click()
    dialog.get_by_text("小窓でタイマーを表示", exact=True).click()
    dialog.get_by_text("小窓を開く", exact=True).click()
    page.wait_for_function("window.testVideo && testVideo.muted && testVideo.playsInline")
    assert page.evaluate("testVideo.srcObject.getAudioTracks().length") == 0
    page.evaluate("testVideo.dispatchEvent(new Event('leavepictureinpicture'))")
    page.wait_for_function("testVideoTracks.every(t => t.readyState === 'ended')")
    assert page.evaluate("async () => !!(await testLedger.read(testScope)).active")
    page.evaluate("window.testClock += 60000")
    page.once("dialog", lambda prompt: prompt.accept())
    dialog.get_by_text("停止・登録", exact=True).click()
    dialog.get_by_text("学習時間を保存しました", exact=True).wait_for()
    assert page.evaluate("async () => (await testLedger.read(testScope)).sessions.length") == 2
    context.close()


def run_context_regression(browser):
    context = browser.new_context(viewport={"width": 390, "height": 850}, service_workers="block")
    context.route("**/*", serve_local)
    page = context.new_page()
    page.goto(ORIGIN, wait_until="domcontentloaded")
    launch = page.locator("#nx-roadmap-launch")
    launch.wait_for(timeout=30000)
    # Test-only account context and clock; the actual app, IDB and event handlers run.
    page.evaluate("""async () => {
      const core = await import('/frontend/study/roadmap-core.mjs');
      window.testLedger = core.createLedgerRepository(indexedDB);
      window.testScope = 'fixture-a';
      window.portalDiscoveryContext = () => ({scope: window.testScope});
      window.testClock = Date.now();
      Date.now = () => window.testClock;
      window.dispatchEvent(new Event('nexus-discovery-context'));
    }""")
    launch.wait_for()
    dialog = page.locator("#nx-roadmap-dialog")

    def switch(scope):
        page.evaluate(
            """scope => {
          window.testScope = scope;
          window.dispatchEvent(new Event('nexus-discovery-context'));
        }""",
            scope,
        )
        launch.wait_for()

    def read(scope):
        return page.evaluate("scope => window.testLedger.read(scope)", scope)

    for seconds in (15, 45):
        launch.click()
        dialog.get_by_text("学習を開始（アプリ移動後も継続）", exact=True).click()
        page.wait_for_function(
            "document.querySelector('#nx-roadmap-launch').classList.contains('is-running')"
        )
        before = read("fixture-a")["active"]
        if seconds == 45:
            page.evaluate("window.testClock += 30000; window.dispatchEvent(new Event('pagehide'))")
            page.wait_for_function(
                "async () => (await testLedger.read('fixture-a')).active.checkedAt === testClock"
            )
            page.evaluate("window.testClock += 15000")
        else:
            page.evaluate("window.testClock += 15000")
        switch("fixture-b")
        assert read("fixture-b")["active"] is None
        assert read("fixture-b")["sessions"] == []
        assert read("fixture-a")["active"]["id"] == before["id"]
        switch("fixture-a")
        launch.click()
        dialog.get_by_text("外部学習中（アプリ移動後も開始時刻から計算）").wait_for()
        page.once("dialog", lambda prompt: prompt.accept())
        dialog.get_by_text("停止・登録", exact=True).click()
        dialog.get_by_text("学習時間を保存しました", exact=True).wait_for()
        saved = read("fixture-a")
        assert saved["active"] is None
        assert saved["sessions"][-1]["end"] - saved["sessions"][-1]["start"] == seconds * 1000
        dialog.get_by_text("閉じる", exact=True).click()
        page.evaluate("window.testClock += 1000")

    switch("fixture-b")
    # Populate an isolated account with regular assessments and study hours.
    page.evaluate("""() => testLedger.update('fixture-b', saved => {
      const h = 3600000, day = 24*h, now = testClock;
      saved.sessions = [0, 1].map(i => ({id: 'study'+i, qualification: 'met',
        subject: '', mode: 'manual', start: now-(10-i*4)*day,
        end: now-(10-i*4)*day+10*h, review: false}));
      saved.assessments = [40,50,60].map((score,i) => ({id:'sample'+i, qualification:'met',
        stage:'総合', score, count:15, hours:i*10, at:now-(12-i*4)*day}));
      saved.plans.met = {exam:'', start:'', applyStart:'', applyEnd:'', stage:'総合',
        target:75, weeklyHours:0, year:null, status:'studying', memo:''};
    })""")
    switch("fixture-a")
    switch("fixture-b")
    launch.click()
    dialog.get_by_text("ひびの森　48本", exact=False).wait_for()
    assert dialog.get_by_label("2番目の島に成木が23本").is_visible()
    dialog.get_by_text("前の島", exact=True).click()
    assert dialog.get_by_label("1番目の島に成木が25本").is_visible()
    dialog.get_by_text("次の島", exact=True).click()
    assert dialog.get_by_label("2番目の島に成木が23本").is_visible()
    dialog.get_by_role("button", name="樹木図鑑").click()
    assert dialog.get_by_text("累計 48本", exact=False).is_visible()
    dialog.get_by_label("表示する木").select_option(label="発見済み")
    assert dialog.locator(".nx-grove-list details").count() > 0
    dialog.get_by_role("button", name="森へ戻る").click()
    dialog.get_by_role("button", name="運動ログ").click()
    dialog.get_by_label("時間・回数").fill("12")
    page.once("dialog", lambda prompt: prompt.accept())
    dialog.get_by_role("button", name="運動を記録").click()
    dialog.get_by_text("運動 1件　・　動物 1匹").wait_for()
    assert read("fixture-a")["groveLog"]["workouts"] == []
    assert "運動 1件" in page.locator("#diary418List").evaluate(
        "e => e.previousElementSibling.textContent"
    )
    dialog.get_by_role("button", name="森へ戻る").click()
    dialog.get_by_role("button", name="森の日記").click()
    assert "運動 1件" in dialog.locator(".nx-grove-journal").inner_text()
    dialog.get_by_label("集計期間").select_option(label="累計")
    assert "植樹 48本" in dialog.locator(".nx-grove-journal").inner_text()
    dialog.get_by_role("button", name="ロードマップ", exact=True).click()
    assert dialog.get_by_text("残り推定 15時間（15〜15時間）", exact=True).count() >= 1
    assert dialog.get_by_text("合格圏の目標得点に到達する予測日：", exact=False).count() == 0
    for weekly in ("", "10"):
        dialog.get_by_text("試験日・計画・取得状況を編集", exact=True).click()
        dialog.get_by_label("この資格の週あたり時間", exact=True).fill(weekly)
        dialog.get_by_text("計画を保存", exact=True).click()
        dialog.get_by_text("計画を保存しました", exact=True).wait_for()
        assert dialog.get_by_text("合格圏の目標得点に到達する予測日：", exact=False).count() == 1
    dialog.get_by_role("button", name="学習履歴", exact=True).click()
    backup = read("fixture-b")
    original = backup["budget"]
    backup["budget"] = {"weekday": 3, "holiday": 6, "weeks": 40}
    for restore in (False, True):
        dialog.get_by_label("バックアップを追加復元", exact=True).set_input_files(
            {
                "name": "fixture.json",
                "mimeType": "application/json",
                "buffer": json.dumps(backup).encode(),
            }
        )
        if restore:
            dialog.get_by_label("時間予算も復元（現在の時間予算を置き換える）").check()
        page.once("dialog", lambda prompt: prompt.accept())
        dialog.get_by_text("選択したJSONを追加（既存データ保持）", exact=True).click()
        dialog.get_by_text("追加復元しました", exact=True).wait_for()
        assert read("fixture-b")["groveLog"] == backup["groveLog"]
        assert read("fixture-b")["budget"] == (backup["budget"] if restore else original)
        assert read("fixture-a")["budget"] == original
    context.close()


def run_grove(browser, width):
    context = browser.new_context(
        viewport={"width": width, "height": 850}, service_workers="block", has_touch=width == 390
    )
    context.route("**/*", serve_local)
    page = context.new_page()
    page.goto(ORIGIN, wait_until="domcontentloaded")
    launch = page.locator("#nx-roadmap-launch")
    launch.wait_for(timeout=30000)
    page.evaluate("""async () => {
      const {homeGroveReport} = await import('/frontend/study/grove-ui.mjs');
      const report = homeGroveReport([{type: 'harvest', materialId: 'ingredient-tomato', quantity: 1}]);
      document.body.append(report);
      report.showModal();
    }""")
    report = page.get_by_role("dialog", name="ひびの森の自動処理結果")
    close_button = report.get_by_role("button", name="閉じる", exact=True)
    contrast = """button => {
      const luminance = color => color.match(/[0-9.]+/g).slice(0, 3)
        .map(channel => Number(channel) / 255)
        .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
        .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
      const style = getComputedStyle(button);
      const a = luminance(style.color), b = luminance(style.backgroundColor);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    }"""
    assert close_button.evaluate(contrast) >= 4.5
    # Test both normal and primary disabled labels without touching real controls.
    for variant in ("small", "primary"):
        sample = page.evaluate_handle(
            """variant => {
          const sample = document.createElement('button');
          sample.disabled = true;
          sample.className = variant;
          sample.textContent = '復習';
          document.body.append(sample);
          return sample;
        }""",
            variant,
        )
        assert sample.evaluate("button => getComputedStyle(button).opacity") == "1"
        assert sample.evaluate(contrast) >= 4.5
        sample.evaluate("button => button.remove()")
    close_button.click()
    report.wait_for(state="detached")
    launch.click()
    dialog = page.locator("#nx-roadmap-dialog")
    dialog.get_by_role("button", name="ひびの森で遊ぶ・試遊", exact=True).click()
    dialog.get_by_role("heading", name="🌳 ひびの森", exact=True).wait_for()
    tools = dialog.locator(".nx-forest-tools button")
    assert tools.all_text_contents() == ["樹木図鑑", "運動ログ", "森の日記", "完全バックアップ"]
    assert tools.first.evaluate("e => getComputedStyle(e).backgroundColor !== 'rgb(255, 255, 255)'")
    dialog.get_by_role("button", name="試遊の森", exact=True).click()
    stage = dialog.locator(".nx-grove-stage")
    stage.locator("canvas.nx-grove-landscape").wait_for()
    assert stage.is_visible() and stage.locator("canvas.nx-grove-landscape").is_visible()
    assert stage.locator(".nx-grove-tree-hit").count() == 11
    guide = dialog.locator(".nx-grove-guide")
    guide.locator("summary").click()
    assert "ニワトリ　1匹 → 卵・鶏肉" in guide.inner_text()
    assert "ウシ　1匹 → 牛乳・牛肉" in guide.inner_text()
    guide.locator("summary").click()
    # The new paper world is a separate trial, not a skin of the existing demo.
    dialog.get_by_role("button", name="B11 ペーパークラフト（試遊）", exact=True).click()
    paper = dialog.locator('[data-stage-id="b11:cherry:0"]')
    paper.wait_for()
    assert paper.get_attribute("data-art-version") == "premium"
    guide = dialog.get_by_text("科学博物館の展示ガイド", exact=True)
    guide.click()
    themes = dialog.get_by_label("展示テーマ", exact=True)
    assert themes.input_value() == "spring-garden"
    assert themes.locator("option").count() == 21
    dialog.get_by_role("button", name="桜", exact=True).click()
    source = dialog.get_by_role("link", name="出典を開く")
    assert source.get_attribute("href").startswith("https://www.nps.gov/")
    themes.select_option("cosmos")
    assert source.count() == 0
    guide.click()
    # The decoded photograph and transparent model atlas must both render.
    # Sample the pink blossoms above the watermill.
    assert paper.locator("canvas.nx-grove-landscape").evaluate(
        """c => {
          const [r,g,b,a] = c.getContext('2d').getImageData(120,42,1,1).data;
          return a === 255 && r > g && r > 150 && b > 100;
        }"""
    )
    assert paper.locator(".nx-grove-animal-hit canvas").first.evaluate(
        """c => {
          const pixels = c.getContext('2d').getImageData(0,0,80,80).data;
          return pixels[3] === 0 && pixels.some((v,i) => i % 4 === 3 && v > 200);
        }"""
    )
    assert paper.locator(".nx-grove-tree-hit").count() == 6
    assert paper.locator(".nx-grove-animal-hit").count() == 3
    assert paper.get_by_text("収穫権：6回", exact=True).is_visible()
    dialog.get_by_label("植樹する空き地").select_option("3")
    dialog.get_by_role("button", name="選択した空き地に植樹", exact=True).click()
    assert paper.locator(".nx-grove-tree-hit").count() == 7
    assert paper.locator("[data-plot-id='3']").count() == 0
    dialog.get_by_role("button", name="自動植樹", exact=True).click()
    assert paper.locator(".nx-grove-tree-hit").count() == 8
    paper.locator("[data-tree-id='paper-demo-tree:0']").press("Enter")
    dialog.get_by_role("button", name="八重桜を収穫", exact=True).click()
    assert dialog.get_by_text("桜蜜 × 1", exact=True).is_visible()
    assert paper.get_by_text("収穫権：7回", exact=True).is_visible()
    dialog.get_by_role("button", name="夜にする", exact=True).click()
    assert paper.get_attribute("data-phase") == "夜"
    seasons = dialog.get_by_label("景色の季節（試遊のみ）")
    for season in "夏秋冬庭春":
        seasons.select_option(season)
        dialog.locator(f'[data-season="{season}"]').wait_for()
        assert paper.get_attribute("data-season") == season
        exhibits = {"春": 2, "夏": 3, "秋": 2, "冬": 1}
        explore = dialog.get_by_role("button", name="島の展示を探す")
        if season in exhibits:
            explore.click()
            targets = paper.locator(".nx-paper-exhibits button")
            targets.first.wait_for()
            assert targets.count() == exhibits[season]
            for target in targets.all():
                title = target.get_attribute("aria-label").removesuffix("の解説を読む")
                if width == 390:
                    target.tap()
                else:
                    target.press("Enter")
                card = dialog.locator(".nx-paper-fact")
                assert card.locator("h4").inner_text() == title
                assert card.locator("a").get_attribute("href").startswith("https://")
                card.get_by_role("button", name="解説を閉じる").click()
                assert target.evaluate("el => document.activeElement === el")
            dialog.get_by_role("button", name="展示探索を終了").click()
            assert paper.locator("[inert]").count() == 0
            assert paper.get_by_text("収穫権：7回", exact=True).is_visible()
        else:
            assert explore.count() == 0
        if season == "夏":
            heading = paper.locator(".nx-grove-stage-title").inner_text()
            assert "ひまわりの入江" in heading and "春" not in heading and "桜" not in heading
        assert paper.get_attribute("data-phase") == "夜"
        assert paper.locator(".nx-grove-tree-hit").count() == 8
        assert dialog.get_by_text("桜蜜 × 1", exact=True).is_visible()
    dialog.get_by_role("button", name="旧版へ切替", exact=True).click()
    dialog.locator('[data-art-version="classic"]').wait_for()
    assert seasons.count() == 0
    assert paper.locator(".nx-grove-tree-hit").count() == 6
    assert paper.get_by_text("収穫権：6回", exact=True).is_visible()
    dialog.get_by_role("button", name="新版へ切替", exact=True).click()
    dialog.locator('[data-art-version="premium"]').wait_for()
    assert paper.locator(".nx-grove-tree-hit").count() == 6
    assert paper.get_attribute("data-phase") == "昼"
    dialog.get_by_role("button", name="森へ戻る", exact=True).click()
    assert stage.locator(".nx-grove-tree-hit").count() == 11
    stage.locator("canvas.nx-grove-landscape").wait_for()
    assert stage.get_by_text("収穫権：20回", exact=True).is_visible()
    dialog.get_by_role("button", name="全ステージを一望").click()
    atlas = dialog.locator(".nx-grove-panorama")
    assert atlas.locator("canvas").count() == 30
    # Compare unplanted landscapes so differences cannot come from earned trees.
    assert page.evaluate("""async () => {
      const { BIOMES } = await import('/frontend/study/grove-catalog.mjs');
      const { landscapePreview } = await import('/frontend/study/grove-scene.mjs');
      async function painted(tile) {
        while (!tile.dataset.art) await new Promise(resolve => setTimeout(resolve, 20));
        if (tile.dataset.art !== 'thumbnail') throw Error('Missing grove painting');
      }
      for (const night of [false, true]) {
        const prints = await Promise.all(BIOMES.map(async ({id}) => {
          const tile = landscapePreview(id, [], night);
          await painted(tile);
          if (!night && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
            const next = landscapePreview(id, [], night, 1250);
            await painted(next);
            if (next.toDataURL() === tile.toDataURL()) throw Error('Static landscape: ' + id);
            next.width = 0;
          }
          const pixels = tile.getContext('2d').getImageData(0, 0, 240, 160).data;
          let hash = 0;
          for(let i = 0; i < pixels.length; i+=13) hash = (hash * 31 + pixels[i]) | 0;
          tile.width = 0;
          return hash;
        }));
        if (new Set(prints).size !== 30) return false;
      }
      return true;
    }""")
    assert atlas.locator("button").last.is_disabled()
    atlas.locator("button").nth(1).click()
    assert stage.get_attribute("data-biome") == "desert"
    stage.get_by_role("button", name="フェネックを調べる", exact=True).click()
    assert dialog.get_by_text("観察のみ（採取・食肉加工不可）", exact=True).is_visible()
    assert dialog.get_by_role("button", name="フェネックの素材採取").count() == 0
    dialog.get_by_role("button", name="全ステージを一望").click()
    atlas.locator("button").first.click()
    assert stage.get_attribute("data-biome") == "meadow"
    stage.locator("canvas[data-motion=layers]").first.wait_for()
    assert stage.get_attribute("aria-busy") == "false"
    rabbit = stage.get_by_role("button", name="ウサギを調べる", exact=True)
    page.mouse.move(1, 1)
    before = rabbit.get_attribute("style")
    page.wait_for_timeout(450)
    assert rabbit.get_attribute("style") != before
    assert dialog.bounding_box()["width"] >= width * 0.94
    stage.locator('canvas[data-crop-art="ready"]').wait_for()
    for crop in ("トマト", "米", "薄力粉", "にんじん"):
        assert stage.get_by_role("button", name=crop + "の木を選択", exact=True).count() == 1
    tomato = stage.get_by_role("button", name="トマトの木を選択", exact=True)
    tomato.hover()
    assert stage.get_by_text("トマトの木　→　トマト ×1", exact=True).is_visible()
    if width == 390:
        tomato.tap()
    else:
        tomato.click()
    growth = dialog.get_by_role("button", name="成長を見る", exact=True)
    growth.click()
    dialog.get_by_role("button", name="芽", exact=True).wait_for()
    dialog.get_by_role("button", name="収穫可能", exact=True).wait_for()
    dialog.get_by_role("button", name="収穫後", exact=True).wait_for()
    growth.wait_for()
    for _ in range(2):
        dialog.get_by_role("button", name="トマトの木を収穫", exact=True).click()
    # Pointer capture must allow dragging a tree onto the basket (one credit only).
    stage.locator("canvas.nx-grove-landscape").wait_for()
    # A sticky dialog header can cover the top of a stage inside the viewport.
    # Center the gesture and verify both actual hit targets before the drag.
    stage.evaluate("s => s.scrollIntoView({block:'center',behavior:'instant'})")
    basket = stage.get_by_role("button", name="選んだ木を収穫かごへ", exact=True)
    for target in (tomato, basket):
        target.click(trial=True)
        assert target.evaluate("""el => {
            const r = el.getBoundingClientRect();
            return el.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2));
        }""")
    src = tomato.bounding_box()
    dst = basket.bounding_box()
    page.mouse.move(src["x"] + src["width"] / 2, src["y"] + src["height"] / 2)
    page.mouse.down()
    page.mouse.move(dst["x"] + dst["width"] / 2, dst["y"] + dst["height"] / 2, steps=8)
    page.mouse.up()
    stage.locator("canvas.nx-grove-landscape").wait_for()
    assert dialog.get_by_text("収穫権：17回", exact=True).is_visible()
    for name in ("米", "水", "卵", "卵", "サラダ油", "塩", "星の木"):
        label = name + ("を選択" if name == "星の木" else "の木を選択")
        stage.get_by_role("button", name=label, exact=True).click()
        harvest = name + ("を収穫" if name == "星の木" else "の木を収穫")
        dialog.get_by_role("button", name=harvest, exact=True).click()
    # WebKit waits for a stable hit target. Use the scene's accessible
    # stationary pose while keeping real pointer clicks and inventory checks.
    page.emulate_media(reduced_motion="reduce")
    roster = dialog.get_by_label("島の動物を選択", exact=True)
    roster.select_option("demo-cow")
    assert dialog.get_by_role("button", name="牛乳を採取する", exact=True).is_enabled()
    stage.locator("canvas.nx-grove-landscape").wait_for()
    stage.scroll_into_view_if_needed()
    stage.get_by_role("button", name="ニワトリを調べる", exact=True).click()
    for _ in range(3):
        assert dialog.get_by_role("button", name="ニワトリを食肉加工（鶏肉）").is_disabled()
        dialog.get_by_role("button", name="卵を採取する", exact=True).click()
    assert dialog.get_by_role("button", name="卵を採取する", exact=True).is_disabled()
    for _ in range(3):
        stage.get_by_role("button", name="ウサギを調べる", exact=True).click()
        assert dialog.get_by_role("button", name="ウサギを食肉加工", exact=True).is_disabled()
        dialog.get_by_role("button", name="ウサギの素材採取", exact=True).click()
    page.emulate_media(reduced_motion="no-preference")
    dialog.get_by_role("button", name="倉庫・加工", exact=True).click()
    assert dialog.get_by_text("✓ 加工可能", exact=True).is_visible()
    assert dialog.locator(".nx-stock .nx-material-icon").first.is_visible()
    assert dialog.get_by_text("トマト × 3", exact=True).is_visible()
    workshop = dialog.locator(".nx-processing")
    assert workshop.get_by_text("530種", exact=True).first.is_visible()
    assert workshop.locator(".nx-processing-item").count() == 40
    assert workshop.locator(".nx-processing-item .nx-material-icon").count() == 40
    assert workshop.locator(".nx-processing-hero-art .nx-material-icon").is_visible()
    assert workshop.get_by_role("group", name="加工品一覧").is_visible()
    recipe_search = dialog.get_by_role("searchbox", name="素材・加工品を検索")
    recipe_picker = dialog.get_by_role("combobox", name="加工レシピを選択")
    workshop.get_by_role("button", name="次の40件").click()
    assert workshop.get_by_text("41–80 / 530", exact=True).is_visible()
    assert workshop.locator(".nx-processing-item").first.get_attribute("aria-pressed") == "true"
    assert workshop.evaluate("el => el.scrollWidth <= el.clientWidth + 1")
    assert workshop.locator(".nx-processing-shelf").evaluate("el => el.scrollTop === 0")
    recipe_search.fill("雑穀粉")
    assert recipe_picker.input_value() == "workshop-059"
    assert workshop.get_by_text("工房の創作料理（ゲーム内）", exact=True).is_visible()
    assert workshop.get_by_role("button", name="創作料理を完成").is_disabled()
    recipe_search.fill("栗クリーム")
    assert recipe_picker.input_value() == "chestnut-cream"
    assert workshop.get_by_text("栗の深い甘み", exact=False).is_visible()
    assert workshop.get_by_role("button", name="栗クリームを作る").is_disabled()
    workshop.get_by_role("button", name="栗ペーストへ移動", exact=True).click()
    assert recipe_picker.input_value() == "chestnut-paste"
    workshop.get_by_role("button", name="栗クリームへ移動", exact=True).click()
    assert recipe_picker.input_value() == "chestnut-cream"
    recipe_search.fill("ピザソース")
    assert recipe_picker.input_value() == "pizza-sauce"
    assert dialog.get_by_role("button", name="ピザソースを作る", exact=True).is_disabled()
    recipe_search.fill("トマト")
    recipe_picker.select_option("tomato-puree")
    assert dialog.get_by_role("button", name="トマトピューレを作る", exact=True).is_enabled()
    dialog.get_by_role("combobox", name="加工可能条件").select_option("ready")
    assert recipe_picker.locator("option[value='tomato-sauce']").count() == 0
    dialog.get_by_role("combobox", name="加工可能条件").select_option("")
    recipe_search.fill("")
    recipe_picker.select_option("tomato-ketchup")
    dialog.get_by_role("button", name="ケチャップを作る", exact=True).click()
    assert dialog.get_by_text("ケチャップ × 1", exact=True).is_visible()
    assert dialog.get_by_role("button", name="ケチャップを作る", exact=True).is_disabled()
    dialog.get_by_role("button", name="森の料理", exact=True).click()
    kitchen = dialog.locator(".nx-kitchen")
    assert kitchen.count() == 1
    assert kitchen.get_by_text("130件", exact=False).first.is_visible()
    omelet = kitchen.get_by_role("button", name="ケチャップオムライス", exact=True)
    assert "作成可能" in omelet.inner_text()
    kitchen.get_by_role("button", name="作成可能（", exact=False).click()
    assert omelet.is_visible()
    assert kitchen.locator('.nx-kitchen-recipe[data-game-recipe-id="bamboo-rice"]').count() == 0
    kitchen.get_by_role("button", name="絞り込み解除").click()
    ingredient = kitchen.get_by_role("combobox", name="食材から探す")
    ingredient.select_option("tree-material-chestnut")
    assert (
        kitchen.get_by_role("button", name="栗ご飯", exact=True).get_attribute("aria-pressed")
        == "true"
    )
    assert dialog.locator(".nx-grove-ingredient .nx-material-icon").first.is_visible()
    assert dialog.get_by_role("button", name="料理を完成", exact=True).is_disabled()
    ingredient.select_option("")
    omelet.click()
    dialog.get_by_label("幻想の隠し味・装飾（ゲーム内）").select_option("tree-material-star-tree")
    dialog.get_by_role("button", name="料理を完成", exact=True).click()
    assert "材料不足" in omelet.inner_text()
    assert dialog.get_by_text("🍳 ケチャップオムライス", exact=False).is_visible()
    dialog.get_by_role("button", name="森・動物", exact=True).click()
    stars = stage.get_by_role("button", name="星座の木 IVを選択", exact=True)
    stage.locator("canvas.nx-grove-landscape").wait_for()
    stage.scroll_into_view_if_needed()
    source, target = stars.first.bounding_box(), stars.last.bounding_box()
    page.mouse.move(source["x"] + source["width"] / 2, source["y"] + source["height"] / 2)
    page.mouse.down()
    page.mouse.move(target["x"] + target["width"] / 2, target["y"] + target["height"] / 2, steps=8)
    page.mouse.up()
    assert dialog.get_by_text("→ 星座の木 V", exact=True).is_visible()
    dialog.get_by_role("button", name="この2本を合成", exact=True).click()
    stage.locator("canvas.nx-grove-landscape").wait_for()
    assert stage.get_by_role("button", name="星座の木 Vを選択", exact=True).is_visible()
    dialog.get_by_role("button", name="合成・星座", exact=True).click()
    assert dialog.get_by_text("品種改良の組み合わせ（15種）", exact=True).is_visible()
    assert dialog.locator(".nx-grove-card p").filter(has_text="✨").count() == 1
    dialog.get_by_role("button", name="森・動物", exact=True).click()
    dialog.get_by_role("button", name="夜空を試す", exact=True).click()
    stage.locator("canvas.nx-grove-landscape").wait_for()
    assert dialog.get_by_role("img", name="獲得した星空", exact=False).is_visible()
    dialog.get_by_role("button", name="部屋 2 砂漠の島", exact=True).click()
    stage.locator("canvas.nx-grove-landscape").wait_for()
    assert stage.get_by_role("button", name="砂糖椰子を選択", exact=True).is_visible()
    assert stage.get_by_role("button", name="フェネックを調べる", exact=True).is_visible()
    assert dialog.get_by_text("試遊生成", exact=False).is_visible()
    dialog.get_by_role("button", name="自動採取（3本）", exact=True).click()
    stage.locator("canvas.nx-grove-landscape").wait_for()
    assert dialog.get_by_text("収穫権：7回", exact=True).is_visible()
    dialog.get_by_role("button", name="下の階", exact=True).click()
    assert dialog.get_by_text("地下 2階", exact=True).is_visible()
    stage.locator("canvas.nx-grove-landscape").wait_for()
    assert stage.get_by_role("button", name="溶岩樹を選択", exact=True).is_visible()
    dialog.get_by_role("button", name="上の階", exact=True).click()
    assert dialog.get_by_text("地下 1階", exact=True).is_visible()
    pending = []
    page.route("**/grove-worlds/ocean-back.webp", lambda route: pending.append(route), times=1)
    with page.expect_request("**/grove-worlds/ocean-back.webp"):
        dialog.get_by_role("button", name="部屋 3 海上浮遊林", exact=True).click()
    stage.get_by_role("status").filter(has_text="森を読み込んでいます").wait_for()
    assert stage.get_attribute("aria-busy") == "true"
    assert not stage.locator("canvas.nx-grove-landscape").is_visible()
    serve_local(pending.pop())
    assert stage.get_attribute("data-terrain") == "open-water"
    stage.locator("canvas.nx-grove-landscape").wait_for()
    assert stage.get_by_role("button", name="波の木を選択", exact=True).is_visible()
    assert stage.get_by_role("button", name="カモメを調べる", exact=True).is_visible()
    stage.locator("canvas.nx-grove-landscape[data-art=full]").wait_for()
    water = stage.locator("canvas.nx-grove-landscape").evaluate(
        "c => Array.from(c.getContext('2d').getImageData(600,720,1,1).data)"
    )
    assert water[1] > water[0] and water[2] > water[0]
    dialog.get_by_role("button", name="部屋 4 深海の島", exact=True).click()
    assert stage.get_attribute("data-terrain") == "seafloor"
    stage.locator("canvas.nx-grove-landscape").wait_for()
    assert stage.get_by_role("button", name="深海発光樹を選択", exact=True).is_visible()
    assert stage.get_by_role("button", name="発光クラゲを調べる", exact=True).is_visible()
    assert not dialog.get_by_role("img", name="獲得した星空", exact=False).count()
    stage.locator("canvas.nx-grove-landscape[data-art=full]").wait_for()
    sky = stage.locator("canvas.nx-grove-landscape").evaluate(
        "c => Array.from(c.getContext('2d').getImageData(1010,100,1,1).data)"
    )
    assert max(sky[:3]) < 110, "Deep sea must not render a bright sky/moon"
    stage.get_by_role("button", name="深海発光樹を選択", exact=True).click()
    dialog.get_by_role("button", name="深海発光樹を収穫", exact=True).click()
    stage.locator("canvas.nx-grove-landscape").wait_for()
    assert dialog.get_by_text("収穫権：6回", exact=True).is_visible()
    title = dialog.get_by_role("heading", name="試遊の森", exact=True)
    for _ in range(5):
        title.click()
    assert dialog.get_by_role("heading", name="開発記念館", exact=True).is_visible()
    dialog.get_by_role("button", name="図鑑・履歴", exact=True).click()
    assert dialog.get_by_text("ケチャップオムライス 完成", exact=True).is_visible()
    dialog.get_by_label("図鑑を選択").select_option("material")
    assert dialog.locator("summary .nx-material-icon").first.is_visible()
    assert page.evaluate("""async () => {
      const {collectionEntries} = await import('/frontend/study/grove-ui.mjs');
      const {createGroveDemo} = await import('/frontend/study/grove-mvp.mjs');
      const {withMaterialIcon} = await import('/frontend/study/grove-material-icons.mjs');
      const items = collectionEntries(createGroveDemo(Date.now())).filter(r => r.category === 'material');
      const positions = new Set();
      const sheets = new Set();
      for (const item of items) {
        const icon = withMaterialIcon(document.createElement('span'), item.id).firstChild;
        const {backgroundImage, backgroundPosition} = icon.style;
        sheets.add(backgroundImage.slice(5, -2));
        positions.add(backgroundImage + backgroundPosition);
      }
      for (const url of sheets) {
        const image = new Image();
        image.src = url;
        await image.decode();
        const workshop = url.includes('/workshop-');
        if (image.naturalWidth !== (workshop ? 1000 : 896) || image.naturalHeight !== (workshop ? 1000 : 512)) return false;
      }
      return positions.size === items.length;
    }""")
    dialog.get_by_label("図鑑を選択").select_option("cuisine")
    dialog.get_by_label("図鑑を検索").fill("オムライス")
    dialog.get_by_text("✓ ケチャップオムライス", exact=True).click()
    dialog.get_by_role("button", name="取得履歴を検索").click()
    assert dialog.get_by_text("1件の確定記録", exact=True).is_visible()
    dialog.get_by_text("ケチャップオムライス 完成", exact=True).click()
    assert dialog.get_by_text("消費 ケチャップ×1", exact=False).is_visible()
    dialog.get_by_role("button", name="図鑑項目の指定を解除").click()
    dialog.get_by_label("履歴種別").select_option("process")
    assert dialog.get_by_text("1件の確定記録", exact=True).is_visible()
    dialog.get_by_label("日記の集計期間").select_option("week")
    assert dialog.get_by_text("試遊（実績ではない）", exact=False).is_visible()
    dialog.get_by_role("button", name="実際の森", exact=True).click()
    dialog.get_by_role("button", name="森を開始・学習報酬を受け取る", exact=True).click()
    dialog.get_by_text("学習報酬を確認しました", exact=True).wait_for()
    dialog.get_by_text("収穫権：0回", exact=True).wait_for()
    # The actual external timer is controlled with a synthetic clock, not injected
    # game credits; the exercise verifies persistent IDB state and reload.
    dialog.get_by_role("button", name="タイマー", exact=True).click()
    page.evaluate("window.groveClock = Date.now()-26*60000; Date.now = () => window.groveClock")
    dialog.get_by_text("学習を開始（アプリ移動後も継続）", exact=True).click()
    page.wait_for_function(
        "document.querySelector('#nx-roadmap-launch').classList.contains('is-running')"
    )
    page.evaluate("window.groveClock += 26*60000")
    page.once("dialog", lambda prompt: prompt.accept())
    dialog.get_by_text("停止・登録", exact=True).click()
    dialog.get_by_text("学習時間を保存しました", exact=True).wait_for()
    dialog.get_by_role("button", name="森で遊ぶ", exact=True).click()
    dialog.get_by_role("button", name="確定した学習報酬を確認", exact=True).click()
    dialog.get_by_text("収穫権：1回", exact=True).wait_for()
    # Only one minute has accrued after the first 25-minute milestone.
    # Real elapsed wall time and reopening the screen must not mature a plant.
    growing = dialog.locator(".nx-grove-tree-hit[data-growth-stage='0']")
    assert growing.count() == 1
    growing.click()
    assert dialog.get_by_text("種・苗・あと学習 24分", exact=True).is_visible()
    assert dialog.locator(".nx-grove-harvest").is_disabled()
    page.reload(wait_until="domcontentloaded")
    launch.wait_for(timeout=30000)
    launch.click()
    dialog.get_by_role("button", name="森で遊ぶ", exact=True).click()
    dialog.get_by_text("収穫権：1回", exact=True).wait_for()
    dialog.get_by_role("button", name="確定した学習報酬を確認", exact=True).click()
    dialog.get_by_text("学習報酬を確認しました", exact=True).wait_for()
    dialog.get_by_text("収穫権：1回", exact=True).wait_for()
    assert dialog.locator(".nx-grove-tree-hit[data-growth-stage='0']").count() == 1
    assert dialog.bounding_box()["width"] <= width
    page.once("dialog", lambda prompt: prompt.accept())
    dialog.get_by_role("button", name="筋トレを記録（自己申告）", exact=True).click()
    dialog.get_by_text("森の記録を保存しました", exact=True).wait_for()
    dialog.get_by_role("button", name="運動ログ", exact=True).click()
    assert dialog.get_by_text("運動 1件　・　動物 1匹").is_visible()
    dialog.get_by_role("button", name="森へ戻る").click()
    dialog.get_by_role("button", name="樹木図鑑", exact=True).click()
    assert dialog.get_by_text("累計 1本", exact=False).is_visible()
    # Export the actual confirmed forest, never the demo. Re-import on an
    # isolated fresh browser context and verify the exact same snapshot.
    dialog.get_by_role("button", name="学習履歴", exact=True).click()
    with page.expect_download() as downloaded:
        dialog.get_by_text("森を完全バックアップ（JSON）", exact=True).click()
    payload = downloaded.value.path().read_bytes()
    original = json.loads(payload)
    assert original["data"]["grove"]["ecosystem"]["earnedTrees"] == 1
    assert len(original["data"]["grove"]["ecosystem"]["animals"]) == 1
    other = browser.new_context(viewport={"width": width, "height": 850}, service_workers="block")
    other.route("**/*", serve_local)
    new_page = other.new_page()
    new_page.goto(ORIGIN, wait_until="domcontentloaded")
    new_page.locator("#nx-roadmap-launch").click(timeout=30000)
    destination = new_page.locator("#nx-roadmap-dialog")
    destination.get_by_role("button", name="学習履歴", exact=True).click()
    for _ in range(2):
        destination.get_by_label("森の完全バックアップJSON").set_input_files(
            {"name": "forest.json", "mimeType": "application/json", "buffer": payload}
        )
        new_page.once("dialog", lambda prompt: prompt.accept())
        destination.get_by_role("button", name="森を完全復元", exact=True).click()
        destination.get_by_text("森の完全復元を確認しました", exact=True).wait_for()
    with new_page.expect_download() as repeated:
        destination.get_by_text("森を完全バックアップ（JSON）", exact=True).click()
    restored = json.loads(repeated.value.path().read_bytes())
    assert restored["data"] == original["data"]
    other.close()
    context.close()


def run_kitchen(browser, width):
    context = browser.new_context(viewport={"width": width, "height": 850}, service_workers="block")
    context.route("**/*", serve_local)
    page = context.new_page()
    page.goto(ORIGIN, wait_until="domcontentloaded")
    page.locator("#nx-roadmap-launch").click(timeout=30000)
    dialog = page.locator("#nx-roadmap-dialog")
    dialog.get_by_role("button", name="ひびの森で遊ぶ・試遊", exact=True).click()
    dialog.get_by_role("button", name="試遊の森", exact=True).click()
    dialog.get_by_role("button", name="幻想料理", exact=True).click()
    assert dialog.get_by_role("heading", name="幻想料理", exact=True).is_visible()
    kitchen = dialog.locator(".nx-kitchen")
    assert kitchen.count() == 1
    assert kitchen.get_by_text(
        "幻想料理の収集率（森で調理できる料理） 0/1", exact=False
    ).is_visible()
    assert kitchen.locator(".nx-kitchen-diary").count() == 0
    assert kitchen.locator(".nx-kitchen-recipe").count() == 1
    assert (
        kitchen.get_by_role("button", name="星雲パフェ", exact=True).get_attribute("aria-pressed")
        == "true"
    )
    assert (
        kitchen.locator('.nx-kitchen-recipe[data-game-recipe-id="fantasy-nebula-parfait"]').count()
        == 1
    )
    assert kitchen.get_by_role("combobox", name="料理シリーズ").is_visible()
    kitchen.get_by_role("combobox", name="食材から探す").select_option("tree-material-star-tree")
    assert kitchen.locator(".nx-kitchen-recipe").count() == 1
    assert kitchen.get_by_role("heading", name="星雲パフェ", exact=True).is_visible()
    assert dialog.get_by_text("現実の食材・調理とは無関係です。", exact=False).is_visible()
    assert dialog.locator(".nx-grove-ingredient").count() == 3
    assert dialog.get_by_role("button", name="料理を完成", exact=True).is_disabled()
    image = kitchen.locator(".nx-kitchen-detail .nx-recipe-preview .nx-recipe-generated")
    assert image.is_visible()
    assert image.evaluate("""async element => {
      const image = new Image();
      image.src = getComputedStyle(element).backgroundImage.slice(5,-2);
      await image.decode();
      return image.naturalWidth === 640 && image.naturalHeight === 640
        && getComputedStyle(element).backgroundSize === '100% 100%';
    }""")
    dialog.get_by_role("button", name="森の料理", exact=True).click()
    kitchen = dialog.locator(".nx-kitchen")
    assert kitchen.count() == 1
    assert kitchen.get_by_text(
        "森の料理の収集率（森で調理できる料理） 0/48", exact=False
    ).is_visible()
    assert kitchen.locator(".nx-kitchen-diary").count() == 0
    assert (
        kitchen.locator('.nx-kitchen-recipe[data-game-recipe-id="fantasy-nebula-parfait"]').count()
        == 0
    )
    assert kitchen.locator(".nx-kitchen-grid").count() == 1
    kitchen.get_by_role("combobox", name="料理シリーズ").select_option("main")
    kitchen.get_by_role("combobox", name="食材から探す").select_option("mince")
    assert kitchen.get_by_role("button", name="デミ風ハンバーグ", exact=True).is_visible()
    assert kitchen.locator(".nx-kitchen-detail .nx-recipe-generated").is_visible()
    kitchen.get_by_role("button", name="絞り込み解除").click()
    kitchen.get_by_role("combobox", name="食材から探す").select_option(
        "ingredient-workshop-raw-282"
    )
    assert kitchen.get_by_role("button", name="かぼちゃのポタージュ", exact=True).is_visible()
    assert kitchen.locator(".nx-kitchen-ingredient .nx-material-icon").first.is_visible()
    kitchen.get_by_role("button", name="絞り込み解除").click()
    assert kitchen.get_by_text("130件", exact=False).first.is_visible()
    assert kitchen.locator(".nx-kitchen-recipe img").count() == 0
    kitchen.get_by_role("button", name="ケチャップオムライス", exact=True).click()
    generated = kitchen.locator(".nx-kitchen-detail .nx-recipe-generated")
    assert generated.is_visible()
    assert generated.evaluate("""async element => {
      const image = new Image();
      image.src = getComputedStyle(element).backgroundImage.slice(5,-2);
      await image.decode();
      return image.naturalWidth > 0;
    }""")
    assert kitchen.get_by_text(
        "創作料理の完成イメージ（実際の調理結果ではありません）", exact=True
    ).is_visible()
    assert kitchen.get_by_text("画像は創作イメージです。").is_visible()
    assert kitchen.locator(".nx-kitchen-detail .nx-grove-ingredient").count() == 6
    assert kitchen.locator(".nx-kitchen-detail ol.nx-kitchen-steps li").count() == 3
    real_check = kitchen.locator(".nx-kitchen-real-check")
    real_check.locator("summary").click()
    real_check.get_by_role("checkbox").first.check()
    assert real_check.get_by_text("手持ち確認 1/6", exact=False).is_visible()
    kitchen.get_by_role("combobox", name="食材から探す").select_option("tree-material-chestnut")
    assert kitchen.get_by_role("button", name="栗ご飯", exact=True).is_visible()
    assert kitchen.locator(".nx-kitchen-recipe").count() == 1
    kitchen.get_by_role("button", name="絞り込み解除").click()
    dialog.get_by_role("button", name="おうちレシピ", exact=True).click()
    kitchen = dialog.locator(".nx-kitchen")
    assert kitchen.locator(".nx-kitchen-recipe").count() == 18
    assert kitchen.locator(".nx-kitchen-diary").count() == 1
    assert kitchen.get_by_text("試遊中は写真登録・AI評価を行いません。").is_visible()
    assert kitchen.locator(".nx-kitchen-detail .nx-kitchen-materials").first.is_visible()
    assert kitchen.locator(".nx-kitchen-detail .nx-kitchen-steps").first.is_visible()
    assert (
        kitchen.locator('.nx-kitchen-recipe[data-game-recipe-id="fantasy-nebula-parfait"]').count()
        == 0
    )
    assert kitchen.get_by_text("57件", exact=False).first.is_visible()
    assert kitchen.locator(".nx-kitchen-recipe.is-selected").count() == 1
    assert kitchen.locator(".nx-kitchen-recipe img").count() == 18
    assert kitchen.locator(".nx-kitchen-recipe .nx-recipe-generated").count() == 0
    kitchen.get_by_role("combobox", name="料理シリーズ").select_option("main")
    assert kitchen.get_by_text("44件", exact=False).first.is_visible()
    assert kitchen.locator(".nx-kitchen-recipe").count() == 18
    kitchen.get_by_role("button", name="次のページ").click()
    assert kitchen.locator(".nx-kitchen-recipe").count() == 18
    kitchen.get_by_role("button", name="回鍋肉", exact=True).click()
    detail = kitchen.locator(".nx-kitchen-detail")
    detail.locator("img").evaluate("image => image.decode()")
    assert detail.locator("img").get_attribute("src").endswith("recipe_033.jpg")
    assert (
        detail.get_by_role("link", name="原典の完成写真", exact=False).get_attribute("href")
        == "https://park.ajinomoto.co.jp/recipe/card/704735/"
    )
    kitchen.get_by_role("button", name="次のページ").click()
    assert kitchen.locator(".nx-kitchen-recipe").count() == 8
    kitchen.get_by_role("button", name="白身魚のアクアパッツァ", exact=True).click()
    detail.locator("img").evaluate("image => image.decode()")
    assert detail.locator("img").get_attribute("src").endswith("recipe_056.jpg")
    assert (
        detail.get_by_role("link", name="原典の完成写真", exact=False)
        .get_attribute("href")
        .startswith("https://park.ajinomoto.co.jp/recipe/card/")
    )
    for _ in range(2):
        kitchen.get_by_role("button", name="前のページ").click()
    kitchen.get_by_role("button", name="豚の角煮", exact=True).click()
    kitchen.locator(".nx-kitchen-detail img").evaluate("image => image.decode()")
    assert kitchen.locator(".nx-recipe-generated").count() == 0
    kitchen.get_by_role("button", name="絞り込み解除").click()
    kitchen.get_by_role("button", name="大学芋", exact=True).click()
    detail = kitchen.locator(".nx-kitchen-detail")
    detail.locator("img").evaluate("image => image.decode()")
    assert (
        detail.get_by_role("link", name="Ocdp")
        .get_attribute("href")
        .endswith("Daigaku-imo_002.jpg")
    )
    assert (
        detail.get_by_role("link", name="原典の完成写真", exact=False)
        .get_attribute("href")
        .endswith("/recipe/daigakuimo/")
    )
    kitchen.get_by_role("button", name="サバの味噌煮", exact=True).click()
    kitchen.locator("img").first.scroll_into_view_if_needed()
    kitchen.locator("img").first.evaluate("image => image.decode()")
    assert kitchen.locator("img").first.evaluate("image => image.naturalWidth > 0")
    assert (
        kitchen.get_by_role("link", name="原典の完成写真・レシピ", exact=False)
        .first.get_attribute("href")
        .startswith("https://")
    )
    assert kitchen.evaluate("e => e.scrollWidth <= e.clientWidth + 1")
    kitchen.get_by_role("combobox", name="料理シリーズ").select_option("fish")
    assert kitchen.locator(".nx-kitchen-recipe").count() == 7
    assert kitchen.get_by_role("button", name="サバの味噌煮", exact=True).is_visible()
    kitchen.get_by_role("combobox", name="食材から探す").select_option("salmon_fillet")
    assert kitchen.locator(".nx-kitchen-recipe").count() == 1
    assert (
        kitchen.get_by_role("button", name="鮭のホイル焼き", exact=True).get_attribute(
            "aria-pressed"
        )
        == "true"
    )
    kitchen.get_by_role("button", name="絞り込み解除").click()
    kitchen.get_by_role("button", name="鶏の照り焼き", exact=True).click()
    assert (
        kitchen.get_by_role("button", name="鶏の照り焼き", exact=True).get_attribute("aria-pressed")
        == "true"
    )
    assert kitchen.locator(".nx-kitchen-recipe.is-selected").count() == 1
    detail = kitchen.locator(".nx-kitchen-detail")
    assert detail.locator(".nx-kitchen-ingredient .nx-material-icon").first.is_visible()
    assert detail.get_by_role("button", name="森でこの料理を完成").is_disabled()
    detail.get_by_role("button", name="＋ 作りたい", exact=True).click()
    detail.get_by_role("checkbox").first.check()
    assert detail.get_by_text("手持ち確認 1/5", exact=False).is_visible()
    kitchen.get_by_role("button", name="作りたい", exact=True).click()
    assert kitchen.locator(".nx-kitchen-recipe").count() == 1
    dialog.get_by_role("button", name="森・動物", exact=True).click()
    dialog.get_by_role("button", name="おうちレシピ", exact=True).click()
    assert detail.get_by_role("checkbox").first.is_checked()
    assert detail.get_by_role("button", name="作りたい ✓", exact=True).is_visible()
    assert page.evaluate(
        "Object.keys(localStorage).every(k => !k.startsWith('nexus-grove-real-kitchen:'))"
    )
    context.close()


def run_cuisine_tablet(browser):
    context = browser.new_context(
        viewport={"width": 820, "height": 1180}, service_workers="block", has_touch=True
    )
    context.route("**/*", serve_local)
    page = context.new_page()
    page.goto(ORIGIN, wait_until="domcontentloaded")
    page.locator("#nx-roadmap-launch").click(timeout=30000)
    dialog = page.locator("#nx-roadmap-dialog")
    dialog.get_by_role("button", name="ひびの森で遊ぶ・試遊", exact=True).click()
    dialog.get_by_role("button", name="試遊の森", exact=True).click()
    for name in ("森の料理", "おうちレシピ", "幻想料理"):
        dialog.get_by_role("button", name=name, exact=True).click()
        kitchen = dialog.locator(".nx-kitchen")
        detail = kitchen.locator(".nx-kitchen-detail")
        assert kitchen.locator(".nx-kitchen-layout").count() == 1
        assert kitchen.locator(".nx-kitchen-grid").count() == 1
        assert detail.locator(".nx-kitchen-materials").first.is_visible()
        assert detail.locator(".nx-kitchen-steps").first.is_visible()
        assert kitchen.evaluate("e => e.scrollWidth <= e.clientWidth + 1")
        assert detail.evaluate("e => e.scrollWidth <= e.clientWidth + 1")
    context.close()


def run_kitchen_diary(browser, width):
    # Actual IndexedDB and resized JPEG; provider is a deterministic fixture.
    context = browser.new_context(viewport={"width": width, "height": 850}, service_workers="block")
    context.route("**/*", serve_local)
    page = context.new_page()
    page.route(
        ORIGIN + "/diary-test",
        lambda route: route.fulfill(content_type="text/html", body='<main id="app"></main>'),
    )
    page.goto(ORIGIN + "/diary-test")
    page.evaluate("""async () => {
      const { kitchenDiary } = await import('/frontend/study/grove-kitchen-diary.mjs');
      let scope = 'account-a';
      window.portalDiscoveryContext = () => ({ scope });
      window.calls = 0;
      window.portalAskDiscovery = async (requestedScope, payload) => {
        if (requestedScope !== scope || payload.profile !== 'kitchen_photo' ||
            !payload.image.startsWith('/9j/') || payload.image.length > 480000) throw Error('invalid fixture request');
        window.calls++;
        return {profile: 'kitchen_photo', recipeId: payload.recipeId, answer: {
          suitable: true, scores: {recipe:25,presentation:25,appetite:25,photography:23},
          impression:'彩りが良い', advice:'光を工夫'
        }};
      };
      const node = (tag, value='', style='') => {
        const el = document.createElement(tag); el.textContent = value; el.className = style; return el;
      };
      const button = (value, action, disabled=false) => {
        const el=node('button',value); el.disabled=disabled; el.onclick=action; return el;
      };
      window.renderDiary = (nextScope) => {
        scope=nextScope;
        const root=document.querySelector('#app');
        const summary=node('p'); summary.id='progress';
        root.replaceChildren(summary,kitchenDiary({scope,demo:false,recipe:{id:'recipe_001',name:'料理'},
          recipeIds:['recipe_001','recipe_002'],node,button,summary}));
      };
      renderDiary(scope);
    }""")
    page.get_by_text("料理写真登録 0/2", exact=False).wait_for()
    page.get_by_label("料理写真").set_input_files(str(ROOT / "assets/grove-kitchen/recipe_001.jpg"))
    page.get_by_role("button", name="写真を登録", exact=True).click()
    page.get_by_role("button", name="AIに写真を評価してもらう").wait_for()
    assert page.evaluate("calls") == 0
    assert "1/2（50%）" in page.locator("#progress").inner_text()
    page.once("dialog", lambda prompt: prompt.accept())
    page.get_by_role("button", name="AIに写真を評価してもらう").click()
    page.get_by_text("SSS ｜ 98/100点", exact=True).wait_for()
    assert page.evaluate("calls") == 1
    assert page.locator("#progress").inner_text().count("1/2（50%）") == 2
    assert page.get_by_role("button", name="もう一度AI評価").is_enabled()
    page.evaluate("renderDiary('account-b')")
    page.get_by_text("まだ写真がありません。").wait_for()
    assert "0/2（0%）" in page.locator("#progress").inner_text()
    page.evaluate("renderDiary('account-a')")
    page.get_by_text("SSS ｜ 98/100点", exact=True).wait_for()
    assert page.locator("img").evaluate(
        "async image => { await image.decode(); return image.naturalWidth > 0; }"
    )
    assert page.evaluate("calls") == 1
    page.once("dialog", lambda prompt: prompt.accept())
    page.get_by_role("button", name="もう一度AI評価").click()
    page.get_by_text("この料理の最高得点 98点（SSS）").wait_for()
    page.get_by_text("SSS ｜ 98/100点", exact=True).nth(1).wait_for()
    page.locator("summary").click()
    password = page.get_by_label("バックアップ用パスワード")
    password.fill("synthetic-test-key")
    with page.expect_download() as download:
        page.get_by_text("暗号化して保存").click()
    archive = download.value.path()
    assert b"data:image" not in archive.read_bytes()
    page.once("dialog", lambda prompt: prompt.accept())
    page.get_by_role("button", name="この記録を削除").click()
    page.get_by_text("まだ写真がありません。").wait_for()
    assert "0/2（0%）" in page.locator("#progress").inner_text()
    password.fill("synthetic-test-key")
    page.get_by_label("復元ファイル").set_input_files(archive)
    page.once("dialog", lambda prompt: prompt.accept())
    page.get_by_text("不足分を復元").click()
    page.get_by_text("SSS ｜ 98/100点", exact=True).nth(1).wait_for()
    assert page.evaluate("calls") == 2
    page.evaluate("renderDiary('account-b')")
    page.locator("summary").click()
    password.fill("synthetic-test-key")
    page.get_by_label("復元ファイル").set_input_files(archive)
    page.get_by_text("不足分を復元").click()
    page.get_by_text("処理できません。", exact=False).wait_for()
    assert page.locator("img").count() == 0
    context.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--engine", choices=("chromium", "webkit"), default="chromium")
    parser.add_argument("--executable-path", default=None)
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = getattr(playwright, args.engine).launch(executable_path=args.executable_path)
        for viewport_width in (390, 1280):
            run_exam_countdown(browser, viewport_width)
            run_browser(browser, viewport_width)
            run_mini_timer(browser, viewport_width)
            run_grove(browser, viewport_width)
            run_kitchen(browser, viewport_width)
            run_kitchen_diary(browser, viewport_width)
            print(
                f"{args.engine} {viewport_width}px: roadmap, timer, reload, gesture, grove demo, processing and persistence passed"
            )
        run_cuisine_tablet(browser)
        if args.engine == "chromium":
            run_hls_timer(browser)
            run_ipad_timer(browser)
        run_context_regression(browser)
        print(f"{args.engine}: real IDB account switch, zero-hour plan, budget restore passed")
        browser.close()
