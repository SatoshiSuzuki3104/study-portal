"""Offline catalog and browser integration tests; no production DB or credentials."""

from pathlib import Path
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
import datetime as dt, json, urllib.parse, mimetypes, re

root = Path(__file__).resolve().parents[1]
base = root / "assets/world-encyclopedia"
catalog = json.loads((root / "world500_catalog.json").read_text())["metrics"]
ids = {m["id"]: m for m in catalog}
manifest = json.loads((base / "manifest.json").read_text())
assert set(manifest["items"]) == set(ids)
count = 0
html = (root / "技術資格 Study Portal Ver.2.6.html").read_text()
quals = dict(re.findall(r"Q\('([^']+)','([^']+)'", html))
for mid, m in manifest["items"].items():
    if m["status"] == "未作成":
        assert m["file"] is None
        continue
    e = json.loads((base / m["file"]).read_text())["items"][mid]
    assert e["metric_id"] == mid and m["status"] == e["content_status"] == "作成中"
    assert all(x["id"] in ids for x in e["related_metrics"])
    assert all(x["id"] in quals and 1 <= x["stars"] <= 5 for x in e["qualifications"])
    assert all(x["url"].startswith("https://") for x in e["references"])
    assert not e["related_questions"]
    assert all((base / x["path"]).is_file() for x in e["figures"])
    count += 1
assert len(ids) == 700 and count == 7
pane = BeautifulSoup(html, "html.parser").find(id="diary418Pane")
assert pane
now = dt.datetime.now(dt.timezone.utc)
day = now.astimezone(dt.timezone(dt.timedelta(hours=9))).date()
D = lambda n: (day - dt.timedelta(days=n)).isoformat()
rows = []


def add(n, v, kind="FCST", loc="grid-a", unit="℃", rev=1, partial=False, source="om_forecast"):
    d = D(n)
    p = dict(
        metric_id="WX.01",
        local_date=d,
        source_id=source,
        data_type=kind,
        location_id=loc,
        canonical_unit=unit,
        value_numeric=v,
        status="FORECAST" if kind == "FCST" else "REANALYSIS",
        fetched_at=(now + dt.timedelta(seconds=rev)).isoformat(),
        location={"name": loc},
        extra={"variable": "temperature_2m_max", "model": "test"},
        coverage={"complete_time_window": not partial},
        source_url="https://open-meteo.com/en/docs",
        valid_from=d + "T00:00:00Z",
        valid_to=(day - dt.timedelta(days=n - 1)).isoformat() + "T00:00:00Z",
        adapter_version="test",
    )
    rows.append(
        dict(
            record_id=f"{n}|{kind}|{loc}|{unit}|{rev}",
            metric_id=p["metric_id"],
            local_date=d,
            source_id=source,
            data_type=kind,
            location_id=loc,
            payload=p,
        )
    )


for n in range(31):
    add(n, 20 if n == 0 else 10)
add(1, 99, kind="ANALYSIS", source="om_archive")
add(2, 99, loc="grid-b")
add(3, 99, unit="K")
add(4, 999, rev=0)
add(5, 999, rev=2, partial=True)
requests = []
static = []


def route_db(route):
    u = urllib.parse.urlparse(route.request.url)
    q = urllib.parse.parse_qs(u.query)
    requests.append(q)
    data = []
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
        for field in ["metric_id", "source_id", "location_id", "data_type"]:
            v = q.get(field, [""])[0]
            if v.startswith("in.("):
                data = [r for r in data if r[field] in v[4:-1].split(",")]
            if v.startswith("eq."):
                data = [r for r in data if r[field] == v[3:]]
        offset = int(q.get("offset", ["0"])[0])
        limit = int(q.get("limit", ["500"])[0])
        data = data[offset : offset + limit]
    route.fulfill(
        status=200,
        content_type="application/json",
        headers={"Access-Control-Allow-Origin": "*"},
        body=json.dumps(data),
    )


def route_static(route):
    u = urllib.parse.urlparse(route.request.url)
    path = u.path.lstrip("/")
    static.append(path)
    if not path:
        route.fulfill(
            status=200,
            content_type="text/html",
            body='<!doctype html><html lang="ja"><body></body></html>',
        )
        return
    f = root / path
    if f.is_file():
        route.fulfill(
            status=200,
            content_type=mimetypes.guess_type(f.name)[0] or "application/octet-stream",
            headers={"Access-Control-Allow-Origin": "*"},
            body=f.read_bytes(),
        )
        return
    route.fulfill(status=404, body="not found")


with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--no-sandbox"])
    page = b.new_page(viewport={"width": 1200, "height": 900})
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.route("https://mock.supabase.co/**", route_db)
    page.route("https://mock.supabase.co/assets/**", route_static)
    page.route("https://mock.supabase.co/world-encyclopedia.js*", route_static)
    page.set_content('<base href="https://mock.supabase.co/">' + str(pane))
    page.evaluate(
        """()=>{document.getElementById('diary418Pane').hidden=false;Object.defineProperty(window,'localStorage',{value:{getItem:()=>JSON.stringify({url:'https://mock.supabase.co',key:'sb_publishable_mock'})}});window.state={records:{sentinel:1}};window.data=[{id:'radio',n:'第一級陸上無線技術士'},{id:'met',n:'気象予報士'},{id:'pe',n:'技術士・第一次'}];window.portalDB={ready:true,flush:async()=>{}};window.portalStore=s=>{window.saved=JSON.parse(JSON.stringify(s))};window.sp414RegistrationBlock=()=>'';}"""
    )
    page.add_script_tag(content=(root / "world500-catalog.js").read_text())
    page.add_script_tag(content=(root / "world500.js").read_text())
    page.locator("#world500LogTab").click()
    audit = page.locator(".world517-audit")
    page.wait_for_function(
        "document.querySelector('.world517-audit')?.textContent.includes('30日前 '+"
        + json.dumps(D(30))
        + "+'：読込済')",
        timeout=60000,
    )
    assert audit.locator("[data-metric-id]").count() == 700
    assert not any("encyclopedia" in x for x in static)
    # exact series compare remains present
    item = lambda id: audit.locator(f'[data-metric-id="{id}"]')
    assert "↑ +10 ℃" in item("WX.01").text_content()
    audit.locator("input[type=search]").fill("SW.20")
    item("SW.20").locator('[data-encyclopedia="SW.20"]').click()
    d = page.locator(".world523-dialog")
    d.get_by_text("電離圏全電子数（TEC）", exact=True).wait_for()
    assert "未取得" in d.text_content()
    assert "25 TECU" not in d.text_content()
    assert [x for x in static if x.endswith(".json")] == [
        "assets/world-encyclopedia/manifest.json",
        "assets/world-encyclopedia/SW.json",
    ]
    assert page.evaluate("state.worldEncyclopedia===undefined")
    d.get_by_role("tab", name="原理・数式").click()
    assert d.locator("math").count() == 1
    d.locator("figure img").wait_for()
    d.get_by_role("tab", name="数値の評価").click()
    assert "判定不可" in d.text_content()
    d.get_by_role("tab", name="実務・資格").click()
    assert "第一級陸上無線技術士" in d.text_content()
    assert "個別問題の照合済み登録なし" in d.text_content()
    d.get_by_role("button", name="学習中", exact=True).click()
    page.wait_for_function("window.saved?.worldEncyclopedia?.['SW.20']?.status==='学習中'")
    assert page.evaluate("saved.records.sentinel") == 1
    d.get_by_role("button", name="☆ お気に入り登録").click()
    page.wait_for_function("window.saved?.worldEncyclopedia?.['SW.20']?.favorite===true")
    # related entry navigation, missing content remains explicit
    d.get_by_role("button", name=re.compile("太陽黒点数")).click()
    d.get_by_text("解説準備中。", exact=False).wait_for()
    assert "SW.01" in d.text_content()
    d.get_by_role("button", name="閉じる").click()
    assert not d.is_visible()
    # history: only explicit action queries DB; no false numeric ratio, no mixed series or partial records
    audit.locator("input[type=search]").fill("WX.01")
    item("WX.01").locator('[data-encyclopedia="WX.01"]').first.click()
    d.get_by_text("Daily maximum air temperature", exact=True).wait_for()
    before = len(requests)
    d.get_by_role("tab", name="数値の評価").click()
    assert len(requests) == before
    assert "20 ℃" in d.text_content()
    assert "前日差" in d.text_content()
    d.get_by_role("button", name="過去30日を照会").click()
    d.get_by_text("30日Zスコア（記述統計）", exact=True).wait_for()
    assert "29/30暦日保存" in d.text_content()
    assert "標準偏差0" in d.text_content()
    assert "公式平年値" in d.text_content()
    assert d.locator(".world523-chart").count() == 1
    assert requests[-1].get("metric_id") == ["eq.WX.01"]
    assert requests[-1].get("location_id") == ["eq.grid-a"]
    assert requests[-1].get("data_type") == ["eq.FCST"]
    d.get_by_role("tab", name="基本解説").click()
    assert "地上2m" in d.text_content()
    d.get_by_role("tab", name="数値の評価").click()
    assert len(requests) == before + 1
    page.set_viewport_size({"width": 390, "height": 844})
    assert d.is_visible()
    assert page.evaluate('document.querySelector(".world523-dialog").scrollWidth <= 391')
    page.screenshot(path=str(root / "encyclopedia523_mobile_mock.png"))
    d.get_by_role("button", name="百科事典一覧へ戻る").click()
    d.get_by_text("693", exact=True).wait_for()
    assert "700" in d.text_content()
    assert "理解済み" in d.text_content()
    d.get_by_role("button", name="閉じる").click()
    assert not errs, errs
    print(
        "PASS: 700 IDs, 7 drafts, lazy files, all tabs, MathML/SVG, no fake current, source links, navigation, mock personal store, strict history, missing/partial/revision, 30-day stats, no extra tab queries, mobile and index"
    )
    b.close()
