"""Regression coverage for diary text emphasis and all-metrics chart mode."""

from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
HTML = ROOT / "技術資格 Study Portal Ver.2.6.html"


def main():
    document = BeautifulSoup(HTML.read_text(encoding="utf-8"), "html.parser")
    pane = document.find(id="diary418Pane")
    assert pane is not None
    pane.attrs.pop("hidden", None)
    markup = (
        '<!doctype html><html lang="ja"><head><meta charset="utf-8">'
        + "".join(str(style) for style in document.head.find_all("style"))
        + "</head><body>"
        + str(pane)
        + "</body></html>"
    )
    today = datetime.now(ZoneInfo("Asia/Tokyo")).date()
    dates = [today.isoformat(), (today - timedelta(days=1)).isoformat()]
    metrics = [
        "mood",
        "fulfillment",
        "joy",
        "calm",
        "energy",
        "fatigue",
        "stress",
        "curiosity",
        "focus",
        "rest",
        "connection",
        "hope",
    ]
    rows = {}
    for offset, date in enumerate(dates):
        rows[date] = {
            "date": date,
            "summary": {
                "one": "重要な改善を完了。PR #595 を確認。",
                "five": ["重要な改善を完了。"] * 5,
                "ten": ["重要な改善を完了。"] * 10,
                "full": "重要な改善を完了。",
            },
            "coverage": "確認範囲：PR #595、2件。",
            "questions": ["PR #595 の不具合修正を確認"],
            "good": ["プログラミング作業を進めた"],
            "bad": ["ハードディスクの故障"],
            "tomorrow": ["配送状況を確認する"],
            "scores": {
                key: {"value": 4 + offset, "reason": "本人の記述に基づく根拠"} for key in metrics
            },
            "self": {key: 5 + offset for key in metrics},
            "revisions": [],
            "url": "",
        }

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        page = browser.new_page(viewport={"width": 390, "height": 844})
        page.route("**/*", lambda route: route.fulfill(body=markup, content_type="text/html"))
        page.goto("https://diary.test/")
        page.evaluate(
            """(rows) => {
                window.$ = (id) => document.getElementById(id);
                window.el = (tag, value = '', className = '') => {
                    const node = document.createElement(tag);
                    if (value !== '') node.textContent = String(value);
                    if (className) node.className = className;
                    return node;
                };
                window.state = { diaryStudy: { items: rows } };
                window.text417Map = (value) => value && typeof value === 'object' ? { ...value } : {};
                window.sp47Conversation = () => false;
                window.sp40Conversation = () => false;
                window.sp40Highlight = () => {};
                window.persist = () => {};
                window.storageOK = true;
                window.portalDB = {flush: () => new Promise(resolve => {window.finishWrite = resolve;})};
                window.copyGenreText = () => {};
            }""",
            rows,
        )
        page.add_script_tag(path=str(ROOT / "diary418.js"))
        page.evaluate("diary418Render()")
        assert page.locator("#diary418Metric").input_value() == "all"
        assert page.locator("#diary418Chart svg circle").count() == 48
        assert (
            page.locator("#diary418Chart .diary418-chart-legend > .diary418-legend-item").count()
            == 12
        )
        assert "全12項目" in page.locator("#diary418Stats").inner_text()
        # The good/bad/tomorrow entries are inside the second collapsed details block.
        page.locator("#diary418List details").nth(1).evaluate("node => node.open = true")
        assert "良：" in page.locator(".diary418-kind-good").first.inner_text()
        assert page.locator(".diary418-kind-bad").count() == 2
        assert page.locator(".diary418-kind-bad strong").count() == 4
        assert page.locator(".diary418-kind-next").count() == 2
        assert page.locator(".diary418-kind-next strong").count() == 4
        assert page.locator(".diary418-highlight-risk").count() >= 1
        assert page.locator(".diary418-highlight-success").count() >= 1
        assert page.locator(".diary418-highlight-meta").count() >= 1
        page.locator("#diary418Source").select_option("self")
        page.evaluate("diary418Render()")
        assert page.locator("#diary418Chart svg circle").count() == 24
        assert "AI推定" not in page.locator("#diary418Chart .diary418-chart-legend").inner_text()
        page.locator("#diary418Source").select_option("ai")
        page.evaluate("diary418Render()")
        assert page.locator("#diary418Chart svg circle").count() == 24
        assert "自己評価" not in page.locator("#diary418Chart .diary418-chart-legend").inner_text()
        page.locator("#diary418Source").select_option("both")
        page.evaluate("diary418Render()")
        page.locator("#diary418Metric").select_option("mood")
        page.evaluate("diary418Render()")
        assert page.locator("#diary418Chart .diary418-chart-legend").count() == 0
        assert page.locator("#diary418Chart svg circle").count() == 4
        assert page.locator("#diary418List .diary418-kind-good").count() == 2
        milestones = page.locator("#chronicleMilestones")
        milestones.locator("summary").click()
        milestones.get_by_label("出来事").fill("合成テスト")
        milestones.get_by_role("button", name="重要な出来事を登録").click()
        assert milestones.get_by_label("出来事").input_value() == "合成テスト"
        assert milestones.locator("strong").count() == 0
        page.evaluate("window.finishWrite()")
        assert milestones.locator("strong").inner_text() == "合成テスト"
        page.once("dialog", lambda dialog: dialog.accept())
        milestones.get_by_role("button", name="削除").click()
        assert milestones.locator("strong").count() == 1
        page.evaluate("window.finishWrite()")
        assert milestones.locator("strong").count() == 0
        assert page.evaluate("Object.values(state.diaryStudy.milestones)[0].deleted")
        page.evaluate("window.storageOK = false")
        milestones.get_by_label("出来事").fill("再入力不要")
        milestones.get_by_role("button", name="重要な出来事を登録").click()
        assert milestones.get_by_label("出来事").input_value() == "再入力不要"
        assert "保存を確認できません" in milestones.inner_text()
        assert page.evaluate("Object.keys(state.diaryStudy.milestones).length") == 1
        assert page.evaluate("state.diaryStudy.items") == rows
        browser.close()


if __name__ == "__main__":
    main()
