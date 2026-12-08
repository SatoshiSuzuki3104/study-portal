"""Compare isolated world analysis images from two exact repository revisions."""

import argparse
import json
import os
from pathlib import Path

from bs4 import BeautifulSoup
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

VIEWPORTS = ((390, 844), (1200, 900))
CHANNEL_TOLERANCE = 16
PIXEL_RATIO_LIMIT = 0.001


def capture(browser, root, output):
    output.mkdir(parents=True, exist_ok=True)
    html = root / "技術資格 Study Portal Ver.2.6.html"
    document = BeautifulSoup(html.read_text(encoding="utf-8"), "html.parser")
    panes = [
        document.find(id=pid) for pid in ("diary418Pane", "world527LogPane", "world527StatsPane")
    ]
    assert all(panes), "Required world panes missing"
    markup = "<!doctype html><html><head></head><body>"
    markup += "".join(str(pane) for pane in panes) + "</body></html>"
    page = browser.new_page(viewport={"width": 1200, "height": 900}, device_scale_factor=1)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    url = "https://visual.nexus.test/study-portal/test.html"
    page.route("**/*", lambda route: route.abort())
    page.route(url, lambda route: route.fulfill(status=200, content_type="text/html", body=markup))
    page.goto(url)
    page.evaluate("""() => {
        Object.defineProperty(window,'localStorage',{value:{
            getItem:key=>key==='techStudyPortal.v2.config'
                ? JSON.stringify({url:'https://fixture.supabase.co',key:'sb_publishable_fixture'})
                : null, setItem:()=>{}
        }});
        Object.defineProperty(window,'indexedDB',{value:{open:()=>{throw Error('fixture storage')}}});
        window.__visualObservers=[];
        window.IntersectionObserver=class {
            constructor(callback){this.callback=callback;this.targets=new Set();
                window.__visualObservers.push(this)}
            observe(node){this.targets.add(node)}
            unobserve(node){this.targets.delete(node)}
            disconnect(){this.targets.clear()}
        };
        const rows=[];
        for(const [metric_id,values] of [['WX.01',[20,22,30]],['WX.02',[5,6,7]],
            ['WX.03',[12,14,16]]]){
            for(let i=0;i<3;i++){
                const local_date=['2024-02-28','2024-02-29','2024-03-01'][i];
                const source_id='om_archive',location_id='tsukamoto-grid:fixture',data_type='ANALYSIS';
                rows.push({record_id:metric_id+local_date,metric_id,local_date,source_id,
                    location_id,data_type,revision:1,payload:{metric_id,local_date,source_id,
                    location_id,data_type,canonical_unit:'℃',value_numeric:values[i],
                    fetched_at:'2024-03-02T00:00:00Z',location:{name:'模擬塚本'},extra:{}}});
            }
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
        page.add_script_tag(content=(root / name).read_text(encoding="utf-8"))
    page.add_style_tag(content=(root / "portal4.css").read_text(encoding="utf-8"))
    page.evaluate("""() => {
        document.documentElement.dataset.theme='light';
        document.body.classList.add('world527-stats-mode');
        for(const id of ['diary418Pane','world527LogPane','world527StatsPane'])
            document.getElementById(id).hidden=id!=='world527StatsPane';
        world500SetDate('2024-03-01', false);
        world527Enter('stats');
    }""")
    dashboard = page.locator("#world500Chart")
    selector = dashboard.get_by_label("分野", exact=True)
    categories = page.evaluate(
        "Array.from(new Set(WORLD500_CATALOG.filter(m => m.supported).map(m => m.category)))"
    )
    for category in sorted(categories):
        selector.select_option(category)
        card = dashboard.locator(".world500-chart-card").first
        card.wait_for(state="visible")
        for width, height in VIEWPORTS:
            page.set_viewport_size({"width": width, "height": height})
            card.screenshot(path=str(output / f"{category}-{width}.png"), animations="disabled")
    selector.select_option("WX")
    card = dashboard.locator('[data-chart-id="WX.01"]')
    card.evaluate("""node => {
        const observer=window.__visualObservers.find(item=>item.targets.has(node));
        if(!observer) throw Error('Missing visual observer');
        observer.callback([{target:node,isIntersecting:true}]);
    }""")
    card.locator("svg.world500-interactive-plot").wait_for(state="visible")
    for width, height in VIEWPORTS:
        page.set_viewport_size({"width": width, "height": height})
        card.screenshot(path=str(output / f"WX-populated-{width}.png"), animations="disabled")
    assert not errors, errors
    page.close()


def compare_image(baseline, candidate, diff_path):
    with Image.open(baseline) as before, Image.open(candidate) as after:
        before = before.convert("RGB")
        after = after.convert("RGB")
        if before.size != after.size:
            return {"status": "size_changed", "base_size": before.size, "head_size": after.size}
        difference = ImageChops.difference(before, after)
        red, green, blue = difference.split()
        maximum = ImageChops.lighter(ImageChops.lighter(red, green), blue)
        mask = maximum.point(lambda value: 255 if value > CHANNEL_TOLERANCE else 0)
        changed = mask.histogram()[255]
        total = before.width * before.height
        ratio = changed / total
        if changed:
            overlay = Image.composite(Image.new("RGB", after.size, "magenta"), after, mask)
            overlay.save(diff_path)
        return {
            "status": "changed" if ratio > PIXEL_RATIO_LIMIT else "within_tolerance",
            "changed_pixels": changed,
            "total_pixels": total,
            "ratio": ratio,
        }


def compare_sets(base, head, output):
    diff = output / "diff"
    diff.mkdir(parents=True, exist_ok=True)
    before = {path.name: path for path in base.glob("*.png")}
    after = {path.name: path for path in head.glob("*.png")}
    assert before and after, "Empty visual audit input"
    results = []
    for name in sorted(before.keys() | after.keys()):
        if name not in before:
            result = {"status": "added"}
        elif name not in after:
            result = {"status": "removed"}
        else:
            result = compare_image(before[name], after[name], diff / name)
        results.append({"image": name, **result})
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", type=Path, required=True)
    parser.add_argument("--head", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        capture(browser, args.base, args.output / "base")
        capture(browser, args.head, args.output / "head")
        browser.close()
    results = compare_sets(args.output / "base", args.output / "head", args.output)
    changed = [item for item in results if item["status"] != "within_tolerance"]
    report = {
        "scope": "isolated fixture, first card per category plus populated WX",
        "channel_tolerance": CHANNEL_TOLERANCE,
        "pixel_ratio_limit": PIXEL_RATIO_LIMIT,
        "review_required": len(changed),
        "images": results,
    }
    (args.output / "report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    summary = f"Visual review: {len(changed)} / {len(results)} images require review."
    print(summary)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with Path(os.environ["GITHUB_STEP_SUMMARY"]).open("a", encoding="utf-8") as file:
            file.write("## " + summary + "\n\n")
            for item in changed:
                file.write(f"- {item['image']}: {item['status']}\n")
    if args.strict and changed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
