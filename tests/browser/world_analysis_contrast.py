"""Read-only contrast audit of actual analysis styles in an isolated weather fixture."""

import argparse
import json
import os
from pathlib import Path
import re
import unittest

from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
THEMES = ("light", "dark", "green", "sepia")
WIDTHS = ((390, 844), (768, 1024), (1200, 900))


def parse_color(value):
    match = re.fullmatch(
        r"rgba?\(\s*(\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?)(?:,\s*(\d+(?:\.\d+)?))?\s*\)",
        value,
    )
    if not match:
        return None
    red, green, blue = (float(channel) / 255 for channel in match.groups()[:3])
    alpha = float(match.group(4)) if match.group(4) is not None else 1
    return red, green, blue, alpha


def composite(front, back):
    alpha = front[3]
    return tuple(front[index] * alpha + back[index] * (1 - alpha) for index in range(3)) + (1,)


def luminance(color):
    def linear(channel):
        return channel / 12.92 if channel <= 0.04045 else ((channel + 0.055) / 1.055) ** 2.4

    return sum(
        weight * linear(channel) for weight, channel in zip((0.2126, 0.7152, 0.0722), color[:3])
    )


def contrast(foreground, background):
    visible = composite(foreground, background)
    bright, dark = sorted((luminance(visible), luminance(background)), reverse=True)
    return (bright + 0.05) / (dark + 0.05)


def evaluate_sample(sample):
    if sample["unsupported"]:
        return {**sample, "status": "unmeasured", "reason": sample["unsupported"]}
    foreground = parse_color(sample["color"])
    layers = [parse_color(value) for value in sample["backgrounds"]]
    if foreground is None or not layers or any(layer is None for layer in layers):
        return {**sample, "status": "unmeasured", "reason": "unsupported color"}
    if layers[-1][3] != 1:
        return {**sample, "status": "unmeasured", "reason": "no opaque background"}
    background = layers[-1]
    for layer in reversed(layers[:-1]):
        background = composite(layer, background)
    ratio = contrast(foreground, background)
    large = sample["size"] >= 24 or (sample["size"] >= 56 / 3 and sample["weight"] >= 700)
    minimum = 3 if large or sample.get("role") == "series_marker" else 4.5
    return {
        **sample,
        "ratio": ratio,
        "minimum": minimum,
        "status": "pass" if ratio >= minimum else "review",
    }


class ContrastTests(unittest.TestCase):
    def test_reference_values(self):
        black = parse_color("rgb(0, 0, 0)")
        white = parse_color("rgb(255, 255, 255)")
        self.assertAlmostEqual(contrast(black, white), 21)
        self.assertAlmostEqual(contrast(white, white), 1)
        self.assertLess(contrast(parse_color("rgba(0, 0, 0, 0.1)"), white), 4.5)

    def test_threshold_and_unmeasured(self):
        sample = {
            "color": "rgb(128, 128, 128)",
            "backgrounds": ["rgba(0, 0, 0, 0)", "rgb(255, 255, 255)"],
            "size": 16,
            "weight": 400,
            "unsupported": "",
        }
        self.assertEqual(evaluate_sample(sample)["status"], "review")
        self.assertEqual(evaluate_sample({**sample, "size": 24})["status"], "pass")
        marker = evaluate_sample({**sample, "role": "series_marker"})
        self.assertEqual(marker["minimum"], 3)
        self.assertEqual(marker["status"], "pass")
        faint = evaluate_sample({**sample, "role": "series_marker", "color": "rgb(200, 200, 200)"})
        self.assertEqual(faint["status"], "review")
        self.assertEqual(
            evaluate_sample({**sample, "unsupported": "gradient"})["status"], "unmeasured"
        )


def audit(browser):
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
    url = "https://contrast.nexus.test/study-portal/test.html"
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
    results = []
    for theme in THEMES:
        page.evaluate("theme => document.documentElement.dataset.theme = theme", theme)
        for width, height in WIDTHS:
            page.set_viewport_size({"width": width, "height": height})
            samples = card.evaluate("""root => {
                const nodes=[root,...root.querySelectorAll('*')];
                const result=[];
                for(const node of nodes){
                    if(node.closest('svg,option,[hidden]') || node.matches(':disabled')) continue;
                    if(!node.getClientRects().length) continue;
                    const style=getComputedStyle(node);
                    if(style.visibility!=='visible') continue;
                    const text=node.tagName==='SELECT'
                        ?node.selectedOptions[0]?.textContent
                        :Array.from(node.childNodes).filter(n=>n.nodeType===3)
                            .map(n=>n.textContent).join(' ').trim();
                    if(!text) continue;
                    // Only the actual series swatches, not arbitrary circle glyphs.
                    const parent=node.parentElement;
                    const adjacent=Array.from(parent?.childNodes||[]).some(other=>
                        other!==node && (other.textContent||'').trim() &&
                        !['INPUT','SELECT','BUTTON'].includes(other.nodeName));
                    const seriesContext=node.closest('.world500-chart-legend,.world500-chart-readout-values') ||
                        (parent?.matches('label') && parent.querySelector('input[type=checkbox]') &&
                         parent.closest('details'));
                    const role=node.tagName==='SPAN' && text==='●' && node.style.color &&
                        adjacent && seriesContext ? 'series_marker' : 'text';
                    const backgrounds=[];
                    let unsupported='';
                    let opaque=false;
                    for(let ancestor=node;ancestor;ancestor=ancestor.parentElement){
                        const css=getComputedStyle(ancestor);
                        if(Number(css.opacity)!==1) unsupported='opacity';
                        if(css.mixBlendMode!=='normal'||css.filter!=='none') unsupported='blend/filter';
                        if(!opaque){
                            if(css.backgroundImage!=='none') unsupported='background image/gradient';
                            const value=css.backgroundColor;
                            backgrounds.push(value);
                            opaque=value.startsWith('rgb(') ||
                                /^rgba\\([^)]*,\\s*1\\)$/.test(value);
                        }
                    }
                    result.push({text:text.slice(0,160),tag:node.tagName,role,
                        classes:typeof node.className==='string'?node.className:'',
                        color:style.color,backgrounds,unsupported,
                        size:parseFloat(style.fontSize),weight:parseInt(style.fontWeight,10)||400});
                }
                return result;
            }""")
            assert samples, (theme, width, "No samples")
            results.append(
                {
                    "theme": theme,
                    "width": width,
                    "samples": [evaluate_sample(sample) for sample in samples],
                }
            )
    assert not errors, errors
    page.close()
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine", choices=("chromium", "webkit"), default="chromium")
    parser.add_argument("--output", type=Path)
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        suite = unittest.defaultTestLoader.loadTestsFromTestCase(ContrastTests)
        if not unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful():
            raise SystemExit(1)
        return
    if args.output is None:
        parser.error("--output is required")
    with sync_playwright() as playwright:
        browser = getattr(playwright, args.engine).launch(headless=True)
        results = audit(browser)
        browser.close()
    totals = {status: 0 for status in ("pass", "review", "unmeasured")}
    by_role = {role: dict.fromkeys(totals, 0) for role in ("text", "series_marker")}
    for group in results:
        for sample in group["samples"]:
            totals[sample["status"]] += 1
            by_role[sample["role"]][sample["status"]] += 1
    assert all(sum(counts.values()) for counts in by_role.values()), "Expected text and markers"
    assert totals["pass"] + totals["review"] > 0, "No measurable contrast samples"
    report = {
        "engine": args.engine,
        "scope": "populated WX.01 HTML text and adjacent series markers",
        "by_role": by_role,
        "totals": totals,
        "groups": results,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    summary = f"Contrast audit ({args.engine}): {totals}"
    print(summary)
    print(f"Contrast by role: {by_role}")
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with Path(os.environ["GITHUB_STEP_SUMMARY"]).open("a", encoding="utf-8") as file:
            file.write("## " + summary + "\n\n")
            file.write(f"By role: `{by_role}`\n\n")
            file.write("Review-only; not a WCAG conformance certification.\n")


if __name__ == "__main__":
    main()
