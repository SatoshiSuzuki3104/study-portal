"""Isolated real encyclopedia rendering test for SOC.16 (no production bridge or DB)."""
import json
import mimetypes
from pathlib import Path
from urllib.parse import urlsplit, unquote
from playwright.sync_api import sync_playwright

root = Path.cwd()
item = json.loads((root / "assets/world-encyclopedia/items/SOC.16.json").read_text())["items"]["SOC.16"]
metrics = json.loads((root / "world500_catalog.json").read_text())["metrics"]
origin = "https://fixture.test"
html = '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/portal4.css"></head><body><script src="/world-encyclopedia.js"></script></body></html>'
mimetypes.add_type("text/javascript", ".mjs")
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("image/svg+xml", ".svg")

def run(engine, name):
    browser = engine.launch()
    context = browser.new_context(viewport={"width": 390, "height": 844})
    page = context.new_page()
    errors, external = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    def route(req):
        u = urlsplit(req.request.url)
        if u.netloc != "fixture.test":
            external.append(req.request.url)
            return req.abort()
        if u.path == "/":
            return req.fulfill(content_type="text/html", body=html)
        p = (root / unquote(u.path.lstrip("/"))).resolve()
        if not p.is_relative_to(root) or not p.is_file():
            return req.fulfill(status=404, body="")
        return req.fulfill(path=str(p), content_type=mimetypes.guess_type(p)[0] or "application/octet-stream")
    page.route("**/*", route)
    page.goto(origin + "/")
    page.evaluate("""metrics => {
      window.saveCount=0;
      window.bridge={
        metric:id=>metrics.find(x=>x.id===id), records:()=>[], groups:{SOC:'人口・社会'},
        missing:()=> '試験用：実観測値なし', study:()=>({'SOC.16':{status:'学習中'}}),
        saveStudy:async()=>{window.saveCount++}, qualifications:()=>[],
        periodic:()=>true, numeric:()=>false, partial:()=>false, icon:()=>null,
      };
      WorldEncyclopedia.open(bridge,'SOC.16','2026-12-10');
    }""", metrics)
    page.wait_for_selector('.world-depth-card[data-level=L1][aria-pressed=true]', timeout=30000)
    assert page.locator('.world-depth-card:not([disabled])').count()==4
    assert page.locator('.world528-wiki').inner_text().find(item["wikipedia"]["summary"][:12])>=0
    def verify_assets():
        article=page.locator('article.world526-article')
        imgs=article.locator('.world526-figure img')
        figs=article.locator('.world526-figure').count()
        assert imgs.count()==figs
        imgs.evaluate_all("(nodes)=>nodes.forEach(n=>n.loading='eager')")
        if figs:
            page.wait_for_function("Array.from(document.querySelectorAll('article.world526-article .world526-figure img')).every(n=>n.complete&&n.naturalWidth>0)",timeout=20000)
            assert imgs.count()==figs
        maths=article.locator('.world526-equation').count()
        if maths:
            page.wait_for_function("Array.from(document.querySelectorAll('article.world526-article .world526-equation')).every(n=>n.querySelector('mjx-container svg'))",timeout=30000)
            assert not article.locator('[data-mml-node=merror]').count()
        return figs, maths
    depth=[]
    for level in ["L1","L2","L3","L4"]:
        page.locator(f'.world-depth-card[data-level={level}]').click()
        assert page.locator(f'.world-depth-card[data-level={level}]').get_attribute("aria-pressed")=="true"
        assert page.locator('article.world526-article').count()==1
        assert page.locator('article.world526-article').is_visible()
        depth.append([level,*verify_assets()])
        print('DEPTH_OK',name,level,flush=True)
    total=[0,0,0,0]
    for i, tab in enumerate(["basic","theory","evaluation","practice"]):
        page.locator(f'#world523-tab-{i}').click()
        a=page.locator('article.world526-article')
        chapters=item["article"]["sections"][tab]
        assert a.locator('.world526-chapter').count()==len(chapters)
        for j,c in enumerate(chapters):
            assert a.locator('.world526-chapter h3').nth(j).inner_text()==c["title"]
        figs,maths=verify_assets()
        blocks=[b for c in chapters for b in c["blocks"]]
        assert figs==sum(b["type"]=="figure" for b in blocks)
        assert maths==sum(b["type"]=="math" for b in blocks)
        quizzes=a.locator('.world526-quiz')
        assert quizzes.count()==sum(b["type"]=="quiz" for b in blocks)
        if quizzes.count():
            quizzes.first.locator('summary').click()
            assert quizzes.first.locator('p').is_visible()
        total=[total[0]+len(chapters),total[1]+figs,total[2]+maths,total[3]+quizzes.count()]
        print('TAB_OK',name,tab,flush=True)
    widths=[]
    for width in [320,390,768,1200]:
        page.set_viewport_size({"width":width,"height":844})
        for theme in ["dark","light","green","sepia"]:
            page.evaluate("theme=>document.documentElement.dataset.theme=theme",theme)
            widths.append([width,theme,page.locator('.world523-dialog').evaluate("n=>({width:n.clientWidth,scroll:n.scrollWidth})")])
    assert page.evaluate('window.saveCount')==0
    assert not external, external
    assert not errors, errors
    print("CIVITAS_RENDER_PASS",json.dumps({"engine":name,"depth":depth,"chapters_figures_math_quizzes":total,"layout_measurements":widths,"save_calls":0,"external_requests":0},ensure_ascii=False))
    context.close()
    browser.close()

with sync_playwright() as p:
    run(p.chromium,"chromium")
    run(p.webkit,"webkit")
