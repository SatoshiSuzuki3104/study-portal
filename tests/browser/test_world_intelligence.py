"""Full app navigation with synthetic public snapshots and no production data."""

import argparse
import re
from datetime import datetime, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from threading import Thread
from urllib.parse import quote, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
ORIGIN = "https://raw.githubusercontent.com/SatoshiSuzuki3104/study-portal/world-intelligence-data/"
STAMP = "2026-12-13T10:00:00+09:00"
DAY = "2026-12-13"
SAVED_SUMMARY = "以前に保存した合成要約。<img src=x onerror=alert(1)>"
NEWS = {
    "id": "synthetic-item",
    "source": "meti",
    "title": "太陽光発電の配信テスト",
    "summary": "<img src=x onerror=alert(1)>",
    "url": "https://www.meti.go.jp/fixture.html",
    "day": DAY,
    "published": STAMP,
    "dateKind": "published",
    "keywords": ["solar"],
}


class FixtureServer(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def check(browser, width, device):
    context = browser.new_context(
        viewport={"width": width, "height": 800},
        is_mobile=device,
        has_touch=device,
        service_workers="block",
    )
    page = context.new_page()
    page.clock.set_fixed_time(datetime(2026, 12, 13, 6, tzinfo=timezone.utc))
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(FixtureServer, directory=ROOT))
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    local = f"http://127.0.0.1:{server.server_port}/"
    traffic = {}
    external = []
    paper_count = 1
    curated_mode = False
    offline = False
    daily_day = DAY

    def handle(route):
        url = route.request.url
        if url.startswith(local):
            route.continue_()
            return
        if not url.startswith(ORIGIN):
            external.append((urlsplit(url).hostname, url))
            route.abort()
            return
        key = url.removeprefix(ORIGIN)
        if offline:
            route.abort()
            return
        base = {"schema": 1, "day": DAY, "generatedAt": STAMP}
        if key == "home.json":
            items = [
                {
                    **NEWS,
                    "id": f"home-item-{index}",
                    "title": NEWS["title"] if index == 0 else f"ダイジェスト配信テスト {index + 1}",
                    "publisher": "経済産業省",
                }
                for index in range(10)
            ]
            items[-1]["url"] = "https://www.data.jma.go.jp/developer/xml/data/test.XML?q=1"
            items[-2]["summary"] = ""
            paper = {
                **NEWS,
                "id": "paper",
                "source": "arxiv-astronomy",
                "title": "合成プレプリント",
                "summary": "The telescope recorded 20 exposures.",
                "url": "https://arxiv.org/abs/2612.10001",
                "publisher": "arXiv",
            }
            assert route.request.method == "GET"
            body = {
                **base,
                "items": items,
                "counts": {"ok": 10},
                "science": {
                    "news": [
                        {**NEWS, "title": "期限外", "published": "2026-12-12T14:59:59+09:00"},
                        {**NEWS, "title": "未来", "published": "2026-12-13T15:00:01+09:00"},
                        {
                            **NEWS,
                            "title": "合成科学記事",
                            "summary": "公開抜粋" * 40,
                            "published": "2026-12-12T15:00:00+09:00",
                        },
                    ],
                    "papers": [paper]
                    + [
                        {
                            **paper,
                            "id": f"extra-{i}",
                            "title": f"Optical computing Study <img> & {i}"
                            if i == 1
                            else f"Study <img> & {i}",
                            "author": f"Author {i}",
                            "category": "astro-ph",
                            "summary": "abstract " * 20,
                            "url": f"https://arxiv.org/abs/2612.{10001 + i}v2"
                            if i != 2
                            else "javascript:alert(1)",
                        }
                        for i in range(1, paper_count)
                    ],
                },
                "aiSummary": {
                    "text": SAVED_SUMMARY,
                    "generatedAt": "2026-12-12T18:07:00+09:00",
                    "entries": {
                        "paper": {
                            "text": "望遠鏡で20回の露光を記録した。",
                            "evidence": paper["summary"],
                            "generatedAt": STAMP,
                        },
                    },
                },
            }
            if curated_mode:
                journal = {
                    **paper,
                    "id": "journal-paper",
                    "source": "crossref-earth-journals",
                    "publisher": "Atmospheric Chemistry and Physics",
                    "journal": "Atmospheric Chemistry and Physics",
                    "title": "Lidar measurements of aerosols",
                    "summary": "Using lidar measurements, we find a 20% reduction in aerosol concentration.",
                    "url": "https://doi.org/10.5194/acp-26-1-2026",
                    "license": "https://creativecommons.org/licenses/by/4.0/",
                    "selectionSignals": ["method", "result", "quantitative"],
                }
                body["science"]["discovery"] = [journal, paper]
                body["aiSummary"]["entries"]["journal-paper"] = {
                    "headline": "ライダー観測でエアロゾル濃度の20%低下を報告",
                    "term": "lidar measurements",
                    "text": "ライダーによる観測を用いて、大気中の微粒子の濃度が20%低下したと著者が報告した。",
                    "evidence": journal["summary"],
                    "generatedAt": STAMP,
                }
        elif key == "archive.json":
            body = {
                "items": [],
                "coverage": {},
                "papers": [
                    {
                        **NEWS,
                        "title": f"Black holes {i}",
                        "url": f"https://arxiv.org/abs/2612.{20000 + i}",
                    }
                    for i in range(12)
                ],
            }
        elif key == "daily.json":
            daily_stamp = STAMP.replace(DAY, daily_day)
            lead = {
                **NEWS,
                "day": daily_day,
                "published": daily_stamp,
                "keywords": ["solar", "wind"],
            }
            if daily_day != DAY:
                lead["title"] = "当日分の配信テスト"
            body = {
                **base,
                "day": daily_day,
                "generatedAt": daily_stamp,
                "items": [
                    lead,
                    {
                        **lead,
                        "id": "xml",
                        "url": "https://www.meti.go.jp/test.XML?release=1",
                        "title": "XML配信",
                    },
                    {
                        **lead,
                        "id": "synthetic-sports-item",
                        "source": "nhk-sports",
                        "url": "https://news.web.nhk/fixture-sports.html",
                        "title": "スポーツ分野の表示テスト",
                        "keywords": ["earthquake"],
                    },
                    {
                        **lead,
                        "id": "synthetic-world-item",
                        "source": "nhk-world",
                        "url": "https://news.web.nhk/fixture-world.html",
                        "title": "国際分野の表示テスト",
                        "keywords": [],
                    },
                ],
                "recaps": [{"from": "2026-12-12", "to": "2026-12-12", "days": 1, "count": 1}],
                "status": {
                    "meti": {"state": "ok"},
                    "digital": {"state": "ok"},
                    "fsa": {"state": "failed", "checkedAt": STAMP, "reason": "http_429"},
                    "osaka": {"state": "waiting"},
                },
            }
        elif key == "observations/solar.json":
            body = {
                "schema": 1,
                "keyword": "solar",
                "metadata": {"id": "Q123", "labels": {"ja": "太陽光発電"}, "aliases": {}},
                "series": {
                    "wikipedia_ja": {
                        "state": "ok",
                        "points": [["2026-09", 12], ["2026-11", 0]],
                        "url": "https://wikimedia.org/api/fixture",
                    },
                    "wikipedia_en": {"state": "failed"},
                },
            }
        else:
            route.fulfill(status=404, headers={"Access-Control-Allow-Origin": "*"})
            return
        data = json.dumps(body, ensure_ascii=False).encode()
        traffic[key] = traffic.get(key, 0) + len(data)
        route.fulfill(
            body=data,
            content_type="application/json",
            headers={"Access-Control-Allow-Origin": "*"},
        )

    try:
        page.route("**/*", handle)
        page.goto(local + quote("技術資格 Study Portal Ver.2.6.html"))
        home = page.locator("#worldIntelligenceHome")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.get_by_role("button", name="資格学習を始める").click()
        expect(page.locator("#modeQual")).to_have_attribute("aria-pressed", "true")
        page.locator("#modeHome").click()
        assistant_enabled = page.locator("#world500Assistant").count() > 0
        if not assistant_enabled:
            page.locator("#homeAiInsight").click()
            expect(page.locator("#toast")).to_contain_text("AI観測アシスタントは公開準備中")
        expect(home.get_by_text("経済産業省 · 太陽光発電の配信テスト")).to_be_visible()
        # Both HOME columns contain useful cards; the news spans their full width.
        station = page.locator("#homePane .home-columns > .home-station")
        activity = page.locator("#homePane .home-columns > .home-activity")
        expect(station.locator("#homeTodayFacts")).to_be_visible()
        expect(station.locator("#homePedometer")).to_be_visible()
        expect(station.locator("#homeWeather")).to_have_count(1)
        expect(activity.locator("#homeWorldChanges")).to_be_visible()
        expect(activity.locator("#homeStudy")).to_be_visible()
        expect(activity.locator("#homeGroveHarvest")).to_have_count(1)
        expect(activity.locator(":scope > :first-child #homeTodoTitle")).to_be_visible()
        left = station.bounding_box()
        right = activity.bounding_box()
        digest = home.bounding_box()
        assert left and right and digest
        left_bottom = left["y"] + left["height"]
        right_bottom = right["y"] + right["height"]
        if width > 680:
            assert abs(left["y"] - right["y"]) <= 1
            assert left["x"] + left["width"] <= right["x"] + 1
            assert right["width"] > left["width"]
        else:
            assert abs(left["x"] - right["x"]) <= 1
            assert abs(left["width"] - right["width"]) <= 1
            assert right_bottom <= left["y"] + 1
        assert digest["y"] >= max(left_bottom, right_bottom) - 1
        assert abs(digest["x"] - left["x"]) <= 1
        assert abs(digest["width"] - (right["x"] + right["width"] - left["x"])) <= 1
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        expect(home.get_by_text(SAVED_SUMMARY, exact=True)).to_be_visible()
        expect(home.get_by_text("要約の作成日時", exact=False)).to_contain_text("2026/12/12")
        assert home.locator("img").count() == 0
        discovery = page.locator("#dailyPaperDiscovery")
        expect(discovery.locator(".paper-discovery-visual")).to_have_attribute(
            "data-visual", "space"
        )
        # Legacy snapshot lacks a concrete headline and technical term. The discovery
        # card deliberately shows the original paper, not a generic invented conclusion.
        expect(discovery.locator(".paper-discovery-story h3")).to_have_text("合成プレプリント")
        expect(discovery.locator(".paper-discovery-visual strong")).to_have_text("天文学")
        expect(discovery).to_contain_text("具体的な日本語要約は未取得")
        expect(discovery).not_to_contain_text("天文学の基礎知識")
        expect(discovery.locator(".paper-discovery-summary")).to_have_count(0)
        original_excerpt = discovery.locator(".paper-discovery-story summary")
        original_excerpt.click()
        expect(
            discovery.get_by_text("The telescope recorded 20 exposures.", exact=True)
        ).to_be_visible()
        original_excerpt.click()
        expect(discovery).to_contain_text("原論文の図ではありません")
        expect(discovery).to_contain_text("収集")
        assert discovery.evaluate("node => node.scrollWidth <= node.clientWidth")
        assert discovery.locator(".paper-discovery-visual").evaluate(
            """async node => {
                const url = getComputedStyle(node, '::before').backgroundImage.slice(5, -2);
                const image = new Image(); image.src = url; await image.decode();
                return image.naturalWidth === 1536 && image.naturalHeight === 1024;
            }"""
        )
        expect(home.get_by_role("link", name="合成プレプリント")).to_have_attribute(
            "href", "https://arxiv.org/abs/2612.10001"
        )
        expect(home.get_by_text("根拠（プレプリントの抄録抜粋）", exact=False)).to_be_visible()
        expect(home.get_by_text("生成日時", exact=False)).to_contain_text("2026/12/13")
        expect(home.get_by_text("査読状況は未確認")).to_be_visible()
        expect(home.get_by_role("link", name="合成科学記事")).to_be_visible()
        expect(home.get_by_role("link", name=re.compile("^(期限外|未来)$"))).to_have_count(0)
        assert home.locator("li").count() == 11
        expect(home.get_by_text("ダイジェスト配信テスト 10")).to_have_count(0)
        expect(
            home.locator("li").filter(has_text="ダイジェスト配信テスト 9").locator("details")
        ).to_have_count(0)
        preview = home.locator("li").filter(has_text=NEWS["title"]).locator("details")
        expect(preview.locator("p")).to_be_hidden()
        preview.locator("summary").click()
        expect(preview.locator("p")).to_have_text(NEWS["summary"])
        preview.locator("summary").click()
        expect(preview.locator("p")).to_be_hidden()
        excerpt = home.locator(".digest-cards details")
        expect(excerpt.locator("p")).to_be_hidden()
        excerpt.locator("summary").click()
        expect(excerpt.locator("p")).to_have_text("公開抜粋" * 40)
        assert home.evaluate("node => node.scrollWidth <= node.clientWidth")
        assert set(traffic) == {"home.json"} and traffic["home.json"] < 8192
        pane = page.locator("#worldIntelligencePane")
        assert page.locator("#modeIntelligence + #modeWorld").count() == 1
        expect(pane).to_be_hidden()
        expect(page.locator("#modeHome")).to_have_attribute("aria-pressed", "true")
        state_before = page.evaluate(
            "JSON.stringify([state.records, state.answers, state.v15, state.sel])"
        )
        home.get_by_role("button", name="世界知識を開く").click()
        expect(pane.get_by_role("link", name=NEWS["title"])).to_be_visible()
        expect(pane.get_by_text("XML配信")).to_have_count(0)
        preview = pane.locator("article").filter(has_text=NEWS["title"]).locator("details")
        preview.locator("summary").click()
        expect(preview.locator("p")).to_have_text(NEWS["summary"])
        assert set(traffic) == {"home.json", "daily.json"}

        def news_filter(title):
            summary = pane.locator(".intelligence-filter summary").filter(
                has_text=re.compile(rf"^{title}（")
            )
            disclosure = summary.locator("..")
            if disclosure.get_attribute("open") is None:
                summary.click()
            return disclosure

        def select_publisher(name):
            disclosure = news_filter("発表元")
            master = disclosure.get_by_role("checkbox", name="すべて選択")
            master.check()
            master.uncheck()
            disclosure.get_by_role("checkbox", name=re.compile(rf"^{name}\(")).check()

        expect(pane.get_by_role("checkbox", name="スポーツ(1)", exact=True)).to_be_hidden()
        field_filter = news_filter("表示する分野")
        sport_checkbox = field_filter.get_by_role("checkbox", name="スポーツ(1)", exact=True)
        expect(sport_checkbox).not_to_be_checked()
        expect(field_filter.get_by_role("checkbox", name="経済(1)", exact=True)).to_be_checked()
        expect(field_filter.get_by_role("checkbox", name="インフラ(0)", exact=True)).to_be_visible()
        sport_link = pane.get_by_role("link", name="スポーツ分野の表示テスト")
        world_link = pane.get_by_role("link", name="国際分野の表示テスト")
        expect(sport_link).to_have_count(0)
        expect(world_link).to_be_visible()
        sport_checkbox.check()
        expect(sport_link).to_be_visible()

        publisher_filter = news_filter("発表元")
        select_publisher("NHK")
        expect(publisher_filter.get_by_role("checkbox", name="NHK(2)", exact=True)).to_be_checked()
        expect(sport_link).to_be_visible()
        expect(world_link).to_be_visible()
        expect(pane.get_by_role("link", name=NEWS["title"])).to_have_count(0)
        publisher_filter.get_by_role("checkbox", name="経済産業省(1)", exact=True).check()
        expect(pane.get_by_role("link", name=NEWS["title"])).to_be_visible()

        exam_filter = news_filter("資格")
        exams_all = exam_filter.get_by_role("checkbox", name="すべて選択")
        exams_all.uncheck()
        expect(pane.get_by_text("資格を1つ以上選択してください。")).to_be_visible()
        exam_filter.get_by_role("checkbox", name="電験二種・一次(1)", exact=True).check()
        expect(pane.get_by_role("link", name=NEWS["title"])).to_be_visible()
        expect(world_link).to_have_count(0)
        expect(sport_link).to_have_count(0)
        exam_filter.locator('input[value="met"]').check()
        expect(sport_link).to_be_visible()
        expect(world_link).to_have_count(0)
        expect(exams_all).to_have_js_property("indeterminate", True)
        exams_all.check()
        expect(world_link).to_be_visible()
        field_filter.get_by_role("checkbox", name="国際(1)", exact=True).uncheck()
        expect(world_link).to_have_count(0)
        field_filter.get_by_role("checkbox", name="国際(1)", exact=True).check()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.locator("#modeQual").click()
        expect(home).to_be_hidden()
        expect(page.locator("#homeWeather")).to_be_hidden()
        page.evaluate(
            "s => localStorage.setItem('nexus.home.changes', JSON.stringify(s))",
            {
                "date": "2026-12-13",
                "items": [
                    {
                        "metricId": "WX.01",
                        "metricName": "気温テスト",
                        "categoryName": "地上気象",
                        "currentValue": "18 ℃",
                        "baselineValue": "14 ℃",
                        "comparisonDate": "2026-12-12",
                        "text": "↑ +4 ℃",
                        "direction": "up",
                    },
                    {
                        "metricId": "WX.02",
                        "metricName": "気圧テスト",
                        "categoryName": "地上気象",
                        "currentValue": "1008 hPa",
                        "baselineValue": "1014 hPa",
                        "comparisonDate": "2026-12-12",
                        "text": "↓ -6 hPa",
                        "direction": "down",
                    },
                    {
                        "label": "未登録の指標 · 大阪 · 実測 · 18 ℃ · 2026-12-12 比",
                        "text": "↑ +4 ℃",
                        "direction": "up",
                    },
                    {
                        "label": "最高気温 · 大阪 · 実測 · 18 ℃ · 2026-12-12 比",
                        "text": "↑ +4 ℃",
                        "direction": "up",
                    },
                ],
            },
        )
        page.locator("#modeHome").click()
        expect(page.locator("#homeWeather")).to_be_visible()
        expect(page.locator("#homeChanges .home-rise").first).to_have_text("↑ +4 ℃")
        expect(page.locator("#homeChanges .home-fall")).to_have_text("↓ -6 hPa")
        expect(page.locator("#homeChanges")).to_contain_text("現在値：18 ℃")
        expect(page.locator("#homeChanges")).to_contain_text("2026-12-12 の基準値：14 ℃")
        expect(
            page.locator("#homeChanges").get_by_role("button", name=re.compile("の観測を開く"))
        ).to_have_count(3)
        more_changes = page.locator("#homeChanges .home-change-more")
        expect(more_changes).not_to_have_attribute("open", "")
        more_changes.locator("summary").click()
        expect(more_changes).to_have_attribute("open", "")
        expect(more_changes.get_by_role("button", name="最高気温の観測を開く")).to_be_visible()
        page.locator("#modeQual").click()
        page.locator("#modeHome").click()
        expect(more_changes).to_have_attribute("open", "")
        missing_row = page.locator("#homeChanges .home-change-item").nth(2)
        missing_row.get_by_role("button", name="未登録の指標の観測を開く").click()
        expect(page.locator("#toast")).to_contain_text("この保存項目を一意に特定できません")
        expect(page.locator("#modeHome")).to_have_attribute("aria-pressed", "true")
        assert not page.evaluate("typeof window.world500OpenMetric === 'function'")
        assert page.evaluate("!JSON.parse(localStorage.getItem('nexus.home.changes')).schema")
        # Leave before the lazy world module becomes available.
        page.evaluate("""() => {
          document.querySelector("#modeWorld").addEventListener("click", event => {
            event.stopImmediatePropagation();
            window.observationClicks = (window.observationClicks || 0) + 1;
          }, { capture: true });
          document.querySelector('#homeChanges button').click();
          document.querySelector('#modeQual').click();
          window.world500OpenMetric = () => document.querySelector('#modeWorld').click();
        }""")
        page.wait_for_timeout(150)
        assert page.evaluate("window.observationClicks") == 1
        expect(page.locator("#modeQual")).to_have_attribute("aria-pressed", "true")
        page.locator("#modeHome").click()

        def focus_digest():
            expect(page.locator("#modeHome")).to_have_attribute("aria-pressed", "true")
            assert page.evaluate("sessionStorage.getItem('sp40.mode')") == "home"
            expect(home).to_be_visible()
            # Intersection starts the fetch. The paper card is then inserted above the
            # digest and can move it by more than a mobile viewport before the assertion.
            home.scroll_into_view_if_needed()
            expect(discovery).to_be_visible()
            home.scroll_into_view_if_needed()
            expect(home).to_be_in_viewport()

        def reload_digest():
            # The digest loads on intersection. Verify the actual request before checking
            # IndexedDB fallback so that a missed HOME restoration cannot pass as offline.
            focus_digest()
            event = "requestfailed" if offline else "requestfinished"
            with page.expect_event(event, predicate=lambda req: req.url == ORIGIN + "home.json"):
                page.reload()
                focus_digest()

        create = home.get_by_role("button", name="技術資料を作成")
        expect(create).to_be_disabled()
        for paper_count in (9, 3):
            reload_digest()
            cards = home.locator(".paper-choice")
            expect(cards).to_have_count(paper_count)
            expect(cards.locator("button, img")).to_have_count(0)
            expect(create).to_have_count(1)
            expect(create).to_be_disabled()
            cards.last.click(position={"x": 10, "y": 10})
            expect(cards.last.get_by_role("radio")).to_be_checked()
            assert home.evaluate("node => node.scrollWidth <= node.clientWidth")
        # The feature excludes the invalid arXiv URL and rotates valid topics only.
        expect(discovery.locator(".paper-discovery-position")).to_contain_text("/ 2 件")
        topic_image = discovery.locator(".paper-discovery-visual")
        first_visual = topic_image.get_attribute("data-visual")
        next_paper = discovery.get_by_role("button", name="別の候補")
        next_paper.click()
        expect(next_paper).to_be_focused()
        assert topic_image.get_attribute("data-visual") != first_visual
        if topic_image.get_attribute("data-visual") != "optics":
            next_paper.click()
        expect(topic_image).to_have_attribute("data-visual", "optics")
        expect(discovery.locator(".paper-discovery-story h3")).to_contain_text(
            "Optical computing Study"
        )
        expect(discovery).to_contain_text("具体的な日本語要約は未取得")
        expect(discovery).not_to_contain_text("自然の仕組みを読み解く")
        expect(discovery.locator(".paper-discovery-summary")).to_have_count(0)
        assert discovery.locator("img").count() == 0
        page.evaluate("""() => {
            window.open = url => window.destination = url;
            document.execCommand = () => { window.copied = document.activeElement.value; return true };
        }""")
        discovery.get_by_role("button", name="この論文をChatGPTで読む").click()
        assert "2612.10002v2" in page.evaluate("window.copied")
        radios = cards.get_by_role("radio")
        radios.first.press("Space")
        cards.nth(1).locator("summary").click()
        expect(radios.first).to_be_checked()
        for index in range(3):
            if index:
                radios.nth(index - 1).press("ArrowDown")
            expect(radios.nth(index)).to_be_checked()
            expect(home.locator("input:checked")).to_have_count(1)
            create.click()
            prompt = page.evaluate("window.copied")
            assert page.evaluate("window.destination") == "https://chatgpt.com/"
            assert ("合成プレプリント" in prompt) == (index == 0)
            assert ("著者：未取得" if not index else f"著者：Author {index}") in prompt
            assert ("研究分野：astro-ph" if index else "研究分野：未取得") in prompt
            assert STAMP in prompt and "javascript:" not in prompt
            assert ["2612.10001", "2612.10002v2", "arXiv ID：未取得"][index] in prompt
            assert len(re.findall(r"^\d{2} ", prompt, re.M)) == 16
            assert all(
                term in prompt
                for term in ("原典照合", "9,500〜17,500", "図表", "真正性", "章節番号")
            )
        page.evaluate("""() => {
            document.execCommand = () => false;
            Object.defineProperty(navigator, 'clipboard', {value: undefined});
            window.prompt = (_, value) => window.manual = value;
        }""")
        create.click()
        assert page.evaluate("window.manual") == prompt
        paper_count = 1
        reload_digest()
        expect(create).to_be_disabled()
        expect(home.get_by_text("経済産業省 · 太陽光発電の配信テスト")).to_be_visible()
        home.get_by_role("button", name="世界知識を開く").click()
        pane = page.locator("#worldIntelligencePane")
        pane.get_by_text("発表元ごとの収集状況", exact=True).click()
        expect(pane.get_by_text("理由 http_429", exact=False)).to_be_visible()
        pane.get_by_text("発表元ごとの収集状況", exact=True).click()
        expect(
            news_filter("表示する分野").get_by_role("checkbox", name="スポーツ(1)", exact=True)
        ).to_be_checked()
        expect(pane.get_by_role("link", name="スポーツ分野の表示テスト")).to_be_visible()
        news_filter("表示する分野").get_by_role(
            "checkbox", name="スポーツ(1)", exact=True
        ).uncheck()
        expect(pane.get_by_role("link", name="スポーツ分野の表示テスト")).to_have_count(0)
        assert pane.locator("article img").count() == 0
        exam_filter = news_filter("資格")
        assert exam_filter.locator('input[value="patent"]').count() == 0
        expect(exam_filter.locator('input[value="gasC"]')).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

        # At midnight in Japan, keep the previous edition visible until refreshed.
        page.clock.set_fixed_time(datetime(2026, 12, 13, 15, tzinfo=timezone.utc))
        refresh = pane.get_by_role("button", name="収集状況を再確認")
        refresh.click()
        expect(pane.get_by_role("status").first).to_contain_text(
            "本日分は収集待ち。前回配信分を表示しています（2026/12/13 10:00 JST）"
        )
        expect(pane.get_by_role("link", name=NEWS["title"])).to_be_visible()
        expect(pane.get_by_role("link", name="スポーツ分野の表示テスト")).to_have_count(0)
        select_publisher("金融庁")
        expect(pane.get_by_role("status").last).to_have_text(
            "前回配信分に表示条件に合う記事はありません。"
        )

        offline = True
        refresh.click()
        expect(pane.get_by_role("status").first).to_contain_text("端末に保存した前回配信分")
        expect(pane.get_by_role("link", name=NEWS["title"])).to_be_visible()
        offline = False
        daily_day = "2026-12-14"
        page.clock.set_fixed_time(datetime(2026, 12, 14, 3, tzinfo=timezone.utc))
        refresh.click()
        expect(pane.get_by_role("status").first).to_have_text("最終収集 2026/12/14 10:00 JST")
        expect(pane.get_by_role("link", name="当日分の配信テスト")).to_be_visible()
        expect(pane.get_by_role("link", name=NEWS["title"])).to_have_count(0)

        daily_day = DAY
        page.clock.set_fixed_time(datetime(2026, 12, 13, 6, tzinfo=timezone.utc))
        refresh.click()
        expect(pane.get_by_role("link", name=NEWS["title"])).to_be_visible()
        pane.get_by_role("button", name="GOVERNMENT").click()
        select_publisher("金融庁")
        expect(pane.get_by_role("status").last).to_have_text(
            "取得失敗・一部取得の発表元があります。"
        )
        select_publisher("大阪府")
        expect(pane.get_by_role("status").last).to_have_text("収集待ち")
        select_publisher("デジタル庁")
        expect(pane.get_by_role("status").last).to_have_text("関連情報なし")
        select_publisher("経済産業省")
        pane.get_by_role("button", name="太陽光発電", exact=True).click()
        expect(pane.locator("svg.intelligence-chart")).to_be_visible()
        assert set(traffic) == {"home.json", "daily.json", "observations/solar.json"}
        pane.get_by_text("月別の値（回）").click()
        expect(pane.get_by_text("2026-11 · 0 回")).to_be_visible()
        expect(pane.get_by_role("button", name="百科事典・教材（30秒／3分／15分）")).to_be_visible()
        pane.get_by_role("button", name="CHRONOS").click()
        expect(pane.get_by_text("収集実施 1 日。", exact=False)).to_be_visible()
        pane.get_by_role("button", name="KNOWLEDGE").click()
        expect(pane.get_by_role("button", name="電験二種・一次", exact=True)).to_be_visible()
        if width == 1280:
            pane.get_by_role("button", name="百科事典・教材（30秒／3分／15分）").click()
            expect(page.locator("dialog.world523-dialog")).to_be_visible(timeout=12000)
            page.keyboard.press("Escape")
        page.locator("#modeHome").click()
        expect(home).to_be_visible()
        assert (
            page.evaluate("JSON.stringify([state.records, state.answers, state.v15, state.sel])")
            == state_before
        )
        expect(home.get_by_text(SAVED_SUMMARY, exact=True)).to_be_visible()
        discovery = page.locator("#dailyPaperDiscovery")
        expect(discovery).to_contain_text("研究分野")
        feature_url = discovery.locator(".paper-discovery-title").get_attribute("href")
        discovery.locator(".paper-discovery-more summary").click()
        expect(discovery.locator("li")).to_have_count(10)
        expect(discovery.locator(".paper-discovery-title")).to_have_attribute("href", feature_url)
        expect(discovery.locator(".paper-discovery-position")).to_contain_text("/ 10 件")
        assert discovery.evaluate("node => node.scrollWidth <= node.clientWidth")
        page.evaluate("""() => {
            window.open = url => window.destination = url;
            document.execCommand = () => { window.copied = document.activeElement.value; return true };
        }""")
        discovery.get_by_text("10件まとめてChatGPTで読む").click()
        prompt = page.evaluate("window.copied")
        assert len(set(re.findall(r"https://arxiv.org/abs/[0-9.]+", prompt))) == 10
        assert "一行" in prompt and "全変数" in prompt and "単位" in prompt
        assert page.evaluate("window.destination") == "https://chatgpt.com/"
        discovery.get_by_text("1件を解説").first.click()
        assert page.evaluate("window.copied").count("https://arxiv.org/abs/") == 1
        prompt = page.evaluate("window.copied")
        marker = "STUDY_PORTAL_DISCOVERY_META "
        assert all(term in prompt for term in ("学びの登録コード", marker, "🔴", "🔵", "🟢", "🟣"))
        assert "STUDY_PORTAL_META " not in prompt
        assert page.evaluate("sp47HasCode(window.copied)") is False
        before = page.evaluate("JSON.stringify([state.records, state.answers, state.v15])")
        # Personal notes must survive rotation independently of the public archive.
        first = discovery.locator(".paper-discovery-list li").first
        url = first.locator("a").first.get_attribute("href")
        first.get_by_text("学びを登録").click()
        editor = page.locator("#paperDiscoveryEditor")
        assert editor.evaluate("node => node.scrollWidth <= node.clientWidth")
        packet = {
            "arxivId": "9999.00001",
            "keywords": ["合成キーワード", "測定", "測定値", "A+B"],
            "fact": "測定値とA+Bの豆知識",
            "surprise": "意外な点<img src=x>",
        }
        code = editor.get_by_label("ChatGPTの登録コード")
        code.fill('STUDY_PORTAL_META {"scope":"met|学科一般|65","rows":[{"q":2}]}')
        expect(editor).to_contain_text("資格の登録コードです")
        editor.get_by_text("履歴に登録").click()
        expect(editor).to_be_visible()
        code.fill(marker + json.dumps(packet))
        expect(editor).to_contain_text("一致しません")
        packet["arxivId"] = url.rsplit("/", 1)[1]
        payload = marker + json.dumps(packet, ensure_ascii=False)
        assert not page.evaluate("raw => sp47HasCode(raw)", payload)
        code.fill("```text\n" + payload + "\n```")
        expect(editor.get_by_label("キーワード")).to_have_value("、".join(packet["keywords"]))
        expect(editor.locator(".paper-keywords span")).to_have_count(4)
        editor.get_by_label("会話URL").fill("https://chatgpt.com/c/synthetic")
        editor.get_by_text("履歴に登録").click()
        history = discovery.locator(".paper-journal-results")
        expect(history).to_contain_text(packet["surprise"])
        expect(history.locator("img")).to_have_count(0)
        chips = history.locator(".paper-keywords button")
        expect(chips).to_have_text(packet["keywords"])
        colors = chips.evaluate_all("nodes => nodes.map(n => getComputedStyle(n).color)")
        assert len(set(colors)) == 4
        marks = history.locator("mark")
        expect(marks).to_have_text(["測定値", "A+B"])
        assert (
            marks.evaluate_all("nodes => nodes.map(n => getComputedStyle(n).color)") == colors[2:]
        )
        expect(history.locator("a").first).to_have_attribute("href", url)
        expect(history.get_by_text("ChatGPTの解説")).to_have_attribute(
            "href", "https://chatgpt.com/c/synthetic"
        )
        history.get_by_role("button", name="編集").click()
        editor.get_by_label("驚いたこと").fill("編集後の意外な発見")
        editor.get_by_text("変更を保存").click()
        expect(history).to_contain_text("編集後の意外な発見")
        expect(history.locator("article")).to_have_count(1)
        assert discovery.evaluate("node => node.scrollWidth <= node.clientWidth")
        # A tab kept open across a scheduled JST collection slot obtains new paper metadata.
        paper_count = 3
        page.clock.set_fixed_time(datetime(2026, 12, 13, 9, 31, tzinfo=timezone.utc))
        with page.expect_event(
            "requestfinished", predicate=lambda req: req.url == ORIGIN + "home.json"
        ):
            page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        expect(discovery.locator(".paper-discovery-position")).to_contain_text("/ 2 件")
        expect(discovery.locator(".paper-discovery-title")).to_have_attribute("href", feature_url)
        expect(discovery.locator(".paper-discovery-more")).not_to_have_attribute("open", "")
        page.clock.set_fixed_time(datetime(2026, 12, 14, 6, tzinfo=timezone.utc))
        offline = True
        reload_digest()
        expect(home.get_by_text(SAVED_SUMMARY, exact=True)).to_be_visible()
        expect(home.get_by_text(NEWS["title"], exact=False)).to_have_count(0)
        page.clock.set_fixed_time(datetime(2026, 12, 13, 6, tzinfo=timezone.utc))
        reload_digest()
        expect(home.get_by_text("取得失敗。端末の保存分", exact=False)).to_be_visible()
        expect(discovery.locator(".paper-discovery-freshness")).to_contain_text("端末保存分")
        discovery.get_by_text("論文探求の履歴", exact=True).click()
        search = discovery.get_by_label("論文探求の履歴を検索")
        chips.last.click()
        expect(search).to_have_value("A+B")
        expect(chips).to_have_text(packet["keywords"])
        search.fill("一致しない文字列")
        expect(history.locator("article")).to_have_count(0)
        for term in ("発見", "豆知識", "合成キーワード"):
            search.fill(term)
            expect(history.locator("article")).to_have_count(1)
        history.get_by_role("button", name="編集").click()
        page.once("dialog", lambda dialog: dialog.accept())
        editor.get_by_text("削除", exact=True).click()
        expect(history).to_contain_text("まだ記録がありません")
        discovery.get_by_role("button", name="学びを登録").click()
        expect(editor.get_by_label("キーワード")).to_have_value(
            discovery.locator(".paper-discovery-visual strong").inner_text()
        )
        expect(editor.get_by_label("豆知識")).to_have_value("")
        editor.get_by_label("豆知識").fill("原典を確認して記入したテスト用知識")
        editor.get_by_label("驚いたこと").fill("手入力で保存")
        page.evaluate(
            "window.oldGuard = window.sp414RegistrationBlock; window.sp414RegistrationBlock = () => '同期競合中'"
        )
        editor.get_by_text("履歴に登録").click()
        expect(editor).to_contain_text("同期競合中")
        expect(history.locator("article")).to_have_count(0)
        page.evaluate("window.sp414RegistrationBlock = window.oldGuard")
        editor.get_by_text("履歴に登録").click()
        expect(history).to_contain_text("手入力で保存")
        assert before == page.evaluate("JSON.stringify([state.records, state.answers, state.v15])")
        page.evaluate("window.dispatchEvent(new Event('nexus-exp-state-replacing'))")
        expect(history.locator("article")).to_have_count(0)
        expect(home.get_by_text("経済産業省 · 太陽光発電の配信テスト")).to_be_visible()
        page.locator("#modeQual").click()
        page.locator("#modeHome").click()
        if assistant_enabled:
            page.locator("#homeAiInsight").click()
            expect(page.locator("#world500Assistant details")).to_have_attribute("open", "")
            expect(page.locator("#world500Assistant summary")).to_be_focused()
            page.locator("#modeHome").click()
        if not more_changes.evaluate("el => el.open"):
            more_changes.locator("summary").click()
        legacy_row = page.locator("#homeChanges .home-change-item").last
        expect(legacy_row.locator(".home-change-name")).to_have_text("最高気温")
        expect(legacy_row.locator(".home-change-meta")).to_contain_text("大阪")
        expect(legacy_row).to_contain_text("現在値：18 ℃（旧保存ラベルから復元）")
        expect(legacy_row).to_contain_text("比較基準値：旧形式には未保存")
        legacy_button = legacy_row.get_by_role("button", name="最高気温の観測を開く")
        expect(legacy_button).to_be_enabled()
        legacy_button.click()
        metric_group = page.locator('#world500Metrics details[data-audit-group="WX"]')
        expect(metric_group).to_have_attribute("open", "", timeout=12000)
        expect(page.locator('#world500Metrics article[data-metric-id="WX.01"]')).to_be_visible(
            timeout=12000
        )
        assert not any(
            "generativelanguage" in (host or "") or "ai-insight" in url for host, url in external
        ), external
        offline = False
        curated_mode = True
        page.locator("#modeHome").click()
        reload_digest()
        expect(discovery.locator(".paper-discovery-position")).to_contain_text("/ 2 件")
        for _ in range(2):
            if (
                discovery.locator(".paper-discovery-title")
                .get_attribute("href")
                .startswith("https://doi.org/")
            ):
                break
            discovery.get_by_role("button", name="別の候補").click()
        expect(discovery.locator(".paper-discovery-story h3")).to_have_text(
            "ライダー観測でエアロゾル濃度の20%低下を報告"
        )
        expect(discovery.locator(".paper-discovery-visual strong")).to_have_text(
            "lidar measurements"
        )
        expect(discovery.locator(".paper-discovery-summary")).to_contain_text(
            "大気中の微粒子の濃度が20%低下したと著者が報告した。"
        )
        expect(discovery.locator(".paper-discovery-summary")).to_contain_text(
            "Using lidar measurements, we find a 20% reduction in aerosol concentration."
        )
        expect(discovery).to_contain_text("Atmospheric Chemistry and Physics")
        expect(discovery).to_contain_text("品質・査読の保証ではありません")
        expect(discovery.locator(".paper-discovery-title")).to_have_attribute(
            "href", "https://doi.org/10.5194/acp-26-1-2026"
        )
        if not discovery.locator(".paper-discovery-more").evaluate("el => el.open"):
            discovery.locator(".paper-discovery-more summary").click()
        expect(discovery.locator(".paper-discovery-list li")).to_have_count(2)
        journal_item = discovery.locator(".paper-discovery-list li").filter(
            has_text="ライダー観測でエアロゾル濃度の20%低下を報告"
        )
        expect(journal_item).to_have_count(1)
        journal_item.get_by_role("button", name="学びを登録").click()
        code = editor.get_by_label("ChatGPTの登録コード")
        journal_packet = {
            "doi": "10.5194/acp-26-2-2026",
            "keywords": ["LiDAR", "エアロゾル"],
            "fact": "合成論文の観測結果を確認した。",
            "surprise": "テスト用の記録",
        }
        code.fill(marker + json.dumps(journal_packet, ensure_ascii=False))
        expect(editor).to_contain_text("一致しません")
        journal_packet["doi"] = "10.5194/acp-26-1-2026"
        code.fill(marker + json.dumps(journal_packet, ensure_ascii=False))
        expect(editor.get_by_label("豆知識")).to_have_value(journal_packet["fact"])
        expect(editor).to_contain_text("コードを反映しました")
        print(f"PASS {width}px, public JSON response bytes {traffic}")
    finally:
        context.close()
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine", choices=("chromium", "webkit"), default="chromium")
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = getattr(playwright, args.engine).launch(headless=True)
        for width, device in ((1280, False), (820, True), (390, True)):
            check(browser, width, device)
        browser.close()
