"""Mock network browser test: two independently authored files, index discovery, revisions, offline fallback. No mock articles are installed."""

from pathlib import Path
import copy, json, mimetypes, urllib.parse, os
from playwright.sync_api import sync_playwright

R = Path(__file__).resolve().parents[1]
B = R / "assets/world-encyclopedia"
prefix = "/study-portal/"
origin = "https://mock.nexus.test"
master = json.loads((R / "world500_catalog.json").read_text())["metrics"]
mm = {x["id"]: x for x in master}
ids = ["WX.01", "WX.05", "WX.06"]
cat = [mm[k] for k in ids]
base = json.loads((B / "items/WX.01.json").read_text())
sample = base["items"]["WX.01"]
fixtures = {}
calls = []
errors = []
mode = {"offline": False}


def fixture(mid, revision, title):
    m = mm[mid]
    e = {k: copy.deepcopy(sample[k]) for k in ["updated_at", "wikipedia", "references"]}
    e.update(
        metric_id=mid,
        title_ja=m["name"],
        title_en="TEST ONLY",
        unit=m["unit"],
        content_status="作成済み",
        revision=revision,
        qualifications=[],
        related_metrics=[],
        article={
            "version": 1,
            "title": title,
            "lead": "TEST FIXTURE, NOT SCIENTIFIC CONTENT",
            "sections": {
                k: [
                    {
                        "title": "test",
                        "depth": "標準",
                        "blocks": [{"type": "text", "text": "fixture " + mid}],
                        "refs": [],
                    }
                ]
                for k in ["basic", "theory", "evaluation", "practice"]
            },
            "figures": {},
        },
    )
    return {"version": "5.2.4", "contract_version": 1, "category": m["category"], "items": {mid: e}}


def install(mid, rev, title):
    v = fixture(mid, rev, title)
    e = v["items"][mid]
    fixtures[f"assets/world-encyclopedia/items/{mid}.json"] = v
    fixtures[f"assets/world-encyclopedia/status/{mid}.json"] = {
        "contract_version": 1,
        "metric_id": mid,
        "title_ja": e["title_ja"],
        "unit": e["unit"],
        "revision": rev,
        "status": e["content_status"],
    }


install("WX.05", 1, "Independent A")
install("WX.06", 1, "Independent B")
# Use the actual WX.01 editorial status, not the historical assumption that it is completed.
real_status = json.loads((B / "status/WX.01.json").read_text())
real_manifest = json.loads((B / "manifest.json").read_text())["items"].get("WX.01", {})
wx1_status = (
    real_status["status"]
    if real_status["revision"]
    > real_manifest.get("revision", 1 if real_manifest.get("file") else 0)
    else real_manifest.get("status", "未作成")
)
expected_counts = {"作成済み": 2}
expected_counts[wx1_status] = expected_counts.get(wx1_status, 0) + 1


def route(q):
    u = urllib.parse.urlparse(q.request.url)
    path = urllib.parse.unquote(u.path).removeprefix(prefix)
    calls.append((q.request.method, path))
    if path == "test.html":
        return q.fulfill(status=200, content_type="text/html", body="<html><body></body></html>")
    if mode["offline"] and ("/items/" in path or "/status/" in path):
        return q.abort("internetdisconnected")
    if path in fixtures:
        return q.fulfill(
            status=200,
            content_type="application/json",
            headers={"Access-Control-Allow-Origin": "*"},
            body="" if q.request.method == "HEAD" else json.dumps(fixtures[path]),
        )
    p = R / path
    if p.is_file():
        return q.fulfill(
            status=200,
            content_type=mimetypes.guess_type(p.name)[0] or "application/octet-stream",
            headers={"Access-Control-Allow-Origin": "*"},
            body=b"" if q.request.method == "HEAD" else p.read_bytes(),
        )
    return q.fulfill(status=404, headers={"Access-Control-Allow-Origin": "*"}, body="")


with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path=os.environ.get("NEXUS_CHROMIUM_EXECUTABLE")
        or ("/usr/bin/chromium" if Path("/usr/bin/chromium").is_file() else None),
        headless=True,
        args=["--no-sandbox"],
    )
    page = browser.new_page()
    page.route("**/*", lambda q: q.abort())
    page.route(origin + "/**", route)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(origin + prefix + "test.html")
    page.evaluate(
        """()=>{const stores=new Map();Object.defineProperty(window,'caches',{configurable:true,value:{open:async name=>{if(!stores.has(name))stores.set(name,new Map());const m=stores.get(name);return {match:async k=>m.get(k)?.clone(),put:async(k,r)=>m.set(k,r.clone())}}}})}"""
    )
    page.add_script_tag(content=(R / "nexus-dialog-backdrop.js").read_text())
    page.add_script_tag(content=(R / "world-encyclopedia.js").read_text())
    page.evaluate(
        """catalog=>{window.bridge={catalog,groups:{WX:'気象'},metric:id=>catalog.find(x=>x.id===id),records:()=>[],study:()=>({}),saveStudy:async()=>{},qualifications:()=>[],missing:()=> '未取得',periodic:()=>false,icon:()=>null}}""",
        cat,
    )
    d = page.locator(".world523-dialog")

    def openid(mid):
        page.evaluate('id=>WorldEncyclopedia.open(bridge,id,"2026-12-07")', mid)

    def title(t):
        d.get_by_role("heading", name=t, exact=True).wait_for(timeout=12000)

    def close():
        d.get_by_role("button", name="閉じる").click()

    def index():
        page.evaluate('()=>WorldEncyclopedia.index(bridge,"2026-12-07")')

    def assert_counts():
        for status, expected in expected_counts.items():
            actual = d.locator("tr").filter(has_text=status).locator("td").inner_text()
            assert actual == str(expected), (status, actual, expected)
        assert d.locator("tr").filter(has_text="全観測項目").locator("td").inner_text() == str(
            len(ids)
        )

    index()
    d.get_by_text("確認終了。本文は開いた項目だけ取得します。", exact=False).wait_for(timeout=15000)
    assert not any("/items/" in x[1] for x in calls)
    assert_counts()
    close()
    openid("WX.01")
    title("30秒で理解 ｜ 最高気温")
    assert d.locator('[data-level="L1"]').get_attribute("aria-pressed") == "true"
    assert d.locator(".world526-article figure").count() == 1
    d.locator('[data-level="L2"]').click()
    title("3分で理解 ｜ 最高気温")
    assert d.locator(".world526-article figure").count() == 3
    d.locator('[data-level="L3"]').click()
    title("15分で学習 ｜ 最高気温")
    assert d.locator(".world526-article figure").count() == 8
    assert d.locator(".world526-quiz").count() == 5
    d.locator('[data-level="L4"]').click()
    assert d.get_by_role("tab").count() == 4
    d.get_by_role("tab", name="実務・資格").click()
    assert d.locator(".world526-quiz").count() == 25
    d.locator('[data-level="L1"]').click()
    title("30秒で理解 ｜ 最高気温")
    d.get_by_role("heading", name="理解したい深さを選択").click()
    assert d.is_visible()
    rect = d.bounding_box()
    assert rect and rect["x"] > 2
    page.mouse.click(1, rect["y"] + rect["height"] / 2)
    d.wait_for(state="hidden")
    openid("WX.01")
    title("30秒で理解 ｜ 最高気温")
    close()
    openid("WX.05")
    title("Independent A")
    assert d.locator('[data-level="L1"]').is_disabled()
    assert d.locator('[data-level="L4"]').get_attribute("aria-pressed") == "true"
    close()
    openid("WX.06")
    title("Independent B")
    close()
    install("WX.05", 2, "Independent A revised")
    openid("WX.05")
    title("Independent A revised")
    close()
    openid("WX.06")
    title("Independent B")
    close()
    install("WX.05", 1, "Old A")
    openid("WX.05")
    title("Independent A revised")
    assert "古い" in d.inner_text()
    close()
    install("WX.05", 2, "Conflicting A")
    openid("WX.05")
    title("Independent A revised")
    assert "同一改訂番号" in d.inner_text()
    close()
    # Corrupt identity cannot replace last known good.
    bad = fixture("WX.05", 3, "Broken identity")
    bad["items"]["WX.05"]["unit"] = "bad"
    fixtures["assets/world-encyclopedia/items/WX.05.json"] = bad
    openid("WX.05")
    title("Independent A revised")
    assert "データ規格不一致" in d.inner_text()
    close()
    # Verify validated cache survives a fresh loader instance using mocked Cache Storage (navigation blocked by environment).
    cached = page.evaluate(
        """async()=>{const key=new URL('assets/world-encyclopedia/items/WX.05.json?v=5.2.8',document.baseURI).href;const r=await (await caches.open('nexus-encyclopedia-verified-v1')).match(key);return r?await r.json():null}"""
    )
    assert (
        cached
        and cached["metric_id"] == "WX.05"
        and cached["revision"] == 2
        and cached["article"]["title"] == "Independent A revised"
    ), cached
    mode["offline"] = True
    page.evaluate("()=>document.body.replaceChildren()")
    page.add_script_tag(content=(R / "world-encyclopedia.js").read_text())
    page.evaluate(
        """catalog=>{window.bridge={catalog,groups:{WX:'気象'},metric:id=>catalog.find(x=>x.id===id),records:()=>[],study:()=>({}),saveStudy:async()=>{},qualifications:()=>[],missing:()=> '未取得',periodic:()=>false,icon:()=>null}}""",
        cat,
    )
    openid("WX.05")
    title("Independent A revised")
    assert "前回確認済み" in d.inner_text()
    close()
    index()
    d.get_by_text("確認終了。本文は開いた項目だけ取得します。", exact=False).wait_for(timeout=15000)
    assert "件未確認" in d.inner_text()
    assert_counts()
    close()
    mode["offline"] = False
    pairs = ("WX.28", "AIR.26")
    page.evaluate("metrics=>bridge.catalog.push(...metrics)", [mm[mid] for mid in pairs])
    for mid in pairs:
        openid(mid)
        panel = d.locator('.official-hero[data-display-type="threshold_comparison"]')
        panel.wait_for()
        assert mm[mid]["name"] in panel.locator("h3").inner_text()
        assert panel.locator(".official-compare-row > b").all_text_contents() == [
            "3 UV指数",
            "8 UV指数",
        ]
        assert not panel.locator(".official-pointer").count()
        close()
    page.evaluate("metrics=>bridge.catalog.push(...metrics)", [mm["AST.09"], mm["AST.10"]])
    openid("AST.10")
    title("30秒で理解 ｜ 市民薄明終了")
    d.locator('[data-level="L4"]').click()
    d.get_by_role("tab", name="数値の評価").click()
    schematic = d.locator('img[src*="/figures/AST.09/limits.svg"]')
    schematic.scroll_into_view_if_needed()
    page.wait_for_function(
        "()=>document.querySelector('img[src*=\"/figures/AST.09/limits.svg\"]')?.naturalWidth > 0"
    )
    close()
    assert not errors, errors
    browser.close()
print(
    "PASS: two independently added IDs, metadata-only index, revision isolation, stale/equal-conflict/invalid JSON rejection, mocked Cache Storage across fresh loader/offline, subdirectory routing"
)
