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
            if url.endswith(("labo.webp", "observers.webp")):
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
        expect(scene.locator(".nx-greeting b")).to_have_text("ラボ")
        expect(scene.locator(".nx-labo")).to_be_visible()
        portrait = scene.locator(".nx-labo img")
        expect(portrait).to_have_attribute("loading", "lazy")
        expect(portrait).to_have_attribute("src", "assets/startup/labo.webp")
        page.wait_for_function("document.querySelector('.nx-labo img').naturalWidth > 0")
        expect(scene.locator("strong")).to_have_text("00:25")
        expect(scene.locator("small")).to_have_text("大阪 0 ℃")
        assert scene.evaluate("el => el.scrollWidth <= el.clientWidth")
        trigger = scene.get_by_role("button", name="ラボと公式キャラクターの表情を見る")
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
        expect(character).to_have_value("labo")
        preview = gallery.locator(".nx-character-preview img")
        expect(preview).to_have_attribute("loading", "lazy")
        expect(preview).to_have_attribute("src", "assets/startup/observers.webp")
        for index, character_id in enumerate(("asto", "terra", "meteo", "labo", "rio", "infra")):
            character.select_option(character_id)
            expect(preview).to_have_css("object-position", f"{20 * index}% 50%")
        expression.select_option(label="驚き（未制作）")
        expect(gallery.get_by_role("status")).to_have_text("未制作 · 喜びの画像を表示")
        expect(preview).to_have_attribute("src", "assets/startup/observers.webp")
        assert gallery.evaluate("el => el.scrollWidth <= el.clientWidth")
        page.keyboard.press("Escape")
        expect(gallery).to_have_count(0)
        expect(trigger).to_be_focused()
        learning = page.evaluate("JSON.stringify([state.records, state.answers, state.v15])")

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
            expect(scene.locator("small")).to_have_text("日本標準時")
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
            fail_weather = False
            blocked_art.add("labo.webp")
            page.reload(wait_until="load")
            expect(scene.locator(".nx-labo img")).to_have_attribute(
                "src", "assets/startup/observers.webp"
            )
            page.wait_for_function("document.querySelector('.nx-labo img').naturalWidth > 0")
            blocked_art.add("observers.webp")
            page.reload(wait_until="load")
            expect(scene.locator(".nx-labo img")).to_have_count(0)
            trigger.click()
            gallery.get_by_label("表情").select_option("neutral")
            expect(gallery.get_by_role("status")).to_have_text("未制作 · 代替画像を読み込めません")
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
            for width, height, device in ((1280, 900, False), (820, 1180, True), (390, 667, True)):
                check(browser, f"http://127.0.0.1:{server.server_port}/", width, height, device)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)
