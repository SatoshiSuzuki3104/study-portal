from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
pagefile = next(root.glob("技術*.html"))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/chromium", headless=True, args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 1360, "height": 900}, service_workers="block")
    pg = ctx.new_page()
    errors = []
    pg.on("pageerror", lambda e: errors.append(e.stack))
    external = []
    from bs4 import BeautifulSoup

    soup = BeautifulSoup(pagefile.read_text(), "html.parser")
    scripts = [(x.get("src"), x.string) for x in soup.find_all("script")]
    [x.extract() for x in soup.find_all("script")]
    pg.set_content(
        '<base href="https://mock.supabase.co/study-portal/">' + str(soup),
        wait_until="domcontentloaded",
    )
    pg.add_style_tag(content=(root / "portal4.css").read_text())
    pg.evaluate(
        """()=>{for(let name of ['localStorage','sessionStorage']){let m=new Map();Object.defineProperty(window,name,{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()}})}}"""
    )
    for src, inline in scripts:
        if src and src.startswith("direct414.js"):
            continue  # about:blank cannot resolve location.href; unchanged production script
        pg.add_script_tag(content=(root / src.split("?")[0]).read_text() if src else inline)
    pg.wait_for_function("document.querySelector('#storageStartup').hidden", timeout=15000)
    pg.wait_for_function(
        "typeof setMode40 === 'function' && typeof window.world527Enter === 'function'",
        timeout=15000,
    )

    def check(mode, pane):
        pg.locator("#" + mode).click(timeout=10000)
        assert pg.locator("#" + pane).is_visible(), (mode, errors)
        assert pg.locator("#" + mode).get_attribute("aria-pressed") == "true"
        assert pg.locator("#studyModes [aria-pressed=true]").count() == 1
        for other in ["diary418Pane", "world527LogPane", "world527StatsPane"]:
            assert pg.locator("#" + other).is_visible() == (pane == other), (mode, other)

    pg.evaluate(
        """()=>{localStorage.setItem('techStudyPortal.v2.config',JSON.stringify({url:'https://mock.supabase.co',key:'sb_publishable_mock'}));window.calls527=[];window.fetch=async (url,opt)=>{calls527.push(String(url));const u=new URL(url),day=u.searchParams.get('local_date')?.replace('eq.','');let r=[];if(u.pathname.endsWith('/world500_records')&&day==='2026-12-04'){let p={metric_id:'WX.01',local_date:day,source_id:'om_forecast',data_type:'FCST',location_id:'mock-grid',canonical_unit:'℃',value_numeric:18.5,status:'FORECAST',fetched_at:'2026-12-04T00:00:00Z',location:{name:'試験格子'},valid_from:'2026-12-03T15:00:00Z',valid_to:'2026-12-04T15:00:00Z'};r=[{...p,payload:p,record_id:'mock-record',revision:1}]}return new Response(JSON.stringify(r),{status:200,headers:{'Content-Type':'application/json'}})}}"""
    )
    check("modeDiary", "diary418Pane")
    assert pg.evaluate("calls527.length") == 0
    assert pg.locator("#diary418Pane .world503-card").count() == 0
    assert pg.locator("#world527BundleTools").get_attribute("open") is None
    assert pg.locator("#world527DateNav").evaluate("(e)=>e.parentElement.id") == "world527DiaryDate"
    pg.locator("#world500Date").fill("2026-12-04")
    assert pg.locator("#diary418Date").input_value() == "2026-12-04"
    pg.locator("#world502DiarySummary button").click()
    assert pg.locator("#world527LogPane").is_visible(), (
        errors,
        pg.evaluate("document.body.className"),
        pg.locator("#world527LogPane").get_attribute("hidden"),
    )
    assert pg.locator("#world500Date").input_value() == "2026-12-04"
    assert pg.locator("#world527DateNav").evaluate("(e)=>e.parentElement.id") == "world527LogDate"
    assert pg.locator("#world500Metrics [data-metric-id]").count() == 700
    pg.wait_for_function(
        "document.querySelector('#world500Status').textContent.includes('1レコード')"
    )
    assert "18.5" in pg.locator("#world500Metrics").text_content()
    assert pg.locator("#diary418Pane .world503-card").count() == 0
    check("modeWorldStats", "world527StatsPane")
    assert pg.locator("#world500Date").input_value() == "2026-12-04"
    assert pg.locator("#world527DateNav").evaluate("(e)=>e.parentElement.id") == "world527StatsDate"
    assert pg.locator("#world500Metric option").count() == 626
    check("modeDiary", "diary418Pane")
    assert pg.locator("#world500Date").input_value() == "2026-12-04"
    assert pg.locator("#diary418Date").input_value() == "2026-12-04"
    for mode, pane in [
        ("modeMemory", "memoryPane"),
        ("modeText", "text417Pane"),
        ("modePaper", "paperPane"),
        ("modePractice", "practicePane"),
    ]:
        check(mode, pane)
    pg.locator("#modeQual").click()
    assert pg.locator("#modeQual").get_attribute("aria-pressed") == "true"
    assert not pg.locator("#world527LogPane").is_visible()
    check("modeWorld", "world527LogPane")
    assert pg.evaluate("sessionStorage.getItem('sp40.mode')") == "world"
    pg.set_viewport_size({"width": 390, "height": 844})
    assert pg.locator("#modeWorldStats").is_visible()
    check("modeWorldStats", "world527StatsPane")
    assert pg.evaluate(
        'document.querySelector("#studyModes").scrollWidth<=document.querySelector("#studyModes").clientWidth+2'
    )
    print(
        "PASS full page navigation, all legacy modes, 700 items, 626 stats choices, shared date, diary link, collapsed export, mode persistence setting, mobile; page errors:",
        errors,
        flush=True,
    )
    assert not errors
    b.close()
