"""Isolated HOME pedometer browser regression; never accesses real account data."""

import argparse
from pathlib import Path
import os
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]


def run(engine_name):
    with sync_playwright() as playwright:
        options = {}
        if engine_name == "chromium" and os.getenv("NEXUS_CHROMIUM_EXECUTABLE"):
            options["executable_path"] = os.environ["NEXUS_CHROMIUM_EXECUTABLE"]
        browser = getattr(playwright, engine_name).launch(**options)
        page = browser.new_page(viewport={"width": 390, "height": 844})
        page.on("dialog", lambda dialog: dialog.accept())
        html = """
        <main id="homePane"><div class="home-station"></div></main>
        <script>let scope = 'guest'; window.portalDiscoveryContext = () => ({scope});</script>
        <link rel="stylesheet" href="/frontend/home/pedometer.css">
        <script type="module" src="/frontend/home/pedometer.mjs"></script>
        """

        def fixture(route):
            url = route.request.url
            if url == "https://fixture.invalid/":
                route.fulfill(content_type="text/html", body=html)
            elif url.startswith("https://fixture.invalid/frontend/home/pedometer."):
                path = ROOT / url.removeprefix("https://fixture.invalid/")
                route.fulfill(path=path)
            else:
                route.abort()

        page.route("**/*", fixture)
        page.goto("https://fixture.invalid/")
        root = page.locator("#homePedometer")
        expect(root.locator("[data-today]")).to_have_text("未取得")
        root.locator("summary").click()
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
        page.reload()
        expect(root.locator("[data-today]")).to_have_text("8,420 歩")
        page.evaluate(
            "scope = 'another-account'; window.dispatchEvent(new Event('nexus-discovery-context'))"
        )
        expect(root.locator("[data-today]")).to_have_text("未取得")
        page.evaluate("scope = 'guest'; window.dispatchEvent(new Event('nexus-discovery-context'))")
        expect(root.locator("[data-today]")).to_have_text("8,420 歩")
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        page.set_viewport_size({"width": 1280, "height": 900})
        expect(root.locator(".nx-steps-average")).to_be_visible()
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--engine", choices=["chromium", "webkit"], default="chromium")
    run(parser.parse_args().engine)
