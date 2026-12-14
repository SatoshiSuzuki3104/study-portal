"""Isolated Chromium test of dashboard cancellation and observer ownership."""

import json
from pathlib import Path

from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
HTML = ROOT / "技術資格 Study Portal Ver.2.6.html"
URL = "https://mock.nexus.test/study-portal/cancellation.html"
PANES = ("diary418Pane", "world527LogPane", "world527StatsPane")

FIXTURE = """() => {
    window.auditConfig = null;
    window.auditCalls = 0;
    window.auditPending = [];
    window.auditObserver = null;
    Object.defineProperty(window,'localStorage',{value:{getItem:key=>
        key==='techStudyPortal.v2.config'?window.auditConfig:null}});
    Object.defineProperty(window,'indexedDB',{value:{open:()=>{throw Error('fixture disabled')}}});
    window.IntersectionObserver = class {
        constructor(callback) {
            this.callback = callback;
            this.targets = new Set();
            this.disconnectCount = 0;
            window.auditObserver = this;
        }
        observe(target) { this.targets.add(target); }
        unobserve(target) { this.targets.delete(target); }
        disconnect() { this.disconnectCount++; this.targets.clear(); }
    };
    window.fetch = (url, options) => {
        window.auditCalls++;
        return new Promise((resolve, reject) => {
            const signal = options.signal;
            const onAbort = () => reject(Error('fixture abort'));
            signal.addEventListener('abort', onAbort, {once:true});
            window.auditPending.push({signal, finish() {
                signal.removeEventListener('abort', onAbort);
                resolve({ok:true,json:async()=>[]});
            }});
        });
    };
}"""

ENTER = """tab => {
    const ids = {diary:'diary418Pane',log:'world527LogPane',stats:'world527StatsPane'};
    for (const [key,id] of Object.entries(ids)) document.getElementById(id).hidden = key!==tab;
    window.world527Enter(tab);
}"""

DRAIN = """async () => {
    for (const item of window.auditPending.splice(0)) item.finish();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}"""


def audit(browser, markup):
    page = browser.new_page(viewport={"width": 1200, "height": 900})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.route("**/*", lambda route: route.abort())
        page.route(
            URL, lambda route: route.fulfill(content_type="text/html; charset=utf-8", body=markup)
        )
        page.goto(URL)
        page.evaluate(FIXTURE)
        for name in ("world500-catalog.js", "world500.js"):
            page.add_script_tag(content=(ROOT / name).read_text(encoding="utf-8"))
        page.evaluate(ENTER, "diary")
        page.evaluate("""() => {
            window.auditConfig = JSON.stringify({
                url:'https://fixture.supabase.co',key:'sb_publishable_fixture'
            });
            world500SetDate('2024-03-01', false);
            document.getElementById('world500Metric').value = '__all__';
            document.getElementById('world500Series').value = 'ANALYSIS';
        }""")
        page.evaluate(ENTER, "stats")
        count = page.evaluate("window.auditObserver.targets.size")
        assert count >= 4, count
        page.evaluate("""() => {
            const observer = window.auditObserver;
            const targets = [...observer.targets];
            window.auditStale = {observer, target:targets[3]};
            const [first, skipped, current] = targets;
            const notify = (target, isIntersecting) => observer.callback([{target,isIntersecting}]);
            first.getBoundingClientRect = () => ({top:-600,bottom:-400});
            skipped.getBoundingClientRect = () => ({top:-150,bottom:-50});
            current.getBoundingClientRect = () => ({top:50,bottom:250});
            notify(first, true);
            notify(skipped, true);
            notify(skipped, false);
            notify(current, true);
            notify(current, true);
            window.auditSkipped = skipped;
        }""")
        page.wait_for_function("window.auditCalls === 2 && window.auditPending.length === 2")
        assert page.evaluate("window.auditObserver.targets.size") == count - 2
        assert page.evaluate("auditObserver.targets.has(auditSkipped)")
        # Release the visible request. The skipped panel must remain idle until re-entry.
        page.evaluate("auditPending.pop().finish()")
        page.evaluate(
            "() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))"
        )
        assert page.evaluate("auditCalls") == 2
        page.evaluate("""() => {
            auditSkipped.getBoundingClientRect = () => ({top:50,bottom:250});
            const entry = {target:auditSkipped,isIntersecting:true};
            auditObserver.callback([entry, entry]);
        }""")
        page.wait_for_function("auditCalls === 3 && auditPending.length === 2")
        assert page.evaluate("!auditObserver.targets.has(auditSkipped)")

        page.evaluate(ENTER, "diary")
        assert page.evaluate("window.auditStale.observer.disconnectCount") == 1
        assert page.evaluate("window.auditStale.observer.targets.size") == 0
        aborted_on_exit = page.evaluate("window.auditPending.filter(x=>x.signal.aborted).length")
        assert aborted_on_exit == 2, "Both obsolete requests must be aborted"
        chart_before = page.locator("#world500Chart").inner_html()
        assert chart_before == "", "Leaving statistics must release chart DOM"
        page.evaluate("""() => {
            const {observer,target} = window.auditStale;
            observer.callback([{target,isIntersecting:true}]);
        }""")
        page.evaluate(DRAIN)
        assert page.evaluate("window.auditCalls") == 3, "Queued or stale request started"
        assert page.locator("#world500Chart").inner_html() == chart_before, "Stale chart update"

        page.evaluate("""() => {
            delete window.auditStale;
            world500SetDate('2024-03-02', false);
            document.getElementById('world500Metric').value = 'WX.01';
        }""")
        page.evaluate(ENTER, "stats")
        assert page.evaluate("window.auditObserver.targets.size") >= 1
        page.evaluate("""() => {
            const observer = window.auditObserver;
            observer.callback([{target:[...observer.targets][0],isIntersecting:true}]);
        }""")
        page.wait_for_function("window.auditCalls === 4 && window.auditPending.length === 1")
        page.evaluate(DRAIN)
        assert page.evaluate("window.auditPending.length") == 0
        page.evaluate(ENTER, "diary")
        assert page.evaluate("window.auditObserver.targets.size") == 0
        assert not errors, errors
        return {
            "initial_observer_targets": count,
            "concurrency_limit_verified": 2,
            "queued_request_cancelled": 1,
            "stale_callback_new_requests": 0,
            "stale_chart_update": False,
            "in_flight_aborted_on_exit": aborted_on_exit,
            "new_generation_request_started": True,
            "observer_targets_after_exit": 0,
            "chart_nodes_after_exit": 0,
            "page_errors": len(errors),
        }
    finally:
        page.close()


def main():
    document = BeautifulSoup(HTML.read_text(encoding="utf-8"), "html.parser")
    panes = [document.find(id=key) for key in PANES]
    assert all(pane is not None for pane in panes)
    markup = (
        '<!doctype html><html><head><meta charset="utf-8"></head><body>'
        + "".join(str(pane) for pane in panes)
        + "</body></html>"
    )
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        try:
            result = audit(browser, markup)
            print(json.dumps(result, ensure_ascii=False, indent=2))
        finally:
            browser.close()


if __name__ == "__main__":
    main()
