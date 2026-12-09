"""Measure chart lifecycle on local synthetic observations, never production data."""

import argparse
import json
from pathlib import Path
from statistics import median

from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
HTML = ROOT / "技術資格 Study Portal Ver.2.6.html"
URL = "https://mock.nexus.test/study-portal/chart-lifecycle.html"
FIXTURE = """() => {
    const config = JSON.stringify({url:'https://fixture.supabase.co',key:'sb_publishable_fixture'});
    Object.defineProperty(window,'localStorage',{value:{getItem:key=>
        key==='techStudyPortal.v2.config'?config:null}});
    Object.defineProperty(window,'indexedDB',{value:{open:()=>{throw Error('fixture cache disabled')}}});
    window.fixtureRequests = 0;
    const rows = [20, 22, 30].map((value, index) => {
        const metric_id='WX.01', source_id='om_archive', location_id='tsukamoto-grid:fixture',
          data_type='ANALYSIS', local_date=['2024-02-28','2024-02-29','2024-03-01'][index];
        return {record_id:metric_id+local_date,metric_id,local_date,source_id,location_id,
          data_type,revision:1,payload:{metric_id,local_date,source_id,location_id,data_type,
          canonical_unit:'℃',value_numeric:value,fetched_at:'2024-03-02T00:00:00Z',
          location:{name:'模擬塚本'},extra:{}}};
    });
    window.fetch = async url => {
        window.fixtureRequests++;
        const p = new URL(url).searchParams;
        const filter = p.get('metric_id') || '';
        const ids = filter.startsWith('in.(') ? filter.slice(4,-1).split(',') : [];
        const kind = p.get('data_type');
        return {ok:true,json:async()=>rows.filter(r=>ids.includes(r.metric_id)&&
            (!kind||kind==='eq.'+r.data_type))};
    };
}"""
ENTER = """tab => {
    const ids = {diary:'diary418Pane',log:'world527LogPane',stats:'world527StatsPane'};
    for (const [key,id] of Object.entries(ids)) document.getElementById(id).hidden = key!==tab;
    document.body.classList.toggle('world527-stats-mode', tab==='stats');
    document.body.classList.toggle('diary-mode', tab==='diary');
    window.world527Enter(tab);
}"""


# Page-side readiness check: return only primitives, not DOM handles.
NATIVE_READY = """async () => {
    const deadline = performance.now() + 30000;
    const card = document.querySelector('#world500Chart [data-chart-id="WX.01"]');
    if (!card) throw Error('WX.01 card missing');
    card.scrollIntoView({block:'center',inline:'nearest'});
    while (performance.now() < deadline) {
        const svg = card.querySelector('svg');
        if (svg) {
            const rect = svg.getBoundingClientRect();
            const style = getComputedStyle(svg);
            if (rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' &&
                style.display !== 'none') return performance.now() - window.fixtureStart;
        }
        await new Promise(resolve => requestAnimationFrame(resolve));
    }
    throw Error('SVG not visible: ' + card.innerText);
}"""


def snapshot(page, cdp, settled_gc):
    # Forced GC is diagnostic only. It cannot characterize native WebKit or real device memory.
    if settled_gc:
        page.evaluate("""() => new Promise(resolve =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)))""")
    attached = page.evaluate("""() => ({
        chartDescendants: document.querySelectorAll("#world500Chart *").length,
        chartSvg: document.querySelectorAll("#world500Chart svg").length,
        attachedElements: document.querySelectorAll("*").length,
        fixtureRequests: window.fixtureRequests
    })""")
    cdp.send("HeapProfiler.collectGarbage")
    if settled_gc:
        cdp.send("HeapProfiler.collectGarbage")
    heap = cdp.send("Runtime.getHeapUsage")
    nodes = cdp.send("Memory.getDOMCounters")
    return {
        "jsHeapUsedBytes": heap["usedSize"],
        "domNodes": nodes["nodes"],
        "documents": nodes["documents"],
        "jsEventListeners": nodes["jsEventListeners"],
        **attached,
    }


def benchmark(browser, markup, width, rounds, variant):
    release_on_exit = variant == "release_on_exit"
    settled_gc = variant == "native_settled_gc"
    native_probe = variant in ("native_probe", "native_settled_gc")
    page = browser.new_page(viewport={"width": width, "height": 900})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.route("**/*", lambda route: route.abort())
        page.route(
            URL,
            lambda route: route.fulfill(content_type="text/html; charset=utf-8", body=markup),
        )
        page.goto(URL)
        page.evaluate(FIXTURE)
        for filename in ("world500-catalog.js", "world500.js"):
            page.add_script_tag(content=(ROOT / filename).read_text(encoding="utf-8"))
        page.add_style_tag(content=(ROOT / "portal4.css").read_text(encoding="utf-8"))
        page.evaluate("""() => {
            world500SetDate('2024-03-01', false);
            document.getElementById('world500Metric').value = 'WX.01';
            document.getElementById('world500Series').value = 'ANALYSIS';
        }""")
        cdp = page.context.new_cdp_session(page)
        before = snapshot(page, cdp, settled_gc)
        samples = []
        for index in range(rounds + 2):
            page.evaluate("""() => {window.fixtureStart = performance.now()}""")
            page.evaluate(ENTER, "stats")
            if native_probe:
                elapsed = page.evaluate(NATIVE_READY)
            else:
                card = page.locator('#world500Chart [data-chart-id="WX.01"]')
                card.scroll_into_view_if_needed()
                plot = card.locator("svg")
                try:
                    plot.first.wait_for(state="visible")
                except Exception as exc:
                    status = page.locator("#world500ChartStatus").inner_text()
                    detail = card.inner_text()
                    raise AssertionError(
                        f"width={width}; cycle={index}; status={status!r}; "
                        f"card={detail!r}; errors={errors}"
                    ) from exc
                elapsed = page.evaluate("performance.now() - window.fixtureStart")
            opened = snapshot(page, cdp, settled_gc)
            assert opened["chartSvg"] > 0
            if native_probe:
                status_text = page.evaluate(
                    "document.getElementById('world500ChartStatus').textContent"
                )
                assert "2024-03-01" in status_text
            else:
                assert "2024-03-01" in page.locator("#world500ChartStatus").inner_text()
            page.evaluate(ENTER, "diary")
            if native_probe:
                assert page.evaluate("document.getElementById('world527StatsPane').hidden")
            else:
                assert page.locator("#world527StatsPane").is_hidden()
            if release_on_exit:
                # Experimental intervention only, not a change to application code.
                page.evaluate("""() => {
                    const root = document.getElementById("world500Chart");
                    root.replaceChildren();
                    delete root.dataset.cursorDate;
                }""")
            closed = snapshot(page, cdp, settled_gc)
            assert closed["chartDescendants"] == 0, "Production exit retained chart DOM"
            assert closed["chartSvg"] == 0
            if index >= 2:
                samples.append({"readyMs": elapsed, "opened": opened, "closed": closed})
        assert not errors, errors
        return {
            "width": width,
            "variant": variant,
            "readiness": "page-side rAF" if native_probe else "Playwright locator",
            "gcCallsPerSnapshot": 2 if settled_gc else 1,
            "animationFramesBeforeGC": 2 if settled_gc else 0,
            "initial": before,
            "medianReadyMs": median(sample["readyMs"] for sample in samples),
            "samples": samples,
        }
    finally:
        page.close()



def measure_picker(browser, markup, width):
    """Compare initial composite selection with all cards; no real network."""
    page = browser.new_page(viewport={"width": width, "height": 900})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.route("**/*", lambda route: route.abort())
        page.route(
            URL,
            lambda route: route.fulfill(content_type="text/html; charset=utf-8", body=markup),
        )
        page.goto(URL)
        page.evaluate(FIXTURE)
        for filename in ("world500-catalog.js", "world500.js"):
            page.add_script_tag(content=(ROOT / filename).read_text(encoding="utf-8"))
        page.add_style_tag(content=(ROOT / "portal4.css").read_text(encoding="utf-8"))
        page.evaluate("""() => {
            world500SetDate('2024-03-01', false);
            document.getElementById('world500Metric').value = '__all__';
            document.getElementById('world500Series').value = 'ANALYSIS';
        }""")
        page.evaluate(ENTER, "stats")
        result = page.evaluate("""() => {
            const root = document.getElementById('world500Chart');
            const snapshot = () => {
                const choices = [...root.querySelectorAll('[data-chart-choice]')];
                const cards = root.querySelectorAll('[data-chart-id]').length;
                const checked = choices.filter(node => node.checked).length;
                const invalidFamilies = [...root.querySelectorAll('.world500-theme')]
                    .filter(node => node.hidden === Boolean(node.querySelector('[data-chart-id]')))
                    .length;
                const label = root.querySelector('.world500-chart-picker p')?.textContent;
                if (cards !== checked || invalidFamilies ||
                    label !== '表示 ' + cards + ' / ' + choices.length + ' グラフ')
                    throw Error('Picker count or family visibility mismatch');
                return {choices:choices.length, cards, checked,
                    descendants:root.querySelectorAll('*').length, invalidFamilies};
            };
            const change = text => {
                const button = [...root.querySelectorAll('.world500-picker-tools button')]
                    .find(node => node.textContent === text);
                if (!button) throw Error('Picker button missing: ' + text);
                const start = performance.now();
                button.click();
                const ms = performance.now() - start;
                return {...snapshot(), synchronousMs:ms};
            };
            const initial = snapshot();
            const all = change('表示候補をすべて選択');
            const none = change('表示候補を全解除');
            const restored = change('複合のみ表示');
            const allAgain = change('表示候補をすべて選択');
            const noneAgain = change('表示候補を全解除');
            return {initial, all, none, restored, allAgain, noneAgain};
        }""")
        assert 0 < result["initial"]["cards"] < result["all"]["cards"]
        assert result["all"]["cards"] == result["all"]["choices"]
        assert result["allAgain"]["cards"] == result["all"]["cards"]
        assert result["none"]["cards"] == result["noneAgain"]["cards"] == 0
        assert result["restored"]["cards"] == result["initial"]["cards"]
        assert result["initial"]["descendants"] < result["all"]["descendants"]
        assert not errors, errors
        print(f"Picker {width}px: {json.dumps(result, ensure_ascii=False)}")
        return {"width": width, **result}
    finally:
        page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rounds", type=int, default=5)
    parser.add_argument(
        "--variant",
        choices=("baseline", "release_on_exit", "native_probe", "native_settled_gc"),
    )
    parser.add_argument("--output", type=Path, default=Path("chart-lifecycle-benchmark.json"))
    args = parser.parse_args()
    if not 1 <= args.rounds <= 100:
        parser.error("--rounds must be 1..100")
    variants = (
        (args.variant,)
        if args.variant
        else ("baseline", "release_on_exit", "native_probe", "native_settled_gc")
    )
    document = BeautifulSoup(HTML.read_text(encoding="utf-8"), "html.parser")
    panes = [
        document.find(id=pid) for pid in ("diary418Pane", "world527LogPane", "world527StatsPane")
    ]
    assert all(pane is not None for pane in panes)
    markup = (
        '<!doctype html><html><head><meta charset="utf-8"></head><body>'
        + "".join(str(pane) for pane in panes)
        + "</body></html>"
    )
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        try:
            report = {
                "fixture": "three synthetic daily WX.01 values, external network blocked",
                "browser": browser.version,
                "timing": "wall time until SVG visible, including scroll and polling; not paint",
                "memory": "Chromium CDP JS heap and DOM counters after forced GC; not process RSS",
                "warmupRounds": 2,
                "rounds": args.rounds,
                "picker": [measure_picker(browser, markup, width) for width in (1200, 390)],
                "results": [
                    benchmark(browser, markup, width, args.rounds, variant)
                    for width in (1200, 390)
                    for variant in variants
                ],
            }
        finally:
            browser.close()
    args.output.write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    for result in report["results"]:
        first = result["samples"][0]["closed"]
        last = result["samples"][-1]["closed"]
        growth = {
            key: last[key] - first[key]
            for key in (
                "domNodes",
                "jsEventListeners",
                "jsHeapUsedBytes",
                "attachedElements",
                "fixtureRequests",
            )
        }
        tail = result["samples"][-min(10, len(result["samples"])) :]
        tail_heap_growth = last["jsHeapUsedBytes"] - tail[0]["closed"]["jsHeapUsedBytes"]
        print(
            f"{result['width']}px {result['variant']}: median ready "
            f"{result['medianReadyMs']:.2f} ms; growth={growth}; "
            f"closed chart nodes={last['chartDescendants']}; "
            f"last {len(tail)} samples heap growth={tail_heap_growth} B"
        )


if __name__ == "__main__":
    main()
