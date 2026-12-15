"""Compare isolated world analysis images from two exact repository revisions."""

import argparse
import json
import os
from pathlib import Path

from bs4 import BeautifulSoup
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

VIEWPORTS = ((390, 844), (768, 1024), (1200, 900))
THEMES = ("light", "dark", "green", "sepia")
ENGINES = ("chromium", "webkit")
CHANNEL_TOLERANCE = 16
PIXEL_RATIO_LIMIT = 0.001


def capture_chart_layers(page, output, theme, expect_layers):
    """Exercise the real chart renderer with synthetic, aligned observations."""
    geometry = page.evaluate("""() => {
        const api = window.__chartLayerFixture;
        const card = api.makeCards().find(card => card.id === 'WX.01');
        const metric = card.metrics[0];
        const dates = Array.from({length: 6}, (_, i) => '2024-02-' + (21 + i));
        const source_id = 'om_archive', data_type = 'ANALYSIS';
        const record = (local_date, value, location, status, unit) => {
            const ids = { metric_id: metric.id, source_id, local_date, data_type,
                location_id: 'tsukamoto-grid:' + location };
            const valid_from = new Date(local_date + 'T00:00:00Z');
            return {...ids, revision: 1, payload: {...ids, canonical_unit: unit,
                value_numeric: value, fetched_at: '2024-02-27T00:00:00Z',
                status, location: {name: '模擬地点 ' + location},
                valid_from: valid_from.toISOString(),
                valid_to: new Date(+valid_from + 864e5).toISOString(), extra: {}}};
        };
        const specs = [
            [0, 12, null, 3, null, 11],
            [10, 3, 8, 6, 6, 4],
            [6, 6, 6, 6, 6, 6]
        ];
        const rows = specs.flatMap((series, i) => series.map((value, j) =>
            record(dates[j], value, i, value === null
                ? (j === 4 ? 'NOT_APPLICABLE' : 'MISSING') : 'OK', metric.unit)));
        for (const row of rows) {
            if (row.payload.value_numeric === null) row.payload.value_text = '—';
        }
        const result = document.createElement('section');
        result.id = 'chart-layer-visual';
        result.className = 'world500-chart-card';
        document.getElementById('world500Chart').append(result);
        const layers = (data, node) => api.draw(node,
            api.collectSeries(data, card, data_type), card, dates[0], dates.at(-1), true, () => {});
        layers(rows, result);
        const mismatch = document.createElement('section');
        const mixedUnits = rows.map(row => row.location_id.endsWith(':2')
            ? {...row, payload: {...row.payload, canonical_unit: 'm'}} : row);
        layers(mixedUnits, mismatch);
        const fills = [...result.querySelectorAll('.nexus-chart-between')];
        const gaps = [...result.querySelectorAll('.nexus-chart-missing')];
        return {
            fillCount: fills.length,
            gapCount: gaps.length,
            gapMoves: (gaps[0]?.getAttribute('d').match(/M/g) || []).length,
            gapLegend: result.textContent.includes('灰色の破線'),
            protected: fills.every(fill => getComputedStyle(fill).pointerEvents === 'none'
                && getComputedStyle(fill).fillOpacity === '0.14'),
            mismatch: mismatch.querySelectorAll('.nexus-chart-between').length,
            background: getComputedStyle(result.querySelector('svg')).backgroundImage,
        };
    }""")
    if expect_layers:
        assert geometry["fillCount"] >= 2, geometry
        assert geometry["gapCount"] == geometry["gapMoves"] == 1, geometry
        assert geometry["gapLegend"] and geometry["protected"], geometry
    else:
        assert geometry["fillCount"] == geometry["gapCount"] == 0, geometry
        assert not geometry["gapLegend"], geometry
    assert geometry["mismatch"] == 0 and "linear-gradient" in geometry["background"], geometry
    card = page.locator("#chart-layer-visual")
    evidence = output.parent / "chart-layers"
    evidence.mkdir(parents=True, exist_ok=True)
    for width, height in VIEWPORTS:
        page.set_viewport_size({"width": width, "height": height})
        assert card.evaluate("node => node.scrollWidth <= node.clientWidth + 1")
        card.screenshot(
            path=str(evidence / f"{output.name}-{theme}-chart-layers-{width}.png"),
            animations="disabled",
        )
    card.evaluate("node => node.remove()")


def verify_observation_layers(page):
    """Check the candidate's real validation, chart rendering and viewport layout."""
    result = page.evaluate("""() => {
        const api = window.__chartLayerFixture;
        const source_id = 'om_archive', location_id = 'synthetic-station', data_type = 'ANALYSIS';
        const node = document.createElement('section');
        node.id = 'observation-layer-contract';
        node.className = 'world500-chart-card';
        document.getElementById('world500Chart').append(node);
        const record = (metric, local_date, value_numeric, extra, status = 'OK') => {
            const ids = {metric_id: metric.id, source_id, location_id, data_type, local_date};
            return {...ids, payload: {...ids, extra, status, value_numeric,
                canonical_unit: metric.unit, fetched_at: '2025-01-01T00:00:00Z'}};
        };
        const draw = (card, rows) => {
            node.replaceChildren();
            const series = api.collectSeries(rows, card, data_type);
            api.draw(node, series, card, rows[0].local_date, rows.at(-1).local_date, true, () => {});
            return {
                fill: node.querySelectorAll('.nexus-chart-between').length,
                gap: node.querySelectorAll('.nexus-chart-missing').length,
                markers: node.querySelectorAll('svg title').length,
                values: series.flatMap(s => [...s.values.values()]),
                legend: node.textContent.includes('系列間の着色なし'),
            };
        };
        const water = api.makeCards().find(c => c.id === 'RIV.01');
        const metric = water.metrics[0];
        const waterRows = (datum) => ['2024-02-28', '2024-02-29'].flatMap((date, i) => [
            record(metric, date, i, {model: 'a', datum: '模擬観測零点'}),
            record(metric, date, i + 3, {model: 'b', datum}),
        ]);
        const waterResults = ['模擬観測零点', '別の零点', undefined]
            .map(datum => draw(water, waterRows(datum)));
        const periodResults = [];
        for (const [period, dates] of [
            ['month', ['2024-01-01','2024-02-01','2024-03-01','2024-04-01']],
            ['year', ['2022-01-01','2023-01-01','2024-01-01','2025-01-01']],
        ]) {
            const card = api.makeCards().find(c => c.period === period && c.style === 'line');
            const m = card.metrics[0];
            const row = (i, value, status) => record(m,
                new Date(Date.parse(dates[i + 1]) - 864e5).toISOString().slice(0, 10), value, {
                    period_type: period, period_start: dates[i], period_end_exclusive: dates[i + 1]
                }, status);
            const a = row(0, 0, 'OK'), b = row(2, 5, 'OK');
            const blocked = ['NOT_APPLICABLE','NOT_PUBLISHED','FETCH_FAILED'].map(
                status => draw(card, [a, row(1, null, status), b]).gap);
            blocked.push(draw(card, [a, b]).gap);
            periodResults.push({period, blocked, missing: draw(card, [a, row(1, null, 'MISSING'), b])});
        }
        return {waterResults, periodResults};
    }""")
    same, different, unknown = result["waterResults"]
    assert same["fill"] == 1, result
    for blocked in (different, unknown):
        assert blocked["fill"] == 0 and blocked["legend"], result
        assert blocked["values"] == same["values"] and blocked["markers"] == same["markers"], result
    for period in result["periodResults"]:
        assert period["blocked"] == [0, 0, 0, 0] and period["missing"]["gap"] == 1, period
        assert period["missing"]["values"] == [0, 5], period
    card = page.locator("#observation-layer-contract")
    for width, height in VIEWPORTS:
        page.set_viewport_size({"width": width, "height": height})
        assert card.evaluate("node => node.scrollWidth <= node.clientWidth + 1"), width
    card.evaluate("node => node.remove()")


def capture(browser, root, output, theme):
    output.mkdir(parents=True, exist_ok=True)
    html = root / "技術資格 Study Portal Ver.2.6.html"
    document = BeautifulSoup(html.read_text(encoding="utf-8"), "html.parser")
    panes = [
        document.find(id=pid) for pid in ("diary418Pane", "world527LogPane", "world527StatsPane")
    ]
    assert all(panes), "Required world panes missing"
    styles = "".join(str(style) for style in document.head.find_all("style"))
    markup = f'<!doctype html><html lang="ja" data-theme="{theme}"><head>'
    markup += styles + "</head><body>"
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
    for name in ("chart-layers.js", "world500-catalog.js", "world500.js"):
        script = root / name
        if script.is_file() or name != "chart-layers.js":
            content = script.read_text(encoding="utf-8")
            if name == "world500.js":
                anchor = "  return {\n    makeCards,\n"
                assert content.count(anchor) == 1
                content = content.replace(
                    anchor, "  return {\n    draw,\n    makeCards,\n"
                ).replace(
                    "  function chart() {",
                    "  window.__chartLayerFixture = observationDashboard;\n  function chart() {",
                    1,
                )
            page.add_script_tag(content=content)
    page.add_style_tag(content=(root / "portal4.css").read_text(encoding="utf-8"))
    page.evaluate("""() => {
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
    palette = page.evaluate("""() => {
        const style=getComputedStyle(document.documentElement);
        return ['--bg','--panel','--txt'].map(key=>style.getPropertyValue(key).trim());
    }""")
    assert all(palette), (theme, palette)
    overflow = []

    def save(card, name):
        for width, height in VIEWPORTS:
            page.set_viewport_size({"width": width, "height": height})
            filename = f"{theme}-{name}-{width}.png"
            if card.evaluate("node => node.scrollWidth > node.clientWidth + 1"):
                overflow.append(filename)
            card.screenshot(path=str(output / filename), animations="disabled")

    for category in sorted(categories):
        selector.select_option(category)
        select_all = dashboard.get_by_role("button", name="表示候補をすべて選択", exact=True)
        if select_all.count():
            select_all.click()
        card = dashboard.locator(".world500-chart-card").first
        card.wait_for(state="visible")
        save(card, category)
    selector.select_option("WX")
    card = dashboard.locator('[data-chart-id="WX.01"]')
    card.evaluate("""node => {
        const observer=window.__visualObservers.find(item=>item.targets.has(node));
        if(!observer) throw Error('Missing visual observer');
        observer.callback([{target:node,isIntersecting:true}]);
    }""")
    card.locator("svg.world500-interactive-plot").wait_for(state="visible")
    save(card, "WX-populated")
    capture_chart_layers(page, output, theme, (root / "chart-layers.js").is_file())
    if output.name == "head" and theme == "light":
        verify_observation_layers(page)
    assert not errors, errors
    page.close()
    return {"palette": palette, "overflow": overflow, "categories": sorted(categories)}


def capture_mode_styles(browser, markup_root, style_root, themes):
    """Compare real workspace markup and all touched layout properties without network state."""
    entry = "技術資格 Study Portal Ver.2.6.html"
    markup = BeautifulSoup((markup_root / entry).read_text(encoding="utf-8"), "html.parser")
    style_document = BeautifulSoup((style_root / entry).read_text(encoding="utf-8"), "html.parser")
    styles = "".join(str(style) for style in style_document.head.find_all("style"))
    layout = markup.select_one(".layout")
    assert layout is not None
    for script in layout.find_all("script"):
        script.decompose()
    modes = (
        ("", None),
        ("paper-mode", "paperPane"),
        ("practice-mode", "practicePane"),
        ("text-mode", "text417Pane"),
        ("diary-mode", "diary418Pane"),
        ("memory-mode", "memoryPane"),
        ("world527-log-mode", "world527LogPane"),
        ("world527-stats-mode", "world527StatsPane"),
    )
    page = browser.new_page()
    page.route("**/*", lambda route: route.abort())
    page.set_content(
        "<!doctype html><html lang='ja'><head>" + styles + "</head><body>" + str(layout)
    )
    page.add_style_tag(content=(style_root / "portal4.css").read_text(encoding="utf-8"))
    results = {}
    for theme in themes:
        for width in (320, 390, 560, 680, 768, 1200, 1440):
            page.set_viewport_size({"width": width, "height": 900})
            for mode, pane in modes:
                results[(theme, width, mode)] = page.evaluate(
                    """([theme, mode, pane]) => {
                    document.documentElement.dataset.theme = theme;
                    document.body.className = mode;
                    const main = document.querySelector('main');
                    const workspace = pane ? document.getElementById(pane) : main;
                    if (!workspace) throw Error('Missing workspace '+pane);
                    const hidden = workspace.hidden;
                    workspace.hidden = false;
                    const fixture = document.createElement('section');
                    fixture.className = 'card';
                    fixture.innerHTML = '<h2>見出し</h2><div class="card"><h3>比較</h3>'
                        + '<input><button class="world500-ai-button">AI考察</button></div>';
                    workspace.append(fixture);
                    const properties = ['display','boxSizing','width','minWidth','maxWidth',
                        'padding','borderRadius','margin','fontSize','letterSpacing','gridTemplateColumns',
                        'backgroundColor','color','flexWrap','fontWeight'];
                    const nodes = [document.body, main, main.closest('.layout'),
                        document.querySelector('aside'), ...main.children,
                        ...workspace.querySelectorAll('.card,h2,h3,.titlebar,input,select,textarea,button')];
                    // The new workspace and digest have their own browser
                    // regression. Keep them in the DOM so the styles of the
                    // existing nodes still reflect the production layout.
                    const existing = nodes.filter(node => node && !node.closest(
                        '#homePane, #worldIntelligenceHome, #worldIntelligencePane'));
                    const result = existing.map(node => {
                        const style = getComputedStyle(node);
                        return [node.id || node.tagName, ...properties.map(key => style[key])];
                    });
                    fixture.remove();
                    workspace.hidden = hidden;
                    return result;
                }""",
                    [theme, mode, pane],
                )
    page.close()
    return results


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
    parser.add_argument("--engine", choices=ENGINES, default="chromium")
    parser.add_argument("--themes", nargs="+", choices=THEMES, default=["light"])
    args = parser.parse_args()
    themes = list(dict.fromkeys(args.themes))
    layouts = {"base": {}, "head": {}}
    with sync_playwright() as playwright:
        browser = getattr(playwright, args.engine).launch(headless=True)
        for label, root in (("base", args.base), ("head", args.head)):
            for theme in themes:
                layouts[label][theme] = capture(browser, root, args.output / label, theme)
            palettes = {tuple(entry["palette"]) for entry in layouts[label].values()}
            assert len(palettes) == len(themes), (label, layouts[label])
        if (args.base / "portal4.css").read_bytes() != (args.head / "portal4.css").read_bytes():
            # Measure CSS isolation on both DOM versions. The chart captures above
            # separately compare the actual markup and runtime from each revision.
            for label, markup_root in (("base", args.base), ("head", args.head)):
                base_styles = capture_mode_styles(browser, markup_root, args.base, themes)
                head_styles = capture_mode_styles(browser, markup_root, args.head, themes)
                assert base_styles.keys() == head_styles.keys()
                differences = []
                for case, before in base_styles.items():
                    after = head_styles[case]
                    if before != after:
                        sample = [(old, new) for old, new in zip(before, after) if old != new][:2]
                        differences.append((case, len(before), len(after), sample))
                assert not differences, (label, differences[:5])
                print(
                    f"Workspace styles match on {label} markup "
                    f"for {len(base_styles)} theme/width/mode conditions."
                )
        browser.close()
    results = compare_sets(args.output / "base", args.output / "head", args.output)
    changed = [item for item in results if item["status"] != "within_tolerance"]
    base_overflow = {name for item in layouts["base"].values() for name in item["overflow"]}
    head_overflow = {name for item in layouts["head"].values() for name in item["overflow"]}
    new_overflow = sorted(head_overflow - base_overflow)
    report = {
        "engine": args.engine,
        "themes": themes,
        "viewports": VIEWPORTS,
        "layout": layouts,
        "new_overflow": new_overflow,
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
    for item in changed:
        print(json.dumps(item, ensure_ascii=False))
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with Path(os.environ["GITHUB_STEP_SUMMARY"]).open("a", encoding="utf-8") as file:
            file.write("## " + summary + "\n\n")
            for item in changed:
                file.write(f"- {item['image']}: {item['status']}\n")
    if new_overflow:
        print(f"New card overflow: {new_overflow}")
        raise SystemExit(1)
    if args.strict and changed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
