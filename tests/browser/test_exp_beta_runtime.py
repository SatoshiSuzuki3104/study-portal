"""Real browser verification of independent EXP-beta modules, without live services."""

import json
import os
from pathlib import Path
from urllib.parse import urlparse

from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
HTML = ROOT / "技術資格 Study Portal Ver.2.6.html"
ORIGIN = "https://exp-beta.fixture.test"
MODULES = ROOT / "frontend" / "expansion" / "world"


def fixture():
    source = BeautifulSoup(HTML.read_text(encoding="utf-8"), "html.parser")
    anchors = ("world500LogContent", "world500StatsContent", "world500DiaryContent")
    for anchor in anchors:
        assert source.find(id=anchor) is not None, anchor
    styles = "".join(str(tag) for tag in source.head.find_all("style"))
    css = (ROOT / "portal4.css").read_text(encoding="utf-8")
    return (
        "<!doctype html><html lang='ja'><head><meta charset='utf-8'>"
        "<meta name='viewport' content='width=device-width,initial-scale=1'>"
        + styles
        + "<style>"
        + css
        + "</style></head><body><main>"
        + "".join(
            f'<div id="{anchor}"><section class="card"><p>既存画面</p></section></div>'
            for anchor in anchors
        )
        + "</main></body></html>"
    )


def check_analysis(page):
    sources = {
        "dashboard": (ROOT / "frontend/world/observation-dashboard.js").read_text(encoding="utf-8"),
        "repository": (ROOT / "frontend/world/observation-repository.js").read_text(
            encoding="utf-8"
        ),
        "discovery": (ROOT / "nexus-discovery.js").read_text(encoding="utf-8"),
        "catalog": json.loads((ROOT / "world500_catalog.json").read_text(encoding="utf-8")),
    }
    controller_test = (ROOT / "tests/frontend/exp-beta-controller.test.cjs").read_text(
        encoding="utf-8"
    )
    sources["fixture"] = controller_test[
        controller_test.index("function fixture(") : controller_test.index("async function verify(")
    ]
    page.evaluate(
        """async sources => {
          const { installPortalExpansion } = await import('/frontend/expansion/world/portal-runtime.mjs');
          const { createCachedSeriesReader } = await import('/frontend/expansion/world/controller.mjs');
          // Test-only extraction; the production application does not evaluate source text.
          const fixture = new Function(sources.fixture + ';return fixture')();
          const dashboard = new Function(sources.dashboard + ';return createObservationDashboard')()({
            catalog: [], groups: {}
          });
          const history = new Function(sources.repository + ';return createSharedObservationHistory')()();
          const code = sources.discovery;
          const segment = code.slice(code.indexOf('  function readCsv('),
            code.indexOf('  async function importObservations('));
          const day = code.slice(code.indexOf('  function dayNumber('), code.indexOf('  function daily('));
          const formatter = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit'
          });
          const analyzeExports = new Function('dateFormatter',
            day + '\\n' + segment + '\\nreturn analyzeExports;')(formatter);
          const a = fixture('WX.01', '℃');
          const b = fixture('PWR.02', 'MW', -2);
          const start = '2026-01-01', date = '2026-01-30';
          const connection = {root:'synthetic', key:'synthetic'};
          history.remember(history.use(connection), {
            start, end: date, metrics:['WX.01','PWR.02'], locations:['synthetic'], kind:'OBS'
          }, [...a.rows,...b.rows]);
          const cached = createCachedSeriesReader({history, getConnection: () => connection});
          let reads = 0, saves = 0, opened = 0;
          const owner = 'techStudyPortal.v2.account.fixture.owner';
          const runtime = installPortalExpansion({
            document, events:window, getDiscoveryContext:()=>({scope:owner, completed:0}),
            getDatabase:()=>({ready:true,stats:()=>({pending:0})}), getDate:()=>date,
            now:()=>Date.parse('2026-02-01T00:00:00Z'), catalog:sources.catalog,
            analysis:{
              selectAnomaly:()=>({spec:a.spec,start}),
              selectTheme:()=>({themeId:'temperature-demand',left:a.spec,right:b.spec,start}),
              readSeries:(...args)=>{reads++;return cached(...args)},
              verifyRecord:row=>({
                verified:true,recordId:row.record_id,rawHash:row.payload.raw_hash,
                qualityFlag:row.payload.quality_flag,dayBoundary:'JST',aggregation:'daily-max',
                windowVerified:true,publishedAt:row.payload.valid_to,revisedAt:null
              }),
              dashboard,analyzeExports
            },
            openAnalysis:()=>{opened++},
            saveNote:async()=>{saves++;return {state:'ready'}}
          });
          window.analysisFixture = {
            reads:()=>reads,saves:()=>saves,opened:()=>opened,
            summary:id=>runtime.summary(id),refresh:()=>runtime.refresh(),
            dispose:()=>runtime.dispose()
          };
        }""",
        sources,
    )
    assert page.evaluate("analysisFixture.reads()") == 0
    anomaly = page.locator("#exp-beta-EX02")
    anomaly.locator("summary").click()
    anomaly.get_by_role("button", name="保存済みデータを確認").click()
    anomaly.get_by_text("過去範囲外候補 / 比較標本数: 29", exact=True).wait_for()
    assert anomaly.get_by_text("欠測率: 0%", exact=True).is_visible()
    assert anomaly.get_by_text("傾き: 1 ℃/day", exact=True).is_visible()
    assert page.evaluate("analysisFixture.summary('EX02').count") == 1
    assert page.evaluate("analysisFixture.opened()") == 0
    anomaly.get_by_role("button", name="世界解析で詳細を見る").click()
    assert page.evaluate("analysisFixture.opened()") == 1
    cross = page.locator("#exp-beta-EX06")
    cross.locator("summary").click()
    cross.get_by_role("button", name="保存済みデータを確認").click()
    result = cross.get_by_text("Pearson r=", exact=False)
    result.wait_for()
    assert abs(float(result.inner_text().split("=")[1]) + 1) < 1e-12
    assert cross.get_by_text("相関は因果関係を示しません。", exact=True).is_visible()
    assert page.evaluate("analysisFixture.summary('EX06').count") == 1
    assert page.evaluate("analysisFixture.reads()") == 3
    assert page.evaluate("analysisFixture.saves()") == 0
    cross.get_by_role("button", name="研究ノートへ保存").click()
    cross.get_by_text("保存済み", exact=True).wait_for()
    assert page.evaluate("analysisFixture.saves()") == 1
    page.evaluate(
        """() => {
          const old = document.querySelector('#exp-beta-EX06 button');
          analysisFixture.refresh();
          old.click();
        }"""
    )
    assert page.evaluate("analysisFixture.reads()") == 3
    assert cross.get_by_text("Pearson r=", exact=False).count() == 0
    page.evaluate("analysisFixture.dispose()")
    assert page.locator("section[id^=exp-beta-]").count() == 0
    print(
        "PASS: actual DISCOVERY/dashboard/cache analysis, explicit callbacks, detached button denial"
    )


def check_browser(browser):
    page = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    external = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def route_request(route):
        url = urlparse(route.request.url)
        if url.netloc != "exp-beta.fixture.test":
            external.append(url.netloc)
            route.abort()
            return
        if url.path == "/":
            route.fulfill(content_type="text/html", body=fixture())
            return
        filename = url.path.rsplit("/", 1)[-1]
        if url.path.startswith("/frontend/expansion/world/") and filename.endswith(".mjs"):
            path = MODULES / filename
            if path.is_file():
                route.fulfill(content_type="text/javascript", body=path.read_text(encoding="utf-8"))
                return
        route.fulfill(status=404, body="not found")

    page.route("**/*", route_request)
    page.goto(ORIGIN + "/")
    page.evaluate(
        """async () => {
          const { installPortalExpansion } = await import('/frontend/expansion/world/portal-runtime.mjs');
          let owner = 'techStudyPortal.v2.account.fixture.owner';
          let date = '2026-01-01';
          let pending = 0;
          let reads = 0;
          const state = {
            diaryStudy: { items: {
              '2026-01-01': {
                date, summary: { one: 'PRIVATE-FIXTURE' },
                created: '2026-01-01T12:00:00Z', updated: '2026-01-01T12:00:00Z'
              }
            }},
            v15: { learning: {} }
          };
          const db = {
            ready: true, stats: () => ({pending}),
            read: key => { reads++; return key === owner ? {state} : null; }
          };
          const runtime = installPortalExpansion({
            document, events: window, getDiscoveryContext: () => ({scope: owner, completed: 0}),
            getDatabase: () => db, getDate: () => date,
            now: () => Date.parse('2026-01-03T00:00:00Z'), catalog: {metrics: []}
          });
          window.fixture = {
            reads: () => reads,
            summary: () => runtime.summary('EX05'),
            account: () => { owner = 'guest'; window.dispatchEvent(new Event('nexus-discovery-context')); },
            restore: () => { owner = 'techStudyPortal.v2.account.fixture.owner'; runtime.refresh(); },
            date: () => { date = '2026-01-02'; runtime.refresh(); },
            pending: () => { pending = 1; },
            dispose: () => runtime.dispose()
          };
        }"""
    )
    assert page.evaluate("fixture.reads()") == 0
    assert page.locator("section[id^=exp-beta-]").count() == 3
    diary = page.locator("#exp-beta-EX05")
    diary.locator("summary").click()
    diary.get_by_role("button", name="保存済みデータを確認").click()
    diary.get_by_text("1件", exact=True).wait_for()
    assert "PRIVATE-FIXTURE" not in diary.inner_text()
    assert page.evaluate("fixture.summary().state") == "unavailable"
    for theme in ("dark", "light", "green", "sepia"):
        page.evaluate("theme => document.documentElement.dataset.theme = theme", theme)
        for width in (320, 390, 768, 1200):
            page.set_viewport_size({"width": width, "height": 844})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (
                theme,
                width,
            )
            for feature in ("EX02", "EX06", "EX05"):
                assert page.locator(f"#exp-beta-{feature} summary").is_visible()
    print("PASS: 16 theme/viewport combinations, 48 visible panel summaries")
    page.evaluate("fixture.account()")
    assert diary.get_by_text("1件", exact=True).count() == 0
    assert page.evaluate("fixture.summary()") is None
    diary.locator("summary").click()
    diary.get_by_role("button", name="保存済みデータを確認").click()
    diary.get_by_text("未接続・利用不可", exact=True).wait_for()
    page.evaluate("fixture.restore()")
    page.evaluate("fixture.date()")
    diary.locator("summary").click()
    diary.get_by_role("button", name="保存済みデータを確認").click()
    diary.get_by_text("未記録", exact=True).first.wait_for()
    assert diary.get_by_text("1件", exact=True).count() == 0
    page.evaluate("fixture.pending()")
    diary.get_by_role("button", name="保存済みデータを確認").click()
    diary.get_by_text("未接続・利用不可", exact=True).wait_for()
    page.evaluate("fixture.dispose()")
    assert page.locator("section[id^=exp-beta-]").count() == 0
    assert page.get_by_text("既存画面", exact=True).count() == 3
    check_analysis(page)
    assert not errors, errors
    assert not external, external
    print(
        "PASS: explicit load, privacy, account/date change, pending writes, disposal, no external IO"
    )
    page.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        executable = os.environ.get("EXP_BETA_CHROMIUM")
        options = {"executable_path": executable} if executable else {}
        engine = os.environ.get("EXP_BETA_ENGINE", "chromium")
        browser = getattr(playwright, engine).launch(**options)
        check_browser(browser)
        browser.close()
