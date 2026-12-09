import json, mimetypes, urllib.parse, os
from pathlib import Path
from playwright.sync_api import sync_playwright

R=Path(os.environ["GITHUB_WORKSPACE"])
P=Path(os.environ["RUNNER_TEMP"])/"b04-pack"
ids=["AGR.01","AGR.02","AGR.03","AGR.04","AGR.05","AGR.06"]
catalog=json.loads((R/"world500_catalog.json").read_text())["metrics"]
entries={i:json.loads((P/f"assets/world-encyclopedia/items/{i}.json").read_text())["items"][i] for i in ids}
origin="https://mock.nexus.test"
prefix="/study-portal/"
errors=[]
outside=[]
results=[]
math_failures=[]
def route(q):
    path=urllib.parse.unquote(urllib.parse.urlparse(q.request.url).path).removeprefix(prefix)
    if path=="test.html":
        return q.fulfill(status=200,content_type="text/html",body="<html><body></body></html>")
    if ".." in Path(path).parts:
        return q.abort()
    f=P/path
    if not f.is_file():
        f=R/path
    if f.is_file():
        return q.fulfill(status=200,content_type=mimetypes.guess_type(f.name)[0] or "application/octet-stream",body=b"" if q.request.method=="HEAD" else f.read_bytes())
    return q.fulfill(status=404,body="")
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":1280,"height":900})
    def block(q):
        outside.append(q.request.url)
        q.abort()
    page.route("**/*",block)
    page.route(origin+"/**",route)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(origin+prefix+"test.html")
    page.evaluate("""()=>{const stores=new Map();Object.defineProperty(window,'caches',{configurable:true,value:{open:async name=>{if(!stores.has(name))stores.set(name,new Map());const m=stores.get(name);return {match:async k=>m.get(k)?.clone(),put:async(k,r)=>m.set(k,r.clone())}}}})}""")
    page.add_script_tag(content=(R/"world-encyclopedia.js").read_text())
    page.evaluate("""catalog=>{window.bridge={catalog,groups:{AGR:'農業'},metric:id=>catalog.find(x=>x.id===id),records:()=>[],study:()=>({}),saveStudy:async()=>{},qualifications:()=>[],missing:()=> '未取得',periodic:()=>false,icon:()=>null}}""",[m for m in catalog if m["id"] in ids])
    d=page.locator(".world523-dialog")
    def verify_blocks(blocks):
        article=d.locator("article.world526-article")
        counts={k:sum(b["type"]==k for b in blocks) for k in ["math","figure","quiz"]}
        eq=article.locator(".world526-equation")
        assert eq.count()==counts["math"],("math count",eq.count(),counts)
        if counts["math"]:
            try:
                page.wait_for_function("""n=>{const xs=[...document.querySelectorAll('article.world526-article .world526-equation')];return xs.length===n&&xs.every(x=>x.querySelector('mjx-container svg')||x.querySelector('details code')||x.textContent.includes('安全性'))}""",arg=counts["math"],timeout=20000)
            except Exception as ex:
                print("MATH WAIT ERROR", i, stage, str(ex), flush=True)
            actual=eq.evaluate_all("""xs=>xs.map(x=>({svg:!!x.querySelector('mjx-container svg'),error:!!x.querySelector('[data-mml-node="merror"]'),text:x.textContent,latex:x.querySelector('details code')?.textContent||null}))""")
            bad=[{"index":idx,"expected":b["latex"],"observed":v} for idx,(b,v) in enumerate(zip([b for b in blocks if b["type"]=="math"],actual)) if not v["svg"] or v["error"]]
            if bad:
                math_failures.append({"id":i,"stage":stage,"bad":bad})
                print("MATH FAILURE",json.dumps(math_failures[-1],ensure_ascii=False),flush=True)
                for x in bad:
                    detail=page.evaluate("""async latex=>{try{const node=await MathJax.tex2svgPromise(latex,{display:true});return {error:node.querySelector('[data-mml-node="merror"]')?.outerHTML||null,svg:!!node.querySelector('svg')}}catch(e){return {error:String(e)}}}""",x["expected"])
                    print("DIRECT MATH",json.dumps({"id":i,"stage":stage,"latex":x["expected"],"detail":detail},ensure_ascii=False),flush=True)
        figures=article.locator("figure")
        assert figures.count()==counts["figure"],("figure count",figures.count(),counts)
        for f in figures.all():
            img=f.locator("img")
            img.scroll_into_view_if_needed()
            img.evaluate("el=>el.decode()")
            assert img.evaluate("el=>el.naturalWidth>0&&el.naturalHeight>0")
        quiz=article.locator(".world526-quiz")
        assert quiz.count()==counts["quiz"],("quiz count",quiz.count(),counts)
        for node in quiz.all():
            node.locator("summary").click()
            assert node.locator("p").is_visible()
        return counts
    for i in ids:
        e=entries[i]
        stage='L1'
        page.evaluate('id=>WorldEncyclopedia.open(bridge,id,"2026-12-10")',i)
        d.locator("article.world526-article").wait_for(timeout=15000)
        assert d.locator('[data-level="L1"]').get_attribute("aria-pressed")=="true"
        verify_blocks([{"type":"figure"}]*len(e["learning_depth"]["L1"]["figures"]))
        stage='L2'
        d.locator('[data-level="L2"]').click()
        verify_blocks([{"type":"figure"}]*len(e["learning_depth"]["L2"]["figures"]))
        stage='L3'
        d.locator('[data-level="L3"]').click()
        blocks=[e["article"]["sections"][r["tab"]][r["index"]]["blocks"][b["index"]] for r in e["learning_depth"]["L3"]["chapters"] for b in r["blocks"]]
        counts=verify_blocks(blocks)
        assert d.locator("article.world526-article .world526-chapter").count()==20
        d.locator('[data-level="L4"]').click()
        assert d.get_by_role("tab").count()==4
        totals={"math":0,"figure":0,"quiz":0}
        for tab,label in zip(["basic","theory","evaluation","practice"],["基本解説","原理・数式","数値の評価","実務・資格"]):
            stage="L4/"+tab
            d.get_by_role("tab",name=label).click()
            assert d.locator("article.world526-article .world526-chapter").count()==5
            observed=verify_blocks([b for c in e["article"]["sections"][tab] for b in c["blocks"]])
            for k,v in observed.items(): totals[k]+=v
        results.append({"id":i,"revision":e["revision"],"depths":4,"tabs":4,"math":totals["math"],"figures":totals["figure"],"quizzes":totals["quiz"]})
        print("ITEM PASS" if not any(x["id"]==i for x in math_failures) else "ITEM MATH FAILURE",json.dumps(results[-1],ensure_ascii=False),flush=True)
        d.get_by_role("button",name="閉じる").click()
    assert not math_failures,math_failures
    assert not errors,errors
    assert not outside,outside
    browser.close()
print(json.dumps({"result":"PASS","items":results,"limitations":"isolated renderer; no live DB, production Pages, visual human review, or scientific proof"},ensure_ascii=False))
