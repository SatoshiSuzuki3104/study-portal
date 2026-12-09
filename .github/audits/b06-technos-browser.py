from pathlib import Path
import json, mimetypes, urllib.parse
from playwright.sync_api import sync_playwright
R=Path.cwd()
B=R/"assets/world-encyclopedia"
ids=[f"LAB.{i:02}" for i in range(1,9)]
master=json.loads((R/"world500_catalog.json").read_text())["metrics"]
catalog=[m for m in master if m["id"] in ids]
assert len(catalog)==8
prefix="/study-portal/"
origin="https://mock.nexus.test"
def route(q):
    u=urllib.parse.urlparse(q.request.url)
    path=urllib.parse.unquote(u.path).removeprefix(prefix)
    if path=="test.html":
        return q.fulfill(status=200,content_type="text/html",body="<html><body></body></html>")
    p=R/path
    if p.is_file():
        return q.fulfill(status=200,content_type=mimetypes.guess_type(p.name)[0] or "application/octet-stream",body=b"" if q.request.method=="HEAD" else p.read_bytes())
    return q.fulfill(status=404,body="")
def blocks_counts(blocks):
    return [sum(b["type"]==t for b in blocks) for t in ("figure","math","quiz")]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=["--no-sandbox"])
    for width,height in [(1440,900),(820,1180),(390,844)]:
        page=browser.new_page(viewport={"width":width,"height":height})
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.route("**/*",lambda q:q.abort())
        page.route(origin+"/**",route)
        page.goto(origin+prefix+"test.html")
        page.add_script_tag(content=(R/"world-encyclopedia.js").read_text())
        page.evaluate("""catalog=>{window.bridge={catalog,groups:{LAB:'労働・雇用'},metric:id=>catalog.find(x=>x.id===id),records:()=>[],study:()=>({}),saveStudy:async()=>{},qualifications:()=>[],missing:()=> '未取得',periodic:()=>false,icon:()=>null}}""",catalog)
        d=page.locator(".world523-dialog")
        for mid in ids:
            e=json.loads((B/"items"/(mid+".json")).read_text())["items"][mid]
            page.evaluate('id=>WorldEncyclopedia.open(bridge,id,"2026-12-09")',mid)
            article=d.locator(".world526-article")
            article.wait_for(timeout=20000)
            def verify(expected,heading,kicker=False):
                title=article.locator(".world526-kicker").filter(has_text=heading) if kicker else article.get_by_role("heading",name=heading,exact=True)
                title.wait_for(timeout=15000)
                assert title.inner_text()==heading,(mid,width,"title mismatch",heading,title.inner_text())
                assert article.locator("figure").count()==expected[0],(mid,width,heading,"figures")
                if expected[1] is not None:
                    assert article.locator(".world526-equation").count()==expected[1],(mid,width,heading,"equations")
                if expected[2] is not None:
                    assert article.locator(".world526-quiz").count()==expected[2],(mid,width,heading,"quizzes")
                images=article.locator("figure img")
                assert images.count()==expected[0],(mid,width,heading,"image nodes")
                for im in images.all():
                    im.evaluate("(el)=>{el.loading='eager'}")
                    im.scroll_into_view_if_needed()
                    im.evaluate("el=>el.decode()")
                    assert im.evaluate("el=>el.complete&&el.naturalWidth>0&&el.naturalHeight>0"),(mid,width,heading,"decode")
                assert d.evaluate("(el)=>el.getBoundingClientRect().width<=innerWidth+1"),(mid,width,"dialog width")
            for lv,label in [("L1","30秒で理解"),("L2","3分で理解"),("L3","15分で学習")]:
                button=d.locator(f'[data-level="{lv}"]')
                button.click()
                depth=e["learning_depth"][lv]
                if lv=="L3":
                    bl=[e["article"]["sections"][r["tab"]][r["index"]]["blocks"][b["index"]] for r in depth["chapters"] for b in r["blocks"]]
                    expected=blocks_counts(bl)
                else:
                    expected=[len(depth["figures"]),None,None]
                verify(expected,label+" ｜ "+e["title_ja"])
            print(f"PASS {mid} {width}x{height} L1-L3",flush=True)
            d.locator('[data-level="L4"]').click()
            assert d.get_by_role("tab").count()==4
            for key,label in [("basic","基本解説"),("theory","原理・数式"),("evaluation","数値の評価"),("practice","実務・資格")]:
                d.get_by_role("tab",name=label).click()
                expected=blocks_counts([b for s in e["article"]["sections"][key] for b in s["blocks"]])
                verify(expected,e["article"]["title"] if key=="basic" else e["title_ja"]+" ｜ "+label,kicker=key!="basic")
                assert article.locator(".world526-chapter > h3").all_text_contents()==[s["title"] for s in e["article"]["sections"][key]],(mid,width,key,"chapter titles")
                if expected[2]:
                    q=article.locator(".world526-quiz").first
                    q.locator("summary").click()
                    assert q.evaluate("el=>el.open")
                print(f"PASS {mid} {width}x{height} {key} chapter titles, block counts and image decode",flush=True)
            print(f"PASS {mid} {width}x{height} 4 levels 4 tabs real SVG decoding",flush=True)
            d.get_by_role("button",name="閉じる").click()
        assert not errors,errors
        page.close()
    browser.close()
print("PASS 24 metric/viewport pairs; no external network, actual browser rendering of repository images; equation containers only")
