"""5.1.7 full catalog/compare integration with synthetic, explicitly dated records."""

from pathlib import Path
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
import datetime as dt, json, urllib.parse

root = Path(__file__).resolve().parents[1]
pane = BeautifulSoup((root / "技術資格 Study Portal Ver.2.6.html").read_text(), "html.parser").find(
    id="diary418Pane"
)
assert pane
now = dt.datetime.now(dt.timezone.utc)
day = now.astimezone(dt.timezone(dt.timedelta(hours=9))).date()
D = lambda n: (day - dt.timedelta(days=n)).isoformat()
rows = []


def row(
    mid,
    date,
    v,
    unit,
    source="om_forecast",
    kind="FCST",
    loc="grid-a",
    extra=None,
    coverage=None,
    revision=1,
):
    k = f"{mid}|{date}|{source}|{kind}|{loc}|{unit}|{revision}"
    payload = dict(
        metric_id=mid,
        local_date=date,
        source_id=source,
        data_type=kind,
        location_id=loc,
        canonical_unit=unit,
        value_numeric=v if isinstance(v, (int, float)) else None,
        value_text=v if isinstance(v, str) else None,
        status="FORECAST" if kind == "FCST" else "DERIVED",
        fetched_at=(now + dt.timedelta(seconds=revision)).isoformat(),
        location={"name": loc},
        extra=extra or {},
        coverage=coverage,
        source_url="https://open-meteo.com/en/docs",
        valid_from=date + "T00:00:00Z",
        valid_to=date + "T23:59:59Z",
    )
    rows.append(
        dict(
            record_id=k,
            metric_id=mid,
            local_date=date,
            source_id=source,
            data_type=kind,
            location_id=loc,
            revision=revision,
            payload=payload,
        )
    )


row("WX.01", D(0), 20, "℃")
row("WX.01", D(1), 15, "℃")
row("WX.01", D(7), 25, "℃")
row("WX.01", D(30), 20, "℃")
row("WX.01", D(1), 100, "℃", kind="ANALYSIS")
row("WX.01", D(7), 100, "℃", loc="grid-b")
row("WX.01", D(30), 100, "K")
row("WX.01", D(1), 16, "℃", revision=0)
row("WX.02", D(0), 10, "℃")
row("WX.02", D(1), 9, "℃")
row("WX.02", D(29), 4, "℃")
row("WX.18", D(0), 5, "°")
row("WX.18", D(1), 355, "°")
row("AIR.01", D(0), 20, "μg/m³", source="om_air")
row("AIR.01", D(1), 10, "μg/m³", source="om_air")
row("WX.03", D(0), 20, "℃", coverage={"complete_time_window": False})
row("WX.03", D(1), 10, "℃")
row("WX.35", D(0), 2, "WMO")
row("WX.35", D(1), 8, "WMO")
row("WX.05", D(1), 2, "℃", source="era5_climate510", kind="ANALYSIS")
row("PWR.18", D(0), 60, "%", source="kansai_renew510", kind="DERIVED")
row("PWR.18", D(1), 45, "%", source="kansai_renew510", kind="DERIVED")
row("SW.14", D(0), -60, "nT", source="kyoto_dst", kind="OBS")
row("SW.14", D(1), -30, "nT", source="kyoto_dst", kind="OBS")
row("WX.09", D(0), 0, "mm")
row("WX.09", D(1), 0, "mm")
row("FIN.97", D(0), 2.5, "pt", source="treasury_spread521", kind="DERIVED")
row("FIN.97", D(1), 2, "pt", source="treasury_spread521", kind="DERIVED")
row("SEA.42", D(0), 10, "°", source="marine_osaka521")
row("SEA.42", D(1), 350, "°", source="marine_osaka521")
row(
    "SW.21",
    D(0),
    500,
    "km/s",
    source="solar_plasma521",
    kind="OBS",
    coverage={"expected_samples": 360, "valid_samples": 340},
)
row(
    "SW.21",
    D(1),
    300,
    "km/s",
    source="solar_plasma521",
    kind="OBS",
    coverage={"expected_samples": 360, "valid_samples": 360},
)
row("FIN.79", D(0), 0.008734, "円/IDR", source="ecb_cross521", kind="DERIVED")
row("FIN.79", D(1), 0.0085, "円/IDR", source="ecb_cross521", kind="DERIVED")


# month/year use actual period end dates (not day offsets)
def period(mid, start, end, value, unit, source, typ):
    row(
        mid,
        (end - dt.timedelta(days=1)).isoformat(),
        value,
        unit,
        source,
        "DERIVED",
        "global" if typ == "month" else "japan",
        {
            "reference_only": True,
            "period_type": typ,
            "period_start": start.isoformat(),
            "period_end_exclusive": end.isoformat(),
            "period_label": start.strftime("%Y-%m" if typ == "month" else "%Y"),
        },
    )


first = day.replace(day=1)
last = first - dt.timedelta(days=1)
prev = last.replace(day=1)
prevprev = (prev - dt.timedelta(days=1)).replace(day=1)
period("GHG.01", prev, first, 420, "ppm", "gml_co2_monthly515", "month")
period("GHG.01", prevprev, prev, 400, "ppm", "gml_co2_monthly515", "month")
prior_year = prev.replace(year=prev.year - 1)
prior_end = (prior_year.replace(day=28) + dt.timedelta(days=4)).replace(day=1)
period("GHG.01", prior_year, prior_end, 390, "ppm", "gml_co2_monthly515", "month")
period(
    "WAT.01", dt.date(day.year - 1, 1, 1), dt.date(day.year, 1, 1), 99, "%", "wb_water516", "year"
)
period(
    "WAT.01",
    dt.date(day.year - 2, 1, 1),
    dt.date(day.year - 1, 1, 1),
    85,
    "%",
    "wb_water516",
    "year",
)
period(
    "RES.01",
    dt.date(day.year - 1, 1, 1),
    dt.date(day.year, 1, 1),
    20,
    "%",
    "wb_resources519",
    "year",
)
period(
    "RES.01",
    dt.date(day.year - 2, 1, 1),
    dt.date(day.year - 1, 1, 1),
    5,
    "%",
    "wb_resources519",
    "year",
)
requests = []
fail_day = []


def respond(route):
    u = urllib.parse.urlparse(route.request.url)
    q = urllib.parse.parse_qs(u.query)
    requests.append(q)
    data = []
    if "/world500_records" in u.path and fail_day and q.get("local_date") == ["eq." + fail_day[0]]:
        route.fulfill(
            status=503,
            content_type="application/json",
            headers={"Access-Control-Allow-Origin": "*"},
            body="{}",
        )
        return
    if "/world500_records" in u.path:
        data = list(rows)
        date = q.get("local_date", [""])[0]
        upper = q.get("and", [""])[0]
        if date.startswith("eq."):
            data = [r for r in data if r["local_date"] == date[3:]]
        elif date.startswith("gte."):
            data = [r for r in data if r["local_date"] >= date[4:]]
        if upper.startswith("(local_date.lte."):
            data = [r for r in data if r["local_date"] <= upper[16:-1]]
        for field in ["metric_id", "source_id"]:
            v = q.get(field, [""])[0]
            if v.startswith("in.("):
                data = [r for r in data if r[field] in v[4:-1].split(",")]
        if q.get("select") == ["metric_id,local_date"]:
            data = [{k: r[k] for k in ("metric_id", "local_date")} for r in data]
        offset = int(q.get("offset", ["0"])[0])
        limit = int(q.get("limit", ["500"])[0])
        data = data[offset : offset + limit]
    route.fulfill(
        status=200,
        content_type="application/json",
        headers={"Access-Control-Allow-Origin": "*"},
        body=json.dumps(data),
    )


with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--no-sandbox"])
    page = b.new_page(viewport={"width": 1200, "height": 900})
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.route("https://mock.supabase.co/**", respond)
    page.set_content(str(pane))
    page.evaluate(
        """()=>{document.getElementById('diary418Pane').hidden=false;Object.defineProperty(window,'localStorage',{value:{getItem:()=>JSON.stringify({url:'https://mock.supabase.co',key:'sb_publishable_mock'})}});Object.defineProperty(window,'indexedDB',{value:{open:()=>{throw Error('mock storage')}}});}"""
    )
    page.add_script_tag(content=(root / "world500-catalog.js").read_text())
    page.add_script_tag(content=(root / "world500.js").read_text())
    page.locator("#world500LogTab").click()
    audit = page.locator(".world517-audit")
    page.wait_for_function(
        "document.querySelector('.world517-audit')?.textContent.includes('30日前 '+"
        + json.dumps(D(30))
        + "+'：読込済')"
    )
    assert audit.locator("[data-metric-id]").count() == 700

    def item(mid):
        return audit.locator(f'[data-metric-id="{mid}"]')

    assert "↑ +5 ℃" in item("WX.01").text_content()
    assert "↓ −5 ℃" in item("WX.01").text_content()
    assert "→ 0 ℃" in item("WX.01").text_content()
    assert item("WX.01").locator(".world517-up").count() == 1
    assert item("WX.01").locator(".world517-down").count() == 1
    assert "↑ +1 ℃" in item("WX.02").text_content()
    assert item("WX.02").locator(".world517-up").count() == 0
    assert "同一系列の保存値なし" in item("WX.02").text_content()
    assert "+10°" in item("WX.18").text_content()
    assert item("WX.18").locator(".world517-up").count() == 0
    assert "+100%" in item("AIR.01").text_content()
    assert "暫定・不完全" in item("WX.03").text_content()
    assert "分類・時刻" in item("WX.35").text_content()
    assert "比較日の保存あり" in item("WX.05").text_content()
    assert "↑ +15 pt" in item("PWR.18").text_content()
    assert item("SW.14").locator(".world517-down").count() == 1
    assert "→ 0 mm" in item("WX.09").text_content()
    assert (
        "前月" in item("GHG.01").text_content()
        and "↑ +20 ppm" in item("GHG.01").text_content()
        and "↑ +30 ppm" in item("GHG.01").text_content()
    )
    assert "前年" in item("WAT.01").text_content() and "↑ +14 pt" in item("WAT.01").text_content()
    assert "未実装" in item("RIV.01").text_content()
    assert item("RIV.01").locator(".world517-cell span").all_text_contents() == ["-", "-", "-"]
    assert "保存制限あり" in item("SOC.21").text_content()
    assert "保存制限あり" in item("LAB.03").text_content()
    assert "保存制限あり" in item("ICT.04").text_content()
    assert "保存制限あり" in item("AGR.12").text_content()
    assert (
        "↑ +0.5 pt" in item("FIN.97").text_content()
        and item("FIN.97").locator(".world517-up").count() == 1
    )
    assert (
        "+20°" in item("SEA.42").text_content()
        and item("SEA.42").locator(".world517-up").count() == 0
    )
    assert "暫定・不完全" in item("SW.21").text_content()
    assert "0.008734 円/IDR" in item("FIN.79").text_content()
    assert (
        "前年" in item("RES.01").text_content()
        and "↑ +15 pt" in item("RES.01").text_content()
        and item("RES.01").locator(".world517-up").count() == 1
    )
    assert (
        "保存制限あり" in item("ENV.07").text_content()
        and "保存制限あり" in item("FIN.46").text_content()
    )
    audit.get_by_role("button", name="全分類を展開").click()
    assert audit.locator("details[data-audit-group][open]").count() == 29
    audit.locator("input[type=search]").fill("WX.01")
    assert audit.locator("[data-metric-id]").count() == 1
    audit.locator("input[type=search]").fill("")
    audit.locator("select").select_option("sharp")
    assert 0 < audit.locator("[data-metric-id]").count() < 700
    audit.locator("select").select_option("all")
    audit.get_by_role("button", name="直近30日＋選択日の保存状況を点検").click()
    page.wait_for_function(
        "document.querySelector('.world517-audit')?.textContent.includes('保存行を点検（31日間')"
    )
    assert "保存行あり 4/31日" in item("WX.01").text_content()
    # Simulate a missing baseline request and verify error is isolated from main values.
    fail_day.append(D(7))
    page.locator("#world500Refresh").click()
    page.wait_for_function(
        "document.querySelector('.world517-audit')?.textContent.includes('7日前 '+"
        + json.dumps(D(7))
        + "+'：読込失敗')"
    )
    assert "20 ℃" in item("WX.01").text_content()
    assert "読込失敗" in item("WX.01").text_content()
    assert "↑ +5 ℃" in item("WX.01").text_content()
    assert not errs, errs
    fail_day.clear()
    page.set_viewport_size({"width": 390, "height": 844})
    audit.locator("input[type=search]").fill("WX.01")
    page.screenshot(path=str(root / "comparison521_mobile_mock.png"))
    assert item("WX.01").is_visible()
    assert not errs, errs
    print(
        "PASS: 700 catalog items, exact 1/7/30 offsets, series/unit isolation, latest revision, missing day, zero, signed, categorical, circular, partial, monthly and annual, filters, history scan, mobile DOM"
    )
    # One synthetic record for each supported metric, using actual registered route metadata.
    # Ledger is maintained in repo; only source tests run against fixtures, not live data.
    ledger = json.loads((root / "world502_ledger.json").read_text())
    catalog = json.loads((root / "world500_catalog.json").read_text())["metrics"]
    byid = {m["metric_id"]: m for m in ledger}
    rows.clear()
    for m in catalog:
        if not m["supported"]:
            continue
        route = byid[m["id"]]["routes"][0]
        src = route["source_id"]
        kind = route["data_kind"]
        unit = route["unit"]
        v = 1.2
        if m.get("period_type") == "month":
            period(m["id"], prev, first, v, unit, src, "month")
        elif m.get("period_type") == "year":
            period(
                m["id"], dt.date(day.year - 1, 1, 1), dt.date(day.year, 1, 1), v, unit, src, "year"
            )
        else:
            row(m["id"], D(0), v, unit, src, kind)
    audit.locator("input[type=search]").fill("")
    page.locator("#world500Refresh").click()
    page.wait_for_function(
        "document.querySelector('.world517-audit')?.querySelector('summary')?.textContent.includes('保存値あり 624 / 700')"
    )
    assert audit.locator("[data-metric-id]").count() == 700
    content_by_id = audit.locator("[data-metric-id]").evaluate_all(
        "els=>Object.fromEntries(els.map(e=>[e.dataset.metricId,e.textContent]))"
    )
    for m in catalog:
        content = content_by_id[m["id"]]
        assert ("保存値あり" if m["supported"] else "未実装") in content, m["id"]
    assert not errs, errs
    print(
        "PASS: one fixture for each of all 624 implemented metrics; all 76 unimplemented remain visible"
    )
    b.close()
