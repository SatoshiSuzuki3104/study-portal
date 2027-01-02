"""Isolated HOME pedometer browser regression; never accesses real account data."""

import argparse
from datetime import datetime, timezone
from pathlib import Path
import os
import re
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]


def run(engine_name):
    with sync_playwright() as playwright:
        options = {}
        if engine_name == "chromium" and os.getenv("NEXUS_CHROMIUM_EXECUTABLE"):
            options["executable_path"] = os.environ["NEXUS_CHROMIUM_EXECUTABLE"]
        browser = getattr(playwright, engine_name).launch(**options)
        page = browser.new_context(viewport={"width": 390, "height": 844}).new_page()
        page.on("dialog", lambda dialog: dialog.accept())
        html = """
        <main id="homePane"><div class="home-station"></div></main>
        <script>
        let scope = 'guest';
        window.portalDiscoveryContext = () => ({scope});
        let cloudRows = [], cloudLinked = false, cloudCalls = [], cloudRevision = 0;
        window.portalStepsCloud = async (target, action, payload) => {
          if (target !== scope || target === 'guest') throw Error('wrong scope');
          cloudCalls.push({target, action, payload});
          if (action === 'pair') {
            cloudLinked = true;
            return {url: 'https://fixture.invalid/rpc', key: 'fixture-public-key'};
          }
          if (action === 'test') return {ok: true, test: true};
          if (action === 'revoke') cloudLinked = false;
          return {linked: cloudLinked, lastReceived: null, revision: cloudRevision,
            totals: payload?.p_month ? cloudRows.filter(row => row.date.startsWith(payload.p_month.slice(0, 7))) :
              payload?.p_after === cloudRevision ? [] : cloudRows};
        };
        </script>
        <link rel="stylesheet" href="/frontend/home/pedometer.css">
        <script type="module" src="/frontend/home/pedometer.mjs"></script>
        <script type="module" src="/frontend/home/today.mjs"></script>
        """

        requests = []

        def fixture(route):
            url = route.request.url
            if url == "https://fixture.invalid/":
                route.fulfill(content_type="text/html", body=html)
            elif url.startswith(
                (
                    "https://fixture.invalid/frontend/home/pedometer.",
                    "https://fixture.invalid/frontend/home/today.",
                    "https://fixture.invalid/frontend/home/today-events.mjs",
                )
            ):
                path = ROOT / url.removeprefix("https://fixture.invalid/")
                route.fulfill(path=path)
            elif url.startswith("https://ja.wikipedia.org/w/api.php?"):
                requests.append(url)
                route.fulfill(
                    json={
                        "parse": {
                            "revid": 12345,
                            "wikitext": "== できごと ==\n* [[1900年]] - 合成科学の試験。",
                        }
                    }
                )
            else:
                route.abort()

        # Exercise Wikipedia fallback independently of the current calendar year.
        page.clock.set_fixed_time(datetime(2026, 6, 15, 3, tzinfo=timezone.utc))
        page.route("**/*", fixture)
        page.goto("https://fixture.invalid/")
        root = page.locator("#homePedometer")
        expect(root.locator("[data-today]")).to_have_text("未取得")
        root.get_by_text("歩数を登録・取り込む", exact=True).click()
        root.locator("[data-value]").fill("8420")
        root.get_by_role("button", name="登録", exact=True).click()
        expect(root.locator("[data-today]")).to_have_text("8,420 歩")
        day = root.locator("[data-date]").input_value()
        root.locator("[data-import]").set_input_files(
            {
                "name": "steps.csv",
                "mimeType": "text/csv",
                "buffer": f"date,steps\n{day},8420".encode(),
            }
        )
        expect(root.locator("[data-status]")).to_contain_text("CSVを取り込みました")
        root.locator("[data-import]").set_input_files(
            {
                "name": "steps.csv",
                "mimeType": "text/csv",
                "buffer": f"date,steps\n{day},123".encode(),
            }
        )
        expect(root.locator("[data-status]")).to_contain_text("記録が異なります")
        expect(root.locator("[data-today]")).to_have_text("8,420 歩")
        expect(root.locator(".nx-steps-average")).to_be_visible()
        root.locator("[data-average]").select_option("thirties")
        expect(root.locator("[data-chart]")).to_contain_text("8,880")
        root.locator("[data-mode]").select_option("week")
        expect(root.locator("[data-chart]")).to_contain_text("1/7日")
        root.locator("[data-mode]").select_option("month")
        labels = root.locator(".nx-steps-labels span")
        expect(labels).to_have_count(4)
        expect(labels.last).to_have_text(f"{day[:7]} (1/{int(day[-2:])}日)")
        expect(root.locator("[data-chart]")).to_contain_text("8,880")
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        expect(page.locator("#homeTodayFacts")).to_contain_text("合成科学の試験")
        facts = page.locator("#homeTodayFacts")
        expect(facts).to_contain_text("原典未照合")
        expect(facts.get_by_role("link", name="Wikipedia 当日ページ")).to_have_attribute(
            "href", "https://ja.wikipedia.org/w/index.php?oldid=12345"
        )
        assert len(requests) == 1
        root.get_by_text("スマホの歩数自動取り込み（設定）", exact=True).click()
        root.get_by_role("button", name="連携URLを発行").click()
        link = root.locator("[data-link]").input_value()
        token = link.split("=")[1].split("/")[0]
        previous = page.evaluate(
            "new Date(Date.now()+9*3600000-86400000).toISOString().slice(0,10)"
        )
        fragment = f"#nx-steps-v1={token}/{previous}/3000"
        page.evaluate("hash => location.hash = hash", fragment)
        expect(root.locator("[data-phone-status]")).to_contain_text(
            "スマホから歩数を取り込みました"
        )
        assert page.evaluate("location.hash") == ""
        page.evaluate("hash => location.hash = hash", fragment.replace("/3000", "/3050"))
        expect(root.locator("[data-phone-status]")).to_contain_text(
            "スマホから歩数を取り込みました"
        )
        page.evaluate("hash => location.hash = hash", fragment.replace("/3000", "/1"))
        expect(root.locator("[data-phone-status]")).to_contain_text("競合しました")
        page.reload()
        expect(root.locator("[data-today]")).to_have_text("8,420 歩")
        expect(page.locator("#homeTodayFacts")).to_contain_text("合成科学の試験")
        assert len(requests) == 1
        page.evaluate(
            "scope = 'another-account'; window.dispatchEvent(new Event('nexus-discovery-context'))"
        )
        expect(root.locator("[data-today]")).to_have_text("未取得")
        page.evaluate("scope = 'guest'; window.dispatchEvent(new Event('nexus-discovery-context'))")
        expect(root.locator("[data-today]")).to_have_text("8,420 歩")
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        page.set_viewport_size({"width": 1280, "height": 900})
        expect(root.locator(".nx-steps-average")).to_be_visible()
        page.set_viewport_size({"width": 390, "height": 844})
        expect(root.locator("[data-guest]")).to_contain_text("誰でも再表示")
        other = page.context.new_page()
        other.route("**/*", fixture)
        other.goto("https://fixture.invalid/")
        expect(other.locator("[data-today]")).to_be_visible()
        root.get_by_role("button", name="歩数を非表示").click()
        expect(other.locator("[data-today]")).to_be_hidden()
        other.close()
        page.reload()
        expect(root.locator("[data-content]")).to_be_hidden()
        assert "8,420" not in root.inner_text()
        page.evaluate("hash => location.hash = hash", fragment.replace("/3000", "/3100"))
        page.wait_for_function("location.hash === ''")
        expect(root.locator("[data-phone-status]")).to_contain_text("取り込みました")
        expect(root.locator("[data-chart]")).to_be_hidden()
        page.evaluate(
            "scope = 'another-account'; window.dispatchEvent(new Event('nexus-discovery-context'))"
        )
        expect(root.locator("[data-guest]")).to_be_hidden()
        expect(root.locator("[data-today]")).to_be_visible()
        expect(root.locator("[data-today]")).to_have_text("未取得")
        page.evaluate("scope = 'guest'; window.dispatchEvent(new Event('nexus-discovery-context'))")
        expect(root.locator("[data-today]")).to_be_hidden()
        root.get_by_role("button", name="歩数を表示", exact=True).click()
        expect(root.locator("[data-today]")).to_have_text("8,420 歩")
        expect(root.locator("[data-chart]")).to_contain_text("3,100")
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        # Dedicated cloud settings never appear in guest scope.
        expect(root.locator("[data-cloud-panel]")).to_be_hidden()
        page.evaluate(
            "scope = 'cloud-account'; window.dispatchEvent(new Event('nexus-discovery-context'))"
        )
        expect(root.locator("[data-cloud-status]")).to_have_text("未連携 ／ 最終受信：未受信")
        root.get_by_text("iPhone クラウド歩数連携", exact=True).click()
        root.get_by_role("button", name="クラウド連携を発行").click()
        expect(root.locator("[data-cloud-token]")).to_have_value(re.compile(r"^[0-9a-f]{64}$"))
        expect(root.locator("[data-cloud-status]")).to_contain_text("連携中")
        root.get_by_role("button", name="接続テスト（歩数を保存しない）").click()
        expect(root.locator("[data-cloud-status]")).to_contain_text("接続テスト成功")
        assert page.evaluate("cloudCalls.at(-1).payload.p_test === true")
        expect(root.locator("[data-today]")).to_have_text("未取得")
        page.evaluate(
            """day => { cloudRevision++;
              cloudRows = [{date: day, steps: 6543, periods:[1234,2309,3000], updated: new Date().toISOString()}]; }""",
            day,
        )
        root.get_by_role("button", name="今すぐ歩数同期").click()
        expect(root.locator("[data-today]")).to_have_text("6,543 歩")
        root.get_by_role("button", name="今すぐ歩数同期").click()
        expect(root.locator("[data-today]")).to_have_text("6,543 歩")
        assert page.evaluate("cloudCalls.at(-1).payload.p_after === 1")
        assert page.evaluate("localStorage.getItem('nexus.home.steps.v1:cloud-account') === null")
        root.locator("[data-mode]").select_option("day")
        stack = root.locator(".nx-steps-daily").last
        expect(stack.locator("i")).to_have_count(3)
        stack.click()
        expect(root.locator(".nx-steps-breakdown")).to_contain_text("朝 1,234歩")
        expect(root.locator(".nx-steps-breakdown")).to_contain_text("昼 2,309歩")
        expect(root.locator(".nx-steps-breakdown")).to_contain_text("夜 3,000歩")
        assert stack.evaluate(
            "el => el.children[0].offsetTop > el.children[1].offsetTop && el.children[1].offsetTop > el.children[2].offsetTop"
        )
        # A full legacy store must never block the current cloud chart or be overwritten.
        page.evaluate(
            """day => {
              const date = new Date(day + 'T00:00:00Z');
              const rows = {};
              for (let i = 1; i <= 3660; i++) {
                const key = new Date(date.getTime()-i*86400000).toISOString().slice(0,10);
                rows[key] = {steps: 42, source:'手入力', updated:date.toISOString()};
              }
              localStorage.setItem('nexus.home.steps.v1:cloud-account',JSON.stringify(rows));
              window.dispatchEvent(new StorageEvent('storage',{key:'nexus.home.steps.v1:cloud-account'}));
            }""",
            day,
        )
        expect(root.locator("[data-today]")).to_have_text("6,543 歩")
        page.evaluate("cloudRevision++; cloudRows[0].steps = 7000; cloudRows[0].periods = null")
        root.get_by_role("button", name="今すぐ歩数同期").click()
        expect(root.locator("[data-today]")).to_have_text("7,000 歩")
        assert page.evaluate(
            "Object.keys(JSON.parse(localStorage.getItem('nexus.home.steps.v1:cloud-account'))).length === 3660"
        )
        root.locator("[data-cloud-month]").fill(day[:7])
        with page.expect_download() as exported:
            root.get_by_role("button", name="対象月のCSVを取得").click()
        assert exported.value.suggested_filename == f"nexus-steps-{day[:7]}.csv"
        assert exported.value.path().read_text(encoding="utf-8") == f"date,steps\n{day},7000"
        assert page.evaluate("cloudCalls.at(-1).payload.p_month") == day[:7] + "-01"
        root.get_by_role("button", name="クラウド連携を解除").click()
        expect(root.locator("[data-cloud-secret]")).to_be_hidden()
        expect(root.locator("[data-cloud-status]")).to_contain_text("未連携")
        expect(root.locator("[data-today]")).to_have_text("7,000 歩")
        page.evaluate("scope = 'guest'; window.dispatchEvent(new Event('nexus-discovery-context'))")
        expect(root.locator("[data-cloud-panel]")).to_be_hidden()
        expect(root.locator("[data-today]")).to_have_text("8,420 歩")
        # An open HOME must not show yesterday's steps as today's after JST midnight.
        midnight_page = browser.new_page(viewport={"width": 390, "height": 844})
        midnight_page.clock.install(time=datetime(2027, 1, 2, 14, 59, 30, tzinfo=timezone.utc))
        midnight_page.route("**/*", fixture)
        midnight_page.goto("https://fixture.invalid/")
        events = midnight_page.locator("#homeTodayFacts [data-events]")
        expect(events.get_by_text("書き初め", exact=True)).to_be_visible()
        extra = events.locator(".nx-day-event-more .nx-day-event-title")
        expect(extra).to_have_text(["初夢", "お正月の遊び"])
        expect(extra.first).to_be_hidden()
        events.get_by_text("ほかの2件を見る", exact=True).click()
        expect(extra.first).to_be_visible()
        expect(extra.last).to_be_visible()
        midnight_root = midnight_page.locator("#homePedometer")
        midnight_root.get_by_text("歩数を登録・取り込む", exact=True).click()
        midnight_root.locator("[data-value]").fill("5000")
        midnight_root.get_by_role("button", name="登録", exact=True).click()
        expect(midnight_root.locator("[data-today]")).to_have_text("5,000 歩")
        midnight_root.locator("[data-value]").fill("")
        midnight_page.clock.fast_forward(61_000)
        expect(midnight_root.locator("[data-today]")).to_have_text("未取得")
        expect(midnight_root.locator("[data-date]")).to_have_attribute("max", "2027-01-03")
        expect(midnight_root.locator("[data-date]")).to_have_value("2027-01-03")
        expect(midnight_root.locator("[data-chart]")).to_contain_text("5,000")
        # Keep an in-progress entry on its selected day rather than silently moving it.
        midnight_root.locator("[data-value]").fill("7000")
        midnight_page.clock.fast_forward(86_400_000)
        expect(midnight_root.locator("[data-date]")).to_have_attribute("max", "2027-01-04")
        expect(midnight_root.locator("[data-date]")).to_have_value("2027-01-03")
        expect(midnight_root.locator("[data-value]")).to_have_value("7000")
        expect(midnight_root.locator("[data-today]")).to_have_text("未取得")
        midnight_page.close()
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--engine", choices=["chromium", "webkit"], default="chromium")
    run(parser.parse_args().engine)
