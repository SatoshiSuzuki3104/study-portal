from pathlib import Path
import json, mimetypes, urllib.parse
from playwright.sync_api import sync_playwright
R=Path("candidate").resolve()
B=R/"assets/world-encyclopedia"
mid="FIN.31"
e=json.loads((B/"items"/(mid+".json")).read_text())["items"][mid]
catalog=[x for x in json.loads((R/"world500_catalog.json").read_text())["metrics"] if x["id"]==mid]
origin="https://mock.nexus.test"
prefix="/study-portal/"
calls=[]
errors=[]
def route(q):
    p=urllib.parse.unquote(urllib.parse.urlparse(q.request.url).path).removeprefix(prefix)
    calls.append((q.request.method,p))
    if p=="test.html":
        return q.fulfill(status=200,content_type="text/html",body="<html><body></body></html>")
    f=R/p
    if f.is_file() and f.resolve().is_relative_to(R):
        return q.fulfill(status=200,content_type=mimetypes.guess_type(f.name)[0] or "application/octet-stream",body=b"" if q.request.method=="HEAD" else f.read_bytes())
    return q.fulfill(status=404,body="")
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=["--no-sandbox"])
    for width,height in [(1280,900),(390,844)]:
        page=browser.new_page(viewport={"width":width,"height":height})
        page.route("**/*",lambda q:q.abort())
        page.route(origin+"/**",route)
        page.on("pageerror",lambda err:errors.append(str(err)))
        page.goto(origin+prefix+"test.html")
        page.evaluate("""()=>{const stores=new Map();Object.defineProperty(window,'caches',{configurable:true,value:{open:async name=>{if(!stores.has(name))stores.set(name,new Map());const m=stores.get(name);return {match:async k=>m.get(k)?.clone(),put:async(k,r)=>m.set(k,r.clone())}}}})}""")
        page.add_script_tag(content=(R/"world-encyclopedia.js").read_text())
        page.evaluate("""catalog=>{window.writes=[];window.bridge={catalog,groups:{FIN:'経済'},metric:id=>catalog.find(x=>x.id===id),records:()=>[],study:()=>({}),saveStudy:async(...a)=>writes.push(a),qualifications:()=>[],missing:()=> '未取得',periodic:()=>false,icon:()=>null}}""",catalog)
        page.evaluate('id=>WorldEncyclopedia.open(bridge,id,"2026-12-10")',mid)
        d=page.locator(".world523-dialog")
        article=d.locator("article.world526-article")
        def figures():
            for img in article.locator("figure img").all():
                img.scroll_into_view_if_needed()
                img.evaluate("(el)=>{el.loading='eager'}")
                img.evaluate("(el)=>el.decode()")
                assert img.evaluate("(el)=>el.naturalWidth>0&&el.naturalHeight>0")
        for level,label in [("L1","30秒で理解"),("L2","3分で理解"),("L3","15分で学習")]:
            d.locator('[data-level="'+level+'"]').click()
            article.get_by_role("heading",name=label+" ｜ "+e["title_ja"],exact=True).wait_for()
            assert d.locator('[data-level="'+level+'"]').get_attribute("aria-pressed")=="true"
            if level in ("L1","L2"):
                assert article.locator("figure").count()==len(e["learning_depth"][level]["figures"])
            figures()
            print("PASS",width,level,flush=True)
        d.locator('[data-level="L4"]').click()
        assert d.get_by_role("tab").count()==4
        for key,label in [("basic","基本解説"),("theory","原理・数式"),("evaluation","数値の評価"),("practice","実務・資格")]:
            d.get_by_role("tab",name=label).click()
            blocks=[b for s in e["article"]["sections"][key] for b in s["blocks"]]
            assert article.locator(".world526-chapter").count()==len(e["article"]["sections"][key])
            assert article.locator(".world526-quiz").count()==sum(b["type"]=="quiz" for b in blocks)
            assert article.locator("figure").count()==sum(b["type"]=="figure" for b in blocks)
            figures()
            print("PASS",width,"L4",key,flush=True)
        assert page.evaluate("writes.length")==0
        assert not errors,errors
        page.close()
    browser.close()
print("PASS real FIN.31 asset rendering, two emulated viewports, all four depths and tabs, SVG decode, no study writes on open; mock routing, no actual production or MathJax validation")
