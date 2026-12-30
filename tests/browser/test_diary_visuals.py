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
        page = browser.new_page(has_touch=True, viewport={"width": 390, "height": 844})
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
        page.evaluate("window.storageOK = true")
        page.locator("#diary418Metric").select_option("all")
        page.evaluate("diary418Render()")
        chart = page.locator("#diary418Chart")
        assert chart.locator("select").count() == 0
        stress = chart.get_by_role("button", name="ストレス", exact=True)
        stress.click()
        assert stress.get_attribute("aria-pressed") == "true"
        strip = chart.locator("rect[fill-opacity]")
        strip.scroll_into_view_if_needed()
        box = strip.bounding_box()
        x = box["x"] + box["width"] / 2
        y = box["y"] + box["height"] / 2
        client = page.context.new_cdp_session(page)

        def touch(kind, points):
            client.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": points})

        touch("touchStart", [{"x": x, "y": y}])
        touch("touchMove", [{"x": x - 50, "y": box["y"]}])
        chart.get_by_text("10 / 10").wait_for(timeout=3000)
        assert "ストレス 10 / 10" in chart.locator("strong").inner_text()
        assert chart.locator("circle[cy='35']").count() == 1
        assert page.evaluate("state.diaryStudy.items") == rows
        touch("touchEnd", [])
        page.wait_for_function(
            "date => state.diaryStudy.items[date].self.stress === 10", arg=dates[0]
        )
        rows[dates[0]]["self"]["stress"] = 10
        saved = page.evaluate("state.diaryStudy.items")
        assert saved[dates[0]].pop("updated")
        assert saved == rows
        page.evaluate("date => {delete state.diaryStudy.items[date]; diary418Render()}", dates[0])
        strip.scroll_into_view_if_needed()
        box = strip.bounding_box()
        page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        page.mouse.down()
        page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] - 1)
        page.mouse.up()
        assert page.evaluate("date => state.diaryStudy.items[date].self", dates[0]) == {"stress": 0}
        assert "0 / 10" in chart.inner_text()
        joy = chart.get_by_role("button", name="楽しさ", exact=True)
        joy.scroll_into_view_if_needed()
        button = joy.bounding_box()
        x, y = button["x"] + 12, button["y"] + 15
        touch("touchStart", [{"x": x, "y": y}])
        touch("touchMove", [{"x": x, "y": y - 24}])
        chart.get_by_text("楽しさ 7 / 10").wait_for(timeout=3000)
        touch("touchEnd", [])
        page.wait_for_function("d => state.diaryStudy.items[d].self.joy === 7", arg=dates[0])
        strip.scroll_into_view_if_needed()
        box = strip.bounding_box()
        x = box["x"] - box["width"] / 2
        y = box["y"] + box["height"] / 2
        touch("touchStart", [{"x": x, "y": y}])
        touch("touchMove", [{"x": x - 60, "y": box["y"]}])
        chart.get_by_text(dates[1] + "　楽しさ 10 / 10").wait_for(timeout=3000)
        assert page.evaluate("d => state.diaryStudy.items[d]", dates[1]) == rows[dates[1]]
        touch("touchEnd", [])
        page.wait_for_function("d => state.diaryStudy.items[d].self.joy === 10", arg=dates[1])
        rows[dates[1]]["self"]["joy"] = 10
        yesterday = page.evaluate("d => state.diaryStudy.items[d]", dates[1])
        assert yesterday.pop("updated")
        assert yesterday == rows[dates[1]]
        assert page.evaluate("d => state.diaryStudy.items[d].self.joy", dates[0]) == 7
        chart.get_by_role("button", name="前日").click()
        past = (today - timedelta(days=2)).isoformat()
        assert past in chart.locator("strong").inner_text()
        button = stress.bounding_box()
        page.mouse.move(button["x"] + 15, button["y"] + 10)
        page.mouse.down()
        page.mouse.move(button["x"] + 15, button["y"] + 34)
        page.mouse.up()
        assert page.evaluate("d => state.diaryStudy.items[d].self", past) == {"stress": 3}
        before = page.evaluate("state.diaryStudy.items")
        box = strip.bounding_box()
        x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        touch("touchStart", [{"x": x, "y": y}])
        touch("touchMove", [{"x": x, "y": box["y"]}])
        chart.get_by_text("ストレス 10 / 10").wait_for(timeout=3000)
        touch("touchCancel", [])
        chart.get_by_text("ストレス 3 / 10").wait_for(timeout=3000)
        assert page.evaluate("state.diaryStudy.items") == before
        browser.close()


if __name__ == "__main__":
    main()
