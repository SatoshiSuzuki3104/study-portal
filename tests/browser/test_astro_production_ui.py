"""Check the actual world view against calculation fixtures or server-read public rows."""

import argparse
import datetime as dt
import json
import os
import re
import urllib.parse
import urllib.request
from pathlib import Path

import astronomy
import astro504
import astro_national_collect as national
import astro_regions_collect as collector
import astro_regions_probe as regional
import astro_visibility_weather as weather
import collect as c
import extra509
import extra511
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
HTML = ROOT / "技術資格 Study Portal Ver.2.6.html"


def expected_rows(day, now):
    extra509.install()
    extra511.install()
    rows = astro504.calculate(day, now, astronomy)
    rows += extra509.calendar(now, 1, astronomy, dates=[day])
    for region in regional.POINTS:
        rows += regional.calculate_region(region, day, now, astronomy)
    rows += [r for r in extra511.meteor(now, 1) if r["local_date"] == day.isoformat()]
    assert len(rows) == 204
    assert len({r["record_id"] for r in rows}) == 204
    return rows


def records(day, now, live):
    expected = expected_rows(day, now)
    index = {r["record_id"]: r for r in expected}
    if not live:
        return [{**r, "payload": r, "revision": 1} for r in expected]
    ids = list(index)
    rows = []
    for offset in range(0, len(ids), 50):
        rows += collector.read_rows(ids[offset : offset + 50])
    assert len(rows) == 204 and {r["record_id"] for r in rows} == set(ids)
    fields = ("record_id", "metric_id", "local_date", "source_id", "location_id", "data_type")
    for row in rows:
        want = index[row["record_id"]]
        assert all(row[k] == want[k] == row["payload"][k] for k in fields)
        assert row["data_type"] == "CALC"
    common = next(row["payload"] for row in rows if row["metric_id"] == "AST.30")
    print("NAOJ annual calendar status", common["extra"].get("annual_calendar_status", {}))
    print(
        "NAOJ published annual references",
        [
            (r["name"], r["peak_approx_jst"], bool(r.get("source_sha256")))
            for r in common["extra"].get("annual_references", [])
        ],
    )
    return rows


def forecast_rows(day, now, live):
    points = [regional.get_location(region) for region in ["tsukamoto", *regional.POINTS]]
    result = []
    for point in points:
        if live:
            root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
            key = os.environ.get("WORLD_SUPABASE_SECRET", "")
            assert re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) and key
            params = {
                "select": "record_id,metric_id,source_id,data_type,location_id,local_date,payload",
                "metric_id": "eq.AST.29",
                "source_id": "eq.om_forecast",
                "data_type": "eq.FCST",
                "local_date": "eq." + day.isoformat(),
                "location_id": "eq." + point["id"],
                "order": "fetched_at.desc,record_id.asc",
                "limit": 1,
            }
            headers = {"apikey": key, "Accept": "application/json"}
            if not key.startswith("sb_secret_"):
                headers["Authorization"] = "Bearer " + key
            url = root + "/rest/v1/world500_records?" + urllib.parse.urlencode(params)
            request = urllib.request.Request(url, headers=headers)
            with c.OPENER.open(request, timeout=30) as response:
                rows = json.loads(response.read(1_000_001))
            assert len(rows) == 1, ("missing latest forecast", point["id"], day)
            row = rows[0]
        else:
            start = dt.datetime.combine(now.astimezone(c.JST).date(), dt.time())
            hours = weather.DAYS * 24
            data = {
                "latitude": point["latitude"],
                "longitude": point["longitude"],
                "utc_offset_seconds": 32400,
                "hourly_units": {"cloud_cover": "%", "visibility": "m"},
                "hourly": {
                    "time": [
                        (start + dt.timedelta(hours=i)).isoformat(timespec="minutes")
                        for i in range(hours)
                    ],
                    "cloud_cover": [40] * hours,
                    "visibility": [10000] * hours,
                },
            }
            rows = weather.build_region_rows(data, point, now, c.sha(data), c.BASE["om_forecast"])
            payload = next(r for r in rows if r["local_date"] == day.isoformat())
            row = {**payload, "payload": payload, "revision": 1}
        payload = row["payload"]
        fields = ("record_id", "metric_id", "source_id", "data_type", "location_id", "local_date")
        assert all(row[k] == payload[k] for k in fields)
        assert row["metric_id"] == "AST.29" and row["source_id"] == "om_forecast"
        assert row["location_id"] == point["id"] and row["data_type"] == "FCST"
        assert row["local_date"] == day.isoformat()
        assert payload["extra"]["not_actual_visibility"]
        assert re.fullmatch(r"[0-9a-f]{64}", payload["raw_hash"])
        fetched = dt.datetime.fromisoformat(payload["fetched_at"].replace("Z", "+00:00"))
        assert dt.timedelta(0) <= now - fetched <= dt.timedelta(hours=48)
        for label in ("朝", "夕"):
            sample = payload["extra"]["weather_samples"][label]
            assert sample is not None, (point["id"], label)
            twilight = dt.datetime.fromisoformat(sample["twilight_jst"])
            stamp = dt.datetime.fromisoformat(sample["sample_jst"])
            assert twilight.date() == stamp.date() == day
            assert stamp >= fetched
            assert abs(stamp - twilight) <= dt.timedelta(minutes=30)
            assert 0 <= sample["cloud_cover_percent"] <= 100
            visible = sample["horizontal_visibility_m"]
            assert visible is None or 0 <= visible <= 1000000
        result.append(row)
    assert len(result) == 7 and len({r["record_id"] for r in result}) == 7
    return result


def check_view(day, rows, forecasts=(), *, national_mode=False, all_locations=False):
    document = BeautifulSoup(HTML.read_text(encoding="utf-8"), "html.parser")
    pane_ids = ("diary418Pane", "world527LogPane", "world527StatsPane")
    panes = [document.find(id=pid) for pid in pane_ids]
    assert all(pane is not None for pane in panes)
    markup = "<!doctype html><html><body>" + "".join(str(p) for p in panes) + "</body></html>"
    fixture_url = "https://mock.nexus.test/study-portal/astronomy-test.html"
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1200, "height": 900})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("**/*", lambda route: route.abort())
        page.route(
            fixture_url,
            lambda route: route.fulfill(status=200, content_type="text/html", body=markup),
        )
        page.goto(fixture_url)
        page.evaluate(
            """rows => {
                const config = JSON.stringify({
                    url:'https://fixture.supabase.co',key:'sb_publishable_fixture'
                });
                const storage=new Map();
                Object.defineProperty(window,'localStorage',{
                    value:{
                        getItem:key=>key==='techStudyPortal.v2.config'?config:storage.get(key)||null,
                        setItem:(key,value)=>storage.set(key,value)
                    }
                });
                Object.defineProperty(window,'indexedDB',{
                    value:{open:()=>{throw Error('test storage disabled')}}
                });
                window.fetch=async url=>{
                    const u=new URL(url),p=u.searchParams;
                    if(!u.pathname.endsWith('/world500_records'))
                        return {ok:true,json:async()=>[]};
                    let data=rows.filter(r=>{
                        const date=p.get('local_date'),src=p.get('source_id'),metric=p.get('metric_id');
                        if(date?.startsWith('eq.') && r.local_date!==date.slice(3))return false;
                        if(src?.startsWith('eq.') && r.source_id!==src.slice(3))return false;
                        if(src?.startsWith('neq.') && r.source_id===src.slice(4))return false;
                        if(metric?.startsWith('eq.') && r.metric_id!==metric.slice(3))return false;
                        if(metric?.startsWith('in.(') &&
                           !metric.slice(4,-1).split(',').includes(r.metric_id))return false;
                        return true;
                    });
                    if(!p.get('local_date')?.startsWith('eq.'))data=[];
                    const offset=Number(p.get('offset')||0),limit=Number(p.get('limit')||500);
                    return {ok:true,json:async()=>data.slice(offset,offset+limit)};
                };
            }""",
            [*rows, *forecasts],
        )
        for filename in ("world500-catalog.js", "world500.js"):
            page.add_script_tag(content=(ROOT / filename).read_text(encoding="utf-8"))
        page.evaluate(
            """day => {
                world500SetDate(day,false);
                document.getElementById('world527LogPane').hidden=false;
                document.getElementById('diary418Pane').hidden=true;
                document.getElementById('world527StatsPane').hidden=true;
                world527Enter('log');
            }""",
            day.isoformat(),
        )
        group = page.locator('details[data-dashboard-group="AST"]')
        page.wait_for_function(
            """document.querySelector('details[data-dashboard-group="AST"] summary')
            ?.textContent.includes('30 / 30')"""
        )
        group.evaluate("node => node.open = true")
        assert group.locator("article.world503-card").count() == 30
        audit = page.locator('details[data-audit-group="AST"]')
        audit.evaluate("node => node.open = true")
        controls = audit.locator('[data-astro-control="audit"]')
        controls.wait_for(state="attached")
        if national_mode:
            regions = (
                national.compact.REGIONS
                if all_locations
                else ("hokkaido", "tokyo", "okinawa", "nemuro", "ogasawara")
            )
            assert len(set(regions)) == (50 if all_locations else 5)
            for region in regions:
                point = regional.get_location(region)["id"]
                controls.get_by_role("button", name="全解除").click()
                controls.get_by_label("天文地点を検索").fill(region)
                controls.locator(f'input[data-astro-key="{point}"]').check()
                assert "30 / 30" in group.locator(":scope > summary").inner_text()
                for metric in sorted(national.compact.LOCAL_METRICS):
                    row = next(
                        r for r in rows if r["location_id"] == point and r["metric_id"] == metric
                    )
                    card = audit.locator(f'[data-metric-id="{metric}"]')
                    line = card.locator(":scope > .world503-line")
                    assert line.count() == 1, (region, metric)
                    name = row["payload"]["location"]["name"].replace("（標高0m）", "")
                    assert line.locator(".world-astro-location-name").inner_text() == name
                    value = row["payload"].get("value_text")
                    if value is not None:
                        assert value in line.inner_text()
                for metric in sorted(national.compact.COMMON_METRICS):
                    card = audit.locator(f'[data-metric-id="{metric}"]')
                    line = card.locator(":scope > .world503-line")
                    assert line.count() == 1, (region, metric)
                    assert "全国共通" in line.inner_text()
            controls.get_by_label("天文地点を検索").fill("")
            controls.get_by_role("button", name="全解除").click()
            for metric in sorted(national.compact.COMMON_METRICS):
                card = audit.locator(f'[data-metric-id="{metric}"]')
                assert card.locator(":scope > .world503-line").count() == 1
            assert not errors, errors
            browser.close()
            print(f"PASS national UI: {len(regions)} locations, 21 local and 9 common metrics")
            return
        count = 0
        for region in ["tsukamoto", *regional.POINTS]:
            location = regional.get_location(region)["id"]
            controls.get_by_role("button", name="全解除").click()
            controls.locator(f'input[data-astro-key="{location}"]').check()
            assert "30 / 30" in group.locator(":scope > summary").inner_text()
            for row in rows:
                if row["location_id"] != location:
                    continue
                metric = row["metric_id"]
                card = group.locator("article.world503-card").filter(
                    has=page.locator(f'button[data-encyclopedia="{metric}"]')
                )
                line = card.locator(":scope > .world503-line")
                series_count = 2 if metric == "AST.29" and forecasts else 1
                assert card.count() == 1 and line.count() == series_count, (region, metric)
                calc = line.filter(has_text="推算・計算")
                name = row["payload"]["location"]["name"].replace("（標高0m）", "")
                assert calc.locator(".world-astro-location-name").inner_text() == name
                value = row["payload"].get("value_text")
                if value is not None:
                    assert value in calc.inner_text(), (region, metric)
                audit_card = audit.locator(f'[data-metric-id="{metric}"]')
                audit_line = audit_card.locator(":scope > .world503-line")
                assert audit_line.count() == series_count, (region, metric)
                audit_calc = audit_line.filter(has_text="推算・計算")
                assert audit_calc.locator(".world-astro-location-name").inner_text() == name
                if series_count == 2:
                    fcst = next(r for r in forecasts if r["location_id"] == location)
                    expected = fcst["payload"]["value_text"]
                    for parent in (card, audit_card):
                        forecast_line = parent.locator(":scope > .world503-line").filter(
                            has_text="モデル予報"
                        )
                        assert forecast_line.count() == 1
                        assert expected in forecast_line.inner_text()
                        selector = parent.get_by_label("AST.29 データ種別")
                        selector.select_option("FCST")
                        assert expected in parent.inner_text()
                        assert parent.locator(".world503-line:visible").count() == 1
                        selector.select_option("CALC")
                        assert expected not in parent.inner_text()
                        selector.select_option("ALL")
                count += 1
            common = group.locator("article.world503-card").filter(
                has=page.locator('button[data-encyclopedia="AST.30"]')
            )
            assert common.locator(":scope > .world503-line").count() == 1
        assert count == 203
        controls.get_by_role("button", name="全解除").click()
        for region in ("kyoto", "wakayama"):
            point = regional.get_location(region)["id"]
            controls.locator(f'input[data-astro-key="{point}"]').check()
        card = audit.locator('[data-metric-id="AST.01"]')
        assert card.locator(":scope > .world503-line").count() == 2
        dashboard_controls = group.locator('[data-astro-control="dashboard"]')
        assert dashboard_controls.locator('input[data-astro-key="naoj-astro:kyoto"]').is_checked()
        controls.get_by_role("button", name="全解除").click()
        assert card.locator(":scope > .world503-line").count() == 0
        assert audit.locator('[data-metric-id="AST.30"] > .world503-line').count() == 1
        controls.get_by_role("button", name="塚本のみ").click()
        stored = page.evaluate("localStorage.getItem('nexus.world.astronomyLocations.v1')")
        assert regional.get_location("tsukamoto")["id"] in stored
        search = controls.get_by_label("天文地点を検索")
        search.fill("東京")
        controls.locator('input[data-astro-key="naoj-astro:tokyo"]').check()
        assert controls.locator('input[data-astro-key="naoj-astro:tokyo"]').is_checked()
        tokyo_label = controls.locator('label:has(input[data-astro-key="naoj-astro:tokyo"])')
        assert "選択日未保存" in tokyo_label.inner_text()
        search.fill("")
        controls.get_by_role("button", name="塚本のみ").click()
        if forecasts:
            print("AST.29 FCST UI verified: 7 locations, CALC/FCST toggles in both views")
        assert not errors, errors
        browser.close()
    print("AST UI verified: 7 selected locations, 203 location values, common AST.30 on all")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true")
    parser.add_argument("--national", action="store_true")
    parser.add_argument("--all-locations", action="store_true")
    args = parser.parse_args()
    if args.all_locations and not args.national:
        parser.error("--all-locations requires --national")
    now = dt.datetime.now(c.UTC)
    if not args.live:
        now = dt.datetime(2026, 12, 8, 6, tzinfo=c.UTC)
    day = now.astimezone(c.JST).date()
    if args.national:
        expected = national.build_extension(now, 2)
        if args.live:
            assert collector.verify_rows(expected) == len(expected)
            ids = [r["record_id"] for r in expected]
            added = []
            for offset in range(0, len(ids), 50):
                added.extend(collector.read_rows(ids[offset : offset + 50]))
        else:
            added = [{**r, "payload": r, "revision": 1} for r in expected]
        assert len(added) == 1822
        for offset in range(2):
            target = day + dt.timedelta(days=offset)
            local = [r for r in added if r["local_date"] == target.isoformat()]
            assert len(local) == 911
            check_view(
                target,
                records(target, now, args.live) + local,
                national_mode=True,
                all_locations=args.all_locations and offset == 0,
            )
        print("PASS national two-day database rows" if args.live else "PASS national fixture", 1822)
        return
    rows = records(day, now, args.live)
    check_view(day, rows)
    tomorrow = day + dt.timedelta(days=1)
    future_rows = records(tomorrow, now, args.live)
    forecasts = forecast_rows(tomorrow, now, args.live)
    check_view(tomorrow, future_rows, forecasts)
    print("PASS forecast context", len(forecasts), "future day", tomorrow)
    mode = "production database rows" if args.live else "calculation fixture rows"
    print("PASS", mode, len(rows))


if __name__ == "__main__":
    main()
