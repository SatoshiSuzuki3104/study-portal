"""Exercise the audit card and encyclopedia dialog with synthetic JST forecasts."""

from pathlib import Path

from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]


def check_forecast_detail(browser):
    page = browser.new_page(viewport={"width": 390, "height": 844})
    document = BeautifulSoup(
        (ROOT / "技術資格 Study Portal Ver.2.6.html").read_text(), "html.parser"
    )
    panes = ["diary418Pane", "world527LogPane", "world527StatsPane"]
    markup = "".join(str(document.find(id=name)) for name in panes)
    day = "2026-12-10"
    page.clock.set_fixed_time(day + "T09:00:00+09:00")
    page.route("**/*", lambda route: route.abort())
    page.route(
        "https://fixture.test/", lambda route: route.fulfill(body=markup, content_type="text/html")
    )
    page.goto("https://fixture.test/")
    fixture = {
        "utc_offset_seconds": 32400,
        "latitude": 34.7,
        "longitude": 135.5,
        "hourly_units": {"cloud_cover": "%"},
        "hourly": {"time": [f"{day}T{hour:02}:00" for hour in range(24)], "cloud_cover": [0] * 24},
    }
    page.route("https://api.open-meteo.com/**", lambda route: route.fulfill(json=fixture))
    for script in ["world500-catalog.js", "world-encyclopedia.js", "world500.js"]:
        code = (ROOT / script).read_text()
        if script == "world500.js":
            # Inject historical records into this fixture only, then use the production renderers.
            code = code.replace(
                "  window.world500SetDate = setDate;",
                """
              window.checkForecast = async day => {
                currentDate = day;
                recentReference = [{
                  metric_id:'WX.30',source_id:'om_hourly',local_date:'2026-12-09',
                  location_id:'grid',data_type:'FCST',
                  payload:{metric_id:'WX.30',value_numeric:48.542,canonical_unit:'%',
                    fetched_at:'2026-12-07T07:39:04Z', extra:{}, location:{name:'grid'}}
                }];
                await loadForecastPreview(day, token);
              };
              window.world500SetDate = setDate;""",
            )
        page.add_script_tag(content=code)
    page.evaluate("day => window.checkForecast(day)", day)
    page.locator('details[data-audit-group="WX"]').evaluate("group => group.open = true")
    for metric, value, note in [
        ("WX.29", "0 %", "今日の予報"),
        ("WX.30", "48.542 %", "昨日のデータ"),
    ]:
        card = page.locator(f'.world517-audit-item[data-metric-id="{metric}"]')
        card.wait_for(state="attached")
        assert value in card.text_content() and note in card.text_content()
        card.locator("button[data-encyclopedia]").first.evaluate("button => button.click()")
        dialog = page.locator("dialog[open]")
        dialog.locator(".world523-value").wait_for()
        assert dialog.locator(".world523-value").inner_text() == value
        assert note in dialog.inner_text()
        assert value in dialog.locator(".official-big").first.inner_text()
        dialog.get_by_role("button", name="閉じる", exact=True).first.click()
    page.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        with playwright.chromium.launch() as browser:
            check_forecast_detail(browser)
