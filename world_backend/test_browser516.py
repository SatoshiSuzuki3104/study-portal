"""Browser regression: mock database only, never uses real private credentials."""

from pathlib import Path
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
import datetime as dt, json
import collect as c, extra506 as e, tide505 as tide, extra507 as f, extra508 as g, extra509 as h, extra510 as j, extra511 as k, extra512 as l, extra513 as m, extra514 as n, extra515 as o, extra516 as q

root = Path(__file__).resolve().parents[1]
pane = BeautifulSoup((root / "技術資格 Study Portal Ver.2.6.html").read_text(), "html.parser").find(
    id="diary418Pane"
)
assert pane
now = dt.datetime.now(c.UTC)
d = now.astimezone(c.JST).date()
e.install()
f.install()
g.install()
h.install()
j.install()
k.install()
l.install()
m.install()
n.install()
o.install()
q.install()
rows = tide.records(
    d,
    ([20] * 24, [("06:45", 129)], [("11:24", 107)]),
    now,
    "fixture",
    "https://www.data.jma.go.jp/kaiyou/data/db/tide/suisan/txt/2026/OS.txt",
)
for source, mid, val in [
    ("om_extra_surface", "WX.03", 12.5),
    ("noaa_solar_daily", "SW.01", 80),
    ("ecb_fx", "FIN.07", 150),
    ("usgs_japan_box", "EQ.02", 4),
]:
    rows.append(
        e.rec(
            source,
            mid,
            d,
            "FCST" if source.startswith("om_") else "OBS",
            val,
            now,
            "fixture",
            e.URLS[source][0],
            {"id": "mock-" + source, "name": "fixture"},
            "合成テスト",
        )
    )
for source, mid, val in [
    ("goes_xray", "SW.03", 0.00005),
    ("goes_xray", "SW.17", "R2"),
    ("mof_jgb10", "FIN.11", 2.1),
]:
    rows.append(
        f.record(
            source,
            mid,
            d,
            val,
            now,
            "fixture",
            f.SOURCES[source][0],
            {"id": "mock-" + source, "name": "fixture"},
            "合成テスト",
        )
    )
rows.append(g.rec("kansai_demand", "PWR.01", d, 18000, now, "fixture", g.DEMAND))
rows.append(g.rec("kyoto_dst", "SW.14", d, -45, now, "fixture", g.HAPI))
rows.append(h.rec("jma_quake509", "EQ.03", d, 2, now, "fixture", h.FEED, "DERIVED"))
rows.append(h.rec("jma_season509", "BIO.05", d, "いちょう 落葉", now, "fixture", h.SEASON))
rows.append(h.rec("astro_calendar509", "AST.28", d, "閉塞成冬", now, "fixture", h.CAL, "CALC"))
rows.append(
    j.rec(
        "era5_climate510",
        "WX.05",
        d,
        2.5,
        now,
        "fixture",
        j.ARCH,
        {"id": "grid-fixture", "name": "ERA5 fixture"},
    )
)
rows.append(
    j.rec(
        "tide_phase510",
        "SEA.06",
        d,
        "大潮",
        now,
        "fixture",
        j.TIDE,
        {"id": "tide-fixture", "name": "潮回り fixture"},
    )
)
rows.append(
    j.rec(
        "iers_lod510",
        "EQ.15",
        d,
        0.25,
        now,
        "fixture",
        j.IERS,
        {"id": "earth-fixture", "name": "IERS fixture"},
    )
)
rows.append(
    k.rec(
        "meteor_calendar511", d, "ふたご座流星群（極大目安 12/14）", now, "fixture", {}, "fixture"
    )
)
rows.append(k.rec("osaka_press511", d, 5, now, "fixture", {}, "fixture"))
rows.append(k.rec("suita_news511", d, 3, now, "fixture", {}, "fixture"))
rows.extend(
    l.rec(
        src,
        m,
        d,
        0.00012 if m == "UP.22" else 0.2 if m.startswith("SOIL.") else 1.2,
        now,
        "fixture",
        l.URL,
        {"id": "icon-fixture", "name": "ICON fixture"},
    )
    for src, rs in l.ROUTES.items()
    for m in rs
)
rows.extend(
    m.rec(
        src,
        mid,
        d,
        3.75,
        now,
        "fixture",
        m.MARINE if src == "om_wave513" else l.URL,
        {"id": "513-fixture", "name": "5.1.3 fixture"},
    )
    for src, rs in m.ROUTES.items()
    for mid in rs
)
rows.extend(
    n.rec(
        src,
        mid,
        d,
        3.75,
        now,
        "fixture",
        n.AIR_URL if src == "om_air514" else l.URL,
        {"id": "514-fixture", "name": "5.1.4 fixture"},
    )
    for src, rs in n.ROUTES.items()
    for mid in rs
)
last = d.replace(day=1) - dt.timedelta(days=1)
for src, rs in o.ROUTES.items():
    for mid, spec in rs.items():
        a, b = (
            o.bounds(last.year, last.month) if spec["period"] == "month" else o.bounds(d.year - 1)
        )
        if spec["allowed"]:
            rows.append(
                o.record(
                    src,
                    mid,
                    a,
                    b,
                    420 if mid == "GHG.01" else 1.2,
                    now,
                    "fixture",
                    o.SOURCES[src][0],
                )
            )
for src, rs in q.ROUTES.items():
    for mid, spec in rs.items():
        if spec["allowed"]:
            rows.append(
                q.record(
                    src,
                    mid,
                    d.year - 1,
                    99 if mid == "WAT.01" else 1.2,
                    now,
                    "fixture",
                    "https://data.worldbank.org/indicator/" + spec["variable"],
                )
            )
rows = [
    {
        **{
            k: r[k]
            for k in (
                "record_id",
                "metric_id",
                "local_date",
                "source_id",
                "data_type",
                "location_id",
                "fetched_at",
            )
        },
        "payload": r,
        "revision": 1,
    }
    for r in rows
]

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--no-sandbox"])
    page = b.new_page(viewport={"width": 1100, "height": 800})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route(
        "https://mock.supabase.co/**",
        lambda route: route.fulfill(
            status=200,
            content_type="application/json",
            headers={"Access-Control-Allow-Origin": "*"},
            body=json.dumps(rows if "/world500_records?" in route.request.url else []),
        ),
    )
    page.set_content(str(pane))
    page.evaluate(
        """()=>{document.getElementById('diary418Pane').hidden=false;Object.defineProperty(window,'localStorage',{value:{getItem:()=>JSON.stringify({url:'https://mock.supabase.co',key:'sb_publishable_mock'})}});Object.defineProperty(window,'indexedDB',{value:{open:()=>{throw Error('mock storage')}}});}"""
    )
    page.add_script_tag(content=(root / "world500-catalog.js").read_text())
    page.add_script_tag(content=(root / "world500.js").read_text())
    page.locator("#world500LogTab").click()
    page.wait_for_timeout(1000)
    assert "101 / 339" in page.locator("#world500Metrics").text_content(), page.locator(
        "#world500Metrics"
    ).text_content()[:300]
    assert "06:45" in page.locator("#world500Metrics").text_content()
    assert "12.5" in page.locator("#world500Metrics").text_content()
    assert "150" in page.locator("#world500Metrics").text_content()
    assert "太陽黒点数" in page.locator("#world500Metrics").text_content()
    assert "101" in page.locator("#world502DiarySummary").text_content()
    assert "5.000e-5" in page.locator("#world500Metrics").text_content()
    assert "R2" in page.locator("#world500Metrics").text_content()
    assert "日本10年国債利回り" in page.locator("#world500Metrics").text_content()
    assert "関西電力需要" in page.locator("#world500Metrics").text_content()
    assert "18,000" in page.locator("#world500Metrics").text_content()
    assert "Dst指数" in page.locator("#world500Metrics").text_content()
    assert "いちょう 落葉" in page.locator("#world500Metrics").text_content()
    assert "閉塞成冬" in page.locator("#world500Metrics").text_content()
    assert "国内有感地震数" in page.locator("#world500Metrics").text_content()
    assert "最高気温平年差" in page.locator("#world500Metrics").text_content()
    assert "大潮" in page.locator("#world500Metrics").text_content()
    assert "地球自転LOD" in page.locator("#world500Metrics").text_content()
    assert "ふたご座流星群" in page.locator("#world500Metrics").text_content()
    assert "大阪市行政発表" in page.locator("#world500Metrics").text_content()
    assert "吹田市行政発表" in page.locator("#world500Metrics").text_content()
    assert "土壌・地表環境" in page.locator("#world500Metrics").text_content()
    assert "500hPa渦度" in page.locator("#world500Metrics").text_content()
    assert "1.200e-4" in page.locator("#world500Metrics").text_content()
    assert "基準蒸発散量" in page.locator("#world502DiarySummary").text_content()
    assert "南向き30°傾斜面日射" in page.locator("#world500Metrics").text_content()
    assert "気候水収支" in page.locator("#world502DiarySummary").text_content()
    assert "地上80m風速" in page.locator("#world500Metrics").text_content()
    assert "PM2.5 日最大" in page.locator("#world500Metrics").text_content()
    assert "土壌水分 0–81cm" in page.locator("#world502DiarySummary").text_content()
    assert "全球二酸化炭素（CO₂） 月平均濃度" in page.locator("#world500Metrics").text_content()
    assert "420 ppm" in page.locator("#world502DiarySummary").text_content()
    assert "対象期間 " + last.strftime("%Y-%m") in page.locator("#world500Metrics").text_content()
    assert "月次・年次統計 74 / 82" in page.locator("#world500Metrics").text_content()
    assert "当日値ではない" in page.locator("#world500Metrics").text_content()
    assert (
        "日本 基礎的飲料水サービス利用人口割合（年次）"
        in page.locator("#world500Metrics").text_content()
    )
    assert "日本 送配電損失率" in page.locator("#world502DiarySummary").text_content()
    assert "99 %" in page.locator("#world500Metrics").text_content()
    assert not errors, errors
    print(
        "Browser mock: 101 daily + 74 periodic fixture metrics displayed separately; 421 catalog retained."
    )
    rows[:] = [r for r in rows if r["payload"].get("extra", {}).get("reference_only") is True]
    page.locator("#world500Refresh").click()
    page.wait_for_timeout(1000)
    assert "0 / 339" in page.locator("#world500Metrics").text_content()
    assert "月次・年次統計 74 / 82" in page.locator("#world500Metrics").text_content()
    assert not errors, errors
    print("Browser mock: periodic reference visible without daily records.")
    b.close()
