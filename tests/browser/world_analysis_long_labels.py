"""Isolated real markup audit of long analysis series labels and layout."""

import argparse
import json
from pathlib import Path

from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
THEMES = ("light", "dark", "green", "sepia")
WIDTHS = ((320, 844), (390, 844), (768, 1024), (1200, 900))


def audit(browser, output):
    document = BeautifulSoup(
        (ROOT / "技術資格 Study Portal Ver.2.6.html").read_text(encoding="utf-8"), "html.parser"
    )
    panes = [
        document.find(id=pid) for pid in ("diary418Pane", "world527LogPane", "world527StatsPane")
    ]
    assert all(panes)
    styles = "".join(str(style) for style in document.head.find_all("style"))
    markup = '<!doctype html><html lang="ja"><head>' + styles + "</head><body>"
    markup += "".join(str(pane) for pane in panes) + "</body></html>"
    page = browser.new_page(viewport={"width": 1200, "height": 900}, device_scale_factor=1)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    url = "https://longtext.nexus.test/study-portal/test.html"
    page.route("**/*", lambda route: route.abort())
    page.route(url, lambda route: route.fulfill(status=200, content_type="text/html", body=markup))
    page.goto(url)
    page.evaluate("""() => {
        Object.defineProperty(window,'localStorage',{value:{
            getItem:key=>key==='techStudyPortal.v2.config'
                ? JSON.stringify({url:'https://fixture.supabase.co',key:'sb_publishable_fixture'})
                : null,setItem:()=>{}
        }});
        Object.defineProperty(window,'indexedDB',{value:{open:()=>{throw Error('fixture storage')}}});
        const rows=[];
        const model='長いモデル名・'.repeat(16)+'A'.repeat(120)+' <測定> & 未確認';
        window.__longModel=model;
        for(const [metric_id,values] of [['WX.01',[20,22,30]],['WX.02',[5,6,7]],
            ['WX.03',[12,14,16]]]){
            for(let i=0;i<3;i++){
                const local_date=['2024-02-28','2024-02-29','2024-03-01'][i];
                const source_id='om_archive',location_id='tsukamoto-grid:fixture',data_type='ANALYSIS';
                rows.push({record_id:metric_id+local_date,metric_id,local_date,source_id,
                    location_id,data_type,revision:1,payload:{metric_id,local_date,source_id,
                    location_id,data_type,canonical_unit:'℃',value_numeric:values[i],
                    fetched_at:'2024-03-02T00:00:00Z',location:{name:'模擬塚本'},extra:{model}}});
            }
        }
        // Duplicate the maximum-temperature series with distinct model provenance.
        for(const record of rows.filter(row=>row.metric_id==='WX.01')){
            rows.push({...record,record_id:record.record_id+'-alternate',
                payload:{...record.payload,extra:{model:'比較モデル'}}});
        }
        window.fetch=async url=>{
            const p=new URL(url).searchParams;
            const filter=p.get('metric_id')||'';
            const ids=filter.startsWith('in.(')&&filter.endsWith(')')
                ?filter.slice(4,-1).split(','):[];
            const kind=p.get('data_type');
            const data=rows.filter(r=>ids.includes(r.metric_id)&&(!kind||kind==='eq.'+r.data_type));
            return {ok:true,json:async()=>data};
        };
    }""")
    for name in ("world500-catalog.js", "world500.js"):
        page.add_script_tag(content=(ROOT / name).read_text(encoding="utf-8"))
    page.add_style_tag(content=(ROOT / "portal4.css").read_text(encoding="utf-8"))
    page.evaluate("""() => {
        document.body.classList.add('world527-stats-mode');
        for(const id of ['diary418Pane','world527LogPane','world527StatsPane'])
            document.getElementById(id).hidden=id!=='world527StatsPane';
        world500SetDate('2024-03-01', false);
        world527Enter('stats');
    }""")
    dashboard = page.locator("#world500Chart")
    dashboard.get_by_label("分野", exact=True).select_option("WX")
    card = dashboard.locator('[data-chart-id="WX.01"]')
    card.scroll_into_view_if_needed()
    card.locator("svg.world500-interactive-plot").wait_for(state="visible")
    assert not card.locator(".world500-chart-readout-values").is_visible()
    card.locator(".world500-chart-details-button").click()
    assert card.locator(".world500-chart-readout-values").is_visible()
    marker = page.evaluate("window.__longModel")
    assert marker in card.locator(".world500-chart-readout-values").inner_text()
    assert marker in card.locator(".world500-chart-legend").inner_text()
    results = []
    for theme in THEMES:
        page.evaluate("theme => document.documentElement.dataset.theme = theme", theme)
        for width, height in WIDTHS:
            page.set_viewport_size({"width": width, "height": height})
            measurements = card.evaluate("""root => {
                const checks=[];
                const selectors=[
                    '.world500-card-controls','.world500-card-status',
                    '.world500-chart-legend','.world500-chart-readout-values'
                ];
                for(const selector of selectors){
                    const node=root.querySelector(selector);
                    if(!node) throw Error('Missing '+selector);
                    checks.push({selector,client:node.clientWidth,scroll:node.scrollWidth});
                }
                checks.push({selector:'card',client:root.clientWidth,scroll:root.scrollWidth});
                return checks;
            }""")
            overflow = [item for item in measurements if item["scroll"] > item["client"] + 1]
            results.append(
                {"theme": theme, "width": width, "overflow": overflow, "checks": measurements}
            )
            if overflow:
                card.screenshot(path=str(output / f"{theme}-{width}.png"), animations="disabled")
    assert not errors, errors
    page.close()
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine", choices=("chromium", "webkit"), required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = getattr(playwright, args.engine).launch(headless=True)
        results = audit(browser, args.output)
        browser.close()
    failures = [entry for entry in results if entry["overflow"]]
    report = {"engine": args.engine, "conditions": results, "review_required": len(failures)}
    (args.output / "report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"Long-label layout ({args.engine}): {len(failures)} / {len(results)} require review")
    for entry in failures:
        print(entry)


if __name__ == "__main__":
    main()
