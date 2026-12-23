"""Measure catalog search work on real local markup; no live data or credentials."""

import argparse
import json
from pathlib import Path

from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
HTML = ROOT / "技術資格 Study Portal Ver.2.6.html"
FIXTURE_URL = "https://mock.nexus.test/study-portal/catalog-benchmark.html"
MEASURE = """rounds => {
    const roots = ['observationResults', 'world500Metrics', 'world500Sources', 'world500DiaryContent'];
    const results = document.getElementById('world500Catalog') ||
        document.querySelector('[data-audit-groups]');
    const nodes = [results, ...roots.slice(1).map(id => document.getElementById(id))];
    if (nodes.some(node => !node)) throw Error('benchmark root missing');
    const search = document.getElementById('world500Search');
    const observers = nodes.map(node => {
        const observer = new MutationObserver(() => {});
        observer.observe(node, {childList: true, subtree: true});
        return observer;
    });
    const queries = ['WX.01', 'WX.02', ''];
    const samples = [];
    try {
        for (let round = -2; round < rounds; round++) {
            for (const query of queries) {
                observers.forEach(observer => observer.takeRecords());
                const before = performance.now();
                search.value = query;
                search.dispatchEvent(new Event('input', {bubbles: true}));
                const elapsedMs = performance.now() - before;
                const changes = Object.fromEntries(observers.map((observer, i) => {
                    const records = observer.takeRecords().filter(record =>
                        i !== 1 || !results.contains(record.target));
                    return [roots[i], {
                        records: records.length,
                        added: records.reduce((sum, r) => sum + r.addedNodes.length, 0),
                        removed: records.reduce((sum, r) => sum + r.removedNodes.length, 0)
                    }];
                }));
                if (query) {
                    if (nodes[0].querySelectorAll('[data-icon-metric="' + query + '"]').length !== 1) {
                        throw Error('missing or duplicated search result: ' + query);
                    }
                    const other = query === 'WX.01' ? 'WX.02' : 'WX.01';
                    if (nodes[0].querySelector('[data-icon-metric="' + other + '"]')) {
                        throw Error('unmatched result: ' + other);
                    }
                } else if (!nodes[0].querySelector('[data-icon-metric="WX.01"]') ||
                           !nodes[0].querySelector('[data-icon-metric="WX.02"]')) {
                    throw Error('clearing search did not restore results');
                }
                if (round >= 0) samples.push({query, elapsedMs, changes});
            }
        }
    } finally {
        observers.forEach(observer => observer.disconnect());
    }
    return samples;
}"""


def benchmark(browser, markup, width, rounds):
    page = browser.new_page(viewport={"width": width, "height": 900})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.route("**/*", lambda route: route.abort())
        page.route(
            FIXTURE_URL,
            lambda route: route.fulfill(status=200, content_type="text/html", body=markup),
        )
        page.goto(FIXTURE_URL)
        page.evaluate("""() => {
            Object.defineProperty(window, 'localStorage', {value: {getItem: () => null}});
            Object.defineProperty(window, 'indexedDB', {
                value: {open: () => {throw Error('fixture storage disabled')}}
            });
        }""")
        for filename in ("world500-catalog.js", "world500.js"):
            page.add_script_tag(content=(ROOT / filename).read_text(encoding="utf-8"))
        assert page.evaluate("typeof window.world500SetDate === 'function'")
        page.evaluate("""() => {
            for (const id of ['diary418Pane', 'world527LogPane', 'world527StatsPane']) {
                document.getElementById(id).hidden = id !== 'world527LogPane';
            }
            world527Enter('log');
        }""")
        page.wait_for_function(
            "document.getElementById('world500Status').textContent.includes('接続設定')"
        )
        count_dom = """() => {
            const root = document.getElementById('world500Metrics');
            const catalog = document.getElementById('world500Catalog');
            return {
                elements: root.querySelectorAll('*').length + (catalog?.querySelectorAll('*').length || 0),
                metricHeadings: root.querySelectorAll('[data-icon-metric]').length +
                    (catalog?.querySelectorAll('[data-icon-metric]').length || 0)
            };
        }"""
        initial = page.evaluate(count_dom)
        page.evaluate("""() => {
            document.querySelector('details.world517-audit').open = true;
            document.querySelector('.world517-controls button').click();
            for (const group of document.querySelectorAll('#world500Catalog details[data-category]')) {
                group.open = true;
            }
        }""")
        page.wait_for_function("""() =>
            document.querySelectorAll('.world517-audit article[data-metric-id]').length === WORLD500_CATALOG.length
            && [...document.querySelectorAll('#world500Catalog details[data-category]')]
                .every(group => group.querySelector('[data-icon-metric], [data-marine-audit-link]'))
        """)
        snapshots = {"initial": initial, "expanded": page.evaluate(count_dom)}
        page.evaluate("""() => {
            document.querySelector('.world517-controls button:nth-child(2)').click();
            const catalog = document.getElementById('world500Catalog');
            if (catalog) {
                for (const group of catalog.querySelectorAll('details[data-category]')) {
                    group.open = group.dataset.category === 'WX';
                }
            } else document.querySelector('[data-audit-group="WX"]').open = true;
        }""")
        page.wait_for_function("""() => !!document.querySelector(
            '#world500Catalog [data-icon-metric="WX.01"], [data-audit-group="WX"] [data-icon-metric="WX.01"]'
        )""")
        samples = page.evaluate(MEASURE, rounds)
        assert len(samples) == rounds * 3
        assert not errors, errors
        elapsed = sorted(sample["elapsedMs"] for sample in samples)
        totals = {
            root: {
                key: sum(sample["changes"][root][key] for sample in samples)
                for key in ("records", "added", "removed")
            }
            for root in samples[0]["changes"]
        }
        return {
            "width": width,
            "sampleCount": len(samples),
            "medianMs": (elapsed[(len(elapsed) - 1) // 2] + elapsed[len(elapsed) // 2]) / 2,
            "maxMs": elapsed[-1],
            "mutationTotals": totals,
            "samples": samples,
            "domSnapshots": snapshots,
        }
    finally:
        page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rounds", type=int, default=10)
    parser.add_argument("--output", type=Path, default=Path("world-catalog-benchmark.json"))
    args = parser.parse_args()
    if not 1 <= args.rounds <= 100:
        parser.error("--rounds must be 1..100")
    document = BeautifulSoup(HTML.read_text(encoding="utf-8"), "html.parser")
    pane_ids = ("diary418Pane", "world527LogPane", "world527StatsPane")
    panes = [document.find(id=pid) for pid in pane_ids]
    assert all(pane is not None for pane in panes)
    markup = (
        "<!doctype html><html><head></head><body>"
        + "".join(str(pane) for pane in panes)
        + "</body></html>"
    )
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        try:
            results = [benchmark(browser, markup, width, args.rounds) for width in (1200, 390)]
            report = {
                "fixture": "local markup; no saved records; all external requests blocked",
                "browser": browser.version,
                "timing": "synchronous input handler only; excludes paint and network",
                "mutations": "childList records and direct added/removed node references",
                "warmupRounds": 2,
                "rounds": args.rounds,
                "results": results,
            }
        finally:
            browser.close()
    output = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    args.output.write_text(output, encoding="utf-8")
    for result in report["results"]:
        print(
            f"{result['width']}px: {result['sampleCount']} samples, "
            f"median {result['medianMs']:.2f} ms, mutations {result['mutationTotals']}"
        )


if __name__ == "__main__":
    main()
