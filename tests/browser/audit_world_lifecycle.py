"""Chromium resource-counter audit with isolated markup and no production access."""

import argparse
import json
from pathlib import Path
from time import monotonic

from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
HTML = ROOT / "技術資格 Study Portal Ver.2.6.html"
PANES = ("diary418Pane", "world527LogPane", "world527StatsPane")
FIXTURE_URL = "https://mock.nexus.test/study-portal/lifecycle.html"


def sample(page, session):
    page.evaluate(
        "() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))"
    )
    session.send("HeapProfiler.collectGarbage")
    session.send("HeapProfiler.collectGarbage")
    counters = session.send("Memory.getDOMCounters")
    heap = session.send("Runtime.getHeapUsage")
    return {
        "documents": counters["documents"],
        "nodes": counters["nodes"],
        "event_listeners": counters["jsEventListeners"],
        "heap_used_bytes": heap["usedSize"],
        "heap_total_bytes": heap["totalSize"],
    }


def deltas(before, after):
    return {key: after[key] - before[key] for key in before}


def verify_counter_control(browser):
    """Positive and negative controls: retain detached nodes, then release them."""
    page = browser.new_page()
    try:
        page.set_content("<main>resource audit control</main>")
        session = page.context.new_cdp_session(page)
        baseline = sample(page, session)
        page.evaluate("""() => {
            window.auditRetainedNodes = Array.from({length: 64}, () => {
                const node = document.createElement('div');
                node.addEventListener('audit', () => node.setAttribute('data-audit', '1'));
                return node;
            });
        }""")
        retained = sample(page, session)
        page.evaluate("() => { delete window.auditRetainedNodes; }")
        released = sample(page, session)
        for key in ("nodes", "event_listeners"):
            assert retained[key] - baseline[key] >= 64, (key, baseline, retained)
            assert retained[key] - released[key] >= 64, (key, retained, released)
        return {"baseline": baseline, "retained": retained, "released": released}
    finally:
        page.close()


def enter(page, tab):
    page.evaluate(
        """tab => {
            const ids = {diary:'diary418Pane', log:'world527LogPane', stats:'world527StatsPane'};
            for (const [key,id] of Object.entries(ids)) {
                document.getElementById(id).hidden = key !== tab;
            }
            window.world527Enter(tab);
        }""",
        tab,
    )
    content = {
        "diary": "#world500DiaryContent",
        "log": "#world500LogContent",
        "stats": "#world500StatsContent",
    }
    page.locator(content[tab]).wait_for(state="visible")
    status = {"log": "world500Status", "stats": "world500ChartStatus"}
    if tab in status:
        page.wait_for_function(
            "id => document.getElementById(id).textContent.includes('接続設定')",
            arg=status[tab],
        )


def world_cycle(page):
    enter(page, "log")
    enter(page, "stats")
    enter(page, "diary")


def return_to_date(page, date):
    page.evaluate("date => world500SetDate(date, false)", date)
    assert page.locator("#world500Date").input_value() == date


def summarize(samples):
    metrics = {key: value for key, value in samples[0].items() if key != "cycle"}
    final = {key: samples[-1][key] for key in metrics}
    tail = samples[-8:]
    return {
        "samples": samples,
        "final_minus_baseline": deltas(metrics, final),
        "minimum": {key: min(item[key] for item in samples) for key in metrics},
        "maximum": {key: max(item[key] for item in samples) for key in metrics},
        "tail_range": {
            key: max(item[key] for item in tail) - min(item[key] for item in tail)
            for key in metrics
        },
        "tail_first_to_last": {key: tail[-1][key] - tail[0][key] for key in metrics},
    }


def audit_world(browser, cycles, *, lazy=False):
    document = BeautifulSoup(HTML.read_text(encoding="utf-8"), "html.parser")
    panes = [document.find(id=pid) for pid in PANES]
    assert all(pane is not None for pane in panes), "Required panes missing"
    markup = "<!doctype html><html><head></head><body>"
    if lazy:
        for pane in panes:
            pane["hidden"] = ""
    markup += "".join(str(pane) for pane in panes) + "</body></html>"
    page = browser.new_page(viewport={"width": 1200, "height": 900})
    try:
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("**/*", lambda route: route.abort())
        page.route(
            FIXTURE_URL,
            lambda route: route.fulfill(status=200, content_type="text/html", body=markup),
        )
        page.goto(FIXTURE_URL)
        page.evaluate("""() => {
            Object.defineProperty(window,'localStorage',{value:{getItem:()=>null}});
            Object.defineProperty(window,'indexedDB',{value:{open:()=>{throw Error('disabled')}}});
        }""")
        if lazy:
            requests = []

            def serve_script(route):
                name = route.request.url.split("/")[-1].split("?")[0]
                requests.append(name)
                route.fulfill(
                    content_type="application/javascript; charset=utf-8",
                    body=(ROOT / name).read_text(encoding="utf-8"),
                )

            for name in ("world500-catalog.js", "world500.js"):
                page.route(FIXTURE_URL.replace("lifecycle.html", name) + "*", serve_script)
            page.add_script_tag(content=(ROOT / "world-loader.js").read_text(encoding="utf-8"))
            assert not requests
            page.evaluate("document.getElementById('diary418Pane').hidden = false")
            page.evaluate("window.world527Enter('diary')")
            page.wait_for_function("typeof window.world500SetDate === 'function'")
            page.wait_for_function("!document.getElementById('world527DateNav').inert")
            assert requests == ["world500-catalog.js", "world500.js"], requests
        else:
            for filename in ("world500-catalog.js", "world500.js"):
                page.add_script_tag(content=(ROOT / filename).read_text(encoding="utf-8"))
        assert page.evaluate("typeof window.world527Enter === 'function'")
        assert not errors, errors
        enter(page, "diary")
        return_to_date(page, "2024-03-01")
        for _ in range(2):
            world_cycle(page)
        session = page.context.new_cdp_session(page)
        started = monotonic()
        samples = [{"cycle": 0, **sample(page, session)}]
        for cycle in range(1, cycles + 1):
            world_cycle(page)
            samples.append({"cycle": cycle, **sample(page, session)})
        fixed = summarize(samples)
        for _ in range(2):
            return_to_date(page, "2024-02-29")
            world_cycle(page)
            return_to_date(page, "2024-03-01")
            world_cycle(page)
        samples = [{"cycle": 0, **sample(page, session)}]
        for cycle in range(1, cycles + 1):
            return_to_date(page, "2024-02-29")
            world_cycle(page)
            return_to_date(page, "2024-03-01")
            world_cycle(page)
            samples.append({"cycle": cycle, **sample(page, session)})
        assert not errors, errors
        if lazy:
            assert requests == ["world500-catalog.js", "world500.js"], requests
        return {
            "scenario": "log -> stats -> diary; no DB configuration",
            "loading": "lazy" if lazy else "eager",
            "measured_elapsed_seconds": round(monotonic() - started, 3),
            "fixed_date": fixed,
            "alternating_dates": summarize(samples),
            "measured_view_transitions": 9 * cycles,
            "page_errors": len(errors),
        }
    finally:
        page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--cycles", type=int, default=32, choices=range(8, 129))
    parser.add_argument("--lazy", action="store_true")
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        try:
            report = {
                "chromium_version": browser.version,
                "control": verify_counter_control(browser),
                "world": audit_world(browser, args.cycles, lazy=args.lazy),
                "interpretation": (
                    "Counter validation and scenario completion only. "
                    "Heap/DOM/listener changes are diagnostic observations, not proof of leaks. "
                    "No production traffic, timer/observer counts, or live data coverage."
                ),
            }
        finally:
            browser.close()
    args.output.parent.mkdir(parents=True, exist_ok=True)
    content = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    args.output.write_text(content, encoding="utf-8")
    print(content)


if __name__ == "__main__":
    main()
