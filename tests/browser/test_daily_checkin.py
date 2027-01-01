"""Synthetic local records. Block all external traffic."""

from datetime import datetime
from shutil import which

from playwright.sync_api import expect, sync_playwright

from test_storage import serve_portal


def check_daily(page):
    def at(hour):
        page.clock.set_fixed_time(datetime.fromisoformat(f"2026-12-{hour}:00+09:00"))

    at("13T21:59")
    serve_portal(page)
    home = page.locator("#homePane")
    notice = home.get_by_text("昨日（2026-12-12）の日記が未登録です")
    expect(notice).to_be_visible()
    expect(home.locator("textarea")).to_have_count(0)
    page.evaluate("""() => {
      for (let i = 0; i < 12; i++)
        sp32Write('cards', 'id'+i, {key:'den|A|2025|1', q:'質問'+i, a:'解答'+i});
      refreshHomeReview();
    }""")
    alert = home.get_by_text("今日はまだ一問一答を解いていません")
    expect(alert).to_have_count(0)

    def open_night():
        page.evaluate("window.dispatchEvent(new Event('pageshow'))")
        home.locator('[aria-controls="bedtimeReview"]').click()

    at("13T22:00")
    open_night()
    page.evaluate("refreshHomeReview()")
    expect(alert).to_be_visible()
    night = home.locator("#bedtimeReview")
    for i in range(10):
        if i in (1, 9):
            question = night.locator(".sp32Face h3").first.inner_text()
            if i == 1:
                expect(notice).to_be_visible()
                at("14T00:01")
            page.evaluate("portalDB.flush()")
            page.reload()
            open_night()
            expect(night).to_contain_text("途中です")
            expect(night).to_contain_text(f"あと{10 - i}問")
            expect(night.locator(".sp32Face h3").first).to_have_text(question)
            expect(night.locator("article strong")).to_have_count(i)
        night.get_by_text("答えを表示", exact=True).click()
        night.get_by_role("button", name=["理解できた", "間違えた", "分からない"][i % 3]).click()
    expect(night.get_by_text("答えを表示", exact=True)).to_have_count(0)
    expect(night.locator("article strong")).to_have_count(10)
    at("14T03:59")
    page.evaluate("portalDB.flush()")
    page.reload()
    open_night()
    expect(night.locator("article strong")).to_have_count(10)
    expect(alert).to_have_count(0)
    expect(night).not_to_contain_text("途中です")
    page.evaluate("""() => {
      sp32Write('meta', 'den|A|2025|1', {exam:[{q:'過去問テスト', a:'正しい'}]});
      refreshHomeReview();
    }""")
    exam = home.locator("#pastExamReview")
    exam.get_by_text("答えを表示", exact=True).click()
    exam.get_by_role("button", name="理解してる", exact=True).click()
    expect(night.locator("article").filter(has_text="過去問テスト").locator("strong")).to_have_text(
        "正しい"
    )
    expect(notice).to_be_visible()
    at("14T04:00")
    page.evaluate("window.dispatchEvent(new Event('pageshow')); refreshHomeReview()")
    expect(night).to_be_hidden()
    notice = home.get_by_text("昨日（2026-12-13）の日記が未登録です")
    expect(notice).to_be_visible()
    page.evaluate(
        "state.diaryStudy.items['2026-12-13'] = {date: '2026-12-13'}; refreshHomeReview()"
    )
    expect(notice).to_be_hidden()

    # A daytime rating counts even without a saved bedtime deck.
    at("14T12:00")
    page.evaluate("recordCardReview('id0', '分からない')")
    at("14T22:00")
    page.evaluate("portalDB.flush()")
    page.reload()
    open_night()
    expect(night).to_contain_text("あと9問")
    for i in range(9):
        expect(night.locator(".sp32Face h3").first).not_to_have_text("質問0")
        night.get_by_text("答えを表示", exact=True).click()
        night.get_by_role("button", name="理解できた").click()
        if i == 0:
            page.evaluate("portalDB.flush()")
            page.reload()
            open_night()
            expect(night).to_contain_text("あと8問")
    expect(night.locator("article strong")).to_have_count(10)
    expect(night.get_by_text("答えを表示", exact=True)).to_have_count(0)

    at("15T12:00")
    page.evaluate("for (let i = 0; i < 10; i++) recordCardReview('id'+i, '理解できた')")
    at("15T22:00")
    page.evaluate("portalDB.flush()")
    page.reload()
    open_night()
    expect(night.locator("article strong")).to_have_count(10)
    expect(night).not_to_contain_text("途中です")


def check_score_only(page):
    page.clock.set_fixed_time(datetime.fromisoformat("2026-12-31T19:00:00+09:00"))
    serve_portal(page)
    sliders = page.locator("#homeTodo").get_by_role("slider")
    sliders.nth(0).press("Home")
    sliders.nth(1).click()
    sliders.nth(2).press("End")
    scores = {"mood": 0, "fulfillment": 5, "joy": 10}
    record = "state.diaryStudy.items['2026-12-31']"
    assert page.evaluate(record + ".self") == scores
    page.clock.set_fixed_time(datetime.fromisoformat("2027-01-01T10:00:00+09:00"))
    page.reload()
    notice = page.get_by_text("昨日（2026-12-31）の日記が未登録です")
    expect(notice).to_be_visible()
    page.on("dialog", lambda dialog: dialog.accept())
    for body in ("本文", "更新した本文"):
        page.evaluate(
            """body => {
          const row = {date:'2026-12-31', verified:true, coverage:'合成テスト', questions:[],
            summary:{one:body, five:Array(5).fill(body), ten:Array(10).fill(body), full:body}};
          diary418Commit({url:'https://chatgpt.com/c/mock', meta:{
            type:'dailyDiary', version:1, mode:'explain', rows:[row]}});
          refreshHomeReview();
        }""",
            body,
        )
        expect(notice).to_be_hidden()
        assert page.evaluate(record + ".summary.full") == body
        assert page.evaluate(record + ".self") == scores
    page.evaluate(record + ".deleted = true; refreshHomeReview()")
    expect(notice).to_be_visible()
    page.evaluate(record + ".deleted = false; refreshHomeReview()")
    expect(notice).to_be_hidden()
    assert page.evaluate(record + ".self") == scores


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=which("chromium"))
        check_daily(
            browser.new_page(service_workers="block", viewport={"width": 390, "height": 844})
        )
        check_score_only(
            browser.new_page(service_workers="block", viewport={"width": 390, "height": 844})
        )
        browser.close()
