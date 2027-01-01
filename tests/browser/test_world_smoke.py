"""Isolated browser smoke test of the generated world bundle and real markup."""

import base64
import json
import os
from pathlib import Path

from bs4 import BeautifulSoup
from playwright.sync_api import expect, sync_playwright

from check_encyclopedia_cache_update import check_encyclopedia_cache_update
from test_forecast_detail import check_forecast_detail
from test_pwa_worker import world_asset_urls

ROOT = Path(__file__).resolve().parents[2]
HTML = ROOT / "技術資格 Study Portal Ver.2.6.html"


def check_home_review(browser, document):
    """Exercise the actual HOME controls with two synthetic cards and isolated storage."""
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    page.route("**/*", lambda route: route.abort())
    markup = '<main id="homePane">' + str(document.select_one("#homeReview")) + "</main>"
    url = "https://home.test/"
    page.route(url, lambda route: route.fulfill(content_type="text/html", body=markup))
    page.goto(url)
    html = HTML.read_text(encoding="utf-8")
    code = (
        html[html.index("const cardAliasCache") : html.index("const sp32EventCache")]
        + html[html.index("function homeReviewQueue") : html.index("function sp32RenderCards")]
    )
    script = (
        """
        const $ = id => document.getElementById(id);
        const el = (tag, text, cl = "") => Object.assign(document.createElement(tag), {textContent: text, className: cl});
        function answerAction(label, onclick) {
          return Object.assign(el('button', label), {onclick});
        }
        const db = {cards: {x: {key:'x', difficulty:'難問', q:'Q1', a:'A1'}, y: {key:'y', q:'Q2', a:'A2'}}, cardReviews:{}};
        const sp32Events = (name, key) => Object.values(db[name]).filter(e => e.key === key);
        const sp32Read = name => (state.v15?.sp32 || db)[name];
        const sp32Write = (name, key, value) => db[name][key] = value;
        const sp32Id = () => String(Object.keys(db.cardReviews).length);
        let today = '2026-12-26'; const todayJST = () => today;
        const keyMeta = id => ({id, qualification: '資格' + id});
        const activityDateLabel = key => key;
        function sp32CardSchedule(id) {
          const events = Object.values(db.cardReviews).filter(e => e.key === id);
          return sp32Schedule(events, todayJST(), true);
        }
        const state = JSON.parse(localStorage.getItem('fixture') || '{}');
        function persist() { localStorage.setItem('fixture', JSON.stringify(state)); }
        function sp32RenderCards() { refreshHomeReview(); }
        """
        + html[html.index("const sp32Intervals=") : html.index("function sp32Map")]
        + html[html.index("function sp32Shift") : html.index("function sp32Diff")]
        + html[html.index("function sp32Schedule(") : html.index("function sp32ReviewState")]
        + code
        + "refreshHomeReview();"
    )

    page.add_script_tag(content=script)

    def button(name):
        return page.get_by_role("button", name=name, exact=True).last

    hard = page.get_by_role("checkbox", name="難問")
    expect(hard).to_be_hidden()
    csv = page.locator("#homeReview summary").filter(has_text="CSV入出力").last
    expect(button("入力用CSVを出力")).to_be_hidden()
    csv.click()
    expect(button("入力用CSVを出力")).to_be_visible()
    csv.click()
    page.locator("#homeReview summary").filter(has_text="難易度").click()
    hard.uncheck()
    expect(page.get_by_text("Q2", exact=True)).to_be_visible()
    page.locator("#homeReview summary").filter(has_text="資格").last.click()
    qualification = button("資格y")
    qualification.click()
    expect(button("期限到来 0")).to_be_visible()
    page.reload()
    page.add_script_tag(content=script)
    for label in ("資格", "難易度"):
        page.locator("#homeReview summary").filter(has_text=label).last.click()
    expect(hard).not_to_be_checked()
    expect(qualification).to_have_attribute("aria-pressed", "false")
    expect(button("期限到来 0")).to_be_visible()
    hard.check()
    expect(button("期限到来 1")).to_be_visible()
    qualification.click()
    expect(button("期限到来 2")).to_be_visible()
    button("全解除").click()
    expect(button("期限到来 0")).to_be_visible()
    button("全選択").click()
    expect(button("資格x")).to_have_attribute("aria-pressed", "true")
    expect(qualification).to_have_attribute("aria-pressed", "true")
    if page.get_by_text("Q2", exact=True).is_visible():
        button("次へ").click()
    button("次へ").click()
    expect(page.get_by_text("Q2", exact=True)).to_be_visible()
    previous_progress = page.evaluate("state.homeReviewProgress")
    seed = page.evaluate("""() => {
      let seed = 1;
      while (seed === state.homeReviewProgress.seed ||
        homeCardPosition('x', seed) >= homeCardPosition('y', seed)) seed++;
      return seed;
    }""")
    page.reload()
    page.evaluate("seed => { Math.random = () => seed / 4294967296; }", seed)
    page.add_script_tag(content=script)
    expect(page.get_by_text("Q1", exact=True)).to_be_visible()
    assert page.evaluate("state.homeReviewProgress") == previous_progress
    page.evaluate("refreshHomeReview()")
    expect(page.get_by_text("Q1", exact=True)).to_be_visible()
    expect(button("理解してる")).to_be_disabled()
    position = button("理解してる").bounding_box()
    expect(page.locator("#homeReview")).to_contain_text("総閲覧回数 1")
    button("答えを表示").click()
    assert button("理解してる").bounding_box() == position
    expect(page.locator("#homeReview")).to_contain_text("総閲覧回数 1")
    expect(page.get_by_text("A1", exact=True)).to_be_visible()
    page.reload()
    page.add_script_tag(content=script)
    expect(page.get_by_text("A1", exact=True)).to_be_visible()
    expect(button("理解してる")).to_be_enabled()
    button("答えを隠す").click()
    page.reload()
    page.add_script_tag(content=script)
    expect(page.get_by_text("A1", exact=True)).to_have_count(0)
    expect(button("理解してる")).to_be_disabled()
    if page.get_by_text("Q2", exact=True).is_visible():
        button("次へ").click()
    button("答えを表示").click()
    page.evaluate("db.cards.x.a = 'edited'; refreshHomeReview()")
    expect(page.get_by_text("edited", exact=True)).to_have_count(0)
    expect(button("理解してる")).to_be_disabled()
    button("答えを表示").click()
    button("分からない").click()
    expect(page.get_by_text("Q2", exact=True)).to_be_visible()
    button("今日の再挑戦 1").click()
    expect(button("理解してる")).to_be_disabled()
    button("答えを表示").click()
    button("理解してる").click()
    expect(button("今日の再挑戦 0")).to_be_visible()
    expect(button("期限到来 1")).to_be_visible()
    page.evaluate("today = '2026-12-28'; refreshHomeReview()")
    expect(button("期限到来 1")).to_be_visible()
    page.evaluate("today = '2026-12-29'; refreshHomeReview()")
    button("期限到来 2").click()
    expect(page.locator("#homeReview")).to_contain_text("再復習を優先（残り1枚）")
    expect(page.get_by_text("3日ぶりの再復習")).to_be_visible()
    button("答えを表示").click()
    button("理解してる").click()
    expect(page.get_by_text("Q2", exact=True)).to_be_visible()
    page.evaluate("delete db.cardReviews[Object.keys(db.cardReviews).pop()]; refreshHomeReview()")
    button("今日の再挑戦 0").click()
    page.evaluate("today = '2026-12-26'; refreshHomeReview()")
    expect(page.locator("#homeReview")).to_contain_text("今日の復習 1枚")
    page.reload()
    page.add_script_tag(content=script)
    expect(button("今日の再挑戦 0")).to_have_attribute("aria-pressed", "true")
    button("全カード").click()
    if page.get_by_text("Q2", exact=True).is_visible():
        button("次へ").click()
    button("答えを表示").click()
    button("間違えた").click()
    assert page.evaluate("cardStats('x', db.cards.x).解いた回数") == 1
    assert page.evaluate("Object.values(db.cardReviews).map(e => e.result)") == [
        "間違えた",
    ]
    button("今日の再挑戦 1").click()
    expect(button("過去問の一問一答・解説")).to_have_count(0)
    # Synthetic provenance and math fixture; the vendored script is served locally.
    page.route(
        "**/assets/world-encyclopedia/vendor/mathjax/tex-svg-full.js",
        lambda route: route.fulfill(
            path=ROOT / "assets/world-encyclopedia/vendor/mathjax/tex-svg-full.js",
            content_type="application/javascript",
        ),
    )
    page.evaluate(r"""() => {
        const fixture = document.createElement('section');
        fixture.id = 'cardMathFixture';
        fixture.append(cardMathText('div', String.raw`通常文 \(\frac{1}{2}\)`),
            cardMathText('div', String.raw`\(\href{https://example.com}{x}\)`));
        document.body.append(fixture);
        db.cards.x.aiCheckStatus = 'AI確認済み';
        db.cards.x.aiCheckedDate = '2026-12-25';
        fixture.append(el('p', cardCheckLabel(db.cards.x)));
    }""")
    expect(page.locator("#cardMathFixture mjx-container svg")).to_have_count(1, timeout=15000)
    expect(page.locator("#cardMathFixture")).to_contain_text(r"\href")
    expect(page.locator("#cardMathFixture")).to_contain_text("2026年12月25日 AI確認済み")
    # Synthetic exam packet, including a legacy link without stored question text.
    page.add_script_tag(
        content=(
            html[html.index("function sp32CleanMeta") : html.index("function sp32Groups")]
            + """
            const sp32Text = (v,n) => typeof v === 'string' ? v.trim().slice(0,n) : '';
            const chatAnswerUrl = url => url;
            const answerEntries = key => state.answers[key] || [];
            const bindAnswerLink = (a,k,e) => Object.assign(a, {href:e.url});
            const genreFor = () => ({topic:'旧論点'});
            const url = 'https://chatgpt.com/c/mock';
            state.answers = {x:[{url}], y:[{url:url+'2'}]};
            state.v15 = {sp32: db};
            const sp32Data = () => state.v15.sp32;
            db.meta = {};
            const extra = {cards:[
              {kind:'exam',q:'原文の設問',a:'正答'},
              {kind:'reference',q:'電流を求めよ',a:'解説参照'}
            ]};
            sp32Ingest('x',{extra},url,'');
            sp32Ingest('x',{extra},url,'');
            """
        )
    )
    assert page.evaluate("db.meta.x.exam.length") == 2
    page.evaluate("refreshHomeReview()")
    assert page.evaluate("Object.keys(db.cards).length") == 2
    face = page.locator("#pastExamFace")
    if not face.get_by_text("原文の設問", exact=True).is_visible():
        button("次の過去問").click()
    expect(face).to_contain_text("原文の設問")
    face.get_by_text("答えを表示", exact=True).click()
    expect(face.get_by_text("正答")).to_be_visible()
    button("次の過去問").click()
    expect(face).to_contain_text("電流を求めよ（一部省略）")
    expect(face.get_by_text("答えを表示")).to_have_count(0)
    expect(face.get_by_role("link")).to_have_attribute("href", "https://chatgpt.com/c/mock")
    button("次の過去問").click()
    expect(face).to_contain_text("原文の設問")
    button("元の過去問を表示").click()
    expect(face).to_be_visible()
    expect(face).to_contain_text("1 / 2")
    if not face.get_by_text("原文の設問", exact=True).is_visible():
        button("次の過去問").click()
    expect(face).to_contain_text("原文の設問")
    button("前の過去問").click()
    expect(face).to_contain_text("電流を求めよ")
    button("全過去問に戻る").click()
    expect(face).to_contain_text("1 / 2")
    button("元の過去問を表示").click()
    button("全カード").last.click()
    if page.get_by_text("Q1", exact=True).is_visible():
        button("次へ").click()
    expect(face).to_be_visible()
    expect(button("元の過去問を表示")).to_have_count(0)
    exam = page.locator("#pastExamReview")
    exam.locator("summary").filter(has_text="CSV入出力").click()
    with page.expect_download() as download:
        button("全過去問をCSV出力").click()
    csv = download.value.path().read_text(encoding="utf-8-sig")
    assert "旧論点" not in csv
    edited = csv.replace('"原文の設問","正答"', '"編集,設問","新しい答え"')
    upload = {"name": "exam.csv", "mimeType": "text/csv", "buffer": edited.encode()}
    page.once("dialog", lambda prompt: prompt.accept())
    exam.locator("input").set_input_files(upload)
    if not face.get_by_text("編集,設問", exact=True).is_visible():
        button("次の過去問").click()
    expect(face).to_contain_text("編集,設問")
    face.get_by_text("答えを表示", exact=True).click()
    expect(face.get_by_text("新しい答え")).to_be_visible()
    exam.locator("input").set_input_files(upload)
    expect(exam).to_contain_text("登録内容と一致しません")
    page.evaluate("state.v15.sp32.meta.x.exam[0].a = '正しい、誤り'; refreshHomeReview()")
    toggle = face.get_by_text("答えを表示")
    bounds = toggle.bounding_box()
    toggle.click()
    assert bounds == face.get_by_text("答えを隠す").bounding_box()
    expect(face.locator("strong")).to_have_text(["正しい", "誤り"])
    face.get_by_role("button", name="間違えた", exact=True).click()
    exam.get_by_text("今日の再挑戦 1").click()
    expect(face).to_contain_text("編集,設問")
    expect(exam.get_by_role("button", name="シャッフル")).to_be_disabled()
    # The two decks can be shuffled without adding review events.
    page.evaluate("""() => {
      sp32Read('meta').y = {exam: [{q: '別資格の過去問', a: '答え'}]};
      sp32Read('meta').z = {exam: [{q: '過去問のみの資格', a: '答え'}]};
      refreshHomeReview();
    }""")
    exam.get_by_role("button", name="全カード", exact=True).click()
    page.locator("#homeReview summary").filter(has_text="資格").last.click()
    exam.locator("summary").filter(has_text="資格").click()
    shared = page.locator("#homeQualificationFilter")
    shared.locator("summary").click()
    shared.get_by_role("button", name="資格z", exact=True).click()
    expect(exam.locator("summary").filter(has_text="資格")).to_have_text("資格 2 / 3")
    shared.get_by_role("button", name="全選択").click()
    shared.locator("summary").click()
    exam.get_by_role("button", name="資格z", exact=True).click()
    expect(exam.locator("summary").filter(has_text="資格")).to_have_text("資格 2 / 3")
    expect(exam.get_by_role("button", name="資格z")).to_have_attribute("aria-pressed", "false")
    expect(exam.get_by_role("button", name="資格y")).to_have_attribute("aria-pressed", "true")
    exam.get_by_role("button", name="資格y").click()
    expect(qualification).to_have_attribute("aria-pressed", "false")
    expect(face).to_contain_text("1 / 2")
    expect(button("シャッフル")).to_be_disabled()
    exam.get_by_role("button", name="資格y").click()
    exam.locator("summary").filter(has_text="資格").click()
    expect(face).to_contain_text("1 / 3")
    if not face.get_by_text("編集,設問", exact=True).is_visible():
        for _ in range(2):
            face.get_by_role("button", name="次の過去問", exact=True).click()
            if face.get_by_text("編集,設問", exact=True).is_visible():
                break
    face.get_by_role("button", name="答えを表示", exact=True).click()
    reviews = page.evaluate("JSON.stringify(db.cardReviews)")
    page.evaluate("""() => {
      const ids = [examReviewId({key:'x',index:0}), examReviewId({key:'x',index:1}),
        examReviewId({key:'y',index:0})];
      let seed = 1;
      while (ids.every(id => homeCardPosition(ids[0], seed) <= homeCardPosition(id, seed))) seed++;
      const random = Math.random;
      Math.random = () => { Math.random = random; return seed / 4294967296; };
    }""")
    exam.get_by_role("button", name="シャッフル").click()
    expect(face.locator("h3")).not_to_have_text("編集,設問")
    if face.get_by_role("button", name="理解してる", exact=True).count():
        expect(face.get_by_role("button", name="理解してる", exact=True)).to_be_disabled()
    order = []
    for _ in range(3):
        order.append(face.locator("h3").inner_text())
        before = face.locator("h3").inner_text()
        page.evaluate("refreshHomeReview()")
        expect(face.locator("h3")).to_have_text(before)
        face.get_by_role("button", name="次の過去問", exact=True).click()
    assert set(order) == {"編集,設問", "電流を求めよ（一部省略）", "別資格の過去問"}
    assert page.evaluate("JSON.stringify(db.cardReviews)") == reviews
    button("全カード").click()
    button("答えを表示").click()
    before = page.evaluate("state.homeReviewProgress.seed")
    button("シャッフル").click()
    assert page.evaluate("state.homeReviewProgress.seed") != before
    expect(button("理解してる")).to_be_disabled()
    assert page.evaluate("JSON.stringify(db.cardReviews)") == reviews
    exam.locator("summary").filter(has_text="資格").click()
    exam.get_by_role("button", name="全解除").click()
    expect(face).to_contain_text("該当する過去問がありません")
    expect(exam.get_by_role("button", name="シャッフル")).to_be_disabled()
    exam.get_by_role("button", name="全選択").click()
    expect(face).to_contain_text("1 / 4")
    # Real mobile styles and touch input for both decks, including a mirrored swipe.
    styles = html[html.index("#homeReview .homeReviewPad {") : html.index("#pastExamFace p strong")]
    page.add_style_tag(content=styles)
    page.evaluate("""() => {
      db.cardReviews = {};
      state.homeReviewMode = 'due';
      refreshHomeReview();
    }""")
    ai_pad = page.locator("#homeReview > .homeReviewControls .homeReviewPad")
    exam_pad = face.locator(".homeReviewPad")
    expect(ai_pad).to_be_visible()
    expect(ai_pad.locator(".homeReviewSwipe")).to_have_text("フリック")
    expect(ai_pad.locator(".homeReviewGrade")).to_have_count(4)
    expect(page.locator("#homeReview > .sp32Face .homeReviewPad")).to_have_count(0)
    expect(page.locator("#homeReview > .homeReviewControls > .homeReviewGrade")).to_have_count(0)
    assert (
        ai_pad.evaluate("e => getComputedStyle(e.querySelector('.homeReviewSwipe')).touchAction")
        == "none"
    )

    # Pointer events target the real swipe control; cancellation and ambiguous diagonals never grade.
    def flick(pad, dx, dy, cancel=False, real=False):
        control = pad.locator(".homeReviewSwipe")
        if real:
            control.scroll_into_view_if_needed()
            box = control.bounding_box()
            assert box is not None and box["width"] >= 76 and box["height"] >= 76
            x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
            session = page.context.new_cdp_session(page)
            for kind, points in (
                ("touchStart", [{"x": x, "y": y}]),
                ("touchMove", [{"x": x + dx, "y": y + dy}]),
                ("touchEnd", []),
            ):
                session.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": points})
            session.detach()
            return
        event = {
            "pointerId": 1,
            "pointerType": "touch",
            "isPrimary": True,
            "clientX": 100,
            "clientY": 100,
        }
        control.dispatch_event("pointerdown", event)
        control.dispatch_event(
            "pointercancel" if cancel else "pointerup",
            {**event, "clientX": 100 + dx, "clientY": 100 + dy},
        )

    before = page.evaluate("Object.keys(db.cardReviews).length")
    flick(ai_pad, -60, 0)  # Face down: no grading.
    assert page.evaluate("Object.keys(db.cardReviews).length") == before
    # Tapping can scroll the page; compare layout coordinates relative to the toolbar.
    placement = """e => {
      const a = e.getBoundingClientRect(), b = e.parentElement.getBoundingClientRect();
      return [a.x - b.x, a.y - b.y, a.width, a.height];
    }"""
    pad_before = ai_pad.evaluate(placement)
    ai_pad.locator(".homeReviewSwipe").tap()
    expect(button("理解してる")).to_be_enabled()
    assert ai_pad.evaluate(placement) == pad_before
    flick(ai_pad, 60, 60)
    flick(ai_pad, -60, 0, cancel=True)
    assert page.evaluate("Object.keys(db.cardReviews).length") == before
    # Switch both pads together and rate with the mirrored direction.
    ai_pad.locator(".homeReviewHand").click()
    expect(ai_pad).to_have_attribute("data-hand", "left")
    if exam_pad.count():
        expect(exam_pad).to_have_attribute("data-hand", "left")
    question = page.locator("#homeReview > .sp32Face h3").inner_text()
    flick(ai_pad, 60, 0, real=True)
    assert page.evaluate("Object.values(db.cardReviews).at(-1).result") == "理解してる"
    assert page.evaluate("Object.keys(db.cardReviews).length") == before + 1
    expect(page.locator("#homeReview > .sp32Face h3")).not_to_have_text(question)
    expect(button("理解してる")).to_be_disabled()
    expect(button("期限到来 1")).to_be_visible()
    ai_pad.locator(".homeReviewSwipe").tap()
    expect(button("理解してる")).to_be_enabled()
    flick(ai_pad, 0, -60, real=True)
    assert page.evaluate("Object.values(db.cardReviews).at(-1).result") == "今理解"
    expect(button("期限到来 0")).to_be_visible()
    # Grade one past-exam question with the same pad; reference-only rows remain navigable.
    exam.get_by_role("button", name="全カード", exact=True).click()
    for _ in range(4):
        if face.get_by_role("button", name="答えを表示", exact=True).count():
            break
        face.get_by_role("button", name="次の過去問", exact=True).click()
    expect(exam_pad).to_be_visible()
    expect(exam_pad).to_have_attribute("data-hand", "left")
    exam_pad.locator(".homeReviewSwipe").tap()
    flick(exam_pad, 0, 60, real=True)
    assert page.evaluate("Object.values(db.cardReviews).at(-1).result") == "間違えた"
    assert page.evaluate("localStorage.getItem('techStudyPortal.homeReviewHand')") == "left"
    for _ in range(4):
        if exam_pad.count():
            break
        face.get_by_role("button", name="次の過去問", exact=True).click()
    exam_pad.locator(".homeReviewSwipe").tap()
    flick(exam_pad, -60, 0, real=True)
    assert page.evaluate("Object.values(db.cardReviews).at(-1).result") == "分からない"
    diary = (ROOT / "diary418.js").read_text()
    page.add_script_tag(
        content=(
            diary[: diary.index("function diaryVoiceTarget")]
            + """
            const items = {};
            const diary418Data = () => ({items});
            """
            + diary[
                diary.index("function diary418HomeScores") : diary.index(
                    "function diary418ScoreEditor"
                )
            ]
            + "diary418HomeScores(document.body, diaryDefaultDate());"
        )
    )
    sliders = page.get_by_role("slider")
    expect(sliders).to_have_count(12)
    expect(sliders.first).to_have_attribute("aria-valuetext", "未評価")
    sliders.first.click()
    assert page.evaluate("items[diaryDefaultDate()].self") == {"mood": 5}
    sliders.first.press("Home")
    assert page.evaluate("items[diaryDefaultDate()].self") == {"mood": 0}
    sliders.first.press("ArrowRight")
    assert page.evaluate("items[diaryDefaultDate()].self") == {"mood": 1}
    page.close()


def check_command_center(browser, document):
    header = document.select_one("header.nexus-command-center")
    assert header is not None
    markup = (
        "<!doctype html><html><head>"
        + "".join(str(style) for style in document.head.find_all("style"))
        + "</head><body>"
        + str(header)
        + "</body></html>"
    )
    page = browser.new_page(viewport={"width": 1200, "height": 900})
    page.route("**/*", lambda route: route.abort())
    page.set_content(markup)
    page.add_style_tag(content=(ROOT / "portal4.css").read_text(encoding="utf-8"))
    expected = {
        "modeHome": "HOME",
        "modeQual": "技術学習",
        "modePractice": "技術実務",
        "modePaper": "学術探究",
        "modeText": "文献学習",
        "modeDiary": "人生記録",
        "modeIntelligence": "世界知識",
        "modeWorld": "世界観測",
        "modeWorldStats": "世界解析",
        "modeMemory": "認知訓練",
    }
    assert page.locator("#studyModes button").count() == len(expected)
    for button_id, name in expected.items():
        button = page.locator(f"#{button_id}")
        assert button.locator(".nexus-module-name").inner_text() == name
        assert button.locator(".nexus-module-en").inner_text()
        assert button.locator("svg").count() == 1
    assert page.locator("#studyModes [aria-pressed=true]").count() == 1
    for theme in ("dark", "light", "green", "sepia"):
        page.evaluate("theme => document.documentElement.dataset.theme = theme", theme)
        if theme != "dark":
            colors = page.locator("#studyModes button").evaluate_all(
                """buttons => buttons.map(button => ({
                    background: getComputedStyle(button).backgroundColor,
                    border: getComputedStyle(button).borderTopColor,
                    accent: getComputedStyle(button, '::before').backgroundColor
                }))"""
            )
            for field in ("background", "border", "accent"):
                assert len({color[field] for color in colors}) == len(expected), (theme, field)
            active = page.locator("#studyModes [aria-pressed=true]")
            selected_color = active.evaluate("button => getComputedStyle(button).backgroundColor")
            active.evaluate("button => button.setAttribute('aria-pressed', 'false')")
            assert active.count() == 0
            unselected = page.locator("#modeQual")
            normal_color = unselected.evaluate("button => getComputedStyle(button).backgroundColor")
            assert normal_color != selected_color
            unselected.evaluate("button => button.setAttribute('aria-pressed', 'true')")
        for width in (1200, 768, 390, 320):
            page.set_viewport_size({"width": width, "height": 900})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert all(page.locator(f"#{button_id}").is_visible() for button_id in expected)
    page.locator("#modeWorldStats").focus()
    assert page.locator("#modeWorldStats").evaluate("(button) => button.matches(':focus-visible')")
    page.close()


def check_encyclopedia_study_tools(browser):
    page = browser.new_page(viewport={"width": 390, "height": 844})
    page.route("https://fixture.test/**", lambda route: route.fulfill(body="<html></html>"))
    page.goto("https://fixture.test/")
    page.set_content("""<section id="study"><article class="world526-article">
        <section class="world526-chapter"><h3>基本</h3>
        <p>日射と熱収支によって気温が上がる条件を確認します。</p>
        </section><section class="world526-chapter"><h3>応用</h3>
        <p class="world526-key">熱収支の定義を確認しましょう。</p>
        </section></article></section>""")
    script = ROOT / "frontend/encyclopedia/editorial-emphasis.js"
    page.add_script_tag(content=script.read_text(encoding="utf-8"))
    page.evaluate("""() => {
        const root = document.querySelector('#study');
        const entry = {
            metric_id: 'WX.01', title_ja: '最高気温',
            definition: '熱収支によって変化する気温の最大値',
            emphasis: { principle: ['熱収支'], definition: ['気温が上がる'] }
        };
        applyEditorial526(root, entry);
        studyTools526(root, entry);
    }""")
    mode = page.locator(".world526-study-controls select").first
    density = page.locator(".world526-study-controls select").last
    density.select_option("strong")
    assert page.locator("#study").get_attribute("data-editorial-density") == "strong"
    mode.select_option("review")
    assert page.locator(".world526-review-panel").is_visible()
    page.get_by_role("button", name="次の章", exact=True).click()
    assert mode.input_value() == "read"
    assert page.get_by_label("章を選択").input_value() == "1"
    page.get_by_role("button", name="前の章", exact=True).click()
    assert page.get_by_label("章を選択").input_value() == "0"
    mode.select_option("recall")
    word = page.locator(".world526-recall-word").first
    assert word.inner_text() == "••••"
    word.click()
    assert word.get_attribute("aria-expanded") == "true"
    mode.select_option("terms")
    page.locator(".world526-term-word").first.click()
    assert page.locator(".world526-term-panel").is_visible()
    mode.select_option("read")
    assert page.locator(".world526-recall-word").count() == 0
    page.locator(".world526-personal-notes summary").click()
    page.evaluate("""() => {
        const p = document.querySelector('.world526-article p');
        const range = document.createRange();
        range.setStart(p.firstChild, 0);
        range.setEnd(p.firstChild, 2);
        const selection = document.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        [...document.querySelectorAll('button')]
          .find(b => b.textContent === '選択を取得').click();
    }""")
    page.locator(".world526-personal-notes textarea").fill("復習")
    page.get_by_role("button", name="付箋を保存").click()
    assert page.locator(".world526-personal-mark").count() > 0
    assert "復習" in page.locator(".world526-note-item").inner_text()
    page.get_by_role("button", name="削除", exact=True).click()
    assert page.locator(".world526-personal-mark").count() == 0
    page.close()


def check_encyclopedia_click_affordance(browser):
    """Use the real styles with a representative static/interactive indicator fixture."""
    source = (ROOT / "frontend/encyclopedia/encyclopedia.template.js").read_text(encoding="utf-8")
    page = browser.new_page(viewport={"width": 1200, "height": 900})
    page.route("**/*", lambda route: route.abort())
    page.set_content("""<div class="world523-dialog">
        <main class="world523-main">
          <section class="official-hero">
            <div class="official-value-row"><div>16.3 °C</div>
              <div class="official-state">参考分類：該当なし</div>
            </div>
            <div class="official-zones" role="list">
              <div class="official-zone" role="listitem" style="--zone:#528ec8">
                <strong>真冬日</strong><small>0℃未満</small>
                <div class="official-track"></div>
              </div>
              <div class="official-zone" role="listitem" aria-current="true" style="--zone:#4a9a78">
                <span class="official-pointer">▼ 暫定値 16.3 ℃</span>
                <strong>該当なし</strong><small>0～25℃未満</small>
              </div>
            </div>
          </section>
          <div class="world-depth-grid" role="group">
            <button class="world-depth-card" aria-pressed="false"
              style="--depth-color:#4282bd">3分で理解</button>
            <button class="world-depth-card" aria-pressed="true"
              style="--depth-color:#4a9a78">30秒で理解　✓ 選択中</button>
            <button class="world-depth-card" disabled
              style="--depth-color:#b6456b">準備中</button>
          </div>
        </main></div>""")
    page.add_style_tag(content=(ROOT / "portal4.css").read_text(encoding="utf-8"))
    for token in (
        "style.textContent = `.world-depth-grid",
        "style.textContent += `.world523-main .official-hero",
    ):
        start = source.index("`", source.index(token)) + 1
        page.add_style_tag(content=source[start : source.index("`;", start)])
    status = page.locator(".official-state")
    zones = page.locator(".official-zone")
    available = page.get_by_role("button", name="3分で理解")
    disabled = page.get_by_role("button", name="準備中")
    for width in (1200, 390, 320):
        page.set_viewport_size({"width": width, "height": 900})
        for dark in (False, True):
            page.locator(".world523-dialog").evaluate(
                "(node, dark) => node.classList.toggle('world526-dark-ink', dark)", dark
            )
            assert status.evaluate("(node) => getComputedStyle(node).cursor") == "default"
            assert "表示専用" in status.evaluate(
                "(node) => getComputedStyle(node, '::before').content"
            )
            assert zones.evaluate_all(
                "(nodes) => nodes.every(n => getComputedStyle(n).cursor === 'default')"
            )
            assert page.get_by_role("listitem").count() == 2
            assert page.locator(".official-hero button").count() == 0
            assert available.evaluate("(node) => getComputedStyle(node).cursor") == "pointer"
            assert "選択する" in available.evaluate(
                "(node) => getComputedStyle(node, '::after').content"
            )
            assert disabled.is_disabled()
            assert disabled.evaluate("(node) => getComputedStyle(node).cursor") == "not-allowed"
            available.focus()
            assert available.evaluate("(node) => getComputedStyle(node).outlineStyle") != "none"
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    page.close()


def check_indicator_backgrounds(browser):
    """Exercise the generated background decoder and actual pseudo-element CSS."""
    script = (ROOT / "world-encyclopedia.js").read_text(encoding="utf-8")
    start = script.index("  // Lossless SVG tag dictionary.")
    end = script.index("  function renderOfficialIndicator(c)", start)
    css_start = script.index("style.textContent += `.world523-main .official-hero")
    css_start = script.index("`", css_start) + 1
    css_end = script.index("`;", css_start)
    metrics = json.loads((ROOT / "world500_catalog.json").read_text(encoding="utf-8"))["metrics"]
    ids = [metric["id"] for metric in metrics]
    assert len(ids) == len(set(ids)) == 700
    page = browser.new_page(viewport={"width": 1200, "height": 900})
    requests = []
    errors = []
    page.on("request", lambda request: requests.append(request.url))
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/*", lambda route: route.abort())
    page.set_content(
        '<main class="world523-main"><section class="official-hero">'
        "<h3>公式指標</h3><p>観測データの表示</p></section></main>"
    )
    page.add_style_tag(content=script[css_start:css_end])
    page.add_script_tag(content=script[start:end])
    result = page.evaluate(
        """async ids => {
            const images = new Set();
            for (const id of ids) {
                const background = indicatorBackground(id);
                if (background.key !== id.toLowerCase().replace('.', '')) {
                    throw new Error('Background ID mismatch: ' + id);
                }
                const uri = 'data:image/svg+xml,' + encodeURIComponent(background.svg);
                const image = new Image();
                image.src = uri;
                await image.decode();
                if (!image.naturalWidth || !image.naturalHeight) {
                    throw new Error('Empty image: ' + id);
                }
                images.add(background.svg);
            }
            return images.size;
        }""",
        ids,
    )
    assert result == 700
    measurements = []
    for width in (1200, 768, 390):
        page.set_viewport_size({"width": width, "height": 900})
        for dark in (False, True):
            result = page.evaluate(
                """({ids, dark}) => {
                    document.body.classList.toggle('world526-dark-ink', dark);
                    const panel = document.querySelector('.official-hero');
                    const start = performance.now();
                    for (const id of ids) {
                        const background = indicatorBackground(id);
                        panel.dataset.background = background.key;
                        const uri = 'data:image/svg+xml,' + encodeURIComponent(background.svg);
                        panel.style.setProperty('--indicator-background', 'url("' + uri + '")');
                        const style = getComputedStyle(panel, '::before');
                        if (!style.backgroundImage.includes('data:image/svg+xml,')
                            || !style.backgroundImage.includes(encodeURIComponent(background.svg))
                            || style.backgroundRepeat !== 'no-repeat'
                            || !['100%', '100% auto'].includes(style.backgroundSize)
                            || Number(style.opacity) !== (dark ? 0.22 : 1)
                            || panel.scrollWidth > panel.clientWidth + 1) {
                            throw new Error('Background CSS mismatch: ' + id + ' ' + JSON.stringify({
                                imageMatches: style.backgroundImage.includes(
                                    encodeURIComponent(background.svg)),
                                repeat: style.backgroundRepeat,
                                size: style.backgroundSize,
                                opacity: style.opacity,
                                scrollWidth: panel.scrollWidth,
                                clientWidth: panel.clientWidth,
                                dark,
                            }));
                        }
                    }
                    return {count: ids.length, elapsedMs: performance.now() - start};
                }""",
                {"ids": ids, "dark": dark},
            )
            assert result["count"] == 700
            measurements.append({"width": width, "dark": dark, **result})
    # Exercise the actual optional gallery script without external network.
    html = (ROOT / "技術資格 Study Portal Ver.2.6.html").read_text(encoding="utf-8")
    gallery = html.split('<script id="nexus-background-gallery">', 1)[1].split("</script>", 1)[0]
    page.evaluate("""() => {
        const dialog = document.createElement('dialog');
        dialog.className = 'world523-dialog';
        dialog.setAttribute('open', '');
        dialog.append(document.querySelector('main'));
        document.body.append(dialog);
    }""")
    page.add_script_tag(content=gallery)
    toggle = page.get_by_role("button", name="背景のみ表示")
    panel = page.locator(".official-hero")
    panel.evaluate("""panel => {
        const background = indicatorBackground('WX.01');
        panel.dataset.background = background.key;
        const uri = 'data:image/svg+xml,' + encodeURIComponent(background.svg);
        panel.style.setProperty('--indicator-background', 'url("' + uri + '")');
    }""")
    geometry = """panel => {
        const style = getComputedStyle(panel, '::before');
        return [style.backgroundSize, style.backgroundPosition, style.backgroundImage,
            style.backgroundRepeat, style.inset];
    }"""
    for width in (320, 375, 390, 768, 1024, 1200, 1440):
        page.set_viewport_size({"width": width, "height": 900})
        for dark in (False, True):
            page.locator("body").evaluate(
                "(body, dark) => body.classList.toggle('world526-dark-ink', dark)", dark
            )
            for content in ("観測データの表示", "観測データの表示と専門的な解説。" * 24):
                panel.locator("p").evaluate("(node, value) => node.textContent = value", content)
                toggle.scroll_into_view_if_needed()
                before = panel.bounding_box()
                assert before is not None
                before_geometry = panel.evaluate(geometry)
                toggle.click()
                assert toggle.get_attribute("aria-pressed") == "true"
                assert panel.get_attribute("role") == "img"
                assert not panel.locator("h3").is_visible()
                assert panel.evaluate("""panel => {
                    const style = getComputedStyle(panel, '::before');
                    return style.opacity === '1'
                        && panel.scrollWidth <= panel.clientWidth + 1;
                }""")
                active = panel.bounding_box()
                assert active is not None
                assert panel.evaluate(geometry) == before_geometry
                toggle.click()
                assert toggle.get_attribute("aria-pressed") == "false"
                assert panel.locator("h3").is_visible()
                assert panel.get_attribute("role") is None
                restored = panel.bounding_box()
                assert restored is not None
                assert panel.evaluate(geometry) == before_geometry
                for dimension in ("width", "height"):
                    context = (width, dark, dimension)
                    assert abs(active[dimension] - before[dimension]) <= 1, context
                    assert abs(restored[dimension] - before[dimension]) <= 1, context
    assert not errors, errors
    assert not [url for url in requests if not url.startswith("data:")], requests
    print("Background browser checks:", json.dumps(measurements))
    page.close()


def check_real_indicator_gallery(browser):
    """Data-driven gallery checks on the production indicator renderer, not a sample card."""
    script = (ROOT / "world-encyclopedia.js").read_text(encoding="utf-8")
    html = (ROOT / "技術資格 Study Portal Ver.2.6.html").read_text(encoding="utf-8")
    gallery = html.split('<script id="nexus-background-gallery">', 1)[1].split("</script>", 1)[0]
    metrics = json.loads((ROOT / "world500_catalog.json").read_text(encoding="utf-8"))["metrics"]
    assert len(metrics) == 700
    page = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/*", lambda route: route.abort())
    markup = (
        '<dialog open class="world523-dialog"><main class="world523-main">'
        '<section id="gallery-root"></section></main></dialog>'
    )
    page.route(
        "https://fixture.test/gallery.html",
        lambda route: route.fulfill(content_type="text/html; charset=utf-8", body=markup),
    )
    page.goto("https://fixture.test/gallery.html")
    page.add_style_tag(content=(ROOT / "portal4.css").read_text(encoding="utf-8"))
    for marker in (
        "style.textContent += `.world523-main .official-hero",
        "style.textContent += `.official-hero .official-compare",
    ):
        start = script.index("`", script.index(marker)) + 1
        end = script.index("`;", start)
        page.add_style_tag(content=script[start:end])
    anchor = "  window.WorldEncyclopedia = { open, index, summaryStats };"
    assert script.count(anchor) == 1
    hook = "\n  window.__galleryRender = renderOfficialIndicator;\n  window.__galleryRedraw = renderDepthSelector;"
    page.add_script_tag(content=script.replace(anchor, anchor + hook))
    page.add_script_tag(content=gallery)
    for width in (390, 1200):
        page.set_viewport_size({"width": width, "height": 844})
        result = page.evaluate(
            """async metrics => {
                const root = document.querySelector('#gallery-root');
                const snapshot = panel => {
                    const rect = panel.getBoundingClientRect();
                    const bg = getComputedStyle(panel, '::before');
                    return [rect.x, rect.y, rect.width, rect.height, bg.backgroundSize,
                        bg.backgroundPosition, bg.backgroundImage, bg.backgroundRepeat, bg.inset];
                };
                const same = (a, b) => a.every((v, i) => typeof v === 'number'
                    ? Math.abs(v - b[i]) <= 1 : v === b[i]);
                let count = 0;
                for (const m of metrics) {
                    const ctx = {id:m.id, m, day:'2026-12-10', r:null, b:{}, depthSelector:root};
                    if (m.id === 'WX.19') {
                        ctx.r = {metric_id:m.id, local_date:ctx.day, data_type:'OBS',
                            payload:{value_numeric:0, canonical_unit:'mm', extra:{}}};
                        ctx.b = {numeric:()=>true, partial:()=>true, value:()=> '0 mm',
                            type:()=> '実測', source:()=> 'fixture', periodic:()=>false};
                    }
                    root.replaceChildren();
                    window.__galleryRender(ctx);
                    await Promise.resolve();
                    let panel = root.querySelector('.official-hero');
                    let toggle = root.querySelector('.nexus-background-toggle');
                    if (!panel || !toggle || root.querySelectorAll('.nexus-background-toggle').length !== 1)
                        throw Error(m.id + ': missing or duplicate gallery control');
                    const before = snapshot(panel);
                    toggle.click();
                    if (!same(before, snapshot(panel)) || toggle.getAttribute('aria-pressed') !== 'true'
                        || [...panel.children].some(n => getComputedStyle(n).opacity !== '0'))
                        throw Error(m.id + ': geometry or content hiding changed');
                    // The real renderer replaces the card after data/depth updates.
                    root.replaceChildren();
                    window.__galleryRender(ctx);
                    await Promise.resolve();
                    panel = root.querySelector('.official-hero');
                    toggle = root.querySelector('.nexus-background-toggle');
                    if (!panel || !toggle || toggle.getAttribute('aria-pressed') !== 'true'
                        || !panel.classList.contains('nexus-background-only')
                        || !same(before, snapshot(panel)))
                        throw Error(m.id + ': gallery state lost after redraw');
                    toggle.click();
                    if (!same(before, snapshot(panel)) || toggle.getAttribute('aria-pressed') !== 'false'
                        || getComputedStyle(panel.querySelector('h3')).visibility !== 'visible')
                        throw Error(m.id + ': restoration failed');
                    count++;
                }
                return count;
            }""",
            metrics,
        )
        assert result == 700
        # A real data/depth rerender must not discard keyboard focus on the
        # shared gallery control, or steal focus from another control.
        page.evaluate(
            """async m => {
                const root = document.querySelector('#gallery-root');
                const ctx = {id:m.id, m, day:'2026-12-10', r:null, b:{}, depth:'L4',
                    depthSelector:root};
                const outside = document.createElement('button');
                outside.textContent = 'Focus outside gallery';
                root.before(outside);
                window.__galleryRedraw(ctx);
                await Promise.resolve();
                const current = () => root.querySelector('.nexus-background-toggle');
                current().focus({preventScroll:true});
                current().click();
                if (document.activeElement !== current() || current().getAttribute('aria-pressed') !== 'true')
                    throw Error('Gallery focus fixture not established');
                const old = current();
                window.__galleryRedraw(ctx);
                await Promise.resolve();
                if (old.isConnected || document.activeElement !== current()
                    || current().getAttribute('aria-pressed') !== 'true')
                    throw Error('Background gallery focus or state lost after redraw');
                const scroll = root.closest('dialog').scrollTop;
                current().click();
                if (current().getAttribute('aria-pressed') !== 'false' || root.closest('dialog').scrollTop !== scroll)
                    throw Error('Restored gallery control unavailable');
                current().focus({preventScroll:true});
                window.__galleryRedraw(ctx);
                outside.focus();
                await Promise.resolve();
                if (document.activeElement !== outside) throw Error('Gallery stole focus on redraw');
                outside.remove();
            }""",
            next(metric for metric in metrics if metric["id"] == "WX.19"),
        )
    assert not errors, errors
    page.close()


def check_gallery_reading_position(browser):
    """Late article text above the card must not push the active gallery out of view."""
    page = browser.new_page(viewport={"width": 844, "height": 390}, has_touch=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/*", lambda route: route.abort())
    page.route(
        "https://fixture.test/",
        lambda route: route.fulfill(content_type="text/html", body="<main></main>"),
    )
    page.goto("https://fixture.test/")
    page.add_style_tag(path=ROOT / "portal4.css")
    page.add_script_tag(path=ROOT / "world-encyclopedia.js")
    html = HTML.read_text(encoding="utf-8")
    page.add_script_tag(
        content=html.split('<script id="nexus-background-gallery">', 1)[1].split("</script>", 1)[0]
    )
    metrics = json.loads((ROOT / "world500_catalog.json").read_text(encoding="utf-8"))["metrics"]
    metric = next(m for m in metrics if m["id"] == "WX.19")
    entry = json.loads(
        (ROOT / "assets/world-encyclopedia/items/WX.19.json").read_text(encoding="utf-8")
    )
    page.evaluate(
        """metric => {
        window.fetch = url => String(url).includes('/items/WX.19.json')
            ? new Promise(resolve => { window.finishEntry = data => resolve(Response.json(data)); })
            : Promise.resolve(new Response(null, {status:404}));
        WorldEncyclopedia.open({metric:()=>metric, records:()=>[], groups:{WX:'気象'},
            study:()=>({}), missing:()=>"", qualifications:()=>[]}, metric.id, '2026-12-10');
    }""",
        metric,
    )
    page.wait_for_function("typeof finishEntry === 'function'")
    toggle = page.locator(".nexus-background-toggle")
    toggle.evaluate("button => button.scrollIntoView({block:'center'})")
    toggle.press("Space")
    expect(toggle).to_have_attribute("aria-pressed", "true")
    panel = page.locator(".official-hero")
    before = panel.bounding_box()
    page.evaluate("entry => finishEntry(entry)", entry)
    page.locator(".world528-wiki-intro").wait_for()
    expect(toggle).to_be_focused()
    expect(toggle).to_have_attribute("aria-pressed", "true")
    assert abs(panel.bounding_box()["y"] - before["y"]) <= 1
    page.keyboard.press("Space")
    expect(toggle).to_have_attribute("aria-pressed", "false")
    assert abs(panel.bounding_box()["y"] - before["y"]) <= 1
    assert not errors, errors
    page.close()


def check_module_scroll(browser, width=390, touch=False):
    page = browser.new_page(viewport={"width": width, "height": 600}, has_touch=touch)
    page.set_content("""
        <nav id="studyModes" style="position:fixed;top:0">
          <button id="modeQual" data-module="academy">資格</button>
          <button id="modePaper" data-module="research">研究</button>
        </nav>
        <main style="height:3000px"></main>
    """)
    script = (ROOT / "portal4.js").read_text(encoding="utf-8")
    start = script.index("const modeScroll40 = new Map();")
    end = script.index("\ntry {\n  workSelected", start)
    page.add_script_tag(
        content="""
        let mode40 = 'qual';
        let homeMetricTimer;
        const scheduleDiaryDay = () => {};
        const homePane = document.createElement('section');
        const paperSetMode = () => {};
        const expansionPortal = { modeChanged() {} };
        const $ = id => document.getElementById(id) || document.createElement('div');
    """
        + script[start:end]
    )
    qual = page.locator("#modeQual")
    paper = page.locator("#modePaper")

    page.evaluate("scrollTo(0, 1200)")
    paper.tap() if touch else paper.click()
    page.wait_for_function("scrollY === 0")
    assert paper.get_attribute("aria-pressed") == "true"

    page.evaluate("document.querySelector('main').style.height = '100px'")
    qual.tap() if touch else qual.click()
    page.wait_for_function("scrollY === 0")
    paper.tap() if touch else paper.click()
    qual.tap() if touch else qual.click()
    page.evaluate("document.querySelector('main').style.height = '3000px'")
    page.wait_for_function("Math.abs(scrollY - 1200) <= 2", timeout=3000)
    assert qual.get_attribute("aria-pressed") == "true"

    page.evaluate("""() => {
        document.querySelector('main').style.height = '100px';
        window.scrollTo(0, 0);
        restoreModeScroll40('qual');
        window.dispatchEvent(new Event('wheel'));
        document.querySelector('main').style.height = '3000px';
    }""")
    page.wait_for_timeout(80)
    assert page.evaluate("scrollY") < 100
    page.close()


def check_shared_ui(browser, document):
    page = browser.new_page(viewport={"width": 390, "height": 844})
    ids = ("global40", "paperIndividualImport")
    page.set_content(
        "<!doctype html><html><head>"
        + "".join(str(style) for style in document.head.find_all("style"))
        + "</head><body><main>"
        + "".join(str(document.find(id=key)) for key in ids)
        + "</main></body></html>"
    )
    page.add_style_tag(content=(ROOT / "portal4.css").read_text(encoding="utf-8"))
    page.locator("#global40").evaluate("(node) => node.inert = false")
    assert not page.locator("#packet40").is_visible()
    assert not page.locator("#paperPacket").is_visible()
    page.locator("#global40 > summary").click()
    assert page.locator("#packet40").is_visible()
    page.locator("#global40 > summary").click()
    page.locator("#paperIndividualImport > summary").click()
    assert page.locator("#paperPacket").is_visible()
    assert not page.locator("#paperImportStatus").is_visible()
    page.locator("#paperImportStatus").evaluate("(node) => node.textContent = '登録不可'")
    assert page.locator("#paperImportStatus").is_visible()
    page.close()


def check_quick_learning(browser, document):
    page = browser.new_page()
    page.route("**/*", lambda route: route.abort())
    ids = ("chat", "quickStudy", "quickNext", "quickReview", "studySourceMode")
    buttons = [document.find(id=button_id) for button_id in ids]
    assert all(button is not None for button in buttons)
    page.set_content("".join(str(button) for button in buttons))
    script = HTML.read_text(encoding="utf-8")
    start = script.index("function launchQuickStudy()")
    end = script.index("\n$('commitOriginal')", start)
    page.evaluate(
        """() => {
            window.state = {sel: {q: 1}, chat: {}};
            window.fixtureCount = 4;
            window.events = [];
            window.sub = () => ({count: fixtureCount});
            window.qual = () => ({id: 'den'});
            window.recordKey = n => n;
            window.answerEntries = n => n === 2 ? [{}] : [];
            window.studySourceChoices = new Map();
            window.render = () => events.push('render:' + state.sel.q);
            window.copyPrompt = () => events.push('copy:' + state.sel.q);
            window.openUrl = url => events.push(url);
            window.toast = () => events.push('notice');
            window.$ = id => document.getElementById(id);
        }"""
    )
    page.add_script_tag(content=script[start:end])
    page.locator("#quickStudy").click()
    assert page.evaluate("events") == ["copy:1", "https://chatgpt.com/"]
    page.locator("#quickNext").click()
    assert page.evaluate("state.sel.q") == 3
    assert page.evaluate("events.slice(-3)") == [
        "render:3",
        "copy:3",
        "https://chatgpt.com/",
    ]
    page.evaluate("state.sel.q = 4")
    page.locator("#quickNext").click()
    assert page.evaluate("state.sel.q") == 1
    page.evaluate("window.answerEntries = () => [{}]")
    page.locator("#quickNext").click()
    assert page.evaluate("events.at(-1)") == "notice"
    page.evaluate("window.answerEntries = () => []; window.portalHasDraft = () => true")
    page.once("dialog", lambda dialog: dialog.dismiss())
    page.locator("#quickNext").click()
    assert page.evaluate("state.sel.q") == 1
    page.evaluate("fixtureCount = 0; state.sel.q = 1")
    page.locator("#quickNext").click()
    assert page.evaluate("state.sel.q") == 1
    assert page.evaluate("events.at(-1)") == "notice"
    page.close()


def check_study_source_policy(browser, document):
    page = browser.new_page()
    ids = ("studySourceMode", "studySourceHint", "quickStudyHint")
    page.route("https://study.test/", lambda route: route.fulfill(body="<!doctype html>"))
    page.goto("https://study.test/")
    page.set_content("".join(str(document.find(id=key)) for key in ids))
    page.evaluate(
        """() => {
            window.$ = id => document.getElementById(id);
            window.data = [{id:'den'}, {id:'radio'}, {id:'fireX'}];
            window.currentId = 'den';
            window.local = false;
            window.fire = false;
            window.qual = () => ({id: currentId});
            window.fireLocal = () => fire;
            window.localMaterial = () => local ? {} : null;
        }"""
    )
    script = HTML.read_text(encoding="utf-8")
    start = script.index("const studySourceChoices=new Map();")
    end = script.index("function preflightRule(", start)
    page.add_script_tag(content=script[start:end])
    assert page.evaluate("studySourceMode()") == "web"
    assert "公開資料優先" in page.evaluate("studySourceRule()")
    page.evaluate("saveStudySourceChoice('den', 'attachment'); renderStudySource()")
    assert page.locator("#studySourceMode").input_value() == "attachment"
    assert "公開例・類似問題で代用せず" in page.evaluate("studySourceRule()")
    page.evaluate("currentId = 'radio'; local = true; renderStudySource()")
    assert page.evaluate("studySourceMode()") == "attachment"
    page.evaluate("studySourceChoices.set('radio', 'web')")
    assert page.evaluate("studySourceMode()") == "web"
    page.evaluate("currentId = 'fireX'; fire = true; renderStudySource()")
    assert page.locator("#studySourceMode").is_disabled()
    assert page.evaluate("studySourceMode()") == "attachment"
    page.evaluate("currentId = 'den'; fire = false; local = false; renderStudySource()")
    assert page.locator("#studySourceMode").input_value() == "attachment"
    saved = "JSON.parse(localStorage.getItem(studySourcePreferenceKey)).den"
    assert page.evaluate(saved) == "attachment"
    page.reload()
    page.evaluate(
        """() => {
            window.data = [{id: 'den'}];
            window.qual = () => ({id: 'den'});
            window.fireLocal = () => false;
            window.localMaterial = () => null;
        }"""
    )
    page.add_script_tag(content=script[start:end])
    assert page.evaluate("studySourceMode()") == "attachment"
    page.close()


def check_study_resume_and_review(browser, document):
    page = browser.new_page()
    page.set_content('<div id="answerPanel"></div>')
    script = HTML.read_text(encoding="utf-8")
    start = script.index("function resumeQualification(")
    end = script.index("function renderNav()", start)
    page.evaluate(
        """() => {
            window.data = [{id:'den',subjects:[{},{}]}, {id:'fireX',subjects:[{}]}];
            window.state = {sel:{id:'fireX',sub:0,year:'2024',q:1},recent:[
                {sel:{id:'den',sub:1,year:'2023',q:6}}
            ]};
            window.years = () => ['2023','2024'];
            window.defaultYear = () => '2024';
            window.render = () => {};
            window.toast = () => {};
            window.$ = id => document.getElementById(id);
        }"""
    )
    page.add_script_tag(content=script[start:end])
    page.evaluate("resumeQualification('den')")
    assert page.evaluate("state.sel") == {"id": "den", "sub": 1, "year": "2023", "q": 6}
    page.evaluate("resumeQualification('den')")
    assert page.evaluate("state.sel.q") == 6
    page.evaluate("resumeQualification('fireX')")
    assert page.evaluate("state.sel.q") == 1
    start = script.index("function nextReviewQuestion()")
    end = script.index("function launchNextQuickStudy()", start)
    page.evaluate(
        """() => {
            window.visibleQuestionCount = () => 5;
            window.recordKey = n => n;
            window.answerEntries = n => n === 3 ? [] : [{}];
            window.getrec = n => ({status:n === 5 ? 'review' : 'unseen'});
            window.questionViewStats = n => ({zero:n === 2 ? 1 : 0});
        }"""
    )
    page.add_script_tag(content=script[start:end])
    assert page.evaluate("nextReviewQuestion()") == 5
    page.evaluate("launchNextReview()")
    assert page.evaluate("state.sel.q") == 5
    assert page.evaluate("nextReviewQuestion()") == 2
    page.close()


def check_compact_prompt(browser, document):
    card = document.find(id="modePanel").parent
    page = browser.new_page(viewport={"width": 390, "height": 900})
    page.route("**/*", lambda route: route.abort())
    page.set_content(str(card))
    assert page.locator("#modePresets button").count() == 4
    assert page.locator("#chat").is_visible()
    assert not page.locator("#prompt").is_visible()
    assert not page.locator("#modeOptions").is_visible()
    assert not page.locator("#visual").is_visible()
    assert not page.locator("#subjectEditor").is_visible()
    script = HTML.read_text(encoding="utf-8")
    start = script.index("function copyPrompt()")
    end = script.index(";$('copy').onclick=copyPrompt", start)
    page.evaluate(
        """() => {
            window.$ = id => document.getElementById(id);
            window.toast = () => {};
            window.copied = '';
            $('prompt').value = 'fixture prompt';
            document.execCommand = command => {
                if (command !== 'copy') return false;
                const field = document.activeElement;
                window.copied = field.value.substring(field.selectionStart, field.selectionEnd);
                return true;
            };
        }"""
    )
    page.add_script_tag(content=script[start:end])
    page.evaluate("copyPrompt()")
    assert page.evaluate("copied") == "fixture prompt"
    assert not page.locator("#prompt").is_visible()
    page.locator("#promptDetails summary").click()
    assert page.locator("#prompt").is_visible()
    assert page.locator("#copy").is_visible()
    page.locator("#promptAdvanced > summary").click()
    assert page.locator("#visual").is_visible()
    assert page.locator("#subjectEditor").is_visible()
    assert page.locator("#resetPrompt").is_visible()
    page.close()


def check_balanced_study(browser, document):
    ids = ("studyWorkflow", "v15Dashboard", "sp32Cards", "sp32Plan", "sp32Knowledge")
    parts = [document.find(id=section_id) for section_id in ids]
    assert all(part is not None for part in parts)
    page = browser.new_page(viewport={"width": 900, "height": 900})
    page.route("**/*", lambda route: route.abort())
    page.set_content(
        "".join(str(style) for style in document.head.find_all("style"))
        + "".join(str(part) for part in parts)
    )
    page.add_style_tag(content=(ROOT / "portal4.css").read_text(encoding="utf-8"))
    source = page.locator("#studySource").bounding_box()
    prompt = page.locator("#studyPrompt").bounding_box()
    record = page.locator("#studyRecord").bounding_box()
    assert abs(source["y"] - prompt["y"]) < 2
    assert abs(source["height"] - prompt["height"]) < 2
    assert record["y"] >= source["y"] + source["height"]
    assert page.locator("#studyWorkflow .steps").count() == 0
    assert page.locator("#studyRecord #saveLearning").is_visible()
    assert not page.locator("#note").is_visible()
    assert not page.locator("#sp32ExamDate").is_visible()
    assert not page.locator("#sp32KnowledgeSearch").is_visible()
    assert not page.locator("#sp412DayButtons").is_visible()
    for panel, control in (
        ("studyRecordDetails", "note"),
        ("studyPlanEditor", "sp32ExamDate"),
        ("studyKnowledgeDetails", "sp32KnowledgeSearch"),
        ("studyRecallDetails", "sp412SkipToday"),
    ):
        page.locator(f"#{panel} > summary").click()
        assert page.locator(f"#{control}").is_visible()
        page.locator(f"#{panel} > summary").click()
    for width in (900, 768, 390, 320):
        page.set_viewport_size({"width": width, "height": 900})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.locator("#chat").is_visible()
    page.close()


def check_activity_chart_readout(browser, document):
    page = browser.new_page(viewport={"width": 900, "height": 900})
    page.route("**/*", lambda route: route.abort())
    markup = (
        '<div id="activityChart"></div><div id="dailyChart"></div>'
        '<input id="activityDate" value="2026-12-08">'
    )
    page.set_content(markup)
    page.add_style_tag(content=(ROOT / "portal4.css").read_text(encoding="utf-8"))
    script = (ROOT / "portal4.js").read_text(encoding="utf-8")
    start = script.index("const chartHidden40 = new Map();")
    end = script.index("let paperHistoryLimit40", start)
    page.evaluate(
        """() => {
            window.$ = id => document.getElementById(id);
            window.el = (tag, text, cls) => {
                const node = document.createElement(tag);
                node.textContent = text || '';
                if (cls) node.className = cls;
                return node;
            };
            window.dates = Array.from({length:14}, (_, i) =>
                new Date(Date.UTC(2026, 10, 25 + i)).toISOString().slice(0,10));
            window.series = [
                {label: '登録', color: '#008b82', nums: dates.map((_,i) =>
                    ({10:2,12:9,13:3})[i] || 0)},
                {label: '閲覧', color: '#267c95', nums: dates.map(() => 0)},
                {label: '電験', color: '#8366c9', nums: dates.map((_,i) => i===12 ? 4 : 0)},
            ];
            window.selectedDay = '';
        }"""
    )
    page.add_script_tag(content=(ROOT / "chart-layers.js").read_text(encoding="utf-8"))
    page.add_script_tag(content=script[start:end])
    draw = "sp40Draw($('activityChart'), dates, series, d => {window.selectedDay = d})"
    page.evaluate(draw)
    assert page.locator("#activityChart .g40legend label").count() == 2
    assert "閲覧" not in page.locator("#activityChart .g40legend").inner_text()
    assert page.locator("#activityChart polyline").count() == 2
    assert page.locator("#activityChart .nexus-chart-between").count() == 1
    page.evaluate("sp40Draw($('dailyChart'), dates, series, () => {})")
    assert page.locator("#dailyChart polyline").count() == 3
    assert page.locator("#dailyChart .nexus-chart-between").count() == 0
    page.locator("#dailyChart").evaluate("node => node.remove()")
    labels = page.locator("#activityChart svg text").all_text_contents()
    assert "11/25" not in labels and "12/02" not in labels and "12/06" not in labels
    assert {"12/05", "12/07", "12/08"}.issubset(labels)
    options = page.get_by_label("グラフの日付").locator("option").all_text_contents()
    assert options == ["日別明細を選択", "2026-12-08", "2026-12-07", "2026-12-05"]
    for width in (900, 390):
        page.set_viewport_size({"width": width, "height": 900})
        page.evaluate(draw)
        svg = page.locator("#activityChart svg")
        bounds = svg.bounding_box()
        page.mouse.move(bounds["x"] + bounds["width"] * 0.51, bounds["y"] + bounds["height"] * 0.5)
        tooltip = page.locator(".activity-chart-tooltip")
        assert tooltip.is_visible()
        assert "2026-12-07" in tooltip.inner_text()
        assert "9" in tooltip.inner_text() and "4" in tooltip.inner_text()
        page.mouse.move(bounds["x"] + bounds["width"] * 0.15, bounds["y"] + bounds["height"] * 0.5)
        assert tooltip.is_visible()
        assert "2026-12-05" in tooltip.inner_text()
        page.mouse.move(bounds["x"] + bounds["width"] * 0.51, bounds["y"] + bounds["height"] * 0.5)
        assert "2026-12-07" in tooltip.inner_text()
        page.mouse.click(bounds["x"] + bounds["width"] * 0.51, bounds["y"] + bounds["height"] * 0.5)
        assert page.evaluate("selectedDay") == "2026-12-07"
        page.mouse.move(0, 0)
        assert not tooltip.is_visible()
    assert page.locator("#activityChart .sp41chartfoot small").inner_text() == "2026-12-08｜登録 3"
    page.evaluate("document.getElementById('activityDate').value = dates[0]")
    page.evaluate(draw)
    assert "日付を選ぶ" in page.locator("#activityChart .sp41chartfoot small").inner_text()
    assert page.locator("#activityChart circle").count() == 4
    page.evaluate("sp40Draw($('activityChart'), dates, [series[1]], () => {})")
    assert page.locator("#activityChart svg").count() == 0
    assert page.locator("#activityChart").inner_text() == "データなし"
    page.evaluate("sp40Draw($('activityChart'), dates, [series[2]], d => {window.selectedDay=d})")
    assert page.locator("#activityChart circle").count() == 1
    bounds = page.locator("#activityChart svg").bounding_box()
    page.mouse.click(bounds["x"] + bounds["width"] / 2, bounds["y"] + bounds["height"] / 2)
    assert page.evaluate("selectedDay") == "2026-12-07"
    page.close()


def check_source_run_history(browser):
    page = browser.new_page()
    source = (ROOT / "frontend/world/world.template.js").read_text(encoding="utf-8")
    start = source.index("  async function loadSourceRunHistory(")
    end = source.index("  async function inspectSourceRunHistory(", start)
    page.add_script_tag(content=source[start:end])
    result = page.evaluate("""async () => {
        const requests = {};
        window.req = async (table, params) => {
            if (table !== 'world500_runs' || params.limit !== 1) throw Error('bad query');
            const source = params.source_id.slice(3);
            requests[source] = (requests[source] || 0) + 1;
            if (source === 'empty') return [];
            if (source === 'ready') return [{source_id:source, end_at:'2026-12-01T00:00:00Z', status:'success', accepted:4}];
            if (source === 'error') throw Error('offline');
            return [{source_id:source === 'wrong' ? 'other' : source,
                end_at:'2026-12-01T00:00:00Z',
                status:params.status === 'eq.success' && params.accepted === 'gt.0'
                    ? 'success' : 'failed',
                accepted:params.accepted === 'gt.0' ? 3 : 0}];
        };
        const rows = await loadSourceRunHistory('test',{});
        const ready = await loadSourceRunHistory('ready',{});
        const empty = await loadSourceRunHistory('empty',{});
        const errors = await Promise.all(['error','wrong'].map(async id => {
            try { await loadSourceRunHistory(id,{}); return false; }
            catch (_) { return true; }
        }));
        return {statuses:rows.map(r => r.status), count:rows[1].accepted,
            empty:empty.length, ready:ready[0].accepted, requests, errors};
    }""")
    assert result == {
        "statuses": ["failed", "success"],
        "count": 3,
        "empty": 0,
        "ready": 4,
        "requests": {"test": 2, "ready": 1, "empty": 1, "error": 1, "wrong": 1},
        "errors": [True, True],
    }
    page.close()


def check_source_log_freshness(browser):
    page = browser.new_page()
    source = (ROOT / "frontend/world/world.template.js").read_text(encoding="utf-8")
    start = source.index("  function sourceLogFreshness(")
    end = source.index("  function render()", start)
    page.add_script_tag(content=source[start:end])
    result = page.evaluate("""() => {
        const rows = [
            {source_id:'a',end_at:'2026-12-08T00:00:00Z',status:'success',accepted:5},
            {source_id:'a',end_at:'2026-12-08T03:00:00Z',status:'success',accepted:0},
            {source_id:'b',end_at:'2026-12-08T05:00:00Z',status:'success',accepted:10},
            {source_id:'a',end_at:'2026-12-08T04:00:00Z',status:'failed',accepted:0},
            {source_id:'a',end_at:'invalid',status:'success',accepted:99}
        ];
        const now = Date.parse('2026-12-08T06:00:00Z');
        const a = sourceLogFreshness(rows,'a',now);
        const b = sourceLogFreshness(rows,'b',now);
        const c = sourceLogFreshness(rows,'c',now);
        return {latest:a.latest.status, accepted:a.accepted.accepted,
            hours:a.elapsedHours, bHours:b.elapsedHours,
            empty:c.elapsedHours, future:sourceLogFreshness(rows,'b',0).elapsedHours};
    }""")
    assert result == {
        "latest": "failed",
        "accepted": 5,
        "hours": 6,
        "bHours": 1,
        "empty": None,
        "future": None,
    }
    page.close()


def check_metric_kind_selection(browser):
    page = browser.new_page()
    page.set_content(
        '<div id="metric" style="max-width:440px"><div id="original">全種別</div></div>'
    )
    page.add_style_tag(content=(ROOT / "portal4.css").read_text(encoding="utf-8"))
    page.evaluate("""() => {
        window.el = (tag, text, cls) => {
            const node = document.createElement(tag);
            node.textContent = text || '';
            if (cls) node.className = cls;
            return node;
        };
        window.latestSeries = rows => rows;
        window.displayValue = row => row.payload.value_numeric + ' ℃';
        window.sources = {};
        window.currentDate = '2026-12-08';
        window.fmt = value => value;
        window.compareStrip = () => el('span', '比較欄');
        window.encButton = () => el('button');
        window.iconMissing524 = new Set();
        window.iconURL524 = id => id === 'WX.01' ? window.iconFixture : '';
        window.rowDetail = () => el('div');
    }""")
    icon_data = (ROOT / "assets/world-icons/WX.01.png").read_bytes()
    icon_fixture = "data:image/png;base64," + base64.b64encode(icon_data).decode("ascii")
    page.evaluate("url => window.iconFixture = url", icon_fixture)
    source = (ROOT / "frontend/world/world.template.js").read_text(encoding="utf-8")
    start = source.index("  const metricKindLabels =")
    end = source.index("  function encButton(", start)
    heading_start = source.index("  function astronomyLocationName(")
    heading_end = source.index("  function updateAstronomySelection(", heading_start)
    stats = (ROOT / "frontend/world/observation-statistics.js").read_text(encoding="utf-8")
    date_start = stats.index("  function referenceDateLabel(")
    date_end = stats.index("  function displayValue(", date_start)
    partial_start = stats.index("  function partialRecord(")
    partial_end = stats.index("  function deltaText(", partial_start)
    page.add_script_tag(
        content=stats[stats.index("  const today =") : stats.index("  const fmt =")]
        + stats[date_start:date_end]
        + stats[partial_start:partial_end]
        + source[heading_start:heading_end]
        + source[start:end]
    )
    page.evaluate("""() => {
        const rows = [
            {metric_id:'WX.01', data_type:'OBS', source_id:'jma',
             local_date:'2026-12-01', location_id:'osaka', payload:{value_numeric:12,fetched_at:'2026-12-02T00:00:00Z',coverage:{valid_hours:12,expected:24}}},
            {metric_id:'WX.01', data_type:'FCST', source_id:'model',
             local_date:'2026-12-08', location_id:'osaka', payload:{value_numeric:15}},
        ];
        window.fixtureRows = rows;
        installIconStyle524();
        const button = el('button', '観測解説');
        button.dataset.encyclopedia = 'WX.01';
        const card = document.getElementById('metric');
        card.prepend(iconHeader524('WX.01', el('strong', '最高気温'), button));
        attachMetricKinds(card, 'WX.01', rows);
    }""")
    selector = page.get_by_label("WX.01 データ種別")
    button = page.locator(".world524-card-title > button")
    icon = page.locator(".world524-icon-slot")
    image = icon.locator("img")
    page.wait_for_function(
        """() => {
            const img = document.querySelector('.world524-icon-slot img');
            return img && img.complete && img.naturalWidth === 120 && img.naturalHeight === 120;
        }"""
    )
    for theme in ("light", "dark", "green", "sepia"):
        page.evaluate("theme => document.documentElement.dataset.theme = theme", theme)
        for width in (1200, 768, 390, 320):
            page.set_viewport_size({"width": width, "height": 900})
            selector.focus()
            first, second = button.bounding_box(), selector.bounding_box()
            assert first and second
            assert first["height"] >= 40 and second["height"] >= 40
            assert (
                second["x"] - first["x"] - first["width"] >= 9
                or second["y"] - first["y"] - first["height"] >= 5
            ), (theme, width, first, second)
            bounds = icon.bounding_box()
            assert bounds and 0 < bounds["width"] <= 80
            assert abs(bounds["width"] - bounds["height"]) <= 1
            assert image.evaluate("img => getComputedStyle(img).objectFit") == "contain"
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    icon.locator("img").dispatch_event("error")
    assert not icon.is_visible()
    assert page.locator(".world524-card-no-icon").count() == 1
    page.evaluate("""() => {
        document.body.append(iconHeader524('WX.02', el('strong', '最低気温')));
    }""")
    assert not page.locator(".world524-icon-slot").last.is_visible()
    assert "実測・観測・予報値" in page.locator(".world-metric-kind").inner_text()
    selector.select_option("OBS")
    assert "（実測・観測）" == page.locator(".world-metric-kind").inner_text()
    assert "12 ℃" in page.locator("#metric").inner_text()
    assert "15 ℃" not in page.locator("#metric").inner_text()
    assert "2026-12-01（選択日とは別）" in page.locator("#metric").inner_text()
    assert "2026-12-02T00:00:00Z 取得" in page.locator("#metric").inner_text()
    assert "比較欄" not in page.locator("#metric").inner_text()
    warning = "暫定・資料不足・品質未確認の参考値（比較対象外）"
    assert warning in page.locator("#metric").inner_text()
    selector.select_option("FCST")
    assert "（予報値）" == page.locator(".world-metric-kind").inner_text()
    assert "15 ℃" in page.locator("#metric").inner_text()
    assert "12 ℃" not in page.locator("#metric").inner_text()
    assert "選択日とは別" not in page.locator("#metric").inner_text()
    assert "比較欄" in page.locator("#metric").inner_text()
    assert "比較対象外" not in page.locator("#metric").inner_text()
    page.evaluate("""() => {
        const card = document.getElementById('metric');
        fixtureRows[1].payload.coverage = {valid_hours:12,expected:24};
        card.replaceChildren(
            iconHeader524('WX.01', el('strong', '最高気温')),
            el('div', '全種別')
        );
        card.lastElementChild.id = 'original';
        attachMetricKinds(card, 'WX.01', fixtureRows);
    }""")
    assert selector.input_value() == "FCST"
    assert "15 ℃" in page.locator("#metric").inner_text()
    assert "比較対象外" in page.locator("#metric").inner_text()
    assert "比較欄" not in page.locator("#metric").inner_text()
    selector.select_option("ALL")
    assert page.locator("#original").is_visible()
    page.close()


def check_observation_row_detail(browser):
    page = browser.new_page(viewport={"width": 320, "height": 900})
    page.set_content('<div id="fixture"></div>')
    page.add_style_tag(content=(ROOT / "portal4.css").read_text(encoding="utf-8"))
    page.evaluate("""() => {
        window.el = (tag, text, cls) => {
            const node = document.createElement(tag);
            node.textContent = text || '';
            if (cls) node.className = cls;
            return node;
        };
        window.types = {OBS: '実測'};
        window.sources = {jma: ['気象庁']};
        window.displayValue = () => '12 ℃';
        window.currentDate = '2026-12-08';
        window.periodicIds = new Set();
        window.referenceDateLabel = (day, selected) =>
            day + (day === selected ? '' : '（選択日とは別）');
        window.fmt = value => value || '—';
        window.encButton = () => el('button', '観測解説');
        window.dataLink = (_, name) => el('a', name);
    }""")
    source = (ROOT / "frontend/world/world.template.js").read_text(encoding="utf-8")
    start = source.index("  function appendObservationDetailOnOpen(")
    end = source.index("  async function loadSourceRunHistory(", start)
    page.add_script_tag(
        content=(ROOT / "frontend/world/count-references.js").read_text(encoding="utf-8")
    )
    page.add_script_tag(content=source[start:end])
    page.evaluate("""() => {
        const row = {
            metric_id: 'WX.01', data_type: 'OBS', source_id: 'jma',
            location_id: 'osaka', local_date: '2026-12-07', revision: 2,
            payload: {
                fetched_at: '2026-12-08T00:00:00Z',
                valid_from: '2026-12-07T00:00:00Z',
                valid_to: '2026-12-08T00:00:00Z',
                quality_flag: 'provisional', coverage: {valid_hours: 0, expected: 24, unknown_key: false},
                raw_hash: 'abc123', canonical_unit: '℃',
                extra: {hourly_values: [0, null, 12], samples: {'2026-12-07T00:00:00Z': 0}}
            }
        };
        const fixture = document.getElementById('fixture');
        window.detailFixture = row;
        fixture.append(rowDetail(row, {compact:true}), rowDetail(row));
    }""")
    compact = page.locator(".world-row-detail").first
    normal = page.locator(".world-row-detail").last
    assert compact.locator(":scope > summary").inner_text() == "原典・詳細"
    assert normal.locator(":scope > summary").inner_text() == "実測：12 ℃ ｜ 気象庁"
    assert compact.locator("button").count() == 0
    assert normal.locator("button").count() == 1
    compact.locator(":scope > summary").click()
    assert "選択日とは別" in compact.inner_text()
    assert "取得：2026-12-08T00:00:00Z" in compact.inner_text()
    assert "版 2" in compact.inner_text()
    coverage = compact.locator(".world-row-coverage")
    coverage.locator(":scope > summary").click()
    assert "有効時間数（valid_hours）：0" in coverage.inner_text()
    assert "期待数（expected）：24" in coverage.inner_text()
    assert "unknown_key：false" in coverage.inner_text()
    assert coverage.locator("pre").count() == 0
    coverage.get_by_text("原データ（JSON）", exact=True).click()
    assert json.loads(coverage.locator("pre").inner_text()) == {
        "valid_hours": 0,
        "expected": 24,
        "unknown_key": False,
    }
    hourly_label = page.get_by_text("時別サンプル（JST、欠測は空欄）", exact=True)
    hourly = compact.locator("details").filter(has=hourly_label)
    assert hourly.locator("small").count() == 0
    hourly.locator("summary").click()
    hourly.locator("small").first.wait_for()
    assert hourly.locator("small").all_text_contents() == [
        "00:00　0 ℃",
        "01:00　—",
        "02:00　12 ℃",
    ]
    hourly.locator("summary").click()
    hourly.locator("summary").click()
    assert hourly.locator("small").count() == 3
    samples_label = page.get_by_text("時系列サンプル", exact=True)
    samples = compact.locator("details").filter(has=samples_label)
    assert samples.locator("small").count() == 0
    samples.locator("summary").click()
    assert "0 Kp" in samples.locator("small").inner_text()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    counts = page.evaluate("""() => {
        const root = document.createElement('div');
        const row = structuredClone(detailFixture);
        row.payload.extra.hourly_values = Array.from({length:24}, (_, i) => i);
        const begin = performance.now();
        for (let i = 0; i < 100; i++) root.append(rowDetail(row, {compact:true}));
        const elapsed = performance.now() - begin;
        const pending = [...root.querySelectorAll('details')].filter(
            node => node.firstElementChild?.textContent.startsWith('時別サンプル')
        );
        return {
            groups: pending.length,
            sampleNodes: pending.reduce((sum, node) => sum + node.querySelectorAll('small').length, 0),
            elapsedMs: elapsed
        };
    }""")
    assert counts["groups"] == 100
    assert counts["sampleNodes"] == 0
    print(f"Lazy hourly fixture: 2400 deferred sample nodes; build {counts['elapsedMs']:.1f} ms")
    page.evaluate("""() => {
        const row = structuredClone(detailFixture);
        row.metric_id = 'EQ.04';
        row.source_id = 'jma_quake509';
        row.payload.extra.event_details = [
            {origin_time: '2026-12-07T14:00:00Z', maximum_intensity: '1',
                prefectures: ['大阪府'], near_kinki: true},
            {origin_time: '2026-12-07T13:00:00Z', maximum_intensity: '2',
                prefectures: ['東京都'], near_kinki: false},
        ];
        const detail = rowDetail(row, {compact:true});
        detail.open = true;
        document.getElementById('fixture').append(detail);
    }""")
    nearby = page.get_by_text("保存時の内訳（1件）", exact=True)
    nearby.click()
    items = nearby.locator("..").locator("li")
    items.first.wait_for()
    assert items.all_text_contents() == ["2026-12-07T14:00:00Z ｜ 最大震度 1 ｜ 大阪府"]
    page.close()


def check_marine_saved_coverage(browser):
    page = browser.new_page()
    page.set_content('<div id="sample"></div>')
    page.evaluate("""() => {
        window.el = (tag, text) => {
            const node = document.createElement(tag);
            node.textContent = text || '';
            return node;
        };
        window.latestSeries = rows => rows;
        window.displayValue = row => String(row.payload.value_numeric);
        window.rowDetail = () => el('span');
        window.sources = {official:['大阪府']};
        window.fmt = value => value;
        window.periodicIds = new Set();
        window.marinePeakIds = new Set(['SEA.26', 'SEA.27']);
        window.marineSamplingIds = new Set(['SEA.17', 'SEA.20']);
        window.marineSamplingReference = [];
        window.marineSamplingChecked = new Set();
        window.recentChecked = new Set(['SEA.17','SEA.20','SEA.26','SEA.27']);
        window.marineFutureChecked = new Set(['SEA.26','SEA.27']);
        const row = (id, loc, day, value) => ({
            metric_id:id, source_id:'official', location_id:loc, local_date:day,
            payload:{value_numeric:value,location:{name:loc},fetched_at:'2026-10-02T00:00:00Z'}
        });
        window.recentReference = [
            row('SEA.17','osaka-pref-sea:A-2:surface','2026-10-01',31.3),
            row('SEA.17','osaka-pref-sea:A-2:bottom','2026-10-01',32.8),
            row('SEA.20','osaka-pref-sea:A-2:surface','2026-10-01',7.2)
        ];
        window.marineFutureReference = [
            row('SEA.26','grid','2026-12-09',3.516),
            row('SEA.27','grid','2026-12-09',6.612)
        ];
    }""")
    source = (ROOT / "frontend/world/world.template.js").read_text(encoding="utf-8")
    stats = (ROOT / "frontend/world/observation-statistics.js").read_text(encoding="utf-8")
    page.add_script_tag(
        content=stats
        + "\nwindow.referenceDateLabel = createObservationStatistics(new Map(), new Set()).referenceDateLabel;"
    )
    start = source.index("  async function loadMarineSamplingReference")
    end = source.index("  function missingStatus", start)
    page.add_script_tag(content=source[start:end])
    result = page.evaluate("""() => marineSavedCoverage(
        ['SEA.16','SEA.17','SEA.20','SEA.26','SEA.27'].map(id => ({id,supported:true})),
        new Set(['SEA.16'])
    )""")
    assert result == {"available": 5, "total": 5, "unchecked": 0}
    page.evaluate("""() => {
        window.today = () => '2026-12-08';
        window.validate = rows => rows;
        window.requests = [];
        window.req = async (table, params) => {
            requests.push(params);
            if (params.local_date.startsWith('lt.')) return [];
            return [{metric_id:'SEA.17',source_id:'osaka_pref_sea_water',data_type:'OBS',
                local_date:'2026-10-01'}];
        };
        window.allRows = async (table, params) => {
            requests.push(params);
            return [{...recentReference[0],source_id:'osaka_pref_sea_water',data_type:'OBS'}];
        };
    }""")
    result = page.evaluate("""async () => {
        const rows = await loadMarineSamplingReference('SEA.17', '2026-01-01', {});
        return {date:rows[0].local_date, requests:requests.map(r => r.local_date)};
    }""")
    assert result == {
        "date": "2026-10-01",
        "requests": ["lt.2026-01-01", "lte.2026-12-08", "eq.2026-10-01"],
    }
    page.evaluate("""() => marineSamplingPanel(
        document.getElementById('sample'), marineReferenceRows('SEA.17'), '2026-12-08'
    )""")
    assert page.locator("#sample > strong").inner_text() == "31.3"
    assert "2026-10-01（選択日とは別）" in page.locator("#sample").inner_text()
    assert "2026-10-02T00:00:00Z 取得" in page.locator("#sample").inner_text()
    assert not page.locator("#sample details").evaluate("node => node.open")
    page.locator("#sample summary").click()
    assert "32.8" in page.locator("#sample details").inner_text()
    page.get_by_label("海洋水質の観測層").select_option("bottom")
    assert page.locator("#sample > strong").inner_text() == "32.8"
    page.get_by_label("海洋水質の観測層").select_option("lowest")
    assert page.locator("#sample > strong").inner_text() == "選択した地点・層の採水値なし"
    assert "2026-10-01（選択日とは別）" in page.locator("#sample details").inner_text()
    page.close()


def check_older_daily_reference(browser):
    page = browser.new_page()
    page.set_content("<div></div>")
    page.evaluate("""() => {
        window.shift = () => '2026-11-08';
        window.validate = (rows, day) => rows.filter(r => r.local_date === day);
        window.latestPastReference = (rows, id, day) => rows.filter(r =>
            r.metric_id === id && r.local_date < day && !r.payload.invalid &&
            (Number.isFinite(r.payload.value_numeric) ||
                (typeof r.payload.value_text === 'string' && r.payload.value_text.trim())));
        const row = (day, value, invalid=false) => ({
            metric_id:'SW.36',local_date:day,payload:{value_numeric:value,invalid}
        });
        window.req = async (table, params) => {
            if (params.metric_id === 'eq.SW.99') return [];
            if (params.local_date !== 'lt.2026-11-08') throw Error('wrong date bound');
            return [row('2026-11-07',999,true),row('2026-10-31',0)];
        };
        window.allRows = async (table, params) => {
            if (params.local_date !== 'eq.2026-10-31') throw Error('wrong reference day');
            return [row('2026-10-31',0)];
        };
    }""")
    source = (ROOT / "frontend/world/world.template.js").read_text(encoding="utf-8")
    start = source.index("  async function loadOlderDailyReference")
    end = source.index("  function validUpperGapReference", start)
    page.add_script_tag(content=source[start:end])
    result = page.evaluate("""async () => ({
        saved:await loadOlderDailyReference('SW.36','2026-12-08',{}),
        empty:await loadOlderDailyReference('SW.99','2026-12-08',{})
    })""")
    assert result["saved"][0]["local_date"] == "2026-10-31"
    assert result["saved"][0]["payload"]["value_numeric"] == 0
    assert result["empty"] == []
    page.close()


def check_upper_gap_reference(browser):
    page = browser.new_page()
    page.set_content("<div></div>")
    page.evaluate("""() => {
        window.upperGapSources = {
            'UP.21':['om_ecmwf_vertical','FCST','m/s'],
            'UP.28':['noaa_igra_derived','DERIVED','m'],
            'UP.29':['noaa_igra_derived','DERIVED','m']
        };
        window.today = () => '2026-12-08';
        window.shift = (day, delta) => {
            const d = new Date(day + 'T00:00:00Z');
            d.setUTCDate(d.getUTCDate() + delta);
            return d.toISOString().slice(0,10);
        };
        window.validDate = day => /^\d{4}-\d{2}-\d{2}$/.test(day);
        window.validate = rows => rows;
        window.numeric = r => Number.isFinite(r.payload.value_numeric);
        window.partialRecord = () => false;
        const forecast = {
            metric_id:'UP.21',source_id:'om_ecmwf_vertical',data_type:'FCST',
            local_date:'2026-12-09',
            payload:{canonical_unit:'m/s',value_numeric:0.12,
                fetched_at:'2026-12-08T07:27:53Z',
                coverage:{valid_hours:24,expected:24},
                extra:{model:'ecmwf_ifs025',pressure_hpa:700},
                quality_flag:'24 hourly model forecast values; not observation'}
        };
        const lfc = {
            metric_id:'UP.28',source_id:'noaa_igra_derived',data_type:'DERIVED',
            local_date:'2026-12-06',
            payload:{canonical_unit:'m',value_numeric:1200,
                fetched_at:'2026-12-08T07:28:24Z',
                extra:{parent_data_type:'OBS',height_reference:'AGL',
                    source_variable:'LFCHGT',nominal_time:'2026-12-06T00:00:00Z'},
                quality_flag:'NOAA sounding-derived; missing levels not substituted'}
        };
        const el = {...lfc,metric_id:'UP.29',payload:{
            ...lfc.payload,value_numeric:9000,
            extra:{...lfc.payload.extra,source_variable:'LNBHGT'}}};
        window.rows = [forecast,lfc,el];
        window.req = async (table, params) => rows.filter(r =>
            params.metric_id === 'eq.'+r.metric_id &&
            params.source_id === 'eq.'+r.source_id &&
            params.data_type === 'eq.'+r.data_type &&
            (params.local_date.startsWith('lt.')
                ? r.local_date < params.local_date.slice(3)
                : r.local_date <= params.local_date.slice(4))
        );
    }""")
    source = (ROOT / "frontend/world/world.template.js").read_text(encoding="utf-8")
    start = source.index("  function validUpperGapReference")
    end = source.index("  async function loadMarineSamplingReference", start)
    page.add_script_tag(content=source[start:end])
    result = page.evaluate("""async () => {
        const ids = ['UP.21','UP.28','UP.29'];
        const found = await Promise.all(ids.map(id => loadUpperGapReference(id,'2026-12-08',{})));
        const invalid = {...rows[1],payload:{...rows[1].payload,value_numeric:-99999}};
        const forecastAsObs = {...rows[0],data_type:'OBS'};
        return {
            dates:found.map(list => list[0]?.local_date),
            values:found.map(list => list[0]?.payload.value_numeric),
            rejectsMissing:!validUpperGapReference(invalid,'UP.28'),
            rejectsForecastAsObs:!validUpperGapReference(forecastAsObs,'UP.21')
        };
    }""")
    assert result == {
        "dates": ["2026-12-09", "2026-12-06", "2026-12-06"],
        "values": [0.12, 1200, 9000],
        "rejectsMissing": True,
        "rejectsForecastAsObs": True,
    }
    page.close()


def check_upper_station_rows(browser):
    page = browser.new_page()
    page.set_content("<div></div>")
    page.evaluate("""() => {
        window.validate = rows => rows;
        window.numeric = r => Number.isFinite(r.payload.value_numeric);
        window.partialRecord = () => false;
        window.comparisonKey = r => [
            r.metric_id,r.source_id,r.location_id,r.data_type,
            r.payload.extra.nominal_time.slice(11,16)
        ].join('|');
        const row = (day,hour,station,kind='OBS') => ({
            metric_id:'UP.02',source_id:'jma_upper_air',
            location_id:'jma-upper-'+station,data_type:kind,local_date:day,
            payload:{value_numeric:2,location:{station_id:station},
                fetched_at:day+'T15:00:00Z',
                extra:{nominal_time:day+'T'+hour+':00Z',parent_data_type:'OBS'}}
        });
        window.rows = [
            row('2026-12-07','00:00','47778'),
            row('2026-12-08','00:00','47778'),
            row('2026-12-07','12:00','47778'),
            row('2026-12-08','12:00','47646'),
            row('2026-12-09','12:00','47778'),
            row('2026-12-08','12:00','47778','FCST')
        ];
    }""")
    source = (ROOT / "frontend/world/world.template.js").read_text(encoding="utf-8")
    start = source.index("  function upperAuditMatches")
    end = source.index("  function indexComparisons", start)
    page.add_script_tag(content=source[start:end])
    scope_result = page.evaluate("""() => {
        const r = (id, location, region, kind) => ({
            metric_id:id,location_id:location,data_type:kind,payload:{location:{region}}
        });
        const samples = [
            r('UP.02','jma-upper-47778','近畿','OBS'),
            r('UP.02','jma-upper-47646','関東','OBS'),
            r('UP.21','model','近畿','FCST'),
            r('UP.28','igra',null,'DERIVED'),
            r('WX.01','other','関東','FCST')
        ];
        return samples.map(row => upperAuditMatches(row,'近畿','OBS'));
    }""")
    assert scope_result == [True, False, False, False, True]
    start = source.index("  function upperStationRows")
    end = source.index("  async function loadUpperStation", start)
    page.add_script_tag(content=source[start:end])
    result = page.evaluate("""() => upperStationRows(rows,'47778','2026-12-08')
        .map(r => r.payload.extra.nominal_time)""")
    assert sorted(result) == ["2026-12-07T12:00:00Z", "2026-12-08T00:00:00Z"]
    result = page.evaluate("""() => {
        const candidate = (r,id,pressure) => ({
            ...r,metric_id:id,payload:{...r.payload,
                extra:{...r.payload.extra,pressure_hpa:pressure}}
        });
        const input = [
            candidate(rows[0],'UP.03',700),
            candidate(rows[1],'UP.02',850),
            candidate(rows[2],'UP.03',700),
            candidate(rows[3],'UP.03',700),
            candidate(rows[4],'UP.03',700),
            candidate(rows[5],'UP.03',700)
        ];
        return [upperProfileSnapshot(input,'47778','2026-12-08',9),
                upperProfileSnapshot(input,'47778','2026-12-08',21)];
    }""")
    assert result[0]["date"] == "2026-12-08"
    assert result[0]["levels"][1]["values"] == [2, None, None]
    assert result[0]["levels"][2]["values"] == [None, None, None]
    assert result[1]["date"] == "2026-12-07"
    assert result[1]["levels"][2]["values"] == [2, None, None]
    page.close()


def check_climate_indices(page, enter):
    """Exercise observation and analysis with synthetic NOAA CPC-shaped rows."""
    page.evaluate("""() => {
        window.__mockConfig = JSON.stringify({
            url: 'https://climate-fixture.supabase.co', key: 'sb_publishable_fixture'
        });
        const rows = ['ao', 'aao', 'nao', 'pna'].flatMap((index, i) =>
            ['2024-02-28', '2024-02-29', '2024-03-01'].flatMap((local_date, day) => {
                if (index === 'pna' && day === 1) return [];
                const key = {
                    metric_id: 'CLM.0' + (i + 1), source_id: 'cpc_' + index + '521',
                    location_id: 'cpc-' + index, local_date, data_type: 'ANALYSIS'
                };
                return [{...key, record_id: 'fixture:' + index + ':' + local_date, revision: 1,
                    payload: {...key, schema_version: 1, canonical_unit: '指数',
                        value_numeric: i + day - 2, fetched_at: '2024-03-02T00:00:00Z',
                        location: {name: 'NOAA CPC 大気循環解析', kind: 'global'},
                        extra: {date_basis: 'CPC analysis date UTC', product: 'CDAS',
                            column: index + '_index_cdas'}}}];
            }));
        // Reproduce a previously saved AAO-only selection before opening all charts.
        const legacyKey = JSON.stringify(['CLM.01', '指数',
            [...new Set(rows.map(row => row.location_id))].sort(), 'ANALYSIS']);
        const audit = window.__fixturePlotAudit;
        audit.selectedSeriesByCard.set(legacyKey, [
            audit.identity(rows.find(row => row.metric_id === 'CLM.02'))
        ]);
        const matches = (filter, value) => !filter ||
            (filter.startsWith('eq.') && value === filter.slice(3)) ||
            (filter.startsWith('neq.') && value !== filter.slice(4)) ||
            (filter.startsWith('in.(') &&
                filter.slice(4, -1).split(',').some(item => item === value ||
                    item === JSON.stringify(value))) ||
            (filter.startsWith('gte.') && value >= filter.slice(4));
        window.climateFetches = 0;
        window.fetch = async url => {
            window.climateFetches++;
            const request = new URL(url), params = request.searchParams;
            const data = request.pathname.endsWith('/world500_records') ? rows.filter(row =>
                ['local_date', 'metric_id', 'source_id', 'location_id', 'data_type'].every(
                    field => matches(params.get(field), row[field])
                )) : [];
            return {ok: true, json: async () => data};
        };
    }""")
    enter("log")
    page.wait_for_function(
        "document.getElementById('world500Status').textContent.includes('表示用 4行')"
    )
    inventory = page.locator(".world517-audit")
    for number in range(1, 5):
        metric = f"CLM.0{number}"
        page.locator("#world500Search").fill(metric)
        assert inventory.locator(f'[data-icon-metric="{metric}"]').count() == 1
        card = page.locator(f'#world500Metrics article:has([data-icon-metric="{metric}"])')
        assert "（解析・再解析値）" in card.locator(".world-metric-kind").inner_text()
        assert f"{number - 1} 指数" in card.inner_text()
    page.locator("#world500Search").clear()

    enter("stats")
    root = page.locator("#world500Chart")
    root.get_by_label("分野", exact=True).select_option("CLM")
    root.get_by_label("グラフ検索").fill("CLM.04")
    assert root.locator(".world500-picker-row:visible").count() == 1
    root.get_by_role("button", name="表示候補をすべて選択", exact=True).click()
    card = root.locator('[data-chart-id="CLM.01"]')
    card.get_by_role("button", name="気候循環指数の詳細・設定を開く").click()
    sheet = page.get_by_role("dialog")
    location = sheet.get_by_label("地点", exact=True)
    assert location.input_value() == "__sampled__"
    assert sheet.get_by_label("保存種別").input_value() == "ANALYSIS"
    paths = sheet.locator('svg.world500-main-plot path[stroke-width="1.7"]')
    paths.first.wait_for()
    assert paths.count() == 4
    colors = paths.evaluate_all("nodes => nodes.map(node => node.getAttribute('stroke'))")
    assert len(set(colors)) == 4
    readout = sheet.locator(".world500-chart-readout")
    heading = readout.locator(":scope > strong")
    assert heading.inner_text() == "2024-03-01 UTC（原典日）"
    assert "0 指数" in readout.inner_text()
    plot = sheet.locator("svg.world500-interactive-plot")
    plot.press("ArrowLeft")
    assert heading.inner_text() == "2024-02-29 UTC（原典日）"
    assert "欠測" in readout.inner_text()
    plot.evaluate(
        "node => node.dispatchEvent(new CustomEvent('nexus-chart-date', {detail:'1900-01-01'}))"
    )
    assert heading.inner_text() == "1900-01-01 UTC（原典日）（表示期間外）"
    plot.press("End")
    segments = paths.evaluate_all(
        "nodes => nodes.map(node => node.getAttribute('d').split('M').length - 1)"
    )
    assert sorted(segments) == [1, 1, 1, 2]
    # Two isolated PNA points have no connecting stroke or path bounding box.
    gap = segments.index(2)
    assert all(paths.nth(i).is_visible() for i in range(4) if i != gap)
    points = sheet.locator(f'svg.world500-main-plot [data-point-marker][fill="{colors[gap]}"]')
    assert points.count() == 2 and all(point.is_visible() for point in points.all())
    assert len(set(location.locator('option[value^="cpc-"]').all_text_contents())) == 4

    pna = sheet.get_by_role("checkbox", name="太平洋・北米パターン PNA 日指数", exact=False)
    assert pna.is_checked()
    pna.uncheck()
    assert paths.count() == 3
    location.select_option("cpc-pna")
    page.wait_for_function(
        "document.querySelector('[data-chart-id=\"CLM.01\"] .world500-card-status')"
        ".textContent.includes('有効系列：1 系列')"
    )
    requests = page.evaluate("climateFetches")
    location.select_option("__sampled__")
    pna.wait_for()
    assert page.evaluate("climateFetches") == requests
    assert not pna.is_checked()
    assert paths.count() == 3
    page.keyboard.press("Escape")
    print("PASS: CLM.01–04 observation search, default comparison, gaps and saved series choice")


def check_analysis_category_audit(page):
    """Check common card structure across all categories without a live database."""
    root = page.locator("#world500Chart")
    groups = page.evaluate("WORLD500_GROUPS")
    categories = page.evaluate(
        "Array.from(new Set(WORLD500_CATALOG.filter(m => m.supported).map(m => m.category)))"
    )
    destination = os.environ.get("NEXUS_ANALYSIS_AUDIT_DIR")
    output = Path(destination) if destination else None
    if output:
        output.mkdir(parents=True, exist_ok=True)
    report = []
    for category in categories:
        root.get_by_label("分野", exact=True).select_option(category)
        assert root.get_by_role("heading", name=groups[category], exact=True).count() == 1
        root.get_by_role("button", name="表示候補をすべて選択", exact=True).click()
        cards = root.locator(".world500-chart-card")
        assert cards.count() > 0, category
        details = cards.evaluate_all("""nodes => nodes.map(node => ({
            id: node.dataset.chartId,
            title: node.querySelector('h4')?.textContent || '',
            controls: Boolean(node.querySelector('.world500-card-controls')),
            status: Boolean(node.querySelector('.world500-card-status')),
            actions: Boolean(node.querySelector('.world500-chart-actions'))
        }))""")
        assert all(
            item["id"]
            and item["title"].endswith(("日別", "月次", "年次"))
            and item["controls"]
            and item["status"]
            and item["actions"]
            for item in details
        ), (category, details)
        assert len({item["id"] for item in details}) == len(details), category
        for width, height in [(390, 844), (1200, 900)]:
            page.set_viewport_size({"width": width, "height": height})
            overflow = cards.evaluate_all("""nodes => nodes
                .filter(node => node.getClientRects().length)
                .filter(node => node.scrollWidth > node.clientWidth + 1)
                .map(node => node.dataset.chartId)""")
            assert not overflow, (category, width, overflow)
            if output:
                root.get_by_label("分野", exact=True).scroll_into_view_if_needed()
                page.screenshot(path=str(output / f"{category}-{width}.png"), animations="disabled")
        report.append({"category": category, "name": groups[category], "cards": len(details)})
    if output:
        (output / "coverage.json").write_text(
            json.dumps(
                {"mode": "isolated fixture", "categories": report}, ensure_ascii=False, indent=2
            )
            + "\n",
            encoding="utf-8",
        )
    root.get_by_label("分野", exact=True).select_option("all")
    print(f"PASS: common analysis card structure for {len(report)} categories; no live DB")


def check_analysis_detail_layout_audit(page):
    """Audit every detail card shell against the catalogue at six viewport widths."""
    root = page.locator("#world500Chart")
    page.add_script_tag(
        content=(ROOT / "frontend/world/observation-dashboard.js").read_text(encoding="utf-8")
    )
    expected = page.evaluate("""() => {
        const dashboard = createObservationDashboard({
            catalog: WORLD500_CATALOG, groups: WORLD500_GROUPS
        });
        const cards = dashboard.makeCards();
        return cards.map(card => ({
            id: card.id, category: card.category, metrics: card.metrics.map(m => m.id)
        }));
    }""")
    supported = page.evaluate("WORLD500_CATALOG.filter(m => m.supported).map(m => m.id)")
    assigned = [metric for card in expected for metric in card["metrics"]]
    assert sorted(assigned) == sorted(supported)
    assert len({card["id"] for card in expected}) == len(expected)
    report = []
    original_viewport = page.viewport_size
    original_mode = root.get_by_label("グラフ構成", exact=True).input_value()
    try:
        root.get_by_label("グラフ構成", exact=True).select_option("detail")
        for category in sorted({card["category"] for card in expected}):
            root.get_by_label("分野", exact=True).select_option(category)
            root.get_by_role("button", name="表示候補をすべて選択", exact=True).click()
            cards = root.locator(".world500-chart-card")
            ids = sorted(card["id"] for card in expected if card["category"] == category)
            assert sorted(cards.evaluate_all("nodes => nodes.map(n => n.dataset.chartId)")) == ids
            for width, height in (
                (320, 844),
                (390, 844),
                (768, 1024),
                (1024, 768),
                (1200, 900),
                (1800, 900),
            ):
                page.set_viewport_size({"width": width, "height": height})
                result = cards.evaluate_all("""nodes => {
                    return nodes.map(node => ({
                        id: node.dataset.chartId,
                        visible: node.getClientRects().length > 0 && node.clientWidth > 0,
                        columns: node.matches('.world500-theme-grid > *') ?
                            getComputedStyle(node.parentElement).gridTemplateColumns.split(' ').length : 0,
                        overflow: node.scrollWidth > node.clientWidth + 1,
                        structure: Boolean(node.querySelector('h4') &&
                            node.querySelector('.world500-card-controls') &&
                            node.querySelector('.world500-card-status') &&
                            node.querySelector('.world500-chart-actions') &&
                            node.querySelector('.world500-chart-preview > button') &&
                            !node.querySelector('.world500-chart-detail-content').getClientRects().length)
                    }));
                }""")
                assert sorted(item["id"] for item in result) == ids
                failures = [
                    item
                    for item in result
                    if not item["visible"]
                    or item["columns"] != 1
                    or item["overflow"]
                    or not item["structure"]
                ]
                assert not failures, (category, width, failures)
                report.append(
                    {"category": category, "layout": "one", "width": width, "cards": len(ids)}
                )
    finally:
        root.get_by_label("グラフ構成", exact=True).select_option(original_mode)
        root.get_by_label("分野", exact=True).select_option("all")
        page.set_viewport_size(original_viewport)
    total = sum(item["cards"] for item in report)
    assert total == len(expected) * 6
    destination = os.environ.get("NEXUS_ANALYSIS_AUDIT_DIR")
    if destination:
        output = Path(destination)
        output.mkdir(parents=True, exist_ok=True)
        (output / "detail-layout-coverage.json").write_text(
            json.dumps(
                {
                    "scope": "isolated detail card shells, not full data plots",
                    "cards": len(expected),
                    "supported_metrics": len(supported),
                    "conditions": total,
                    "results": report,
                },
                ensure_ascii=False,
                indent=2,
            )
            + "\n",
            encoding="utf-8",
        )
    print(f"PASS: {len(expected)} detail card shells; {total} layout conditions; no live DB")


def check_forecast_history_mode(browser):
    """Exercise the actual card default, visible type label and snapshot switch."""
    page = browser.new_page(viewport={"width": 390, "height": 844})
    url = "https://forecast-history-fixture.test/"
    page.route("**/*", lambda route: route.abort())
    page.route(
        url,
        lambda route: route.fulfill(
            status=200,
            content_type="text/html",
            body="""
        <input id="world500Date" value="2024-03-01" type="date">
        <input id="world500Period" value="10">
        <input id="world500Metric" value="WX.29">
        <input id="world500Series" value="FCST">
        <div id="world500ChartStatus"></div><div id="world500Chart"></div>
        """,
        ),
    )
    try:
        page.goto(url)
        for path in (
            "frontend/shared/utc-day.js",
            "frontend/ui/chart-bottom-sheet.js",
            "frontend/world/observation-dashboard.js",
        ):
            page.add_script_tag(content=(ROOT / path).read_text(encoding="utf-8"))
        page.evaluate("""() => {
            const metric = {id: 'WX.29', name: '全雲量', category: 'WX', unit: '%', supported: true};
            const rows = ['2024-02-27','2024-02-28','2024-03-01'].map((local_date,i) => ({
                metric_id: metric.id, source_id: 'om_hourly', location_id: 'tsukamoto-grid:fixture',
                data_type: 'FCST', local_date, revision: 1, payload: {
                    canonical_unit: '%', value_numeric: i * 10, fetched_at: local_date+'T01:00:00Z',
                    location: {name:'模擬塚本'}, extra: {model:'fixture'}
                }
            }));
            window.forecastReads = 0;
            const dashboard = createObservationDashboard({
                catalog: [metric], groups: {WX:'気象'},
                req: async () => {window.forecastReads++; return rows;},
                cfg: () => ({root:'fixture', key:'fixture'}),
                validate: rows => rows, numeric: row => Number.isFinite(row.payload.value_numeric),
                partialRecord: () => false, validDate: day => Number.isFinite(Date.parse(day)),
                shift: (day,n) => new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10),
                $: id => document.getElementById(id),
                el: (tag,text,cls) => {
                    const node = document.createElement(tag);
                    if (text != null) node.textContent=text;
                    if (cls) node.className=cls;
                    return node;
                },
                sources: {om_hourly:['Open-Meteo']}, types: {FCST:'予報'}
            });
            dashboard.render();
        }""")
        card = page.locator(".world500-chart-card")
        expect(card.locator("h4")).to_contain_text("保存予報履歴（実測ではない）")
        expect(card.locator("svg.world500-main-plot [data-point-marker]")).to_have_count(3)
        plot = card.locator("svg.world500-main-plot")
        expect(plot.locator(".nexus-chart-area")).to_have_count(1)
        trend = plot.locator('path[stroke-width="1.7"][stroke-dasharray]')
        expect(trend).to_have_count(1)
        assert trend.get_attribute("d").count("L") == 1  # Leap day is missing.
        reads = page.evaluate("window.forecastReads")
        card.get_by_role("button", name="詳細・設定を開く", exact=False).click()
        picker = page.get_by_label("予報スナップショット")
        expect(picker).to_have_value("__daily_saved_forecasts__")
        picker.select_option("__latest_each_series__")
        expect(card.locator("h4")).not_to_contain_text("保存予報履歴")
        expect(page.locator("svg.world500-main-plot [data-point-marker]")).to_have_count(1)
        picker.select_option("__daily_saved_forecasts__")
        expect(card.locator("h4")).to_contain_text("保存予報履歴（実測ではない）")
        expect(page.locator("svg.world500-main-plot [data-point-marker]")).to_have_count(3)
        assert page.evaluate("window.forecastReads") == reads
    finally:
        page.close()


def check_daily_forecast_history(page):
    """Saved forecasts retain target days and per-day provenance, never a trend line."""
    original = page.viewport_size
    try:
        for width in (390, 768, 1200):
            page.set_viewport_size({"width": width, "height": 900})
            result = page.evaluate("""() => {
                const api = window.__fixturePlotAudit;
                const metric = WORLD500_CATALOG.find(m => m.id === 'WX.29');
                const days = ['2024-02-27', '2024-02-28', '2024-03-01'];
                const rows = days.map((local_date, i) => {
                    const fields = {metric_id: metric.id, local_date, source_id: 'om_hourly',
                        location_id: 'tsukamoto-grid:fixture', data_type: 'FCST'};
                    return {...fields, record_id: 'forecast:' + i, revision: 1,
                        payload: {...fields, schema_version: 1, canonical_unit: '%',
                            value_numeric: i * 10, fetched_at: local_date + 'T01:00:00Z',
                            location: {name: '模擬塚本'}, extra: {model: 'fixture'}}};
                });
                const card = {...api.makeCards([metric])[0], period: 'day', forecastHistory: true};
                const snapshots = api.collectSeries(rows, card, 'FCST');
                const history = api.dailyForecastHistory(snapshots);
                const root = document.createElement('div');
                document.getElementById('world500Chart').append(root);
                const results = [];
                try {
                    for (const style of ['points', 'bar']) {
                        root.replaceChildren();
                        api.draw(root, history, {...card, style}, days[0], days.at(-1), true);
                        const svg = root.querySelector('svg.world500-main-plot');
                        const markers = [...svg.querySelectorAll('[data-point-marker]')];
                        results.push({
                            style, points: markers.length,
                            paths: svg.querySelectorAll('path[stroke-width="1.7"]').length,
                            dates: markers.map(p => p.querySelector('title')?.textContent),
                            insight: Boolean(root.querySelector('.world500-scientific-insight')),
                            overflow: root.scrollWidth > root.clientWidth + 1,
                        });
                    }
                } finally { root.remove(); }
                return results;
            }""")
            for plot in result:
                assert plot["points"] == 3 and plot["paths"] == 0, plot
                assert not plot["insight"] and not plot["overflow"], plot
                assert all(
                    "保存予報" in label and "取得時刻" in label for label in plot["dates"]
                ), plot
                assert not any(label.startswith("2024-02-29") for label in plot["dates"]), plot
    finally:
        page.set_viewport_size(original)
    print(
        "PASS: saved forecast history points/bar, per-day timestamps, no interpolation (3 widths)"
    )


def check_catalog_event_ledgers(page):
    """Use production filtering, ledger row rendering and time-series drawing in isolation."""
    original_viewport = page.viewport_size
    report = []
    try:
        for width, height in ((320, 700), (390, 844), (768, 1024), (1200, 900)):
            page.set_viewport_size({"width": width, "height": height})
            result = page.evaluate("""async () => {
                const api = window.__fixturePlotAudit;
                const cards = window.__fixtureChartCards.filter(card => card.style === 'event');
                const shell = document.createElement('section');
                shell.className = 'world500-theme';
                document.getElementById('world500Chart').append(shell);
                const dates = ['2024-02-28', '2024-02-29', '2024-03-01'];
                const kind = 'ANALYSIS';
                const record = (metric, date, value, revision = 1, extra = {}, dataType = kind) => {
                    const fields = {metric_id: metric.id, local_date: date,
                        source_id: 'om_archive', location_id: 'tsukamoto-grid:fixture',
                        data_type: dataType};
                    return {...fields, revision, payload: {...fields,
                        canonical_unit: metric.unit || '',
                        ...(typeof value === 'number' ? {value_numeric: value} : {value_text: value}),
                        fetched_at: '2024-03-02T00:00:00Z',
                        location: {name: '模擬塚本'}, extra: {}, ...extra}};
                };
                const checked = [];
                let historyChecks;
                try {
                    for (const card of cards) {
                        const root = document.createElement('section');
                        root.className = 'world500-chart-card';
                        shell.append(root);
                        try {
                            const input = card.metrics.flatMap(metric => [
                                record(metric, dates[0], metric.unit === 'JST' ? '06:15' : 0),
                                record(metric, dates[2], '旧版', 1),
                                record(metric, dates[2], metric.unit === 'JST'
                                    ? '18:45' : '模擬分類', 2),
                                record(metric, dates[1], '欠測候補', 1, {quality_flag: 'MISSING'}),
                                record(metric, dates[1], '不完全候補', 1,
                                    {extra: {day_complete: false}}),
                                record(metric, dates[1], '対象外候補', 1,
                                    {status: 'NOT_APPLICABLE'})
                            ]);
                            const rows = api.collectEvents(input, card, kind);
                            const ledger = document.createElement('div');
                            root.append(ledger);
                            api.appendEventLedger(ledger, rows);
                            const current = ledger.querySelector('.world500-event-latest');
                            const history = ledger.querySelector('.world500-event-history');
                            const selected = history.querySelector('.world500-event-selected');
                            const retained = rows.length === card.metrics.length * 2
                                && rows.every(row => row.local_date === dates[0]
                                    || (row.local_date === dates[2] && row.revision === 2))
                                && rows.every(row => api.formatEventValue(row.payload)
                                    !== '欠測・未取得');
                            const collapsed = !history.open && !selected.hasChildNodes();
                            const opened = new Promise(resolve =>
                                history.addEventListener('toggle', resolve, {once: true}));
                            history.querySelector('summary').click();
                            await opened;
                            const groups = history.open
                                && ledger.querySelector('time').dateTime === dates[2]
                                && history.querySelector('select').value === dates[0]
                                && [current, selected].every(day => day.querySelectorAll(
                                    '.world500-event-value').length === card.metrics.length);
                            const paragraphs = [current, selected].flatMap(day =>
                                [...day.querySelectorAll('.world500-event-value')]);
                            const text = paragraphs.length === rows.length
                                && paragraphs.every((p, i) =>
                                    p.textContent === api.formatEventValue(rows[i].payload))
                                && !/旧版|欠測候補|不完全候補|対象外候補/.test(ledger.textContent);
                            const clocks = api.clockSeries(rows);
                            const expectedClocks = card.metrics.filter(m => m.unit === 'JST').length;
                            let clockOK = clocks.length === expectedClocks;
                            if (clocks.length) {
                                const plot = document.createElement('div');
                                root.append(plot);
                                api.draw(plot, clocks, {...card, style: 'clock', axis: [0, 24]},
                                    dates[0], dates[2], true, () => {});
                                const svg = plot.querySelector('svg.world500-interactive-plot');
                                const paths = svg ? [...svg.querySelectorAll('path[stroke-width="1.7"]')]
                                    : [];
                                clockOK = clockOK && clocks.every(item =>
                                    item.values.get(dates[0]) === 6.25 &&
                                    item.values.get(dates[2]) === 18.75 &&
                                    !item.values.has(dates[1])) &&
                                    Boolean(svg && svg.querySelector('.world500-axis-unit')
                                        ?.textContent === 'JST 時') &&
                                    paths.length === clocks.length && paths.every(path =>
                                        (path.getAttribute('d').match(/M/g) || []).length === 2 &&
                                        !/NaN|Infinity/.test(path.getAttribute('d')));
                            }
                            checked.push({view: card.view, id: card.id, metrics: card.metrics.length,
                                records: rows.length, clockSeries: clocks.length,
                                ok: retained && collapsed && groups && text && clockOK &&
                                    root.getBoundingClientRect().width > 0});
                        } catch (error) {
                            checked.push({view: card.view, id: card.id, ok: false, error: String(error)});
                        } finally {
                            root.remove();
                        }
                    }
                    // Exercise the four astronomy groups and select the earliest of 21 days.
                    const card = cards.find(card => card.metrics.some(m => m.id === 'AST.29'));
                    const [term, kou, planet, meteor] = ['AST.27', 'AST.28', 'AST.29', 'AST.30']
                        .map(id => card.metrics.find(metric => metric.id === id));
                    const calculation = (metric, date, value, payload) =>
                        record(metric, date, value, 1, payload, 'CALC');
                    const last = '2024-02-21';
                    const planetText = '朝（高度条件の候補）: 金星(-4.0等・離角35°)'
                        + ' / 夕（高度条件の候補）: 候補なし';
                    const meteorText = '流星群（極大目安 2/20） ｜ 年別公表予報（参考）: 2/20 23:00頃 JST';
                    const planetRow = calculation(planet, last, planetText, {
                        source_url: 'https://example.test/astronomy',
                        extra: {threshold_deg: 10, sun_altitude_deg: -6, weather_evaluated: false,
                            not_actual_visibility: true}
                    });
                    const secondLocation = {...planetRow, location_id: 'fixture:2',
                        payload: {...planetRow.payload, location_id: 'fixture:2',
                            source_url: 'javascript:alert(1)', location: {name: '模擬京都'}}};
                    const input = [
                        ...Array.from({length: 21}, (_, i) => calculation(term,
                            '2024-02-' + String(i + 1).padStart(2, '0'),
                            i === 20 ? '雨水' : '立春')),
                        calculation(kou, last, '土脉潤起'),
                        planetRow, secondLocation, calculation(meteor, last, meteorText),
                    ];
                    const rows = api.collectEvents(input, card, 'CALC');
                    const root = document.createElement('section');
                    root.className = 'world500-chart-card';
                    shell.append(root);
                    api.appendEventLedger(root, rows.filter(row => row.local_date === last));
                    const singleDay = !root.querySelector('.world500-event-history');
                    root.replaceChildren();
                    api.appendEventLedger(root, rows);
                    const current = root.querySelector('.world500-event-latest');
                    const groups = [...current.querySelectorAll('.world500-event-group')];
                    const forecast = groups.find(group => group.querySelector('h5').textContent === planet.name);
                    const info = forecast.querySelector('details');
                    const compact = !info.open && !forecast.innerText.includes('出典：')
                        && forecast.querySelectorAll('.world500-event-value').length === 2
                        && forecast.querySelector('small').textContent === '高度条件に基づく候補'
                        && current.innerText.includes('年別公表予報（参考）');
                    info.querySelector('summary').click();
                    const provenance = info.open && info.querySelectorAll('li').length === 2
                        && info.innerText.includes('模擬京都')
                        && info.innerText.includes('惑星高度 10°以上')
                        && info.innerText.includes('気象未評価')
                        && info.querySelectorAll('a').length === 1
                        && info.querySelector('a').href === 'https://example.test/astronomy';
                    const history = root.querySelector('.world500-event-history');
                    const select = history.querySelector('select');
                    const selected = history.querySelector('.world500-event-selected');
                    const opened = new Promise(resolve =>
                        history.addEventListener('toggle', resolve, {once: true}));
                    history.querySelector('summary').click();
                    await opened;
                    const options = select.options.length === 20 && select.value === '2024-02-20'
                        && selected.querySelectorAll('.world500-event-value').length === 1;
                    select.value = '2024-02-01';
                    select.dispatchEvent(new Event('change'));
                    const earliest = rows.find(row => row.local_date === '2024-02-01');
                    const selection = select.value === earliest.local_date
                        && selected.querySelector('.world500-event-value').textContent
                            === api.formatEventValue(earliest.payload)
                        && root.querySelector('time').dateTime === last;
                    const fits = root.scrollWidth <= root.clientWidth + 1;
                    history.querySelector('summary').click();
                    historyChecks = {singleDay, groups: groups.length === 4, compact,
                        provenance, options, selection, fits, folded: !history.open};
                } finally {
                    shell.remove();
                }
                return {checked, historyChecks};
            }""")
            failures = [item for item in result["checked"] if not item["ok"]]
            assert result["checked"] and not failures, (width, failures)
            assert all(result["historyChecks"].values()), (width, result["historyChecks"])
            report.append({"width": width, **result})
    finally:
        page.set_viewport_size(original_viewport)
    count = sum(len(item["checked"]) for item in report)
    destination = os.environ.get("NEXUS_ANALYSIS_AUDIT_DIR")
    if destination:
        output = Path(destination)
        output.mkdir(parents=True, exist_ok=True)
        (output / "event-ledger-coverage.json").write_text(
            json.dumps(
                {
                    "scope": "synthetic event rows and clock plots",
                    "conditions": count,
                    "results": report,
                },
                ensure_ascii=False,
                indent=2,
            )
            + "\n",
            encoding="utf-8",
        )
    print(f"PASS: {count} synthetic event ledger conditions; no live DB")


def check_catalog_special_plots(page):
    """Audit transformations and actual SVG output for specialized numeric cards."""
    original_viewport = page.viewport_size
    report = []
    try:
        for width, height in ((390, 844), (768, 1024), (1200, 900)):
            page.set_viewport_size({"width": width, "height": height})
            result = page.evaluate("""() => {
                const api = window.__fixturePlotAudit;
                const styles = ['index', 'convert', 'stack', 'rose'];
                const cards = window.__fixtureChartCards.filter(card => styles.includes(card.style));
                const shell = document.createElement('section');
                shell.className = 'world500-theme';
                document.getElementById('world500Chart').append(shell);
                const checked = [];
                try {
                    for (const card of cards) {
                        const root = document.createElement('section');
                        root.className = 'world500-chart-card';
                        shell.append(root);
                        try {
                            const dates = card.period === 'year'
                                ? ['2022-12-31', '2023-12-31', '2024-12-31']
                                : card.period === 'month'
                                    ? ['2024-01-31', '2024-02-29', '2024-03-31']
                                    : ['2024-02-28', '2024-02-29', '2024-03-01'];
                            const raw = card.metrics.map((metric, i) => {
                                const unit = metric.unit || '';
                                const row = {metric_id: metric.id, source_id: 'fixture',
                                    location_id: 'fixture', data_type: 'ANALYSIS',
                                    local_date: dates[0], payload: {canonical_unit: unit, extra: {}}};
                                return {id: metric.id, key: api.identity(row), source: 'fixture',
                                    location: 'fixture', locationName: '模擬データ', unit,
                                    values: new Map(dates.map((d, j) =>
                                        [d, card.style === 'rose' ? j * 90 : (i + 1) * (j + 1)]))};
                            });
                            let series = raw;
                            let transform = true;
                            let expectedUnit = card.unit;
                            if (card.style === 'index') {
                                const indexed = api.indexSeries(raw);
                                if (raw.length === 1) {
                                    expectedUnit = raw[0].unit;
                                    transform = indexed === null;
                                } else {
                                    series = indexed.series;
                                    expectedUnit = '基準日100';
                                    transform = indexed.base === dates[0] && series.every((item, i) =>
                                        item.rawValues === raw[i].values && item.rawUnit === raw[i].unit
                                        && dates.every((d, j) => item.values.get(d) === (j + 1) * 100));
                                }
                            } else if (card.style === 'convert') {
                                const factors = {'ppm/年': 1000, 'ppb/年': 1, 'ppt/年': 0.001};
                                series = api.convertGasGrowth(raw);
                                expectedUnit = 'ppb/年';
                                transform = series.every((item, i) =>
                                    item.unit === expectedUnit && item.rawValues === raw[i].values
                                    && item.rawUnit === raw[i].unit && dates.every(d =>
                                        Math.abs(item.values.get(d) -
                                            raw[i].values.get(d) * factors[raw[i].unit]) < 1e-9));
                            } else if (card.style === 'stack') {
                                transform = api.canStack(series) === (series.length > 1);
                            } else if (card.style === 'rose') {
                                // Production rose renderer shows the selected first series.
                                series = raw.slice(0, 1);
                            }
                            api.draw(root, series, card, dates[0], dates[2], true, () => {});
                            const svg = root.querySelector('svg');
                            let shape = false;
                            let marks = [];
                            if (svg && card.style === 'rose') {
                                marks = [...svg.querySelectorAll('line[stroke-width="9"]')];
                                const nonzero = marks.filter(mark =>
                                    Math.hypot(Number(mark.getAttribute('x2')) - 370,
                                        Number(mark.getAttribute('y2')) - 125) > 1e-6);
                                shape = marks.length === 16 && nonzero.length === 3
                                    && nonzero.every(mark => Math.abs(Math.hypot(
                                        Number(mark.getAttribute('x2')) - 370,
                                        Number(mark.getAttribute('y2')) - 125) - 80 / 3) < 1e-6)
                                    && ['N', 'E', 'S', 'W'].every(label =>
                                        [...svg.querySelectorAll('text')].some(t => t.textContent === label));
                            } else if (svg && card.style === 'stack' && series.length > 1) {
                                marks = [...svg.querySelectorAll('polygon[opacity="0.7"]')];
                                shape = marks.length === series.length &&
                                    marks.every(mark => mark.getAttribute('points').split(' ').length === 6)
                                    && svg.querySelectorAll('[data-zero-baseline]').length === 1;
                            } else if (svg) {
                                marks = [...svg.querySelectorAll('path[stroke-width="1.7"]')];
                                shape = marks.length === series.length &&
                                    svg.querySelectorAll('[data-point-marker]').length === series.length * 3;
                            }
                            const geometry = marks.every(mark => {
                                const box = mark.getBBox();
                                return [box.x, box.y, box.width, box.height].every(Number.isFinite)
                                    && box.x >= -0.01 && box.y >= -0.01
                                    && box.x + box.width <= 740.01 && box.y + box.height <= 300.01
                                    && !/NaN|Infinity/.test(mark.getAttribute('d') ||
                                        mark.getAttribute('points') || '');
                            });
                            const unit = svg?.querySelector('.world500-axis-unit');
                            const ok = Boolean(svg && svg.getBoundingClientRect().width > 0
                                && svg.classList.contains('nexus-chart-surface')
                                && root.scrollWidth <= root.clientWidth + 1
                                && transform && shape && geometry
                                && (card.style === 'rose' || unit?.textContent === expectedUnit));
                            checked.push({view: card.view, id: card.id, style: card.style, metrics: raw.length,
                                renderedSeries: series.length, marks: marks.length, ok});
                        } catch (error) {
                            checked.push({view: card.view, id: card.id, style: card.style, ok: false,
                                error: String(error)});
                        } finally {
                            root.remove();
                        }
                    }
                } finally {
                    shell.remove();
                }
                return checked;
            }""")
            failures = [item for item in result if not item["ok"]]
            assert not failures, (width, failures)
            assert {item["style"] for item in result} == {"index", "convert", "stack", "rose"}
            report.append({"width": width, "checked": result})
    finally:
        page.set_viewport_size(original_viewport)
    count = sum(len(item["checked"]) for item in report)
    destination = os.environ.get("NEXUS_ANALYSIS_AUDIT_DIR")
    if destination:
        output = Path(destination)
        output.mkdir(parents=True, exist_ok=True)
        (output / "special-plot-coverage.json").write_text(
            json.dumps(
                {
                    "scope": "synthetic specialized numeric plots",
                    "conditions": count,
                    "results": report,
                },
                ensure_ascii=False,
                indent=2,
            )
            + "\n",
            encoding="utf-8",
        )
    print(f"PASS: {count} synthetic specialized numeric plot conditions; no live DB")


def check_analysis_auxiliary_plots(page):
    result = page.evaluate("""async () => {
        const api = window.__fixturePlotAudit;
        const root = document.createElement('section');
        root.className = 'world500-chart-card';
        document.getElementById('world500Chart').append(root);
        const series = (ids, unit, dates) => ids.map((id, i) => {
            const row = {metric_id: id, source_id: 'om_archive', location_id: 'fixture',
                data_type: 'ANALYSIS', local_date: dates[0], payload: {canonical_unit: unit}};
            return {id, key: api.identity(row), source: row.source_id, kind: row.data_type,
                location: row.location_id, unit,
                values: new Map(dates.map((date, j) => [date, i + j]))};
        });
        const chart = (id, period) => ({id, title: id, period, style: 'line'});
        const section = name => [...root.querySelectorAll('summary')]
            .find(item => item.textContent === name)?.parentElement;
        const open = async name => {
            const details = section(name);
            details.parentElement.open = true;
            if (!details.open) {
                const ready = new Promise(resolve => details.addEventListener('toggle', resolve,
                    {once: true}));
                details.open = true;
                await ready;
            }
            return details;
        };
        try {
            const tide = api.makeCards().find(c => c.id === 'SEA.07');
            const ids = {metric_id:'SEA.07', source_id:'jma_tide',
                location_id:'tide:fixture', data_type:'CALC', local_date:'2024-03-01'};
            const hourly_values = Array.from({length:24}, (_,i) => i === 8 ? null : i * 2 - 10);
            const data = [{...ids, revision:1, payload:{...ids, status:'CALCULATED',
                canonical_unit:'cm', value_text:'24時間の推算値',
                extra:{hourly_values}, fetched_at:'2024-03-02T00:00:00Z'}}];
            api.appendEventLedger(root, api.collectEvents(data,tide,'CALC'));
            const tidePlot = root.querySelector('.world500-event-ledger svg');
            const recordedHours = [...tidePlot.querySelectorAll('[data-point-marker] title')];
            const tideOK = tide.style === 'event' && recordedHours.length === 23
                && recordedHours.some(node => node.textContent.includes('05:00 JST ｜ 0 cm'))
                && recordedHours.every(node => !node.textContent.includes('08:00'))
                && tidePlot.querySelector('path[fill="none"][stroke]').getAttribute('d').split('M').length === 3;
            root.replaceChildren();
            const monthly = ['2024-01-31', '2024-03-31'];
            api.draw(root, series(['SEA.29'], '℃', monthly), chart('SEA.29', 'month'),
                monthly[0], monthly[1], true, () => {});
            const heatmap = await open('月別ヒートマップ');
            const cells = [...heatmap.querySelectorAll('button')].map(b => b.title);
            const days = ['2024-02-27', '2024-02-28', '2024-02-29'];
            const profiles = [];
            for (const type of api.PROFILE_TYPES) {
                root.replaceChildren();
                const input = series(type.levels.map(([id]) => id), type.unit, days);
                api.draw(root, input, chart(input[0].id, 'day'), days[0], days[2], true, () => {});
                const profile = root.querySelector('.world500-pressure-profile svg');
                profiles.push(profile.classList.contains('nexus-chart-surface')
                    && profile.querySelectorAll('circle').length === type.levels.length
                    && profile.textContent.includes('hPa') && profile.textContent.includes(type.unit)
                    && !/NaN|Infinity/.test(profile.innerHTML));
            }
            const distribution = await open('分布・箱ひげ図・ヒストグラム');
            const bins = distribution.querySelectorAll('svg rect title').length;
            const correlation = await open('系列間相関行列');
            const matrix = [...correlation.querySelectorAll('td button')];
            return {tideOK, cells, profiles, bins, matrix: matrix.length > 1 &&
                matrix.every(button => getComputedStyle(button).backgroundColor === 'rgb(255, 255, 255)')};
        } finally {
            root.remove();
        }
    }""")
    assert [value[:10] for value in result["cells"]] == [
        "2024-01-31",
        "2024-02-29",
        "2024-03-31",
    ], result
    assert "欠測" in result["cells"][1] and all(result["profiles"]), result
    assert result["tideOK"] and result["bins"] == 2 and result["matrix"], result
    print(
        "PASS: hourly tide, period heatmap, four log-pressure profiles, histogram and readable matrix"
    )


def check_market_and_seismic_plots(page):
    result = page.evaluate("""() => {
        const api = window.__fixturePlotAudit;
        const cards = api.makeCards();
        const fx = cards.find(card => card.id === 'FIN.07');
        const treasury = cards.find(card => card.id === 'FIN.68');
        const dates = ['2024-03-27', '2024-03-28', '2024-04-02', '2024-04-04'];
        const markets = [
            {metric: fx.metrics[0], source: 'ecb_fx', unit: '円/USD'},
            {metric: fx.metrics.find(m => m.id === 'FIN.71'), source: 'ecb_cross521'},
        ];
        const create = (market, date, value) => {
            const ids = {metric_id: market.metric.id, local_date: date, data_type: 'OBS',
                source_id: market.source, location_id: 'market:fixture'};
            const berlin = market.source === 'ecb_cross521';
            const offset = berlin ? (date < '2024-03-31' ? 1 : 2) : 0;
            const time = Date.parse(date + 'T00:00:00Z') - offset * 3600000;
            const extra = berlin ? {date_basis: 'ECB European business date'} : {};
            return {...ids, payload: {...ids, extra, status: 'OK', value_numeric: value,
                canonical_unit: market.unit || market.metric.unit,
                fetched_at: '2024-04-05T00:00:00Z', valid_from: new Date(time).toISOString(),
                valid_to: new Date(time + 86400000).toISOString()}};
        };
        const root = document.createElement('section');
        root.className = 'world500-chart-card';
        document.getElementById('world500Chart').append(root);
        const shape = (card, series, start, end) => {
            root.replaceChildren();
            api.draw(root, series, card, start, end, true, () => {});
            const paths = [...root.querySelectorAll('svg path[stroke-width="1.7"]')];
            return {moves: paths.map(p => p.getAttribute('d').split('M').length - 1),
                lines: paths.map(p => p.getAttribute('d').split('L').length - 1),
                fill: root.querySelectorAll('.nexus-chart-between').length,
                gap: root.querySelectorAll('.nexus-chart-missing').length,
                marks: root.querySelectorAll('[data-point-marker]').length};
        };
        try {
            const rows = markets.flatMap((m, i) => dates.map((d, j) =>
                create(m, d, (i ? 20 : 100) + j * (i + 1))));
            const market = api.collectSeries(rows, fx, 'OBS');
            const indexed = api.indexSeries(market);
            const exchange = shape(fx, indexed.series, dates[0], dates.at(-1));
            const spreadDates = ['2024-02-26', '2024-02-27', '2024-02-28'];
            const spread = shape(treasury, api.collectSeries(treasury.metrics.flatMap((m, i) =>
                spreadDates.map((d, j) => create({metric:m, source:'treasury_nom520'}, d,
                    i === 0 ? [0, 2, -2][j] : i - 1))), treasury, 'OBS'),
                spreadDates[0], spreadDates.at(-1));
            const eq = ['EQ.01', 'EQ.05', 'EQ.08'].map((id, i) => {
                const card = cards.find(c => c.metrics.some(m => m.id === id));
                const metric = card.metrics.find(m => m.id === id);
                const rows = spreadDates.map((date, j) =>
                    create({metric, source:'usgs_japan_box'}, date, 2 + j + i));
                return shape(card, api.collectSeries(rows, card, 'OBS'),
                    spreadDates[0], spreadDates.at(-1));
            });
            return {exchange, spread, eq, dates: indexed.series.map(s => [...s.values.keys()])};
        } finally {
            root.remove();
        }
    }""")
    assert result["exchange"] == {
        "moves": [2, 2],
        "lines": [2, 2],
        "fill": 1,
        "gap": 0,
        "marks": 8,
    }, result
    assert all("2024-04-03" not in dates for dates in result["dates"]), result
    assert result["spread"]["fill"] >= 2 and result["spread"]["gap"] == 0, result
    assert all(chart["lines"] == [2] and chart["marks"] == 3 for chart in result["eq"]), result
    print(
        "PASS: Treasury reference, ECB TARGET closure and DST, missing weekday, and seismic lines"
    )


def check_catalog_numeric_plots(page):
    """Render each ordinary numeric card with explicit synthetic values, not live records."""
    original_viewport = page.viewport_size
    results = []
    try:
        for width, height in ((390, 844), (768, 1024), (1200, 900)):
            page.set_viewport_size({"width": width, "height": height})
            result = page.evaluate("""() => {
                const api = window.__fixturePlotAudit;
                const all = window.__fixtureChartCards;
                const cards = all.filter(card => ['line', 'bar', 'point'].includes(card.style));
                const dashboard = document.getElementById('world500Chart');
                const shell = document.createElement('section');
                shell.className = 'world500-theme';
                dashboard.append(shell);
                const results = [];
                try {
                    for (const card of cards) {
                        const root = document.createElement('section');
                        root.className = 'world500-chart-card';
                        shell.append(root);
                        try {
                            const dates = card.period === 'year'
                                ? ['2022-12-31', '2023-12-31', '2024-12-31']
                                : card.period === 'month'
                                    ? ['2024-01-31', '2024-02-29', '2024-03-31']
                                    : ['2024-02-28', '2024-02-29', '2024-03-01'];
                            const series = card.metrics.map((metric, index) => {
                                const row = {
                                    metric_id: metric.id, source_id: 'fixture',
                                    location_id: 'fixture', data_type: 'ANALYSIS',
                                    local_date: dates[0],
                                    payload: {canonical_unit: card.unit || '', extra: {}}
                                };
                                return {
                                    id: metric.id, key: api.identity(row), source: 'fixture',
                                    location: 'fixture', locationName: '模擬データ',
                                    unit: card.unit || '',
                                    values: new Map(dates.map((date, i) => [date, i + index + 2]))
                                };
                            });
                            api.draw(root, series, card, dates[0], dates[2], true, () => {});
                            const svg = root.querySelector('svg.world500-interactive-plot');
                            const unit = svg?.querySelector('.world500-axis-unit');
                            const marks = svg ? [...svg.querySelectorAll(card.style === 'bar'
                                ? 'rect[fill][opacity="0.78"]' : '[data-point-marker]')] : [];
                            const geometry = marks.every(mark => {
                                const box = mark.getBBox();
                                return [box.x, box.y, box.width, box.height].every(Number.isFinite)
                                    && box.x >= 0 && box.y >= 0
                                    && box.x + box.width <= 740.01
                                    && box.y + box.height <= 300.01;
                            });
                            const paths = svg ? [...svg.querySelectorAll('path[stroke-width="1.7"]')]
                                : [];
                            const finitePaths = [...svg.querySelectorAll('path[d]')].every(path =>
                                !/NaN|Infinity/.test(path.getAttribute('d')));
                            const fills = svg.querySelectorAll('.nexus-chart-between');
                            const comparable = card.style === 'line' && series.length > 1
                                && !['', '未設定', '°', '度', 'deg'].includes(card.unit)
                                && !svg.querySelector('[data-range-band]')
                                && !card.metrics.some(m =>
                                    /^(RIV[.]0[1267]|SEA[.]0[245789])$/.test(m.id));
                            const coverage = (fills.length > 0) === comparable;
                            const legend = root.querySelectorAll('.world500-chart-legend > span');
                            const ok = Boolean(svg && svg.getBoundingClientRect().width > 0
                                && unit?.textContent === (card.unit || '単位なし')
                                && marks.length === series.length * dates.length
                                && svg.classList.contains('nexus-chart-surface')
                                && root.scrollWidth <= root.clientWidth + 1
                                && legend.length === series.length && coverage
                                && geometry && finitePaths
                                && (card.style !== 'line' || paths.length === series.length));
                            results.push({view: card.view, id: card.id, style: card.style, metrics: series.length,
                                marks: marks.length, ok});
                        } catch (error) {
                            results.push({view: card.view, id: card.id, style: card.style, ok: false,
                                error: String(error)});
                        } finally {
                            root.remove();
                        }
                    }
                } finally {
                    shell.remove();
                }
                return {cards: all.length, checked: results,
                    excluded: all.filter(card => !cards.includes(card)).map(card => ({
                        id: card.id, style: card.style
                    }))};
            }""")
            failures = [item for item in result["checked"] if not item["ok"]]
            assert not failures, (width, failures)
            assert result["checked"]
            results.append({"width": width, **result})
    finally:
        page.set_viewport_size(original_viewport)

    count = sum(len(result["checked"]) for result in results)
    destination = os.environ.get("NEXUS_ANALYSIS_AUDIT_DIR")
    if destination:
        output = Path(destination)
        output.mkdir(parents=True, exist_ok=True)
        (output / "numeric-plot-coverage.json").write_text(
            json.dumps(
                {"scope": "synthetic numeric SVG plots", "conditions": count, "results": results},
                ensure_ascii=False,
                indent=2,
            )
            + "\n",
            encoding="utf-8",
        )
    print(f"PASS: {count} synthetic numeric plot conditions; no live DB")


def check_observation_cache_migration(browser):
    page = browser.new_page()
    page.route("https://cache-fixture.test/**", lambda route: route.fulfill(body="<html></html>"))
    page.goto("https://cache-fixture.test/")
    page.add_script_tag(
        content=(ROOT / "frontend/world/observation-repository.js").read_text(encoding="utf-8")
    )
    result = page.evaluate("""async () => {
        const name = 'study-portal-world500-cache';
        const old = await new Promise((resolve, reject) => {
            const r = indexedDB.open(name, 1);
            r.onupgradeneeded = () => r.result.createObjectStore('days', {keyPath: 'key'});
            r.onsuccess = () => resolve(r.result);
            r.onerror = () => reject(r.error);
        });
        await new Promise((resolve, reject) => {
            const tx = old.transaction('days', 'readwrite');
            tx.objectStore('days').put({
                key: 'legacy', cachedAt: '2026-01-01T00:00:00.000Z', records: [123],
                runs: [{status: 'failed', error: 'SYNTHETIC_LEGACY_DIAGNOSTIC'}]
            });
            tx.oncomplete = resolve;
            tx.onerror = () => reject(tx.error);
        });
        old.close();
        const v2 = await new Promise((resolve, reject) => {
            const request = indexedDB.open(name, 2);
            request.onupgradeneeded = () =>
                request.transaction.objectStore('days').createIndex('cachedAt', 'cachedAt');
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
        const beforeUpgrade = await new Promise((resolve, reject) => {
            const request = v2.transaction('days').objectStore('days').get('legacy');
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
        v2.close();
        const repo = createObservationRepository();
        const legacy = await repo.cacheGet('legacy');
        const db = await new Promise((resolve, reject) => {
            const request = indexedDB.open(name, 3);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
        const storedDay = (key) => new Promise((resolve, reject) => {
            const request = db.transaction('days').objectStore('days').get(key);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
        const migratedDay = await storedDay('legacy');
        let payloadScans = 0;
        const original = IDBObjectStore.prototype.getAll;
        IDBObjectStore.prototype.getAll = function(...args) {
            payloadScans++;
            return original.apply(this, args);
        };
        for (let i = 0; i < 31; i++) {
            await repo.cachePut({
                key: 'day-' + i,
                cachedAt: new Date(Date.UTC(2026, 0, i + 2)).toISOString(),
                records: [i],
                runs: [{status: 'partial', error: 'SYNTHETIC_STALE_RESPONSE'},
                       {status: 'failed', error: 'HTTP_429'}]
            });
        }
        IDBObjectStore.prototype.getAll = original;
        const newlyStored = await storedDay('day-30');
        const count = await new Promise((resolve, reject) => {
            const r = db.transaction('days').objectStore('days').count();
            r.onsuccess = () => resolve(r.result);
            r.onerror = () => reject(r.error);
        });
        db.close();
        return {
            legacyPreserved: legacy?.records?.[0] === 123,
            legacyPresentBeforeUpgrade:
                beforeUpgrade?.runs?.[0]?.error === 'SYNTHETIC_LEGACY_DIAGNOSTIC',
            legacySafeOnRead: legacy?.runs?.[0]?.error === 'COLLECTION_ERROR',
            legacySafeOnDisk: migratedDay?.runs?.[0]?.error === 'COLLECTION_ERROR',
            newRunSafeOnDisk: newlyStored?.runs?.[0]?.error === 'PARTIAL_COVERAGE',
            fixedCodePreserved: newlyStored?.runs?.[1]?.error === 'HTTP_429',
            count,
            oldestPruned: (await repo.cacheGet('legacy')) === undefined &&
                (await repo.cacheGet('day-0')) === undefined,
            newestPreserved: (await repo.cacheGet('day-30'))?.records?.[0] === 30,
            payloadScans
        };
    }""")
    assert result == {
        "legacyPreserved": True,
        "legacyPresentBeforeUpgrade": True,
        "legacySafeOnRead": True,
        "legacySafeOnDisk": True,
        "newRunSafeOnDisk": True,
        "fixedCodePreserved": True,
        "count": 30,
        "oldestPruned": True,
        "newestPreserved": True,
        "payloadScans": 0,
    }
    page.close()


def check_lazy_world_loader(browser, panes):
    """Test the actual lazy path separately from the existing eager regression."""
    page = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    fixture_url = "https://mock.nexus.test/study-portal/lazy-world.html"
    markup = (
        '<!doctype html><html><head><meta charset="utf-8"></head><body>'
        + "".join(str(pane) for pane in panes)
        + "</body></html>"
    )
    page.route("**/*", lambda route: route.abort())
    page.route(
        fixture_url,
        lambda route: route.fulfill(content_type="text/html; charset=utf-8", body=markup),
    )
    page.goto(fixture_url)
    assert page.evaluate("document.characterSet") == "UTF-8"
    page.evaluate("""() => {
        Object.defineProperty(window,'localStorage',{value:{getItem:()=>null}});
        Object.defineProperty(window,'indexedDB',{value:{open:()=>{throw Error('fixture storage disabled')}}});
        window.__lazyErrors=[];
        addEventListener('unhandledrejection', event => window.__lazyErrors.push(String(event.reason)));
    }""")
    requests = []
    catalog_url = fixture_url.replace("lazy-world.html", "world500-catalog.js?v=6.0")
    _, world_bundle = world_asset_urls()
    bundle_url = fixture_url.replace("lazy-world.html", world_bundle)

    def serve_script(route):
        requests.append(route.request.url)
        if route.request.url == bundle_url and requests.count(bundle_url) == 1:
            route.abort()
            return
        filename = route.request.url.split("/")[-1].split("?")[0]
        route.fulfill(
            content_type="application/javascript; charset=utf-8",
            body=(ROOT / filename).read_text(encoding="utf-8"),
        )

    page.route(catalog_url, serve_script)
    page.route(bundle_url, serve_script)
    page.add_script_tag(content=(ROOT / "world-loader.js").read_text(encoding="utf-8"))
    assert not requests
    assert page.evaluate("typeof WORLD500_CATALOG === 'undefined'")

    def enter(tab):
        page.evaluate(
            """tab => {
                const ids = {diary:'diary418Pane',log:'world527LogPane',stats:'world527StatsPane'};
                for (const [key,id] of Object.entries(ids)) document.getElementById(id).hidden = key !== tab;
                window.world527Enter(tab);
            }""",
            tab,
        )

    enter("diary")
    retry = page.locator("#diary418Pane").get_by_role("button", name="再試行", exact=True)
    retry.wait_for(state="visible")
    assert requests == [catalog_url, bundle_url]
    page.evaluate("world500OpenDiary('2024-03-01')")
    retry.click()
    page.wait_for_function("typeof window.world500SetDate === 'function'")
    page.wait_for_function("!document.getElementById('world527DateNav').inert")
    assert requests == [catalog_url, bundle_url, bundle_url]
    assert page.locator("#world500Date").input_value() == "2024-03-01"
    assert page.locator("#diary418Date").input_value() == "2024-03-01"
    assert "2024-03-01" in page.locator("#world502DiarySummary").inner_text()
    enter("log")
    assert page.locator("#world500LogContent").is_visible()
    try:
        page.wait_for_function(
            "document.getElementById('world500Status').textContent.includes('接続設定')"
        )
    except Exception as exc:
        status = page.locator("#world500Status").text_content()
        raise AssertionError(
            f"Lazy log status={status!r}; page errors={errors}; "
            f"promise errors={page.evaluate('window.__lazyErrors')}"
        ) from exc
    enter("stats")
    page.wait_for_function(
        "document.getElementById('world500ChartStatus').textContent.includes('接続設定')"
    )
    enter("diary")
    assert requests == [catalog_url, bundle_url, bundle_url]
    assert not errors, errors
    assert not page.evaluate("window.__lazyErrors")
    page.close()


def check_extreme_chart_geometry(page):
    # Drive the production SVG renderer with synthetic values at the numeric limits.
    page.evaluate("""() => {
        const api = window.__fixturePlotAudit;
        const max = Number.MAX_VALUE;
        const dates = ['2024-02-28', '2024-02-29', '2024-03-01'];
        const series = (id, values) => ({
            id, unit: 'MW', source: 'fixture', location: 'fixture', kind: 'ANALYSIS',
            values: new Map(dates.map((date, i) => [date, values[i]]))
        });
        const fixtures = document.createElement('div');
        fixtures.id = 'extreme-chart-fixtures';
        document.body.append(fixtures);
        const root = id => {
            const element = document.createElement('div');
            element.id = id;
            fixtures.append(element);
            return element;
        };
        const line = [series('PWR.01', [-max, 0, max])];
        api.draw(root('extreme-line'), line, {title: '極端値', style: 'line', period: 'day'},
            dates[0], dates[2], true);
        for (const [id, value] of [['finite-stack', max / 2], ['overflow-stack', max]]) {
            const items = [series('PWR.01', [value, value, value]),
                series('PWR.02', [value, value, value])];
            api.draw(root(id), items, {title: '積み上げ', style: 'stack', period: 'day',
                metrics: items}, dates[0], dates[2], true);
        }
        const pairs = [-max, 0, max].map((x, i) => ({x, y: -x, dateA: dates[i], dateB: dates[i]}));
        api.appendScatter(root('extreme-scatter'), pairs, api.pairRegression(pairs), line[0], line[0]);
    }""")
    extreme_line = page.locator("#extreme-line svg path[stroke-linejoin='round']")
    coordinates = extreme_line.get_attribute("d").split()
    assert [float(coordinates[i]) for i in (1, 3, 5)] == [250, 152, 54]
    assert page.locator("#finite-stack svg > polygon").count() == 2
    assert page.locator("#overflow-stack svg > polygon").count() == 0
    assert page.locator("#overflow-stack svg path[stroke-linejoin='round']").count() == 2
    assert "合計が数値の表現範囲外" in page.locator("#overflow-stack").inner_text()
    assert page.locator("#extreme-scatter svg circle").count() == 3
    assert page.locator("#extreme-scatter svg line[stroke-dasharray]").count() == 1
    assert not page.locator(
        "#extreme-line svg, #finite-stack svg, #overflow-stack svg, #extreme-scatter svg"
    ).evaluate_all("""plots => plots.some(svg => /NaN|Infinity/.test(svg.outerHTML))""")
    page.locator("#extreme-chart-fixtures").evaluate("element => element.remove()")


def check_review_first(browser, document):
    page = browser.new_page()
    page.route("**/*", lambda route: route.abort())
    page.set_content(str(document.find(id="recommendPanel")))
    page.evaluate(
        """() => {
            window.$ = id => document.getElementById(id);
            window.el = (tag, text, cls) => {
                const node = document.createElement(tag);
                node.textContent = text;
                if (cls) node.className = cls;
                return node;
            };
            window.state = {sel: {id: 'current'}};
            window.recommendKey = sel => sel.id;
            window.recommendationGroups = () => [[{id:'seen'}, {id:'unread'}]];
            window.randomItem = xs => xs[0];
            window.recommendLabel = sel => sel.id;
            window.answerEntries = k => [{id:k, url:'https://chatgpt.com/c/' + k}];
            window.questionViewStats = k => ({total: k==='unread' ? 0 : 1});
            window.viewEvents = k => k==='unread' ? [] : [{}];
            window.bindAnswerLink = (a,k,e) => {
                a.href = e.url;
                a.addEventListener('click', event => {
                    event.preventDefault();
                    window.opened = k;
                });
                return a;
            };
            window.render = () => {};
            window.toast = () => {};
        }"""
    )
    script = HTML.read_text(encoding="utf-8")
    start = script.index("function chooseRecommendation()")
    end = script.index("function recommendLabel(", start)
    render_start = script.index("function renderRecommendation()", end)
    render_end = script.index("// Avoid moving a problem", render_start)
    page.add_script_tag(
        content="let recommended=null,recommendStatus='fixture',recommendTouched=false;\n"
        + script[start:end]
        + script[render_start:render_end]
    )
    page.evaluate("chooseRecommendation()")
    assert page.locator("#recommendTarget").inner_text() == "unread"
    assert page.locator("#recommendBadge").inner_text() == "未閲覧"
    assert page.evaluate("state.sel.id") == "current"
    page.locator("#recommendRead a").click()
    assert page.evaluate("opened") == "unread"
    assert page.evaluate("state.sel.id") == "current"
    page.locator("#recommendNext").click()
    assert page.evaluate("state.sel.id") == "current"
    page.locator("#recommendOpen").click()
    assert page.evaluate("state.sel.id") == "unread"
    page.evaluate("window.recommendationGroups = () => []; chooseRecommendation()")
    assert page.locator("#recommendOpen").is_disabled()
    assert page.locator("#recommendRead a").count() == 0
    page.close()


def check_recall_nonzero_days(browser, document):
    page = browser.new_page()
    ids = (
        "sp412CustomWrap",
        "sp412DayButtons",
        "sp412ViewSummary",
        "sp412NoCards",
        "sp32CardFilter",
        "sp412ViewFilter",
    )
    page.set_content("".join(str(document.find(id=key)) for key in ids))
    page.evaluate(
        """() => {
            window.$ = id => document.getElementById(id);
            window.el = (tag, text, cls) => {
                const node = document.createElement(tag);
                node.textContent = text;
                if (cls) node.className = cls;
                return node;
            };
            window.sp412Days = [0,1,3];
            window.sp32Shift = (d,n) => String(n);
            window.sp32Read = () => ({});
            window.ctx = {
                today:'2026-12-08', days:new Map([['-1',{opened:new Map([['q',1]])}]]),
                base:[['card',{key:'q'}]], filter:'all', dates:null, keys:null, rows:[]
            };
        }"""
    )
    script = HTML.read_text(encoding="utf-8")
    start = script.index("function sp412RenderFilters(ctx)")
    end = script.index("\n$('sp412ViewFilter').onchange", start)
    page.add_script_tag(content=script[start:end])
    page.evaluate("sp412RenderFilters(ctx)")
    assert page.locator("#sp412DayButtons button").all_text_contents() == ["1日前 1枚"]
    page.evaluate("ctx.days.clear(); sp412RenderFilters(ctx)")
    assert page.locator("#sp412DayButtons").inner_text() == "データなし"
    page.close()


def check_cross_observation_matrix(page):
    chart = page.locator("#world500Chart")
    section = chart.locator(":scope > details", has_text="分野横断・時間差相関")
    method = section.get_by_label("相関分析の方法")
    append_plots = """() => {
        const api = window.__fixturePlotAudit;
        const cards = api.makeCards(WORLD500_CATALOG.filter(m => ['WX.01', 'AIR.01'].includes(m.id)));
        const chart = document.getElementById('world500Chart');
        chart.querySelector('[data-cross-analysis-fixture]')?.remove();
        const fixture = document.createElement('div');
        fixture.dataset.crossAnalysisFixture = '';
        chart.append(fixture);
        const dates = ['2024-02-28', '2024-02-29', '2024-03-01'];
        const rows = [];
        for (let index = 0; index < 14; index++) {
            const data_type = index < 13 ? 'OBS' : 'ANALYSIS';
            const metric_id = index === 1 ? 'AIR.01' : 'WX.01';
            const source_id = index === 1 ? 'osaka_air_all_obs' :
                data_type === 'OBS' ? 'jma_osaka_daily' : 'om_archive';
            const location_id = 'correlation-fixture-' + index;
            for (const [offset, local_date] of dates.entries()) {
                if (index === 1 && offset === 1) continue;
                const identity = {metric_id, source_id, location_id, local_date, data_type};
                rows.push({...identity, record_id: location_id + local_date, payload: {
                    ...identity, canonical_unit: index === 1 ? 'µg/m³' : '℃',
                    value_numeric: offset * (index + 1),
                    location: {name: '相関試験 ' + String(index).padStart(2, '0')},
                    extra: {aggregation: '日別集計の試験値'}
                }});
            }
        }
        for (const card of cards) {
            for (const kind of ['OBS', 'ANALYSIS']) {
                const series = api.collectSeries(rows, card, kind);
                if (series.length) api.draw(fixture, series, card, dates[0], dates[2], true);
            }
        }
    }"""
    page.evaluate(append_plots)
    section.locator("summary").click()
    method.select_option("matrix")
    choices = section.get_by_role("checkbox", name="相関試験")
    assert choices.count() == 13
    assert "日別集計の試験値" in section.inner_text()
    assert "相関試験 13" not in section.inner_text()
    assert section.get_by_role("table").count() == 0
    for index in range(12):
        section.get_by_role("checkbox", name=f"相関試験 {index:02}").check()
    assert section.get_by_role("checkbox", name="相関試験 12").is_disabled()
    assert section.get_by_text("選択 12 / 12", exact=True).is_visible()
    assert section.get_by_role("button", name="r=—、共通日 n=2").count() >= 1
    assert section.get_by_role("button", name="r=1.00、共通日 n=3").count() >= 1
    for width in (390, 1200):
        page.set_viewport_size({"width": width, "height": 844})
        assert section.evaluate("(node) => node.scrollWidth <= node.clientWidth + 1"), width
    assert section.get_by_role("button", name="比較候補を更新").evaluate(
        "(button) => { const before = window.climateFetches; button.click(); "
        "return window.climateFetches === before; }"
    )
    assert section.get_by_text("選択 12 / 12", exact=True).is_visible()
    assert page.evaluate("""() => {
        const api = window.__fixturePlotAudit;
        const restored = api.parseSeriesPreferences(
            localStorage.getItem('nexus.world.analysis.seriesSelection.v1')
        );
        return restored.get('crossAnalysis')?.[0] === 'matrix' &&
            restored.get('crossAnalysis.observations')?.length === 12;
    }""")
    page.evaluate("window.__fixturePlotAudit.render()")
    page.evaluate(append_plots)
    section.locator("summary").click()
    assert method.input_value() == "matrix"
    section.get_by_text("選択 12 / 12", exact=True).wait_for(state="visible")
    assert page.evaluate("window.__aiReleaseRequests") == 0


def check_observation_insight_scopes(browser):
    """Exercise the existing transport behind a fixture-only release gate."""
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    endpoint = "https://fixture.nexus.test/"
    page.route("**/*", lambda route: route.abort())
    page.route(
        endpoint, lambda route: route.fulfill(body="<main></main>", content_type="text/html")
    )
    page.goto(endpoint)
    source = (ROOT / "frontend/world/observation-dashboard.js").read_text(encoding="utf-8")
    gate = "const cloudInsightReleaseApproved = false;"
    assert source.count(gate) == 1
    page.add_script_tag(content=source.replace(gate, "const cloudInsightReleaseApproved = true;"))
    page.evaluate("""() => {
        const date = '2024-03-01';
        const ids = ['WX.01', 'AIR.01', 'SEA.01'];
        const catalog = ids.map(id => ({id, name:id, category:id.split('.')[0], supported:true}));
        const row = (id, location, value, day = date) => ({
            metric_id:id, source_id:'fixture', location_id:location, local_date:day, data_type:'OBS',
            payload:{
                value_numeric:value, canonical_unit:'℃', status:'OK',
                valid_from:day+'T00:00:00+09:00', valid_to:day+'T00:00:00-15:00',
                fetched_at:'2024-03-02T00:00:00Z', extra:{}
            }
        });
        const rows = [
            row(ids[0], 'station-a', 0), row(ids[0], 'station-b', 1),
            row(ids[1], 'station-a', 2), row(ids[2], 'station-a', 3),
            row(ids[0], 'old-station', 9, '2024-02-29')
        ];
        const cfg = () => ({root:location.origin, key:'fixture'});
        localStorage.setItem('techStudyPortal.v2.session', JSON.stringify({
            project:location.origin, access:'fixture', user:{id:'test'}, expires:Date.now()+60000
        }));
        window.insightRequests = [];
        window.fetch = async (url, init) => {
            if (url !== location.origin + '/functions/v1/nexus-ai-insight' || init.method !== 'POST') {
                throw Error('unexpected fixture request: ' + url);
            }
            window.insightRequests.push(JSON.parse(init.body));
            if (window.insightStatus) return {status:window.insightStatus};
            if (window.switchOnResponse) {
                const key = 'techStudyPortal.v2.session';
                const current = JSON.parse(localStorage.getItem(key));
                localStorage.setItem(key, JSON.stringify({...current, user:{id:'other'}}));
            }
            return {ok:true, json:async()=>({
                sections:[{kind:'fact',text:'合成データ',evidenceIds:['S1'],
                    emphasis:[{phrase:'合成',kind:'important'}]}],
                provider:'Fixture AI', model:'fixture-model', promptVersion:'fixture-version'
            })};
        };
        const el = (tag, value, css) => {
            const node = document.createElement(tag);
            if (value) node.textContent = value;
            if (css) node.className = css;
            return node;
        };
        const api = createObservationDashboard({
            catalog, groups:{WX:'気象',AIR:'大気',SEA:'海洋',UP:'高層気象'}, cfg, el,
            $:id => document.getElementById(id), req:async()=>[], validate:records=>records,
            numeric:record=>Number.isFinite(record.payload.value_numeric), partialRecord:()=>false,
            sources:{fixture:['原典']}, types:{OBS:'観測'}
        });
        const root = document.querySelector('main');
        const launcher = document.createElement('div');
        root.append(launcher);
        const assistant = api.buildObservationAssistant(
            launcher, date,
            category => rows.filter(row => !category || row.metric_id.startsWith(category + '.')),
            metric => rows.filter(row => row.metric_id === metric.id),
            {level:'world', category:'WX', metric:''}
        );
        api.appendCardInsight(root, rows.filter(row => row.metric_id === ids[0]), date,
            {openAssistant: id => assistant.selectMetric(id, true)});
    }""")
    assert page.evaluate("window.insightRequests.length") == 0
    page.get_by_text("AI観測アシスタント", exact=True).click()
    world = page.locator('[data-insight-scope="world"]')
    session_key = "techStudyPortal.v2.session"
    session = page.evaluate("key => localStorage.getItem(key)", session_key)
    for invalid in (
        None,
        {"expires": 0},
        {"expires": None},
        {"expires": "invalid"},
        {"access": " "},
        {"user": {}},
        {"project": 42},
        {"project": "https://other.nexus.test"},
    ):
        page.evaluate(
            """([key, raw, patch]) => {
                if (!patch) return localStorage.removeItem(key);
                const value = {...JSON.parse(raw), ...patch};
                if (patch.expires === null) delete value.expires;
                localStorage.setItem(key, JSON.stringify(value));
            }""",
            [session_key, session, invalid],
        )
        world.get_by_role("button").click()
        assert "クラウド同期にログイン" in world.inner_text()
        assert page.evaluate("window.insightRequests.length") == 0
    page.evaluate("([key, value]) => localStorage.setItem(key, value)", [session_key, session])
    world.get_by_role("button").click()
    world.get_by_text("合成データ", exact=False).wait_for()
    level = page.get_by_label("AI考察の範囲")
    level.select_option("category")
    category = page.locator('[data-insight-scope="category"]')
    category.get_by_role("button").click()
    category.get_by_text("合成データ", exact=False).wait_for()
    button = page.get_by_role("button", name="WX.01のAI横断考察を選択")
    assert "".join(button.inner_text().split()) == "✦AI考察"
    assert button.locator(".world500-ai-button-icon").get_attribute("aria-hidden") == "true"
    # PR #641 changed this cross-scope launcher to a neutral, labeled button.
    assert button.evaluate("el => getComputedStyle(el).backgroundColor") == "rgba(0, 0, 0, 0)"
    page.add_style_tag(content=":root { --mut: #475569; --line: #cbd5e1; }")
    assert button.evaluate("el => getComputedStyle(el).color") == "rgb(71, 85, 105)"
    assert button.evaluate("el => getComputedStyle(el).borderTopColor") == "rgb(203, 213, 225)"
    button.click()
    metric = page.locator('[data-insight-scope="metric"]')
    metric.get_by_role("combobox").select_option("1")
    assert page.evaluate("window.insightRequests.length") == 2
    metric.get_by_role("button").click()
    metric.get_by_text("合成データ", exact=False).wait_for()
    requests = page.evaluate("window.insightRequests")
    assert len(requests) == 3
    assert "Fixture AI" in metric.inner_text()
    assert "fixture-model" in metric.inner_text()
    assert metric.locator(".world500-comment-important").count() == 1
    assert any(series["role"] == "primary" for series in requests[2]["series"])
    assert {s["name"] for s in requests[0]["series"]} == {"WX.01", "AIR.01", "SEA.01"}
    assert [s["name"] for s in requests[1]["series"]] == ["WX.01"]
    assert [p for series in requests[2]["series"] for p in series["points"]] == [["2024-03-01", 1]]
    assert all(
        p[0] == "2024-03-01"
        for request in requests
        for series in request["series"]
        for p in series["points"]
    )
    selected_field = page.get_by_label("AI考察の分野")
    level.select_option("category")
    selected_field.select_option("UP")
    category.get_by_role("button").click()
    category.get_by_text("有効な保存済み数値系列がありません。", exact=True).wait_for()
    assert page.evaluate("window.insightRequests.length") == 3
    selected_field.select_option("AIR")
    for status, message in (
        (429, "AI無料枠または利用上限"),
        (403, "本人限定"),
        (401, "クラウド同期にログイン"),
    ):
        page.evaluate("status => window.insightStatus = status", status)
        category.get_by_role("button").click()
        category.get_by_text(message, exact=False).wait_for()
    assert page.evaluate("window.insightRequests.length") == 6
    page.evaluate("window.insightStatus = 0; window.switchOnResponse = true")
    category.get_by_role("button").click()
    expect(category.get_by_role("button")).to_be_enabled()
    assert "クラウド同期にログイン" in category.inner_text()
    assert "合成データ" not in category.inner_text()
    page.evaluate("key => localStorage.removeItem(key)", session_key)
    category.get_by_role("button").click()
    category.get_by_text("クラウド同期にログイン", exact=False).wait_for()
    assert page.evaluate("window.insightRequests.length") == 7
    page.close()


def main():
    document = BeautifulSoup(HTML.read_text(encoding="utf-8"), "html.parser")
    scripts = [tag.get("src", "") for tag in document.find_all("script", src=True)]
    world_loader, _ = world_asset_urls()
    assert scripts.count(world_loader) == 1
    assert not any(src.split("?")[0] in ("world500.js", "world500-catalog.js") for src in scripts)
    (study_script,) = (src for src in scripts if src.split("?")[0] == "portal4.js")
    assert scripts.index(world_loader) < scripts.index(study_script)
    assert document.find("script", src=world_loader).has_attr("defer")
    pane_ids = ("diary418Pane", "world527LogPane", "world527StatsPane")
    panes = [document.find(id=pid) for pid in pane_ids]
    assert all(pane is not None for pane in panes), "Required world panes missing"
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        check_observation_insight_scopes(browser)
        check_forecast_detail(browser)
        check_observation_cache_migration(browser)
        check_command_center(browser, document)
        check_home_review(browser, document)
        for width in (390, 768, 1200):
            check_module_scroll(browser, width, touch=width < 1200)
        check_shared_ui(browser, document)
        check_quick_learning(browser, document)
        check_study_source_policy(browser, document)
        check_review_first(browser, document)
        check_recall_nonzero_days(browser, document)
        check_study_resume_and_review(browser, document)
        check_compact_prompt(browser, document)
        check_balanced_study(browser, document)
        check_activity_chart_readout(browser, document)
        check_marine_saved_coverage(browser)
        check_upper_gap_reference(browser)
        check_upper_station_rows(browser)
        check_older_daily_reference(browser)
        check_lazy_world_loader(browser, panes)
        page = browser.new_page(viewport={"width": 1200, "height": 900}, has_touch=True)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        fixture_url = "https://mock.nexus.test/study-portal/test.html"
        markup = (
            "<!doctype html><html><head></head><body>"
            + "".join(str(pane) for pane in panes)
            + "</body></html>"
        )
        page.route("**/*", lambda route: route.abort())
        page.route(
            fixture_url,
            lambda route: route.fulfill(status=200, content_type="text/html", body=markup),
        )
        page.goto(fixture_url)
        assert page.evaluate("document.baseURI") == fixture_url
        page.evaluate("""() => {
            const settings = 'nexus.world.analysis.seriesSelection.v1';
            const storage = window.localStorage;
            Object.defineProperty(window, 'localStorage', {value: {
                getItem: key => key === 'techStudyPortal.v2.config' ? window.__mockConfig || null :
                    key === 'techStudyPortal.v2.session' ? window.__mockAiSession || null :
                    key === settings ? storage.getItem(key) : null,
                setItem: (key, value) => { if (key === settings) storage.setItem(key, value); },
            }});
            Object.defineProperty(window,'indexedDB',{value:{open:()=>{throw Error('fixture storage disabled')}}});
        }""")
        for filename in ("world500-catalog.js", "world500.js"):
            content = (ROOT / filename).read_text(encoding="utf-8")
            if filename == "world500.js":
                # Expose the actual private renderer only in this isolated fixture.
                # The generated production bundle on disk remains unchanged.
                export_anchor = "  return {\n    makeCards,\n"
                instance_anchor = (
                    "  function chart() {\n    return observationDashboard.render();\n  }"
                )
                assert content.count(export_anchor) == content.count(instance_anchor) == 1
                fixture_export = "  return {\n    selectedSeriesByCard,\n    draw,\n    appendScatter,\n    appendEventLedger,\n    makeCards,\n"
                content = content.replace(export_anchor, fixture_export)
                content = content.replace(
                    instance_anchor,
                    "  window.__fixturePlotAudit = observationDashboard;\n" + instance_anchor,
                )
            page.add_script_tag(content=content)
        assert not errors, f"World initialization exceptions: {errors}"
        assert page.evaluate("typeof window.world500SetDate === 'function'"), (
            "World initialization did not finish"
        )
        count = page.evaluate("WORLD500_CATALOG.length")
        master_ids = {
            metric["id"]
            for metric in json.loads((ROOT / "world500_catalog.json").read_text(encoding="utf-8"))[
                "metrics"
            ]
        }
        registered_ids = set(page.evaluate("WORLD500_CATALOG.map(metric => metric.id)"))
        assert len(master_ids) == 700
        assert count == len(registered_ids) == 703
        assert registered_ids == master_ids | {"AIR.30", "AIR.31", "AIR.32"}
        assert page.locator("#world500Metric option").count() > 0

        def enter(tab):
            page.evaluate(
                """tab => {
                const ids = {diary:'diary418Pane',log:'world527LogPane',stats:'world527StatsPane'};
                for (const [key,id] of Object.entries(ids)) document.getElementById(id).hidden = key !== tab;
                world527Enter(tab);
            }""",
                tab,
            )

        enter("diary")
        page.evaluate("world500SetDate('2024-03-01', false)")
        assert page.locator("#world500Date").input_value() == "2024-03-01"
        assert page.locator("#diary418Date").input_value() == "2024-03-01"
        enter("log")
        page.wait_for_function(
            "document.getElementById('world500Status').textContent.includes('接続設定')"
        )
        assert page.locator("#world500LogContent").is_visible()
        inventory = page.locator(".world517-audit")
        audit_groups = inventory.locator("details[data-audit-group]")
        assert audit_groups.count() == page.evaluate("Object.keys(WORLD500_GROUPS).length")
        sea_group = inventory.locator('details[data-audit-group="SEA"]')
        assert sea_group.locator('[data-metric-id="SEA.17"]').is_visible()
        assert (
            inventory.locator("[data-metric-id]").count()
            == sea_group.locator("[data-metric-id]").count()
        )
        assert page.locator("#world500Catalog").count() == 0
        assert page.locator("#world500Search").count() == 1
        weather_heading = inventory.locator('[data-audit-group="WX"] > summary')
        weather_heading.evaluate("node => { window.auditWeatherHeading = node; }")
        inventory.get_by_role("button", name="全分類を展開").click()
        page.wait_for_function(
            "count => document.querySelectorAll('.world517-audit article[data-metric-id]').length === count",
            arg=count,
        )
        ids = inventory.locator("article[data-metric-id]").evaluate_all(
            "cards => cards.map(card => card.dataset.metricId)"
        )
        assert len(ids) == len(set(ids)) == count
        assert set(ids) == registered_ids
        assert inventory.get_by_text("大気環境の分析・データ品質", exact=True).count() == 1
        inventory.get_by_role("button", name="全分類を折りたたむ").click()
        weather_group = inventory.locator('details[data-audit-group="WX"]')
        weather_group.locator("article").first.wait_for(state="detached")
        assert not weather_group.evaluate("node => node.open")
        assert weather_group.locator('[data-icon-metric="WX.01"]').count() == 0
        weather_heading.click()
        weather_group.locator('[data-icon-metric="WX.01"]').wait_for(state="attached")
        assert weather_group.locator('[data-icon-metric="WX.01"]').count() == 1
        page.evaluate("""() => {
            window.catalogScopeNodes = ['world500Metrics', 'world500Sources'].map(
                id => document.getElementById(id).firstElementChild
            );
        }""")
        search_audit = inventory.get_by_placeholder("全項目から検索（ID・名称・分類）")
        search_audit.fill("WX.01")
        assert inventory.locator("article[data-metric-id]").count() == 1
        assert inventory.locator("[data-metric-id='WX.01']").is_visible()
        assert weather_heading.evaluate("node => node === window.auditWeatherHeading")
        page.locator("#world500Filter").select_option("available")
        assert inventory.locator("article[data-metric-id]").count() == 0
        page.locator("#world500Filter").select_option("all")
        search_audit.fill("")
        assert inventory.locator('[data-icon-metric="WX.02"]').count() == 1
        assert page.evaluate("""() => ['world500Metrics', 'world500Sources'].every(
            (id, i) => document.getElementById(id).firstElementChild === catalogScopeNodes[i]
        )""")
        search_audit.fill("WX.01")
        for metric in ("SEA.17", "AGR.01", "AIR.32", "GHG.01", "WX.01"):
            assert page.evaluate("id => world500OpenMetric(id, '2024-03-01')", metric)
            target = inventory.locator(f'article[data-metric-id="{metric}"]')
            target.wait_for(state="visible")
            assert target.count() == 1
            assert page.locator("#world500Date").input_value() == "2024-03-01"
        assert not page.evaluate("world500OpenMetric('INVALID', '2024-03-01')")
        sea = page.locator('[data-audit-group="SEA"] [data-metric-id="SEA.17"]')
        assert "保存値未確認" in sea.locator(".world-metric-kind").inner_text()
        sea_heading = sea_group.locator(":scope > summary")
        sea_heading.evaluate("node => { window.auditSeaHeading = node; }")
        sea_heading.click()
        sea.wait_for(state="detached")
        assert sea_group.locator("[data-metric-id]").count() == 0
        sea_heading.click()
        sea.wait_for(state="visible")
        assert sea.count() == 1
        assert sea_heading.evaluate("node => node === window.auditSeaHeading")

        page.locator('details[data-audit-group="WX"]').evaluate("group => group.open = true")
        audit = page.locator('.world517-audit [data-metric-id="WX.01"]')
        audit.wait_for(state="attached")
        assert weather_heading.evaluate("node => node === window.auditWeatherHeading")
        explain = audit.locator('.world524-card-title > button[data-encyclopedia="WX.01"]')
        assert explain.evaluate("(node) => getComputedStyle(node).marginInlineStart") == "8px"
        assert explain.evaluate(
            """node => {
                const button = node.getBoundingClientRect();
                const rects = Array.from(node.previousElementSibling.getClientRects());
                return rects.every(title => button.left - title.right >= 7 ||
                    button.top >= title.bottom || button.bottom <= title.top);
            }"""
        )
        assert "保存値なし" in audit.locator(".world-metric-kind").inner_text()
        check_encyclopedia_study_tools(browser)
        check_encyclopedia_click_affordance(browser)
        check_indicator_backgrounds(browser)
        check_real_indicator_gallery(browser)
        check_gallery_reading_position(browser)
        check_encyclopedia_cache_update(browser)
        check_metric_kind_selection(browser)
        check_observation_row_detail(browser)
        check_source_log_freshness(browser)
        check_source_run_history(browser)
        # Exercise optional long-period reads on the actual generated world UI.
        # All requests are synthetic, including the explicit period query.
        page.evaluate("""() => {
            window.__mockConfig=JSON.stringify({url:'https://fixture.supabase.co',key:'sb_publishable_fixture'});
            window.__periodRequests=0;
            window.__periodReject=true;
            // The encyclopedia has its own browser regressions above. Verify the card's
            // production bridge, including the catalog entry and selected date.
            window.WorldEncyclopedia={open:(bridge,id,day)=>{
                window.__openedObservation = [bridge.metric(id).id, day];
            }};
            const period = (id, source, date, periodType, label, value, unit) => {
                const fields = {metric_id:id, source_id:source, local_date:date,
                    data_type:'OBS', location_id:'fixture:period'};
                return {...fields, record_id:id+':'+date, payload:{...fields,
                    schema_version:1, value_numeric:value, canonical_unit:unit,
                    fetched_at:'2024-02-20T00:00:00Z', location:{name:'Synthetic fixture'},
                    extra:{reference_only:true, period_type:periodType, period_label:label,
                        period_start:periodType==='year' ? date.slice(0,4)+'-01-01' : date.slice(0,7)+'-01'}}};
            };
            window.fetch=async url=>{
                const p=new URL(url).searchParams;
                if(p.get('local_date')?.startsWith('gte.') &&
                    p.get('and')==='(local_date.lte.2024-03-01)' &&
                    p.get('source_id')?.startsWith('in.(')){
                    window.__periodRequests++;
                    if(window.__periodReject) return {ok:false,status:503};
                    return {ok:true, json:async()=>[
                        period('AGR.01','wb_resource515','2023-12-31','year','2023年',64.25,'%'),
                        period('AGR.01','wb_resource515','2022-12-31','year','2022年',63.25,'%'),
                        period('GHG.01','gml_co2_monthly515','2024-01-31','month','2024年1月',420.5,'ppm')
                    ]};
                }
                return {ok:true,json:async()=>[]};
            };
        }""")
        page.evaluate("window.world500SetDate('2024-03-01', true)")
        page.wait_for_function(
            "document.getElementById('world500Status').textContent.includes('初期取得')"
        )
        assert page.evaluate("window.__periodRequests") == 0
        agr = page.locator('article.world517-audit-item:has([data-icon-metric="AGR.01"])')
        empty_agr = page.locator('article.world517-audit-item:has([data-icon-metric="AGR.02"])')
        monthly = page.locator('article.world517-audit-item:has([data-icon-metric="GHG.01"])')
        weather = page.locator('article.world517-audit-item:has([data-icon-metric="WX.15"])')
        sun = page.locator('article.world517-audit-item[data-metric-id="SW.01"]')
        page.locator('details[data-audit-group="SW"]').evaluate("(group) => group.open = true")
        sun_link = sun.get_by_role("link", name="2024-03-01 UTCの黒点を太陽画像で見る ↗")
        sun_link.wait_for()
        assert "date=2024-03-01T12%3A00%3A00.000Z" in sun_link.get_attribute("href")
        assert sun_link.get_attribute("target") == "_blank"
        assert "黒点群数×10" in sun.inner_text()
        assert weather.locator(".world524-card-title a").count() == 0
        page.add_style_tag(content=(ROOT / "portal4.css").read_text(encoding="utf-8"))
        for width, height in ((1200, 900), (768, 1024), (390, 844)):
            page.set_viewport_size({"width": width, "height": height})
            for card, metric_id in ((agr, "AGR.01"), (monthly, "GHG.01"), (weather, "WX.15")):
                assert metric_id in card.locator(".world524-card-title").inner_text()
                assert card.get_by_role("button", name="観測解説", exact=True).is_visible()
                assert card.evaluate("node => node.scrollWidth <= node.clientWidth + 1")
            assert "未読込" in agr.inner_text() and "保存値未確認" in monthly.inner_text()
        for card, metric_id in ((agr, "AGR.01"), (weather, "WX.15")):
            card.get_by_role("button", name="観測解説", exact=True).evaluate(
                "button => button.click()"
            )
            assert page.evaluate("window.__openedObservation") == [metric_id, "2024-03-01"]
        page.evaluate("delete window.WorldEncyclopedia")
        assert page.evaluate("window.__periodRequests") == 0
        button = page.locator("#world500Metrics [data-period-load]").first
        button.evaluate("node => node.click()")
        page.wait_for_function(
            "document.getElementById('world500Metrics').textContent.includes('期間統計の読み込み失敗')"
        )
        assert "未保存とは断定不可" in agr.inner_text()
        assert "保存値未確認" in monthly.inner_text()
        assert page.evaluate("window.__periodRequests") == 1
        # Compact layouts omit non-sharp comparison cells when the cards render.
        page.set_viewport_size({"width": 1200, "height": 900})
        page.evaluate("window.__periodReject=false")
        button.evaluate("node => node.click()")
        page.wait_for_function(
            "document.querySelectorAll('#world500Metrics [data-period-load]').length===0"
        )
        agr_text = agr.inner_text()
        assert "64.25" in agr_text and "2023年" in agr_text, agr_text
        assert "前年" in agr_text and "63.25" in agr_text, agr_text
        assert "420.5" in monthly.inner_text() and "2024年1月" in monthly.inner_text()
        assert "保存値なし" in empty_agr.inner_text()
        assert "未確認" not in empty_agr.locator(".world-metric-kind").inner_text()
        assert page.evaluate("window.__periodRequests") == 2
        page.evaluate("window.__mockConfig=null")
        page.evaluate("window.world500SetDate('2024-03-01', true)")
        page.wait_for_function(
            "document.getElementById('world500Status').textContent.includes('接続設定')"
        )
        enter("stats")
        page.wait_for_function(
            "document.getElementById('world500ChartStatus').textContent.includes('接続設定')"
        )
        assert page.locator("#world500StatsContent").is_visible()
        page.evaluate("document.body.classList.add('world527-stats-mode')")
        # Synthetic daily temperature records; intercept fetch, never use production credentials.
        page.evaluate("""() => {
            window.__mockConfig=JSON.stringify({url:'https://fixture.supabase.co',key:'sb_publishable_fixture'});
            window.__chartRequests=[];
            const rows=[];
            for(const [metric_id,values] of [['WX.01',[20,22,30]],['WX.02',[5,6,7]],['WX.03',[12,14,16]],['WX.05',[3,-2,4]],['WX.06',[-3,2,-4]]]){
                for(let i=0;i<3;i++){
                    if(metric_id==='WX.03' && i===1) continue;
                    const local_date=['2024-02-28','2024-02-29','2024-03-01'][i];
                    const source_id='om_archive',location_id='tsukamoto-grid:fixture',data_type='ANALYSIS';
                    rows.push({record_id:metric_id+local_date,metric_id,local_date,source_id,location_id,data_type,revision:1,payload:{metric_id,local_date,source_id,location_id,data_type,canonical_unit:'℃',value_numeric:values[i],fetched_at:'2024-03-02T00:00:00Z',location:{name:'模擬塚本'},extra:{}}});
                }
            }
            window.fetch=async url=>{
                const u=new URL(url),p=u.searchParams;window.__chartRequests.push(Object.fromEntries(p));
                const filter=p.get('metric_id')||''; const ids=filter.startsWith('in.(')&&filter.endsWith(')')?filter.slice(4,-1).split(','):[];
                const kind=p.get('data_type'); const data=rows.filter(r=>ids.includes(r.metric_id)&&(!kind||kind==='eq.'+r.data_type));
                return {ok:true,json:async()=>data};
            };
        }""")
        # Promote two panels at once in reverse order to exercise the actual drawing queue.
        page.evaluate("""() => {
            const NativeObserver = window.IntersectionObserver;
            window.IntersectionObserver = class extends NativeObserver {
                constructor(callback, options) {
                    super(callback, options);
                    if (options?.rootMargin === '250px 0px') {
                        window.notifyChartVisibility = callback;
                        this.observe = () => {};
                    }
                }
            };
            window.restoreChartObserver = () => { window.IntersectionObserver = NativeObserver; };
        }""")
        enter("stats")
        page.evaluate("""() => {
            const first = document.querySelector('#world500Chart [data-chart-id="WX.01"]');
            const second = [...document.querySelectorAll('#world500Chart [data-chart-id]')]
                .find(panel => first.compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING);
            window.sequencePanel = second;
            window.notifyChartVisibility([second, first].map(target => ({target, isIntersecting:true})));
            window.restoreChartObserver();
        }""")
        page.wait_for_function("""() =>
            window.__chartRequests.length >= 3
            && !window.sequencePanel.querySelector('.world500-card-status').textContent.includes('読み込みます')
            && document.querySelector('#world500Chart [data-chart-id="WX.01"] svg')
        """)
        request_order = page.evaluate("window.__chartRequests.slice(0, 3)")
        assert "WX.01" in request_order[0]["metric_id"]
        assert "location_id" in request_order[1], request_order
        assert request_order[2]["metric_id"] != request_order[0]["metric_id"], request_order
        page.evaluate("window.__fixturePlotAudit.render()")
        enter("stats")
        page.locator('#world500Chart [data-chart-id="WX.01"]').scroll_into_view_if_needed()
        page.wait_for_function(
            """document.querySelector('#world500Chart [data-chart-id="WX.01"] svg')!==null"""
        )
        first = page.locator('#world500Chart [data-chart-id="WX.01"]')
        assert first.locator("svg path").count() >= 3, (
            "Temperature metrics not overlaid: "
            + first.inner_text()
            + " requests="
            + str(page.evaluate("window.__chartRequests"))
        )
        details_trigger = first.get_by_role("button", name="詳細・設定を開く", exact=False)
        sheet = page.get_by_role("dialog")
        assert not first.locator(".world500-card-controls").is_visible()
        assert not first.locator(".world500-card-status").is_visible()
        assert not first.locator(".world500-observation-comment").is_visible()
        assert not first.locator(".world500-scientific-insight").is_visible()
        assert first.locator("svg.world500-main-plot").is_visible()
        legend = first.locator(".world500-chart-legend")
        assert legend.is_visible() and legend.locator(":scope > span").first.is_visible()
        assert "最高気温" in legend.inner_text()
        assert details_trigger.inner_text() == ""
        assert details_trigger.evaluate("node => getComputedStyle(node).backgroundColor") == (
            "rgba(0, 0, 0, 0)"
        )
        details_trigger.scroll_into_view_if_needed()
        bounds = details_trigger.bounding_box()
        assert bounds and bounds["width"] > 100 and bounds["height"] > 40
        x, y = bounds["x"] + 20, bounds["y"] + 20
        # A drag ending back on the original hit target is still not a tap.
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + 70, y, steps=5)
        page.mouse.move(x, y, steps=5)
        page.mouse.up()
        assert not sheet.is_visible()
        details_trigger.click()
        assert sheet.is_visible()
        comment = first.locator(".world500-observation-comment")
        assert comment.is_visible(), "Comment hidden by production stylesheet"
        assert comment.evaluate("(node) => node.tagName") == "DIV"
        insight = first.locator(".world500-scientific-insight")
        assert insight.count() == 1
        ai_button = insight.get_by_role("button", name="AI考察", exact=True)
        assert ai_button.locator(".world500-ai-button-icon").get_attribute("aria-hidden") == "true"
        assert ai_button.evaluate("(node) => getComputedStyle(node).color") == "rgb(54, 36, 0)"
        assert ai_button.evaluate("(node) => getComputedStyle(node).backgroundColor") == (
            "rgb(244, 196, 107)"
        )
        page.evaluate("""() => {
            const previous = window.fetch;
            window.__aiReleaseRequests = 0;
            window.fetch = (url, ...args) => {
                if (String(url).includes('/functions/v1/nexus-ai-insight')) {
                    window.__aiReleaseRequests++;
                    throw new Error('Disabled AI must not contact Edge');
                }
                return previous(url, ...args);
            };
        }""")
        insight.get_by_role("button", name="AI考察", exact=True).click()
        assert "AI考察は準備中" in insight.inner_text()
        assert page.evaluate("window.__aiReleaseRequests") == 0
        # A valid-looking session must not bypass the release gate.
        page.evaluate("""() => {
            window.__mockAiSession = JSON.stringify({
                access: 'fixture-only', expires: Date.now() + 60000,
                project: 'https://fixture.supabase.co', user: {id: 'fixture'}
            });
        }""")
        try:
            insight.get_by_role("button", name="AI考察", exact=True).click()
            assert "AI考察は準備中" in insight.inner_text()
            assert page.evaluate("window.__aiReleaseRequests") == 0
        finally:
            page.evaluate("""() => {
                delete window.__mockAiSession;
            }""")
        assert sheet.is_visible()
        assert "大阪・塚本周辺（モデル格子）" in sheet.get_by_label("地点", exact=True).inner_text()
        assert sheet.get_by_label("保存種別").input_value() == "ANALYSIS"
        controls = sheet.locator(".world500-card-controls")
        assert controls.evaluate("(node) => getComputedStyle(node).display") == "grid"
        assert controls.locator(".world500-select-field").count() >= 2
        assert controls.locator(".world500-card-advanced summary").inner_text() == "地点ID・再取得"
        kind_box = sheet.get_by_label("保存種別").bounding_box()
        location_box = sheet.get_by_label("地点", exact=True).bounding_box()
        assert kind_box and location_box
        assert location_box["y"] > kind_box["y"] + kind_box["height"] - 1
        assert abs(kind_box["x"] - location_box["x"]) < 2
        page.keyboard.press("Escape")
        assert not sheet.is_visible()
        assert details_trigger.evaluate("(node) => node === document.activeElement")
        details_trigger.click()
        assert "保存行数：" in first.locator(".world500-card-status").inner_text()
        assert first.locator("svg polygon[data-range-band]").count() == 1
        plot = first.locator("svg.world500-interactive-plot")
        readout = first.locator(".world500-chart-readout")
        assert readout.locator(":scope > strong").inner_text() == "2024-03-01 JST"
        assert "30 ℃" in readout.inner_text()
        assert plot.evaluate("""svg => {
            const paths = [...svg.querySelectorAll('path[stroke-width="1.7"]')];
            const segments = paths.map(path => (path.getAttribute('d').match(/M/g) || []).length);
            return segments.includes(2) && segments.filter(count => count === 1).length >= 2 &&
                paths.every(path => !/NaN|Infinity/.test(path.getAttribute('d')));
        }"""), "Missing day must split the line rather than interpolate it"
        plot.scroll_into_view_if_needed()
        plot.focus()
        page.keyboard.press("ArrowLeft")
        assert "2024-02-29" in readout.inner_text()
        assert "22 ℃" in readout.inner_text()
        page.keyboard.press("ArrowLeft")
        page.keyboard.press("ArrowLeft")
        assert "欠測・未取得" in readout.inner_text()
        point = plot.evaluate("""svg => {
            const p=svg.createSVGPoint(); p.x=714; p.y=120;
            const q=p.matrixTransform(svg.getScreenCTM()); return {x:q.x,y:q.y};
        }""")
        page.mouse.move(point["x"], point["y"])
        assert "2024-03-01" in readout.inner_text()
        assert first.locator(".world500-hover-tooltip").count() == 0
        assert "2024-03-01" in readout.inner_text() and "30 ℃" in readout.inner_text()
        assert "大阪・塚本周辺（モデル格子）" in readout.inner_text()
        plot_box = plot.bounding_box()
        readout_box = readout.bounding_box()
        assert plot_box and readout_box
        assert plot_box["y"] + plot_box["height"] <= readout_box["y"] + 0.5
        sync = page.get_by_label("カーソル同期", exact=True)
        assert sync.input_value() == "theme"
        sync.select_option("all")
        plot.focus()
        page.keyboard.press("ArrowLeft")
        assert page.locator("#world500Chart").get_attribute("data-cursor-date") == "2024-02-29"
        page.keyboard.press("ArrowRight")
        sync.select_option("off")
        assert page.locator("#world500Chart").get_attribute("data-cursor-date") is None
        sync.select_option("theme")
        axis_font = first.locator(".world500-axis-label").first.evaluate(
            "(node) => parseFloat(getComputedStyle(node).fontSize)"
        )
        assert 12 <= axis_font <= 16
        date_labels = first.locator(".world500-axis-date").all_text_contents()
        assert date_labels and all(len(label) == 5 and label[2] == "/" for label in date_labels)
        assert first.locator(".world500-axis-year").first.text_content() == "2024"
        for selector in (".world500-axis-year", ".world500-axis-unit"):
            font_size = first.locator(selector).first.evaluate(
                "(node) => parseFloat(getComputedStyle(node).fontSize)"
            )
            assert font_size == 14
        page.keyboard.press("Escape")
        bar_card = page.locator('#world500Chart [data-chart-id="WX.05"]')
        anomaly_plot = bar_card.locator("svg.world500-interactive-plot")
        anomaly_plot.scroll_into_view_if_needed()
        assert anomaly_plot.evaluate("""svg => {
            const points = [...svg.querySelectorAll('[data-point-marker]')];
            const dates = new Map();
            for (const point of points) {
                const date = point.querySelector('title').textContent.slice(0, 10);
                if (!dates.has(date)) dates.set(date, []);
                const bounds = point.getBBox();
                dates.get(date).push(bounds.x + bounds.width / 2);
            }
            return dates.size === 3 && [...dates.values()].every(xs =>
                xs.length === 2 && Math.abs(xs[0] - xs[1]) < 0.001);
        }""")
        bar_card.locator(".world500-chart-details-button").click()
        axis_box = bar_card.locator("details").filter(
            has=page.get_by_text("縦軸を拡大", exact=True)
        )
        axis_box.locator("summary").click()
        lo = axis_box.get_by_label("下限", exact=True)
        hi = axis_box.get_by_label("上限", exact=True)
        lo.fill("-2")
        hi.fill("2")
        apply_axis = axis_box.get_by_role("button", name="この範囲で表示")
        apply_axis.click()
        for lower, upper in [("-1e308", "1e308"), ("1e-323", "1.5e-323")]:
            lo.fill(lower)
            hi.fill(upper)
            apply_axis.click()
            assert "区別できる目盛" in axis_box.locator("small").inner_text()
            assert "縦軸拡大 -2 ～ 2" in bar_card.inner_text()
        axis_box.get_by_role("button", name="拡大を解除").click()
        assert "縦軸拡大 -2 ～ 2" not in bar_card.inner_text()
        page.keyboard.press("Escape")
        # Retain the signed-bar renderer checks with an explicitly selected bar fixture.
        page.evaluate("""() => {
            const root = document.createElement('div');
            root.id = 'signed-bar-fixture';
            document.body.append(root);
            const days = ['2024-02-28','2024-02-29','2024-03-01'];
            const ids = ['WX.05','WX.06'];
            const series = ids.map((id,i) => ({
                id, unit:'℃', source:'om_archive', location:'fixture', kind:'ANALYSIS',
                values:new Map(days.map((day,j) => [day, (i ? -1 : 1) * [3,-2,4][j]]))
            }));
            __fixturePlotAudit.draw(root, series, {title:'平年差',style:'bar',period:'day',
                metrics:ids}, days[0], days[2], true);
        }""")
        bar_plot = page.locator("#signed-bar-fixture svg.world500-interactive-plot")
        bar_plot.scroll_into_view_if_needed()
        assert bar_card.locator(".world500-bar-density-note").count() == 0
        assert bar_plot.evaluate("""svg => {
            const baselines = svg.querySelectorAll('[data-zero-baseline]');
            if (baselines.length !== 1) return false;
            const baseline = Number(baselines[0].getAttribute('y1'));
            const bars = [...svg.querySelectorAll('rect[fill][opacity="0.78"]')];
            const positive = bars.filter(bar => Number(bar.getAttribute('y')) < baseline - 1e-6);
            const negative = bars.filter(bar => Math.abs(Number(bar.getAttribute('y')) -
                baseline) < 1e-6 && Number(bar.getAttribute('height')) > 0);
            return positive.length === 3 && negative.length === 3 && positive.every(bar =>
                Math.abs(Number(bar.getAttribute('y')) + Number(bar.getAttribute('height')) -
                    baseline) < 1e-6);
        }"""), "Signed bars must extend from the zero baseline in the correct direction"
        assert bar_plot.evaluate("""svg => {
            const bars = [...svg.querySelectorAll('rect[fill][opacity="0.78"]')];
            const dates = [...svg.querySelectorAll('.world500-axis-date')];
            return bars.length > 0 && dates.length > 1 &&
                Number(dates[0].getAttribute('x')) > 72 &&
                Number(dates.at(-1).getAttribute('x')) < 715 &&
                bars.every(bar => {
                    const x = Number(bar.getAttribute('x'));
                    return x >= 72 - 1e-6 && x + Number(bar.getAttribute('width')) <= 715 + 1e-6;
                });
        }""")
        check_extreme_chart_geometry(page)
        first.scroll_into_view_if_needed()
        details_trigger.click()
        plot.dispatch_event(
            "pointerdown", {"pointerType": "touch", "clientX": point["x"], "clientY": point["y"]}
        )
        assert "30 ℃" in readout.inner_text()
        assert comment.locator(".world500-comment-summary").is_visible()
        details = comment.locator("details")
        assert details.count() == 1
        assert not details.locator("p").first.is_visible()
        details.locator("summary").click()
        assert details.locator("p").first.is_visible()
        original_viewport = page.viewport_size
        try:
            for width in (390, 768, 1200):
                page.set_viewport_size({"width": width, "height": 900})
                unit_audit = plot.evaluate("""svg => {
                    const unit = svg.querySelector('.world500-axis-unit');
                    const tick = [...svg.querySelectorAll(
                        '.world500-axis-label:not(.world500-axis-date)'
                    )].at(-1);
                    const units = [...new Set(WORLD500_CATALOG.map(m => m.unit || '単位なし'))];
                    const previous = unit.textContent;
                    const failures = [];
                    try {
                        const top = tick.getBBox();
                        for (const text of units) {
                            unit.textContent = text;
                            const box = unit.getBBox();
                            if (box.x < -0.5 || box.y < -0.5 ||
                                box.x + box.width > 740.5 ||
                                box.y + box.height > top.y - 1)
                                failures.push({text, box: box.toJSON(), tickTop: top.y});
                        }
                    } finally {
                        unit.textContent = previous;
                    }
                    return {count: units.length, failures};
                }""")
                assert unit_audit["count"] >= 140
                assert not unit_audit["failures"], (width, unit_audit)
        finally:
            page.set_viewport_size(original_viewport)
        assert comment.locator("strong.world500-comment-important").count() == 1
        assert comment.locator("span.world500-comment-hypothesis").count() == 2
        assert comment.locator("span.world500-comment-followup").count() == 2
        assert "未照合" in comment.inner_text()
        assert (
            "保存値の注目変化"
            not in comment.locator("strong.world500-comment-important").inner_text()
        )
        assert (
            comment.locator("p.world500-comment-hypothesis, p.world500-comment-followup").count()
            == 0
        )
        assert "候補" not in comment.locator("span.world500-comment-hypothesis").first.inner_text()
        page.evaluate("document.documentElement.dataset.theme='light'")
        assert (
            comment.locator(".world500-comment-important").evaluate(
                "(node) => getComputedStyle(node).color"
            )
            == "rgb(166, 27, 27)"
        )
        page.evaluate("document.documentElement.dataset.theme='dark'")
        assert (
            comment.locator(".world500-comment-important").evaluate(
                "(node) => getComputedStyle(node).color"
            )
            == "rgb(255, 157, 149)"
        )
        assert page.get_by_label("縦軸", exact=True).input_value() == "auto"
        assert "自動軸 0 ～ 40" in first.inner_text()
        assert "最高気温" in first.inner_text() and "最低気温" in first.inner_text()
        assert page.locator("#world500Chart [data-theme]").count() > 10
        page.keyboard.press("Escape")
        choice = page.locator('#world500Chart [data-chart-choice="WX.07"]')
        assert not choice.is_checked()
        assert page.locator('#world500Chart [data-chart-id="WX.07"]').count() == 0
        first.locator("svg.world500-interactive-plot").evaluate(
            "(node) => { node.dataset.pickerTest = 'preserved'; }"
        )
        search = page.get_by_label("グラフ検索")
        assert search.is_visible(), "Chart picker hidden by production stylesheet"
        search.fill("WX.07")
        assert choice.is_visible()
        choice.check()
        assert page.locator('#world500Chart [data-chart-id="WX.07"]').count() == 1
        choice.uncheck()
        page.get_by_label("グラフ検索").fill("")
        assert page.locator('#world500Chart [data-chart-id="WX.07"]').count() == 0
        assert (
            first.locator("svg.world500-interactive-plot").get_attribute("data-picker-test")
            == "preserved"
        )
        requests = page.evaluate("window.__chartRequests")
        assert all(r.get("metric_id", "").startswith("in.(") for r in requests)
        assert all("location_id" in r for r in requests if "payload" in r.get("select", ""))
        assert len(requests) < 25, "Offscreen cards eagerly fetched"
        # An empty provider response must not move the selected card to a missing-data list.
        search.fill("WX.07")
        choice.check()
        missing_card = page.locator('#world500Chart [data-chart-id="WX.07"]')
        missing_card.locator(".world500-chart-details-button").click()
        missing_status = missing_card.locator(".world500-card-status")
        expect(missing_status).to_contain_text("保存地点候補なし")
        assert missing_card.locator(".world500-card-advanced").is_visible()
        page.keyboard.press("Escape")
        assert missing_card.evaluate("node => node.parentElement.matches('.world500-theme-grid')")
        assert page.get_by_text("対象期間・種別の保存地点なし", exact=False).count() == 0
        choice.uncheck()
        search.clear()
        details_trigger.click()
        favorite = sheet.get_by_role("button", name="お気に入り登録", exact=True)
        favorite.click()
        unfavorite = sheet.get_by_role("button", name="お気に入り解除")
        assert unfavorite.get_attribute("aria-pressed") == "true"
        sheet.get_by_role("button", name="詳細を閉じる").click()
        target = page.get_by_label("表示対象", exact=True)
        target.select_option("favorites")
        page.locator('#world500Chart [data-chart-id="WX.01"]').scroll_into_view_if_needed()
        page.wait_for_function(
            """document.querySelector('#world500Chart [data-chart-id="WX.01"] svg')!==null"""
        )
        assert page.locator("#world500Chart [data-chart-id]").count() == 1
        details_trigger.click()
        first.get_by_text("期間拡大", exact=True).click()
        first.get_by_label("拡大開始日").fill("2024-02-29")
        first.get_by_role("button", name="期間を拡大", exact=True).click()
        assert "2024-02-29 ～ 2024-03-01" in first.inner_text()
        current_plot = first.locator("svg.world500-interactive-plot")
        current_plot.evaluate(
            """svg => svg.dispatchEvent(new CustomEvent('nexus-chart-date',
            {detail:'2024-02-28'}))"""
        )
        assert "表示期間外" in first.locator(".world500-chart-readout").inner_text()
        assert current_plot.locator("[data-chart-guide]").get_attribute("visibility") == "hidden"
        current_plot.evaluate(
            """svg => svg.dispatchEvent(new CustomEvent('nexus-chart-date',
            {detail:'2024-03-01'}))"""
        )
        assert "表示期間外" not in first.locator(".world500-chart-readout").inner_text()
        assert current_plot.locator("[data-chart-guide]").get_attribute("visibility") is None
        first.get_by_role("button", name="全解除", exact=True).click()
        first.get_by_role("button", name="全選択", exact=True).click()
        assert first.get_by_label("拡大開始日").input_value() == "2024-02-29"
        first.get_by_role("button", name="全期間に戻す").click()
        zoom_plot = first.locator("svg.world500-interactive-plot")
        zoom_plot.scroll_into_view_if_needed()
        drag_points = zoom_plot.evaluate("""svg => [390, 714].map(x => {
            const p=svg.createSVGPoint(); p.x=x; p.y=120;
            const q=p.matrixTransform(svg.getScreenCTM()); return {x:q.x,y:q.y};
        })""")
        page.mouse.move(drag_points[0]["x"], drag_points[0]["y"])
        page.keyboard.down("Shift")
        page.mouse.down()
        page.mouse.move(drag_points[1]["x"], drag_points[1]["y"], steps=5)
        page.mouse.up()
        page.keyboard.up("Shift")
        zoom_start = first.get_by_label("拡大開始日")
        assert zoom_start.input_value() > zoom_start.get_attribute("min")
        first.get_by_role("button", name="全期間に戻す").click()
        page.keyboard.press("Escape")
        target.select_option("all")
        page.locator('#world500Chart [data-chart-id="WX.01"]').scroll_into_view_if_needed()
        page.wait_for_function(
            """document.querySelector('#world500Chart [data-chart-id="WX.01"] svg')!==null"""
        )
        grid = first.locator("xpath=ancestor::div[contains(@class,'world500-theme-grid')]")
        columns = "(node) => getComputedStyle(node).gridTemplateColumns.split(' ').length"
        details_trigger.click()
        assert "自動軸" in first.inner_text()
        average = first.get_by_label("移動平均", exact=True)
        average.select_option("7")
        assert "移動平均：連続する有効日数が不足" in first.inner_text()
        average.select_option("0")
        page.keyboard.press("Escape")
        page.get_by_text("分野横断・時間差相関（読み込み済み系列）", exact=True).click()
        assert page.get_by_role("button", name="比較候補を更新").is_visible()
        assert page.get_by_label("比較系列A", exact=True).is_visible()
        assert page.get_by_label("比較系列B", exact=True).is_visible()
        assert page.get_by_role("img", name="散布図と最小二乗回帰直線").is_visible()
        assert page.get_by_text("R² =", exact=False).is_visible()
        select_a = page.get_by_label("比較系列A", exact=True)
        select_b = page.get_by_label("比較系列B", exact=True)
        b_options = select_b.locator("option")

        def check_correlation_options():
            same_series = b_options.filter(has_text="同一系列")
            assert same_series.count() == 1
            assert same_series.get_attribute("value") == select_a.input_value()
            assert same_series.evaluate("(option) => option.disabled") is True
            available = b_options.filter(has_text="比較可能・n=")
            assert available.count() >= 1
            assert available.evaluate_all("(options) => options.every(option => !option.disabled)")
            assert select_b.input_value() in available.evaluate_all(
                "(options) => options.map(option => option.value)"
            )

        check_correlation_options()
        initial_a = select_a.input_value()
        select_a.select_option(select_b.input_value())
        check_correlation_options()
        select_a.select_option(initial_a)
        check_correlation_options()
        lag = page.get_by_label("時間差（Bの日付－Aの日付）", exact=True)
        lag.select_option("30")
        assert page.locator(".world500-analysis-warning").is_visible()
        assert select_b.input_value() == ""
        assert b_options.filter(has_text="共通標本不足・n=0").count() > 0
        assert select_b.evaluate(
            "(select) => !select.disabled && [...select.options].every(option => "
            "option.value === '' || option.disabled)"
        )
        page.get_by_role("button", name="比較候補を更新").click()
        assert lag.input_value() == "30"
        lag.select_option("0")
        assert page.locator(".world500-analysis-warning").count() == 0
        check_correlation_options()
        assert page.get_by_text("Spearman ρ =", exact=False).is_visible()
        page.get_by_role("button", name="時間差相関グラフを計算").click()
        assert page.get_by_role("img", name="時間差別Pearson相関").is_visible()
        page.get_by_text("分野横断・時間差相関（読み込み済み系列）", exact=True).click()
        details_trigger.click()
        first.get_by_text("基礎統計・系列条件・相関", exact=True).click()
        first.get_by_text("分布・箱ひげ図・ヒストグラム", exact=True).click()
        first.get_by_role("img", name="箱ひげ図とヒストグラム").wait_for(state="visible")
        first.get_by_text("基礎統計・系列条件・相関", exact=True).click()
        plot.evaluate("(node) => { node.dataset.layoutTest = 'preserved'; }")
        for width, height in [(320, 844), (390, 844), (768, 1024), (1024, 768), (1800, 900)]:
            page.set_viewport_size({"width": width, "height": height})
            assert grid.evaluate(columns) == 1, width
            assert first.evaluate("(node) => node.scrollWidth <= node.clientWidth + 1"), width
            assert first.locator(".world500-chart-legend").evaluate(
                "(node) => node.scrollWidth <= node.clientWidth + 1"
            )
            assert first.locator(".world500-chart-readout").evaluate(
                "(node) => node.scrollWidth <= node.clientWidth + 1"
            )
        page.set_viewport_size({"width": 390, "height": 844})
        page.keyboard.press("Escape")
        details_trigger.focus()
        page.keyboard.press("Enter")
        assert sheet.is_visible()
        assert controls.evaluate("(node) => node.scrollWidth <= node.clientWidth + 1")
        close = sheet.get_by_role("button", name="詳細を閉じる")
        assert close.evaluate("(node) => node === document.activeElement")
        page.keyboard.press("Shift+Tab")
        assert sheet.evaluate("(node) => node.contains(document.activeElement)")
        close.click()
        assert not sheet.is_visible()
        details_trigger.tap()
        assert sheet.is_visible()
        page.locator(".nexus-chart-sheet-backdrop").click(position={"x": 5, "y": 5})
        assert not sheet.is_visible()
        assert plot.get_attribute("data-layout-test") == "preserved"
        page.set_viewport_size({"width": 1200, "height": 900})
        assert grid.evaluate(columns) == 1
        page.get_by_label("縦軸", exact=True).select_option("fixed")
        first.scroll_into_view_if_needed()
        page.wait_for_function(
            """document.querySelector('#world500Chart [data-chart-id="WX.01"]')
            ?.textContent.includes('固定軸')"""
        )
        details_trigger.click()
        assert "固定軸" in first.inner_text()
        first.get_by_text("縦軸設定", exact=True).click()
        first.get_by_label("縦軸最小値").fill("-20")
        first.get_by_label("縦軸最大値").fill("60")
        first.get_by_role("button", name="固定範囲を設定").click()
        assert "手動設定" in first.inner_text()
        assert "-20" in first.inner_text() and "60" in first.inner_text()
        page.keyboard.press("Escape")
        details_trigger.click()
        assert "手動設定" in first.inner_text()
        assert first.get_by_label("縦軸最小値").input_value() == "-20"
        assert first.get_by_label("縦軸最大値").input_value() == "60"
        # Top-level filters and adjacent analysis sections must remain separated.
        page.keyboard.press("Escape")
        for width in (320, 390, 768, 1161, 1800):
            page.set_viewport_size({"width": width, "height": 900})
            spacing = page.locator("#world500Chart").evaluate("""root => {
                const fields = [...root.querySelectorAll(':scope > div > .world500-select-field')];
                const controls = fields.map(field => field.getBoundingClientRect());
                const separated = controls.every((a, i) => controls.slice(i + 1).every(b =>
                    a.right <= b.left + 1 || b.right <= a.left + 1 ||
                    a.bottom <= b.top + 1 || b.bottom <= a.top + 1));
                const detail = root.querySelector(':scope > details');
                const workspace = root.querySelector('.world500-analysis-workspace');
                return {
                    count: fields.length,
                    separated,
                    gap: workspace.getBoundingClientRect().top -
                        detail.getBoundingClientRect().bottom,
                    labelsFit: fields.every(field => {
                        const label = field.querySelector('span').getBoundingClientRect();
                        const select = field.querySelector('select').getBoundingClientRect();
                        return label.right <= select.left + 1 || label.bottom <= select.top + 1;
                    })
                };
            }""")
            assert spacing["count"] == 5 and spacing["separated"], (width, spacing)
            assert spacing["gap"] >= 8 and spacing["labelsFit"], (width, spacing)
        page.set_viewport_size({"width": 1200, "height": 900})
        picker = page.locator(".world500-chart-picker")
        checkboxes = picker.locator("input[data-chart-choice]")
        selected_before_toggles = checkboxes.evaluate_all(
            "(inputs) => inputs.map(input => input.checked)"
        )
        picker.get_by_role("button", name="表示候補を全解除", exact=True).click()
        for label, chart_type in (
            ("単一グラフのみチェック", "single"),
            ("複合グラフのみチェック", "multi"),
            ("すべての項目をチェック", "all"),
        ):
            toggle = picker.get_by_role("button", name=label, exact=True)
            assert toggle.is_enabled()
            toggle.click()
            assert toggle.get_attribute("aria-pressed") == "true"
            checked_types = picker.locator("input[data-chart-choice]:checked").evaluate_all(
                """inputs => inputs.map(input => Number(input.parentElement.lastElementChild.textContent)
                    === 1 ? 'single' : 'multi')"""
            )
            assert set(checked_types) == (
                {"single", "multi"} if chart_type == "all" else {chart_type}
            )
            toggle.click()
            assert toggle.get_attribute("aria-pressed") == "false"
            assert picker.locator("input[data-chart-choice]:checked").count() == 0
        all_toggle = picker.get_by_role("button", name="すべての項目をチェック", exact=True)
        all_toggle.click()
        search = picker.get_by_role("searchbox", name="グラフ検索")
        search.fill("WX.01")
        all_toggle.click()
        rows = picker.locator(".world500-picker-row")
        assert rows.locator("input:checked").count() > 0
        assert rows.locator("input:not(:checked)").count() > 0
        assert rows.evaluate_all(
            "(rows) => rows.every(row => row.querySelector('input').checked === row.hidden)"
        )
        search.fill("no-matching-chart-for-regression")
        assert all_toggle.is_disabled()
        search.clear()
        # Restore fixture selection before the existing audit of visible category headings.
        checkboxes.evaluate_all(
            """(inputs, selected) => inputs.forEach((input, i) => {
                if (input.checked !== selected[i]) input.click();
            })""",
            selected_before_toggles,
        )
        check_analysis_category_audit(page)
        check_analysis_detail_layout_audit(page)
        page.add_script_tag(content=(ROOT / "chart-layers.js").read_text(encoding="utf-8"))
        counts = page.evaluate("""() => {
            const api = window.__fixturePlotAudit;
            const detail = api.makeCards();
            const variants = {
                detail,
                integrated: api.makeIntegratedCards(detail),
                direct: WORLD500_CATALOG.flatMap(metric => api.makeCards([metric])),
            };
            const direct = new Set(variants.direct.map(card => card.id));
            const available = WORLD500_CATALOG.filter(m => m.supported);
            if (direct.size !== available.length || available.some(m => !direct.has(m.id)))
                throw Error('Direct parameter coverage differs from supported catalog');
            for (const [view, cards] of Object.entries(variants)) {
                const covered = new Set(cards.flatMap(c => c.metrics.map(m => m.id)));
                if (covered.size !== available.length || available.some(m => !covered.has(m.id)))
                    throw Error('Incomplete chart coverage: ' + view);
            }
            window.__fixtureChartCards = Object.entries(variants).flatMap(([view, cards]) =>
                cards.map(card => ({...card, view})));
            return {catalog: WORLD500_CATALOG.length, metrics: available.length,
                categories: Object.keys(WORLD500_GROUPS).length,
                ...Object.fromEntries(Object.entries(variants).map(([view, cards]) =>
                    [view, cards.length]))};
        }""")
        print(f"PASS: full analysis inventory {counts}")
        check_forecast_history_mode(browser)
        check_daily_forecast_history(page)
        check_catalog_event_ledgers(page)
        check_catalog_special_plots(page)
        check_market_and_seismic_plots(page)
        check_analysis_auxiliary_plots(page)
        check_catalog_numeric_plots(page)
        check_climate_indices(page, enter)
        check_cross_observation_matrix(page)
        page.set_viewport_size({"width": 390, "height": 844})
        page.evaluate("document.body.classList.remove('world527-stats-mode')")
        enter("diary")
        assert page.locator("#world500DiaryContent").is_visible()
        assert "2024-03-01" in page.locator("#world502DiarySummary").inner_text()
        assert not errors, errors
        browser.close()
    print(
        "PASS: generated world JS, current catalog, date sync, three views, missing DB configuration, mobile DOM; all network requests blocked"
    )


if __name__ == "__main__":
    main()
