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
        page.add_script_tag(content=(ROOT / "memory.js").read_text(encoding="utf-8"))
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
        assert not errors, errors
        browser.close()


if __name__ == "__main__":
    main()
