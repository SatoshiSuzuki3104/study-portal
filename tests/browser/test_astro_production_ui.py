"""Check the actual world view against calculation fixtures or server-read public rows."""

import argparse
import datetime as dt
from pathlib import Path

import astronomy
import astro504
import astro_regions_collect as collector
import astro_regions_probe as regional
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


def check_view(day, rows):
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
            rows,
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
                assert card.count() == 1 and line.count() == 1, (region, metric)
                name = row["payload"]["location"]["name"].replace("（標高0m）", "")
                assert line.locator(".world-astro-location-name").inner_text() == name
                value = row["payload"].get("value_text")
                if value is not None:
                    assert value in line.inner_text(), (region, metric)
                audit_card = audit.locator(f'[data-metric-id="{metric}"]')
                audit_line = audit_card.locator(":scope > .world503-line")
                assert audit_line.count() == 1, (region, metric)
                assert audit_line.locator(".world-astro-location-name").inner_text() == name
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
        assert not errors, errors
        browser.close()
    print("AST UI verified: 7 selected locations, 203 location values, common AST.30 on all")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true")
    args = parser.parse_args()
    now = dt.datetime.now(c.UTC)
    if not args.live:
        now = dt.datetime(2026, 12, 8, 6, tzinfo=c.UTC)
    day = now.astimezone(c.JST).date()
    rows = records(day, now, args.live)
    check_view(day, rows)
    mode = "production database rows" if args.live else "calculation fixture rows"
    print("PASS", mode, len(rows))


if __name__ == "__main__":
    main()
