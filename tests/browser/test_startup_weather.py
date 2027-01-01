"""Exercise the actual startup screen with synthetic JMA responses and isolated storage."""

import argparse
from datetime import datetime, timedelta, timezone
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread
from urllib.parse import quote

from playwright.sync_api import expect, sync_playwright

from test_world_intelligence import FixtureServer, ROOT
from test_hidden_birds import check_birds, check_bird_sync

ENTRY = quote("技術資格 Study Portal Ver.2.6.html")
JMA = "https://www.jma.go.jp/bosai/"
ISSUED = "2026-12-13T17:00:00+09:00"
LATEST = "2026-12-14T00:20:00+09:00"
INSTANT = datetime(2026, 12, 13, 15, 25, tzinfo=timezone.utc)


def series(times, code="270000", **values):
    return {"timeDefines": times, "areas": [{"area": {"code": code}, **values}]}


def at(day, time):
    return f"2026-12-{day}T{time}:00+09:00"


FORECAST = [
    {
        "reportDatetime": ISSUED,
        "timeSeries": [
            series(
                [ISSUED, at(14, "00:00"), at(15, "00:00")],
                weathers=["前日の天気", "雨　昼前　から　くもり", "晴れ"],
                weatherCodes=["100", "313", "100"],
            ),
            series(
                [at(14, f"{hour:02}:00") for hour in (0, 6, 12, 18)], pops=["0", "60", "", "20"]
            ),
            series([at(14, "09:00")], code="62078", temps=["0"]),
        ],
    },
    {
        "reportDatetime": ISSUED,
        "timeSeries": [
            series([at(15, "00:00")], pops=["20"]),
            series([at(15, "00:00")], code="62078", tempsMin=["-2"], tempsMax=["12"]),
        ],
    },
]


def check_guide_rotation(page, scene):
    face = scene.locator(".nx-guide-face")
    speaker = scene.locator(".nx-greeting b")
    comment = scene.locator(".nx-greeting span")
    quote = scene.locator(".nx-guide-quote")
    guides = (
        ("asto", "アスト", "星が見える", "宇宙は、まだまだ謎だらけ…！"),
        ("terra", "テラ", "地形と観測値", "この地球、まだまだすごいんだよ！"),
        ("meteo", "メテオ", "雲の形", "空の変化、見逃さないよ！"),
        ("labo", "ラボ", "昨日と今日のデータ", "データには、きっと答えがある…！"),
        ("rio", "リオ", "水位を追って", "大地の声、ちゃんと聞いてるよ！"),
        ("infra", "インフラくん", "身近な橋", "まちの“あたりまえ”を、しっかり守るよ！"),
    )

    def show_time(instant):
        page.clock.set_fixed_time(instant)
        page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")

    face.evaluate("""el => {
        const animate = el.animate.bind(el);
        el.motionDurations = [];
        el.animate = (...args) => {
            const animation = animate(...args);
            el.motionDurations.push(animation.effect.getTiming().duration);
            return animation;
        };
    }""")
    page.emulate_media(reduced_motion="reduce")
    page.wait_for_function("matchMedia('(prefers-reduced-motion: reduce)').matches")
    for slot, (character_id, name, topic, line) in enumerate(guides):
        show_time(INSTANT - timedelta(days=5 - slot))
        expect(speaker).to_have_text(name)
        expect(comment).to_contain_text(topic)
        expect(quote).to_have_text(f"「{line}」")
        expect(scene).to_have_attribute("data-intensity", "bright" if slot == 0 else "soft")
        expect(scene).to_have_attribute("data-emotion", "curious" if slot == 0 else "calm")
        expect(face.locator("img")).to_have_attribute("src", f"assets/startup/{character_id}.webp")
        expect(face.locator("img")).to_have_attribute("loading", "lazy")
        page.wait_for_function("document.querySelector('.nx-guide-face img').naturalWidth > 0")
    assert face.evaluate("el => el.motionDurations") == []

    show_time(INSTANT - timedelta(days=5) + timedelta(hours=12))
    expect(speaker).to_have_text("アスト")
    expect(comment).to_contain_text("星図で方角")
    expect(scene).to_have_attribute("data-phase", "day")
    expect(scene).to_have_css("--phase-light", "#8bc8f2f5")

    page.emulate_media(reduced_motion="no-preference")
    page.wait_for_function("matchMedia('(prefers-reduced-motion: no-preference)').matches")
    # The same HOME portrait accompanies Labo's daytime greeting.
    show_time(INSTANT - timedelta(days=2) + timedelta(hours=6))
    expect(speaker).to_have_text("ラボ")
    expect(scene.locator(".nx-greeting strong")).to_have_text("おはよう！")
    expect(face.locator("img")).to_have_attribute("src", "assets/startup/labo.webp")
    assert face.evaluate("el => el.motionDurations") == [520]
    show_time(INSTANT - timedelta(days=2) + timedelta(hours=6, minutes=1))
    assert face.evaluate("el => el.motionDurations") == [520]


def check_conversations(page, scene, device):
    next_turn = scene.locator(".nx-conversation-next")
    close = scene.get_by_role("button", name="閉じる", exact=True)
    name = scene.locator(".nx-conversation-speaker")
    text = scene.locator(".nx-line-text")
    portrait = scene.locator(".nx-observer")
    daily_portrait = scene.locator(".nx-guide, .nx-labo")
    rare = scene.get_by_text("レア会話")
    daily = scene.locator(".nx-greeting > span")
    greeting = daily.inner_text()

    def choose(draw):
        # Fix the draw only for this click, leaving the startup gallery's randomness alone.
        expect(next_turn).to_be_visible()
        next_turn.evaluate(
            """(button, draw) => {
                const random = Math.random;
                try {
                    Math.random = () => draw;
                    button.click();
                } finally {
                    Math.random = random;
                }
            }""",
            draw,
        )

    choose(0.061)
    expect(name).to_have_text("アスト")
    expect(text).to_contain_text("雲の切れ間")
    expect(portrait).to_be_visible()
    expect(portrait).to_have_attribute("data-expression", "curious")
    assert portrait.evaluate("el => getComputedStyle(el).backgroundPositionX") == "0%"
    expect(daily_portrait).to_be_hidden()
    expect(rare).to_be_hidden()
    next_turn.focus()
    page.keyboard.press("Enter")
    expect(name).to_have_text("メテオ")
    expect(text).to_contain_text("同じ場所にとどまるとは限らない")
    expect(portrait).to_have_attribute("data-expression", "thinking")
    assert portrait.evaluate("el => getComputedStyle(el).backgroundPositionX") == "40%"
    assert scene.evaluate(
        """el => {
            const greeting = el.querySelector('.nx-greeting');
            const clock = el.querySelector('.nx-clock');
            const guide = el.querySelector('.nx-observatory-guide');
            return el.scrollWidth <= el.clientWidth &&
                greeting.getBoundingClientRect().right <= guide.getBoundingClientRect().left &&
                greeting.getBoundingClientRect().bottom <= clock.getBoundingClientRect().top;
        }"""
    )
    page.locator("#modeQual").click()
    expect(scene).to_be_hidden()
    page.locator("#modeHome").click()
    expect(name).to_have_text("メテオ")
    next_turn.click()
    expect(name).to_have_text("アスト")
    expect(portrait).to_have_attribute("data-expression", "pleased")
    next_turn.press("ArrowLeft")
    expect(name).to_have_text("メテオ")
    next_turn.press("ArrowRight")
    next_turn.click()
    expect(text).to_contain_text("何を記録")
    next_turn.click()
    expect(text).to_contain_text("星が消えた")
    expect(next_turn).to_have_text("別の会話")
    close.click()
    expect(next_turn).to_be_focused()
    expect(text).to_be_hidden()
    expect(daily).to_have_text(greeting)
    expect(daily_portrait).to_be_visible()

    if not device:
        page.reload(wait_until="load")
        choose(0)
        expect(rare).to_be_visible()
        expect(name).to_have_text("アスト")
        expect(portrait).to_have_attribute("data-expression", "surprised")
        expect(text).to_contain_text("今の流星")
        next_turn.press("Escape")
        expect(text).to_be_hidden()
        # Even with a rare draw, the next encounter is normal and avoids the pre-reload script.
        choose(0)
        expect(rare).to_be_hidden()
        expect(name).to_have_text("リオ")
        first_lines = [text.inner_text()]
        speakers = {name.inner_text(), "アスト"}
        close.click()
        for _ in range(8):
            choose(0.061)
            first_lines.append(text.inner_text())
            speakers.add(name.inner_text())
            close.click()
        assert len(set(first_lines)) == 9
        assert speakers == {"アスト", "テラ", "メテオ", "ラボ", "リオ", "インフラくん"}
        choose(0)
        expect(rare).to_be_visible()
        expect(name).to_have_text("ラボ")
        close.click()
        choose(0)
        expect(rare).to_be_hidden()
        assert text.inner_text() != first_lines[-1]
        close.click()


def check(browser, local, width, height, device):
    context = browser.new_context(
        viewport={"width": width, "height": height},
        is_mobile=device,
        has_touch=device,
        service_workers="block",
        timezone_id="America/Los_Angeles",
    )
    page = context.new_page()
    page.clock.set_fixed_time(INSTANT)
    startup = page.locator("#storageStartup")
    weather = page.locator("#startupWeather")
    requests = []
    art_requests = []
    blocked_art = set()
    held = []
    hold_cloud = True
    fail_weather = False
    observation_quality = 0
    cloud = (ROOT / "cloud.js").read_text(encoding="utf-8")
    gated_cloud = cloud.replace(
        "  'use strict';",
        "  'use strict';\n  await new Promise(resolve => { window.releaseStartupFixture = resolve; });",
        1,
    )
    assert gated_cloud != cloud

    def route_request(route):
        url = route.request.url
        if url.startswith(local):
            if url.startswith(local + "assets/startup/") and not url.endswith("observatory.webp"):
                filename = url.rsplit("/", 1)[1]
                art_requests.append(filename)
                if filename in blocked_art:
                    route.fulfill(status=404)
                    return
            if hold_cloud and url.startswith(local + "cloud.js"):
                route.fulfill(body=gated_cloud, content_type="application/javascript")
            else:
                route.continue_()
            return
        if not url.startswith(JMA):
            route.abort()
            return
        requests.append(url.removeprefix(JMA))
        if fail_weather:
            held.append(route)
            return
        headers = {"Access-Control-Allow-Origin": "*"}
        if url == JMA + "forecast/data/forecast/270000.json":
            route.fulfill(json=FORECAST, headers=headers)
        elif url == JMA + "amedas/data/latest_time.txt":
            route.fulfill(body=LATEST, headers=headers)
        elif url == JMA + "amedas/data/point/62078/20261214_00.json":
            route.fulfill(
                json={"20261214002000": {"temp": [0, observation_quality]}}, headers=headers
            )
        else:
            route.abort()

    try:
        page.route("**/*", route_request)
        page.goto(local + ENTRY, wait_until="load")
        expect(startup).to_be_visible()
        expect(weather.get_by_text("現在 0 ℃（12/14 00:20 観測）")).to_be_visible()
        expect(weather.get_by_text("今日 12/14")).to_be_visible()
        expect(weather.get_by_text("明日 12/15")).to_be_visible()
        assert page.evaluate("""() => {
            const weather = document.querySelector('#storageStartup .nx-startup-weather');
            const probe = document.createElement('div');
            probe.style.backgroundColor = 'var(--card)';
            document.body.append(probe);
            const expected = getComputedStyle(probe).backgroundColor;
            probe.remove();
            return getComputedStyle(weather).backgroundColor === expected;
        }""")
        expect(weather.get_by_text("雨　昼前　から　くもり")).to_be_visible()
        expect(weather.get_by_text("00–06時 0%")).to_be_visible()
        expect(weather.get_by_text("12–18時 –")).to_be_visible()
        expect(weather.get_by_text("最高 0 ℃ ／ 最低 未提供")).to_be_visible()
        expect(weather.get_by_text("最高 12 ℃ ／ 最低 -2 ℃")).to_be_visible()
        expect(weather.get_by_text("日降水確率 20%")).to_be_visible()
        expect(weather.get_by_text("12/13 17:00 発表")).to_be_visible()
        expect(weather.locator("[data-weather-icon]").first).to_have_text("☔")
        expect(startup.locator(".nx-startup-visual svg")).to_be_visible()
        expect(startup.locator(".nx-startup-note")).to_be_visible()
        layout_fits = """el => {
                const weather = el.querySelector('#startupWeather').getBoundingClientRect();
                const note = el.querySelector('.nx-startup-note').getBoundingClientRect();
                return el.scrollWidth <= innerWidth && weather.bottom <= note.top && Math.abs(weather.left - (innerWidth - weather.width) / 2) < 12 &&
                    weather.bottom <= innerHeight;
            }"""
        assert startup.evaluate(layout_fits)
        if width == 390:
            # Keep the random theme check and exercise a long scientific note every run.
            fact = startup.locator(".nx-art-fact")
            fact.evaluate("el => el.append('観測条件によって値は変化します。'.repeat(4))")
            assert startup.evaluate(layout_fits)
            fact.evaluate("el => el.lastChild.remove()")
        assert len(requests) == 3
        assert art_requests == ["observers.webp"], art_requests
        hold_cloud = False
        page.evaluate("window.releaseStartupFixture()")
        expect(startup).to_be_hidden()
        page.wait_for_function("window.portalDB.ready && !document.querySelector('main').inert")
        scene = page.locator("#nx-observatory")
        expect(scene).to_be_visible()
        expect(scene.locator(".nx-greeting b")).to_have_text("インフラくん")
        expect(scene.locator(".nx-guide-face")).to_be_visible()
        if width >= 1000:
            assert scene.locator(".nx-guide-face").bounding_box()["width"] >= 220
        expect(scene.locator(".nx-guide-quote")).to_have_text(
            "「まちの“あたりまえ”を、しっかり守るよ！」"
        )
        assert scene.evaluate("""el => {
            const guide = el.querySelector('.nx-guide');
            const quote = el.querySelector('.nx-guide-quote');
            const bounds = el.getBoundingClientRect();
            const box = guide.getBoundingClientRect();
            return box.left >= bounds.left && box.right <= bounds.right &&
                box.top >= bounds.top && box.bottom <= bounds.bottom &&
                quote.scrollWidth <= quote.clientWidth;
        }""")
        expect(scene.locator(".nx-clock strong")).to_have_text("00:25")
        reading = scene.locator(".nx-weather-reading strong")
        forecast = scene.locator(".nx-weather-reading small")
        world = scene.locator(".nx-world-reading strong")
        world_source = scene.locator(".nx-world-reading small")
        expect(reading).to_have_text("0 ℃（12/14 00:20 観測）")
        expect(scene).to_have_attribute("data-phase", "night")
        expect(scene).to_have_attribute("data-season", "winter")
        expect(scene).to_have_attribute("data-weather", "rain")
        expect(scene).to_have_css("--phase-light", "#031337e6")
        expect(scene).to_have_css("--season-light", "#b7e5ff66")
        expect(scene).to_have_css("--forecast-light", "#254f7355")
        expect(forecast).to_contain_text("気象庁の予報 · 雨")
        expect(world).to_have_text("今日の比較は未確認")
        expect(world_source).to_be_hidden()

        # Synthetic v2 snapshot, written through the saved comparison render path.
        snapshot = {
            "schema": 2,
            "date": "2026-12-14",
            "items": [
                {"label": "旧形式の変化"},
                {
                    "metricId": "WX.01",
                    "metricName": "気温",
                    "location": "大阪",
                    "dataType": "観測速報・カタログ速報",
                    "currentValue": "0 ℃",
                    "baselineValue": "4 ℃",
                    "source": "気象庁",
                    "text": "−4 ℃",
                    "comparisonDate": "2026-12-13",
                },
            ],
        }
        page.evaluate(
            """snapshot => {
                localStorage.setItem('nexus.home.changes', JSON.stringify(snapshot));
                window.renderHomeChanges();
            }""",
            snapshot,
        )
        expect(world).to_have_text("気温 −4 ℃")
        expect(world_source).to_have_text(
            "保存分 · 大阪・観測速報・カタログ速報 · 2026-12-13比 · 気象庁"
        )
        assert scene.evaluate("el => el.scrollWidth <= el.clientWidth")
        trigger = scene.get_by_role("button", name="公式キャラクターの表情を見る")
        page.evaluate(
            "(theme) => document.documentElement.dataset.theme = theme",
            "light" if device else "dark",
        )
        trigger.click()
        gallery = page.get_by_role("dialog", name="公式キャラクターの表情")
        expect(gallery).to_be_visible()
        assert gallery.evaluate("""el => {
            const style = getComputedStyle(el);
            const expected = document.createElement('div');
            expected.style.cssText = 'background-color:var(--panel);color:var(--txt)';
            document.body.append(expected);
            const panel = getComputedStyle(expected);
            const matches = style.backgroundColor === panel.backgroundColor && style.color === panel.color;
            expected.remove();
            return matches;
        }""")
        character = gallery.get_by_label("キャラクター")
        expression = gallery.get_by_label("表情")
        expect(character.locator("option")).to_have_count(6)
        expect(character).to_have_value("infra")
        preview = gallery.locator(".nx-character-preview img")
        expect(preview).to_have_attribute("loading", "lazy")
        expect(preview).to_have_attribute("src", "assets/startup/infra.webp")
        profile = gallery.locator("[data-profile]")
        for index, character_id in enumerate(("asto", "terra", "meteo", "labo", "rio", "infra")):
            character.select_option(character_id)
            expect(preview).to_have_attribute("src", f"assets/startup/{character_id}.webp")
            quote = page.evaluate(
                "id => NexusCharacterArt.characters.find(c => c.id === id).quote", character_id
            )
            role = "観測研究所の案内役。" if character_id == "labo" else ""
            expect(profile).to_be_visible()
            expect(profile).to_have_text(f"{role}「{quote}」")
            expression.select_option("joy")
            expect(preview).to_have_attribute("src", "assets/startup/observers.webp")
            expect(preview).to_have_css("object-position", f"{20 * index}% 50%")
            for mood in ("surprise", "concern"):
                expression.select_option(mood)
                expect(preview).to_have_attribute(
                    "src", f"assets/startup/{character_id}-{mood}.webp"
                )
                preview.scroll_into_view_if_needed()
                expect(preview).to_have_js_property("complete", True)
                preview.evaluate("img => img.decode()")
                expect(gallery.get_by_role("status")).to_have_text("")
        assert gallery.evaluate("el => el.scrollWidth <= el.clientWidth")
        page.keyboard.press("Escape")
        expect(gallery).to_have_count(0)
        expect(trigger).to_be_focused()
        expect(scene.get_by_role("heading", name="観測研究所")).to_be_visible()
        assert trigger.bounding_box()["height"] >= 44
        nav = page.locator("#studyModes")
        expect(nav.locator(".nexus-module:visible")).to_have_count(10)
        assert nav.evaluate("""el => {
            const scene = document.querySelector('#nx-observatory');
            const nav = el.getBoundingClientRect();
            const dashboard = scene.getBoundingClientRect();
            return Math.abs(nav.left - dashboard.left) < 1 &&
                Math.abs(nav.right - dashboard.right) < 1 &&
                nav.top >= dashboard.bottom &&
                [...el.querySelectorAll('button')].every(button =>
                    button.scrollWidth <= button.clientWidth &&
                    button.getBoundingClientRect().height >= 44);
        }""")
        page.locator("#homeStudy").click()
        expect(page.locator("#modeQual")).to_have_attribute("aria-pressed", "true")
        expect(scene).to_be_hidden()
        page.locator("#modeHome").click()
        expect(scene).to_be_visible()
        learning = page.evaluate("JSON.stringify([state.records, state.answers, state.v15])")
        check_conversations(page, scene, device)

        if not device:
            # Meteo sees a future observation neither as a current reading nor as a cue.
            page.clock.set_fixed_time(INSTANT - timedelta(days=3))
            page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
            expect(scene.locator(".nx-greeting b")).to_have_text("メテオ")
            expect(scene.locator(".nx-greeting span")).to_contain_text("雲の形")
            expect(reading).to_have_text("現在気温は未確認")

            # The existing observation expires in the open page while the forecast stays valid.
            page.clock.set_fixed_time(INSTANT + timedelta(minutes=35))
            page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
            expect(reading).to_have_text("現在気温は未確認")
            expect(scene).to_have_attribute("data-weather", "rain")
            expect(world).to_have_text("気温 −4 ℃")
            expect(world_source).to_contain_text("2026-12-13比")

            # A background tab rechecks freshness and season when it becomes visible.
            morning = datetime(2027, 2, 28, 21, tzinfo=timezone.utc)
            page.clock.set_fixed_time(morning)
            page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
            expect(scene.locator(".nx-clock span")).to_have_text("2027/03/01 (月) · 春 · JST")
            expect(scene.locator(".nx-greeting strong")).to_have_text("おはよう！")
            expect(scene).to_have_attribute("data-season", "spring")
            expect(scene).to_have_attribute("data-phase", "morning")
            expect(scene).to_have_attribute("data-weather", "unknown")
            expect(scene).to_have_css("--season-light", "#f9b2c844")
            expect(scene).to_have_css("--forecast-light", "transparent")
            expect(world).to_have_text("今日の比較は未確認")
            expect(world_source).to_be_hidden()
            expect(forecast).to_have_text("予報は未確認")
            assert len(requests) == 3

            page.clock.set_fixed_time(INSTANT)
            # Unchanged startup and no provider calls while both cache entries are fresh.
            page.reload(wait_until="load")
            expect(startup).to_be_hidden()
            expect(weather.get_by_text("現在 0 ℃（12/14 00:20 観測）")).to_have_count(1)
            assert len(requests) == 3

            # Observation refreshes independently. A failed quality flag leaves 0 unavailable.
            observation_quality = 1
            page.clock.set_fixed_time(INSTANT.replace(minute=31))
            page.reload(wait_until="load")
            expect(weather.get_by_text("現在気温 取得できません")).to_have_count(1)
            expect(weather.get_by_text("最高 0 ℃ ／ 最低 未提供")).to_have_count(1)
            expect(reading).to_have_text("現在気温は未確認")
            expect(scene).to_have_attribute("data-weather", "rain")
            assert len(requests) == 5

            # Both entries expire. The page finishes normal startup while JMA is still pending.
            page.clock.set_fixed_time(INSTANT.replace(minute=42))
            fail_weather = True
            page.reload(wait_until="load")
            expect(startup).to_be_hidden()
            page.wait_for_function("window.portalDB.ready && !document.querySelector('main').inert")
            assert len(held) == 2
            while held:
                held.pop().abort()
            expect(weather.get_by_text("予報を取得できません")).to_have_count(1)
            expect(weather.get_by_text("現在気温 取得できません")).to_have_count(1)
            assert (
                page.evaluate("JSON.stringify([state.records, state.answers, state.v15])")
                == learning
            )
            check_guide_rotation(page, scene)
            fail_weather = False
            page.clock.set_fixed_time(INSTANT - timedelta(days=2))
            blocked_art.add("labo.webp")
            page.reload(wait_until="load")
            expect(scene.locator(".nx-guide-face img")).to_have_attribute(
                "src", "assets/startup/observers.webp"
            )
            page.wait_for_function("document.querySelector('.nx-guide-face img').naturalWidth > 0")
            blocked_art.add("labo-surprise.webp")
            trigger.click()
            gallery.get_by_label("表情").select_option("surprise")
            expect(gallery.get_by_role("status")).to_have_text("読込失敗 · 喜びの画像を表示")
            expect(preview).to_have_css("object-position", "60% 50%")
            gallery.get_by_role("button", name="閉じる").click()
            blocked_art.add("observers.webp")
            page.reload(wait_until="load")
            expect(scene.locator(".nx-guide-face img")).to_have_count(0)
            trigger.click()
            gallery.get_by_label("表情").select_option("surprise")
            expect(gallery.get_by_role("status")).to_have_text("画像を読み込めません")
            expect(gallery.locator(".nx-character-preview img")).to_have_count(0)
            gallery.get_by_role("button", name="閉じる").click()
            expect(trigger).to_be_focused()
        print(f"PASS startup weather {width}×{height}")
    finally:
        while held:
            held.pop().abort()
        context.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine", choices=("chromium", "webkit"), default="chromium")
    args = parser.parse_args()
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(FixtureServer, directory=ROOT))
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        with sync_playwright() as playwright:
            browser = getattr(playwright, args.engine).launch()
            for width, height, device in (
                (1280, 900, False),
                (820, 1180, True),
                (390, 667, True),
                (320, 650, True),
            ):
                check(browser, f"http://127.0.0.1:{server.server_port}/", width, height, device)
            for width, height, device in ((1280, 950, False), (820, 1180, True), (390, 950, True)):
                check_birds(
                    browser, f"http://127.0.0.1:{server.server_port}/", width, height, device
                )
            check_bird_sync(browser)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)
