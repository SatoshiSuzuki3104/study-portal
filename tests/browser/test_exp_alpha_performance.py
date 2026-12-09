"""Measure isolated real DOM operations, including synthetic host projection."""

import json
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PREFIX = "https://alpha-performance.fixture.test/"
MODULE_DIR = ROOT / "frontend" / "expansion" / "knowledge"

MEASURE = """
async count => {
  const {createAlphaRuntime} = await import('/alpha-runtime.mjs');
  const rows = Array.from({length:count}, (_, i) => ({
    k:'q'+i, due:'2026-12-09', weak:i%3===0
  }));
  const root = document.querySelector('#knowledge');
  const recall = document.querySelector('#recall');
  const runtime = createAlphaRuntime({
    context:() => ({scope:'fixture'}),
    today:() => '2026-12-09',
    study:{
      reviewRows:() => rows,
      learn:() => ({topics:['電力','気温']}),
      label:k => '電力設備 '+k,
      navigate:() => true
    },
    paper:{rows:() => []}
  });
  const start = performance.now();
  const knowledgePanel = await runtime.mount('knowledge',root);
  const recallPanel = await runtime.mount('recall',recall);
  void recall.offsetHeight;
  const mount = performance.now()-start;
  root.querySelector('input').value='電力';
  const metrics = {search:[], recall:[], related:[]};
  const measure = (key, fn, element, record) => {
    const begin=performance.now();
    fn();
    void element.offsetHeight;
    const elapsed=performance.now()-begin;
    if(record) metrics[key].push(elapsed);
  };
  for(let i=0;i<23;i++){
    const record=i>=3;
    measure('search',knowledgePanel.refresh,root,record);
    const related=[...root.querySelectorAll('button')].find(b=>b.textContent==='関連知識');
    if(!related) throw Error('missing results');
    measure('related',()=>related.click(),root,record);
    measure('recall',recallPanel.refresh,recall,record);
    if(!root.textContent.includes(count+'件')) throw Error('wrong search count');
    if(!recall.textContent.includes(count+'件')) throw Error('wrong recall count');
    if(root.querySelectorAll('svg line').length!==12) throw Error('wrong graph bound');
    if(recall.querySelectorAll('button').length!==31) throw Error('wrong recall bound');
  }
  const summarize = values => {
    const sorted=[...values].sort((a,b)=>a-b);
    const round=x=>Math.round(x*100)/100;
    return {p50:round((sorted[9]+sorted[10])/2),p95:round(sorted[18]),max:round(sorted[19])};
  };
  runtime.dispose();
  if(root.childNodes.length||recall.childNodes.length) throw Error('residual DOM');
  return {count,mount,iterations:20,...Object.fromEntries(Object.entries(metrics).map(
    ([key,values])=>[key,summarize(values)]
  ))};
}
"""


def run(browser, width, count):
    page = browser.new_page(viewport={"width": width, "height": 850})
    external = []
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def handle(route):
        url = route.request.url
        if url == PREFIX:
            route.fulfill(
                content_type="text/html",
                body=(
                    '<meta name="viewport" content="width=device-width,initial-scale=1">'
                    '<section id="knowledge"></section><section id="recall"></section>'
                ),
            )
            return
        if url.startswith(PREFIX):
            path = MODULE_DIR / url.removeprefix(PREFIX)
            if path.parent == MODULE_DIR and path.suffix == ".mjs" and path.is_file():
                route.fulfill(content_type="text/javascript", body=path.read_text("utf-8"))
                return
        external.append(url)
        route.abort()

    page.route("**/*", handle)
    try:
        page.goto(PREFIX)
        result = page.evaluate(MEASURE, count)
        assert not external, external
        assert not errors, errors
        print("ALPHA_PERF " + json.dumps({"width": width, **result}, ensure_ascii=False))
    finally:
        page.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        try:
            for width in (390, 1440):
                for count in (1000, 5000, 10000):
                    run(browser, width, count)
        finally:
            browser.close()
