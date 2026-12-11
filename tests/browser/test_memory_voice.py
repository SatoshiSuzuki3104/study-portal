"""Check the visible microphone controls with real production markup, no physical microphone."""

from pathlib import Path

from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
HTML = ROOT / "技術資格 Study Portal Ver.2.6.html"


def main():
    document = BeautifulSoup(HTML.read_text(encoding="utf-8"), "html.parser")
    pane = document.find(id="memoryPane")
    assert pane is not None
    del pane["hidden"]
    markup = (
        '<!doctype html><html><head><meta charset="utf-8">'
        + "".join(str(style) for style in document.head.find_all("style"))
        + "</head><body>"
        + str(pane)
        + "</body></html>"
    )
    url = "https://mock.nexus.test/study-portal/memory.html"
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        page = browser.new_page(viewport={"width": 390, "height": 844})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("**/*", lambda route: route.abort())
        page.route(
            url, lambda route: route.fulfill(content_type="text/html; charset=utf-8", body=markup)
        )
        page.goto(url)
        page.add_style_tag(content=(ROOT / "portal4.css").read_text(encoding="utf-8"))
        page.evaluate("""() => {
            window.confirm = () => true;
            window.SpeechRecognition = class {
                start() {
                    window.mockRecognition = this;
                    this.onstart?.();
                    this.onaudiostart?.();
                }
                stop() {
                    this.onend?.();
                }
                abort() {}
            };
            window.webkitSpeechRecognition = window.SpeechRecognition;
        }""")
        # Real loader, real cognitive script, synthetic network failure on first request.
        memory_url = url.replace("memory.html", "memory.js?v=6.0-voice11")
        requests = []

        def serve_memory(route):
            requests.append(route.request.url)
            if len(requests) == 1:
                route.abort()
            else:
                route.fulfill(
                    content_type="application/javascript",
                    body=(ROOT / "memory.js").read_text(encoding="utf-8"),
                )

        page.route(memory_url, serve_memory)
        page.locator("#memoryPane").evaluate("pane => pane.hidden = true")
        page.add_script_tag(content=(ROOT / "memory-loader.js").read_text(encoding="utf-8"))
        assert requests == []
        assert page.locator("#cognitiveLab").count() == 0
        page.locator("#memoryPane").evaluate("pane => pane.hidden = false")
        retry = page.locator("#memoryPane").get_by_role("button", name="再試行", exact=True)
        retry.wait_for(state="visible")
        assert len(requests) == 1
        retry.click()
        page.locator("#cognitiveLab").wait_for(state="visible")
        page.wait_for_function("!document.getElementById('memoryPane').hasAttribute('aria-busy')")
        assert len(requests) == 2
        page.locator("#memoryPane").evaluate("pane => pane.hidden = true")
        page.locator("#memoryPane").evaluate("pane => pane.hidden = false")
        assert len(requests) == 2
        assert not errors, errors
        assert page.locator("#memResponseBox").is_hidden()
        assert page.locator("#memVoiceQuickRemote").is_visible()
        assert page.locator("#memVoiceQuickRemote").is_enabled()
        assert page.locator("#memVoiceQuickLevel").is_visible()
        assert page.locator("#memVoiceQuickLevel").is_enabled()
        assert page.locator("#memPracticeVoiceTools").is_visible()
        assert page.locator("#memVoiceQuickLocal").count() == 0
        assert page.locator("#memVoiceQuickRemote").text_content().strip() == "マイク入力"
        assert (
            page.locator("#memVoiceQuickRemote").evaluate(
                "node => getComputedStyle(node).backgroundColor"
            )
            == "rgb(8, 127, 91)"
        )
        assert (
            page.locator("#memPracticeVoiceTools button").filter(has_text="マイク入力").count() == 1
        )
        assert page.get_by_role("button", name="日本語音声認識を準備").count() == 0
        assert page.get_by_role("button", name="ブラウザ標準認識", exact=False).count() == 0
        before = page.evaluate("JSON.stringify(localStorage)")
        page.locator("#memVoiceQuickRemote").click()
        assert "マイク接続済み" in page.locator("#memVoiceQuickStatus").inner_text()
        page.evaluate("""() => {
            const result = [{transcript: '一二三'}];
            result.isFinal = false;
            window.mockRecognition.onresult({results: [result]});
        }""")
        assert page.locator("#memVoiceQuickText").input_value() == "一二三"
        page.locator("#memVoiceQuickStop").click()
        assert page.locator("#memVoiceQuickText").input_value() == "一二三"
        assert "残しました" in page.locator("#memVoiceQuickStatus").inner_text()
        assert before == page.evaluate("JSON.stringify(localStorage)")
        assert page.locator("#memResponse").input_value() == ""
        page.locator("#memVoiceQuickRemote").click()
        page.evaluate("""() => {
            window.mockRecognition.stop = () => {};
            const result = [{transcript: "四五六"}];
            result.isFinal = false;
            window.mockRecognition.onresult({results: [result]});
        }""")
        assert page.locator("#memVoiceQuickText").input_value() == "一二三 四五六"
        page.locator("#memVoiceQuickStop").click()
        assert "終了中" in page.locator("#memVoiceQuickStatus").inner_text()
        page.locator("#memVoiceQuickStop").click()
        assert "再試行" in page.locator("#memVoiceQuickStatus").inner_text()
        assert page.locator("#memVoiceQuickText").input_value() == "一二三 四五六"
        page.locator("#memVoiceQuickRemote").click()
        assert "マイク接続済み" in page.locator("#memVoiceQuickStatus").inner_text()
        page.locator("#memVoiceQuickStop").click()
        page.evaluate("""() => {
            window.startCount = 0;
            window.consentCount = 0;
            window.confirm = () => { window.consentCount++; return true; };
            const original = window.SpeechRecognition.prototype.start;
            window.SpeechRecognition.prototype.start = function () {
                window.startCount++;
                original.call(this);
            };
        }""")
        assert page.locator("#memAutoVoice").is_checked()
        page.locator("#memType").select_option("forward")
        page.locator("#memModality").select_option("visual")
        page.locator("#memFixed413").select_option("2")
        page.locator("#memStart").click()
        assert page.locator("#memResponseBox").is_hidden()
        assert page.evaluate("window.startCount") == 0
        page.locator("#memResponseBox").wait_for(state="visible", timeout=5000)
        page.wait_for_function("window.startCount === 1")
        assert page.evaluate("window.consentCount") == 1
        assert "マイク接続済み" in page.locator("#memStatus").inner_text()
        page.locator("#memCancel").click()
        page.locator("#memStart").click()
        page.locator("#memResponseBox").wait_for(state="visible", timeout=5000)
        page.wait_for_function("window.startCount === 2")
        assert page.evaluate("window.consentCount") == 1
        page.locator("#memCancel").click()
        page.locator("#memStart").click()
        page.locator("#memCancel").click()
        page.wait_for_timeout(2300)
        assert page.evaluate("window.startCount") == 2
        page.locator("#memAutoVoice").uncheck()
        page.locator("#memStart").click()
        page.locator("#memResponseBox").wait_for(state="visible", timeout=5000)
        assert page.evaluate("window.startCount") == 2
        # Simulate a cold synthesis engine: Japanese voices appear after the first click.
        page.locator("#memCancel").click()
        page.evaluate("""() => {
            window.ttsCalls = 0;
            window.ttsCancels = 0;
            window.ttsReady = false;
            window.ttsMode = 'normal';
            Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
                paused: false,
                getVoices: () => window.ttsReady ? [{lang:'ja-JP',localService:true}] : [],
                cancel: () => { window.ttsCancels++; },
                speak: u => {
                    window.ttsCalls++;
                    window.lastUtterance = u;
                    if (window.ttsMode === 'silent' && window.ttsCalls === 2) return;
                    u.onstart?.();
                    setTimeout(() => u.onend?.(), 100);
                }
            }});
            window.SpeechSynthesisUtterance = class {
                constructor(text) { this.text = text; }
            };
        }""")
        page.locator("#memModality").select_option("audio")
        page.locator("#memAutoVoice").check()
        page.locator("#memStart").click()
        assert "準備中" in page.locator("#memStatus").inner_text()
        assert page.evaluate("window.ttsCancels") == 0
        page.evaluate("window.ttsReady = true")
        page.locator("#memResponseBox").wait_for(state="visible", timeout=5000)
        assert page.evaluate("window.ttsCalls") == 1
        assert page.evaluate("window.startCount") == 3
        page.locator("#memCancel").click()
        # A silent start is retried automatically, without creating a new problem.
        page.evaluate("window.ttsMode = 'silent'")
        page.locator("#memStart").click()
        page.wait_for_function("window.ttsCalls === 2")
        question = page.evaluate("window.lastUtterance.text")
        page.locator("#memResponseBox").wait_for(state="visible", timeout=9000)
        assert page.evaluate("window.ttsCalls") == 3
        assert page.evaluate("window.lastUtterance.text") == question
        assert page.evaluate("window.startCount") == 4
        page.locator("#memCancel").click()
        page.evaluate("window.ttsReady = false")
        page.locator("#memStart").click()
        page.locator("#memCancel").click()
        page.evaluate("window.ttsReady = true")
        page.wait_for_timeout(400)
        assert page.evaluate("window.ttsCalls") == 3
        assert page.evaluate("window.startCount") == 4
        # One tap on answer check stops capture, retains the answer and records it.
        page.locator("#memModality").select_option("visual")
        page.locator("#memAutoVoice").check()
        page.locator("#memSeriesStart").click()
        page.locator("#memResponseBox").wait_for(state="visible", timeout=5000)
        assert "マイクON" in page.locator("#memVoiceState").inner_text()
        page.evaluate("""() => {
            const result = [{transcript: '一二'}];
            result.isFinal = false;
            window.mockRecognition.onresult({results: [result]});
        }""")
        page.locator("#memReveal").click()
        page.wait_for_function(
            "document.getElementById('memSeriesStatus').textContent.includes('1 / 5問 完了')"
        )
        assert page.locator("#memResponse").input_value() == "一二"
        assert "マイクOFF" in page.locator("#memVoiceState").inner_text()
        page.wait_for_function(
            "document.getElementById('memSeriesStatus').textContent === '連続練習：2 / 5問'",
            timeout=10000,
        )
        page.locator("#memResponseBox").wait_for(state="visible", timeout=5000)
        assert "マイクON" in page.locator("#memVoiceState").inner_text()
        page.evaluate("""() => {
            const result = [{transcript: '三四'}];
            result.isFinal = false;
            window.mockRecognition.onresult({results: [result]});
        }""")
        page.locator("#memSeriesStop").click()
        assert page.locator("#memResponseBox").is_visible()
        assert page.locator("#memResponse").input_value() == "三四"
        assert "マイクOFF" in page.locator("#memVoiceState").inner_text()
        page.locator("#memCancel").click()
        page.locator("#memVoiceDiagnostic").click()
        page.wait_for_function(
            "document.getElementById('memVoiceDiagnosticResult').textContent.includes('音声認識API：対応')"
        )
        page.evaluate("""() => {
            Object.defineProperty(window.navigator, 'userAgent', {configurable:true,value:'iPhone'});
            window.confirm = () => true;
        }""")
        page.locator("#memVoiceContinue").check()
        page.locator("#memStart").click()
        page.locator("#memResponseBox").wait_for(state="visible", timeout=5000)
        assert page.evaluate("window.mockRecognition.continuous") is False
        page.evaluate("""() => {
            window.oldRecognition = window.mockRecognition;
            const result = [{transcript:'一二'}];
            result.isFinal = true;
            window.mockRecognition.onresult({results:[result]});
            window.mockRecognition.onend();
        }""")
        page.wait_for_function("window.mockRecognition !== window.oldRecognition")
        assert page.locator("#memResponse").input_value() == "一二"
        page.evaluate("""() => {
            const result = [{transcript:'三四'}];
            result.isFinal = true;
            window.mockRecognition.onresult({results:[result]});
            window.mockRecognition.onend();
        }""")
        page.locator("#memPracticeVoiceTools").get_by_role("button", name="マイク終了").click()
        count = page.evaluate("window.startCount")
        page.wait_for_timeout(600)
        assert page.evaluate("window.startCount") == count
        assert page.locator("#memResponse").input_value() == "一二 三四"
        assert "マイクOFF" in page.locator("#memVoiceState").inner_text()
        # A listening exercise can hide the instruction and restore it without losing the answer.
        oral = page.locator("#cognitiveLab section").filter(
            has=page.get_by_role("heading", name="4｜AI音声実務テスト（試験版）")
        )
        choice = oral.get_by_role("combobox", name="課題", exact=True)
        choice.select_option("work-school-led-v1")
        toggle = page.locator("#cognitiveInstructionVisibility")
        question = oral.get_by_text("今日の15時までに、学校の照明器具台帳", exact=False)
        assert question.is_visible()
        toggle.click()
        assert question.is_hidden()
        oral.get_by_role("textbox", name="音声認識結果／回答（認識誤りを訂正可）").fill(
            "期限は15時です。"
        )
        toggle.click()
        assert question.is_visible()
        assert "期限は15時です。" == oral.locator("textarea").input_value()
        toggle.click()
        choice.select_option("work-generator-v1")
        assert toggle.inner_text() == "課題文を隠す"
        assert oral.get_by_text(
            "明日の午前中までに、庁舎の非常用発電設備", exact=False
        ).is_visible()
        assert oral.locator("textarea").input_value() == ""
        # Delayed autobiographical recall uses a real saved record, never an invented event.
        lab = page.locator("#cognitiveDelayedRecall")
        assert lab.get_by_role("button", name="想起を開始").is_disabled()
        page.evaluate("""() => {
            const t = new Date();
            const day = new Intl.DateTimeFormat('sv-SE', {
                timeZone:'Asia/Tokyo', year:'numeric', month:'2-digit', day:'2-digit'
            }).format(t);
            const source = new Date(day + 'T12:00:00Z');
            source.setUTCDate(source.getUTCDate() - 8);
            const key = source.toISOString().slice(0, 10);
            localStorage.setItem('nexus.cognitiveLab.v1', JSON.stringify({
                version:1, daily:{[key]:{event:'架空の検証用記録'}}, cards:[], reviews:[]
            }));
            window.dispatchEvent(new StorageEvent('storage', {key:'nexus.cognitiveLab.v1'}));
        }""")
        assert "8日前" in lab.locator("select").inner_text()
        lab.get_by_role("button", name="想起を開始").click()
        assert lab.locator("pre").is_hidden()
        assert "架空の検証用記録" not in lab.inner_text()
        lab.locator("textarea").fill("検証用の回答")
        lab.get_by_role("button", name="記録を表示して照合").click()
        assert lab.locator("pre").inner_text() == "架空の検証用記録"
        assert lab.locator("textarea").evaluate("node => node.readOnly")
        lab.get_by_role("button", name="一部思い出せた").click()
        saved = page.evaluate("JSON.parse(localStorage.getItem('nexus.cognitiveLab.v1'))")
        assert len(saved["eventRecallReviews"]) == 1
        assert saved["eventRecallReviews"][0]["interval"] == 8
        assert saved["eventRecallReviews"][0]["score"] == 0.5
        assert "検証用の回答" not in str(saved)
        assert "7〜13日：50%（1回）" in lab.inner_text()
        assert lab.get_by_role("button", name="想起を開始").is_disabled()
        assert lab.locator("pre").is_hidden()
        # Explanations can be practiced without a running AI gateway.
        oral = page.locator("#cognitiveOralPractice")
        oral.get_by_role("combobox", name="課題", exact=True).select_option("summary-lighting-v1")
        review = oral.get_by_role("button", name="自分で答え合わせ（AI不要）")
        result = page.locator("#cognitiveOralSelfResult")
        review.click()
        assert result.locator("select").count() == 0
        answer = oral.get_by_role("textbox", name="音声認識結果／回答（認識誤りを訂正可）")
        answer.fill("120台中12台が不点灯です。")
        review.click()
        assert result.locator("select").count() == 5
        save = result.get_by_role("button", name="自己評価を記録")
        save.click()
        assert "すべての項目を評価" in result.inner_text()
        for select in result.locator("select").all():
            select.select_option("1")
        save.click()
        assert save.is_disabled()
        saved = page.evaluate("JSON.parse(localStorage.getItem('nexus.cognitiveLab.v1'))")
        assert saved["oralSelfReviews"][0]["points"] == 5
        assert saved["oralSelfReviews"][0]["max"] == 10
        assert "120台中12台が不点灯です。" not in str(saved)
        assert "oralReviews" not in saved
        result.get_by_role("button", name="照合を閉じる").click()
        review.click()
        assert result.locator("select").count() == 0
        assert "記録済み" in oral.inner_text()
        answer.fill("別の回答")
        assert result.locator("select").count() == 0
        review.click()
        assert result.locator("select").count() == 0
        saved = page.evaluate("JSON.parse(localStorage.getItem('nexus.cognitiveLab.v1'))")
        assert len(saved["oralSelfReviews"]) == 1
        # Recommendations need three comparable self-reviews, not a single attempt.
        priority = page.locator("#cognitivePracticePriority")
        assert "優先候補なし" in priority.inner_text()
        page.evaluate("""() => {
            const key = 'nexus.cognitiveLab.v1';
            const data = JSON.parse(localStorage.getItem(key));
            const first = data.oralSelfReviews[0];
            const sample = {...first, scores:[2,0,2,2,2], points:8};
            data.oralSelfReviews.push(sample, sample);
            localStorage.setItem(key, JSON.stringify(data));
            window.dispatchEvent(new StorageEvent('storage', {key}));
        }""")
        assert "情報の要約・優先順位" in priority.inner_text()
        assert "避難経路付近の3台" in priority.inner_text()
        assert "3回の自己評価" in priority.inner_text()
        priority.get_by_role("button", name="この課題を練習").click()
        assert oral.get_by_role("combobox", name="課題", exact=True).input_value() == (
            "summary-lighting-v1"
        )
        assert answer.input_value() == ""
        page.evaluate("""() => {
            const key = 'nexus.cognitiveLab.v1';
            const data = JSON.parse(localStorage.getItem(key));
            data.oralSelfReviews = data.oralSelfReviews.slice(0,1);
            localStorage.setItem(key, JSON.stringify(data));
            window.dispatchEvent(new StorageEvent('storage', {key}));
        }""")
        # Long-term progress separates first recorded and repeated comparable self-reviews.
        progress = page.locator("#cognitiveOralProgress")
        progress.get_by_role("combobox", name="推移を確認する課題").select_option(
            "summary-lighting-v1"
        )
        assert "50%" in progress.inner_text()
        assert "反復記録なし" in progress.inner_text()
        page.evaluate("""() => {
            const key = 'nexus.cognitiveLab.v1';
            const data = JSON.parse(localStorage.getItem(key));
            const first = data.oralSelfReviews[0];
            data.oralSelfReviews.push(
                {...first, scores:[2,2,2,1,1], points:8},
                {...first, rubricVersion:2, scores:[2,2,2,2,2], points:10},
                {...first, method:'local-ai', scores:[2,2,2,2,2], points:10}
            );
            localStorage.setItem(key, JSON.stringify(data));
            window.dispatchEvent(new StorageEvent('storage', {key}));
        }""")
        assert "最新反復：" in progress.inner_text()
        assert "80%（反復 1回）" in progress.inner_text()
        assert "+30ポイント" in progress.inner_text()
        assert progress.locator("svg").count() == 1
        progress.get_by_role("combobox", name="集計期間").select_option("90")
        assert "期間内の反復：1回" in progress.inner_text()
        # Unseen-in-this-browser transfer tasks are consumed on presentation, not on scoring.
        transfer = page.locator("#cognitiveTransferPractice")
        start_transfer = transfer.get_by_role("button", name="未出題の応用課題を開始")
        assert "未出題 3/3題" in transfer.inner_text()
        start_transfer.click()
        assert start_transfer.is_disabled()
        assert "未出題 2/3題" in transfer.inner_text()
        assert transfer.locator("select").count() == 0
        transfer_answer = transfer.get_by_role("textbox", name="応用課題の回答")
        transfer_answer.fill("照合して報告します。")
        transfer.get_by_role("button", name="回答を確定して照合").click()
        assert transfer_answer.is_disabled()
        assert transfer.locator("select").count() == 5
        for select in transfer.locator("select").all():
            select.select_option("1")
        transfer.get_by_role("button", name="応用課題の自己評価を保存").click()
        assert "応用課題：5/10" in transfer.inner_text()
        saved = page.evaluate("JSON.parse(localStorage.getItem('nexus.cognitiveLab.v1'))")
        assert len(saved["transferReviews"]) == 1
        assert saved["transferReviews"][0]["method"] == "self-transfer"
        assert "照合して報告します。" not in str(saved)
        assert len(saved["oralSelfReviews"]) == 4
        start_transfer.click()
        transfer.get_by_role("button", name="応用課題を中止").click()
        assert "未出題 1/3題｜保存済み 1件" in transfer.inner_text()
        # Import only into an empty store; invalid input cannot overwrite current data.
        import json

        backup = page.evaluate("localStorage.getItem('nexus.cognitiveLab.v1')")
        upload = page.get_by_label("Cognitive LabのバックアップJSON")
        restore = page.get_by_role("button", name="バックアップを復元")
        restore_status = page.locator("#cognitiveRestoreStatus")
        upload.set_input_files(
            {"name": "backup.json", "mimeType": "application/json", "buffer": backup.encode()}
        )
        restore.click()
        page.wait_for_function(
            "document.getElementById('cognitiveRestoreStatus').textContent.includes('既存記録')"
        )
        assert page.evaluate("localStorage.getItem('nexus.cognitiveLab.v1')") == backup
        page.evaluate("localStorage.removeItem('nexus.cognitiveLab.v1')")
        invalid = json.loads(backup)
        invalid["cards"] = [None]
        upload.set_input_files(
            {
                "name": "invalid.json",
                "mimeType": "application/json",
                "buffer": json.dumps(invalid).encode(),
            }
        )
        restore.click()
        page.wait_for_function(
            "document.getElementById('cognitiveRestoreStatus').textContent.includes('形式が不正')"
        )
        assert page.evaluate("localStorage.getItem('nexus.cognitiveLab.v1')") is None
        upload.set_input_files(
            {"name": "backup.json", "mimeType": "application/json", "buffer": backup.encode()}
        )
        restore.click()
        page.wait_for_function(
            "document.getElementById('cognitiveRestoreStatus').textContent.includes('復元しました')"
        )
        assert "日常記録 1件" in restore_status.inner_text()
        restored = page.evaluate("localStorage.getItem('nexus.cognitiveLab.v1')")
        assert json.loads(restored) == json.loads(backup)
        assert "未出題 1/3題｜保存済み 1件" in transfer.inner_text()
        # Daily suggestions use today's saved status; a timer never starts automatically.
        menu = page.locator("#cognitiveDailyMenu")
        assert "体調未確認" in menu.inner_text()
        page.evaluate("""() => {
            const key = 'nexus.cognitiveLab.v1';
            const v = JSON.parse(localStorage.getItem(key));
            const day = new Intl.DateTimeFormat('sv-SE', {
                timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'
            }).format(new Date());
            v.daily[day] = {fatigue:8,worsening:'no'};
            localStorage.setItem(key, JSON.stringify(v));
            window.dispatchEvent(new StorageEvent('storage', {key}));
        }""")
        assert "休止を優先" in menu.inner_text()
        assert "計測中" not in menu.inner_text()
        menu.get_by_role("button", name="計測開始・再開").click()
        assert "計測中" in menu.inner_text()
        page.wait_for_timeout(1200)
        menu.get_by_role("button", name="計測を一時停止").click()
        assert "停止中" in menu.inner_text()
        menu.get_by_role("button", name="練習時間を保存").click()
        saved = page.evaluate("JSON.parse(localStorage.getItem('nexus.cognitiveLab.v1'))")
        assert len(saved["practiceTimeReviews"]) == 1
        assert saved["practiceTimeReviews"][0]["seconds"] >= 1
        assert menu.get_by_role("button", name="練習時間を保存").is_disabled()
        assert "今日の計測記録：1件" in menu.inner_text()
        assert not errors, errors
        browser.close()


if __name__ == "__main__":
    main()
