from pathlib import Path
import json, mimetypes, urllib.parse, re, shutil, subprocess
from playwright.sync_api import sync_playwright, expect
root=Path.cwd()
base=root/'base'
candidate=root/'candidate'
assert subprocess.check_output(['git','-C',str(base),'rev-parse','HEAD'],text=True).strip()=='db0ac8d72e55bb896e1c7fdee65448655d1fb74b'
assert subprocess.check_output(['git','-C',str(candidate),'rev-parse','HEAD'],text=True).strip()=='855c4260d5ead640dd1a2fe4ae6fc522a55fd6f4'
prefix=Path('assets/world-encyclopedia')
ids=[f'PWR.{n}' for n in range(21,26)]
entries={}
paths=[]
for mid in ids:
    paths.extend([prefix/'items'/f'{mid}.json',prefix/'status'/f'{mid}.json'])
    for sub in ['figures','notes']:
        paths.extend(p.relative_to(candidate) for p in (candidate/prefix/sub/mid).rglob('*') if p.is_file())
assert len(paths)==len(set(paths))==34
for p in paths:
    assert not (base/p).exists(),p
    dest=base/p
    dest.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(candidate/p,dest)
    assert subprocess.check_output(['git','hash-object',str(dest)],text=True).strip()==subprocess.check_output(['git','-C',str(candidate),'rev-parse',f'HEAD:{p.as_posix()}'],text=True).strip()
for mid in ids:
    entries[mid]=json.loads((base/prefix/'items'/f'{mid}.json').read_text())['items'][mid]
master=json.loads((base/'world500_catalog.json').read_text())['metrics']
cat=[m for m in master if m['id'] in ids]
origin='https://mock.nexus.test'
urlprefix='/study-portal/'
tabs=['基本解説','原理・数式','数値の評価','実務・資格']
keys=['basic','theory','evaluation','practice']
failures=[]
def test(page,mid,entry,errors):
    d=page.locator('.world523-dialog')
    page.evaluate('id=>WorldEncyclopedia.open(bridge,id,"2026-12-07")',mid)
    def verify(blocks=None,figs=None,paras=None):
        if blocks is None: blocks=[]
        if figs is None: figs=[b['id'] for b in blocks if b['type']=='figure']
        if paras is None: paras=[]
        formulas=sum(b['type']=='math' for b in blocks)
        prose=paras+[b['text'] for b in blocks if b['type'] in ('text','key')]
        formulas+=sum(len(re.findall(r'\\\(.*?\\\)|\\\[.*?\\\]',t,re.S)) for t in prose)
        art=d.locator('.world526-article')
        expect(art.locator('.world526-equation, .world526-inline')).to_have_count(formulas,timeout=12000)
        expect(art.locator('mjx-container svg')).to_have_count(formulas,timeout=20000)
        assert art.locator('[data-mml-node="merror"]').count()==0
        expect(art.locator('figure')).to_have_count(len(figs),timeout=12000)
        imgs=art.locator('figure img')
        expect(imgs).to_have_count(len(figs),timeout=12000)
        for idx, fid in enumerate(figs):
            image=imgs.nth(idx)
            expected=entry['article']['figures'][fid]['path']
            actual=image.get_attribute('src')
            assert actual and urllib.parse.unquote(urllib.parse.urlparse(actual).path).endswith('/'+expected), (fid,actual,expected)
            image.evaluate("(im)=>{im.loading='eager';im.scrollIntoView({block:'center'});}")
            state=image.evaluate("""async im=>{const result=await Promise.race([im.decode().then(()=>({ok:true}),e=>({ok:false,error:String(e)})),new Promise(resolve=>setTimeout(()=>resolve({ok:false,error:'decode timeout'}),8000))]);return {...result,src:im.src,currentSrc:im.currentSrc,complete:im.complete,width:im.naturalWidth,height:im.naturalHeight,connected:im.isConnected}}""")
            print('IMAGE DECODE',mid,fid,state,flush=True)
            assert state['ok'] and state['connected'] and state['width']>0 and state['height']>0, state
        quizzes=[b for b in blocks if b['type']=='quiz']
        expect(art.locator('.world526-quiz')).to_have_count(len(quizzes))
        for i,b in enumerate(quizzes):
            q=art.locator('.world526-quiz').nth(i)
            expect(q.locator('summary')).to_contain_text(b['question'])
            q.locator('summary').evaluate('(s)=>s.click()')
            expect(q.locator('p')).to_have_text(b['answer'])
            assert q.evaluate('(el)=>el.open')
        assert not errors, errors
        return formulas,len(figs),len(quizzes)
    counts=[]
    for level in ['L1','L2','L3']:
        btn=d.locator(f'[data-level="{level}"]')
        expect(btn).to_be_enabled(timeout=12000)
        print('STAGE',mid,level,flush=True)
        btn.click()
        expect(btn).to_have_attribute('aria-pressed','true')
        data=entry['learning_depth'][level]
        if level=='L3':
            blocks=[entry['article']['sections'][c['tab']][c['index']]['blocks'][b['index']] for c in data['chapters'] for b in c['blocks']]
            counts.append((level,verify(blocks=blocks)))
        else:
            counts.append((level,verify(figs=data['figures'],paras=data['paragraphs'])))
    d.locator('[data-level="L4"]').click()
    expect(d.get_by_role('tab')).to_have_count(4)
    for tab,key in zip(tabs,keys):
        print('STAGE',mid,key,flush=True)
        d.get_by_role('tab',name=tab,exact=True).click()
        art=d.locator('.world526-article')
        expect(art.locator('.world526-chapter')).to_have_count(len(entry['article']['sections'][key]))
        blocks=[b for s in entry['article']['sections'][key] for b in s['blocks']]
        counts.append((key,verify(blocks=blocks)))
    d.get_by_role('button',name='閉じる',exact=True).click()
    print('PASS',mid,counts,flush=True)
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
    for width,height in [(1440,900),(820,1180),(390,844)]:
        for mid in ids:
            page=browser.new_page(viewport={'width':width,'height':height})
            errors=[]
            page.on('pageerror',lambda e: errors.append(str(e)))
            page.on('response',lambda response: print('IMAGE HTTP',response.status,response.url,flush=True) if '/figures/PWR.' in response.url else None)
            page.on('requestfailed',lambda request: print('IMAGE REQUEST FAILED',request.url,request.failure,flush=True) if '/figures/PWR.' in request.url else None)
            def route(q):
                u=urllib.parse.urlparse(q.request.url)
                if u.netloc!='mock.nexus.test':
                    return q.abort()
                rel=urllib.parse.unquote(u.path).removeprefix(urlprefix)
                if rel=='test.html':
                    return q.fulfill(status=200,content_type='text/html',body='<html><body></body></html>')
                path=base/rel
                if path.is_file() and path.resolve().is_relative_to(base.resolve()):
                    return q.fulfill(status=200,content_type=mimetypes.guess_type(path.name)[0] or 'application/octet-stream',body=b'' if q.request.method=='HEAD' else path.read_bytes())
                return q.fulfill(status=404,body='')
            page.route('**/*',route)
            try:
                page.goto(origin+urlprefix+'test.html')
                page.evaluate("""()=>{const stores=new Map();Object.defineProperty(window,'caches',{configurable:true,value:{open:async name=>{if(!stores.has(name))stores.set(name,new Map());const m=stores.get(name);return {match:async k=>m.get(k)?.clone(),put:async(k,r)=>m.set(k,r.clone())}}}})}""")
                page.add_script_tag(content=(base/'world-encyclopedia.js').read_text())
                page.evaluate("""catalog=>{window.bridge={catalog,groups:{PWR:'電力'},metric:id=>catalog.find(x=>x.id===id),records:()=>[],study:()=>({}),saveStudy:async()=>{},qualifications:()=>[],missing:()=> '未取得',periodic:()=>false,icon:()=>null}}""",cat)
                test(page,mid,entries[mid],errors)
                print('VIEWPORT PASS',width,height,mid,flush=True)
            except Exception as e:
                failures.append((width,height,mid,str(e)))
                print('FAIL',width,height,mid,str(e),flush=True)
                print('DIAGNOSTIC DOM',page.locator('.world523-dialog .world526-article figure').evaluate_all("nodes=>nodes.map(f=>({text:f.innerText,imgs:[...f.querySelectorAll('img')].map(i=>({src:i.src,complete:i.complete,width:i.naturalWidth}))}))"),flush=True)
                raise
            finally:
                page.close()
    browser.close()
assert not failures,failures
print('PASS: 15 real article/viewport combinations, 4 depth levels, 4 tabs, MathJax SVG, figure image decode, quiz answers. Isolated local fixture origin; no production or device guarantee.')
