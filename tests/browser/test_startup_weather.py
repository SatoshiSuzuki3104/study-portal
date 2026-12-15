"""Exercise the actual startup screen with synthetic JMA responses and isolated storage."""

import argparse
from datetime import datetime, timezone
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread
from urllib.parse import quote

from playwright.sync_api import expect, sync_playwright

from test_world_intelligence import FixtureServer, ROOT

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
            return el.scrollWidth <= el.clientWidth &&
                (greeting.getBoundingClientRect().right <= clock.getBoundingClientRect().left ||
                 clock.getBoundingClientRect().bottom <= greeting.getBoundingClientRect().top);
        }"""
    )
    page.locator("#modeQual").click()
    expect(scene).to_be_hidden()
    page.locator("#modeHome").click()
    expect(name).to_have_text("メテオ")
    next_turn.click()
    expect(name).to_have_text("アスト")
    expect(portrait).to_have_attribute("data-expression", "pleased")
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
        close.click()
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
        assert speakers == {"アスト", "テラ", "メテオ", "ラボ", "リオ", "インフラ"}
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
        hold_cloud = False
        page.evaluate("window.releaseStartupFixture()")
        expect(startup).to_be_hidden()
        page.wait_for_function("window.portalDB.ready && !document.querySelector('main').inert")
        scene = page.locator("#nx-observatory")
        expect(scene).to_be_visible()
        expect(scene.locator(".nx-greeting b")).to_have_text("ラボ")
        expect(scene.locator(".nx-labo")).to_be_visible()
        page.wait_for_function("document.querySelector('.nx-labo').naturalWidth > 0")
        expect(scene.locator("strong")).to_have_text("00:25")
        expect(scene.locator(".nx-clock small")).to_have_text("大阪 0 ℃")
        assert scene.evaluate("el => el.scrollWidth <= el.clientWidth")
        learning = page.evaluate("JSON.stringify([state.records, state.answers, state.v15])")
        check_conversations(page, scene, device)

        if not device:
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
            expect(scene.locator(".nx-clock small")).to_have_text("日本標準時")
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
            for width, height, device in ((1280, 900, False), (820, 1180, True), (390, 667, True)):
                check(browser, f"http://127.0.0.1:{server.server_port}/", width, height, device)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)
