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
              window.checkAirHours = day => {
                const station = {
                  metric_id:'AIR.07', data_type:'OBS', source_id:'osaka_air_all_obs',
                  local_date:day, location_id:'osaka-air-all:fixture',
                  payload:{canonical_unit:'μg/m³', extra:{
                    station_catalog:{status_circle:true}, parameter_code:'SO2',
                    hourly_start_jst:day+'T00:00', hourly_time_convention:'interval_end_1_to_24_JST',
                    hourly_values:[0, null, ...Array(22).fill(2)]
                  }}
                };
                const legacy = {...station, source_id:'osaka_so2_obs', location_id:'osaka-air:252',
                  record_id:'observed', payload:{...station.payload, fetched_at:day+'T23:00:00+09:00'}};
                currentDate = day;
                const forecast = {
                  ...station, source_id:'om_air', data_type:'FCST', record_id:'forecast',
                  payload:{canonical_unit:'μg/m³', fetched_at:day+'T00:30:00+09:00',
                    extra:{variable:'sulphur_dioxide', hourly_start_jst:day+'T00:00',
                      hourly_values:Array(24).fill(4)}}
                };
                const bad = extra => ({...station, payload:{...station.payload,
                  extra:{...station.payload.extra, ...extra}}});
                const panel = air07Panel([legacy,forecast]);
                const compare = [...panel.querySelectorAll('button')].find(b => b.textContent === '比較・乖離');
                compare.click();
                const regional = document.createElement('div');
                air07RegionHeader({
                  day, rows:[legacy,forecast],
                  air07Region:{id:'obs:252',kind:'OBS',filter:'all',snapshot:null,
                    pins:[{id:'obs:252',record:legacy},{id:'fc:tsukamoto',record:forecast}]}
                }, regional, () => {});
                const signed = {...forecast,payload:{...forecast.payload,fetched_at:day+'T00:00:00+09:00',
                  extra:{...forecast.payload.extra, hourly_values:[-2, 4, null, ...Array(21).fill(6)]}}};
                const invalidTime = {...forecast,payload:{...forecast.payload,fetched_at:'invalid'}};
                return {
                  first:osakaAirValid(station).slice(0,3),
                  malformed:[{hourly_time_convention:'instant'}, {hourly_start_jst:day+'T01:00'},
                    {hourly_values:Array(23).fill(2)}].map(extra => osakaAirValid(bad(extra)).length),
                  wrongUnit:osakaAirValid({...station,payload:{...station.payload,canonical_unit:'ppb'}}).length,
                  forecast:osakaAirModelPairs(station,forecast),
                  signedPair:osakaAirModelPairs(station,signed)[0],
                  invalidTime:osakaAirModelPairs(station,invalidTime).length,
                  legacyPairs:panel.querySelector('table').rows.length - 1,
                  regionalPairs:/共通有効時間：([0-9]+) [/ ]+23/.exec(regional.textContent)?.[1],
                  legacy:air07Value(legacy), expanded:osakaAirValue(station)
                };
              };
              window.world500SetDate = setDate;""",
            )
        page.add_script_tag(content=code)
    air = page.evaluate("day => window.checkAirHours(day)", day)
    assert air == {
        "first": [0, None, 2],
        "malformed": [0, 0, 0],
        "wrongUnit": 0,
        "forecast": [[2, 4]] * 21,
        "signedPair": [0, 1],
        "invalidTime": 0,
        "legacyPairs": 21,
        "regionalPairs": "21",
        "legacy": "2.000 μg/m³（最新1時間値）",
        "expanded": "2 μg/m³（最新1時間値）",
    }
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
