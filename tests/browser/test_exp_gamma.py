"""Real Chromium/WebKit DOM regression of independent EXP-gamma modules."""

import json
import math
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
MODULE_ROOT = ROOT / "frontend/expansion/system"
PREFIX = "/frontend/expansion/system/"


def serve_fixture(route):
    parsed = urlparse(route.request.url)
    if parsed.netloc != "fixture.test":
        route.abort()
        return
    if parsed.path == "/":
        route.fulfill(
            content_type="text/html",
            body="""<!doctype html><html lang="ja"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<body><main id="fixture"></main></body></html>""",
        )
        return
    if parsed.path == "/storage.js":
        body = (ROOT / "storage.js").read_text(encoding="utf-8")
        route.fulfill(content_type="text/javascript", body=body)
        return
    name = parsed.path.removeprefix(PREFIX)
    if parsed.path.startswith(PREFIX) and "/" not in name and name.endswith(".mjs"):
        source = MODULE_ROOT / name
        if source.is_file():
            body = source.read_text(encoding="utf-8")
            route.fulfill(content_type="text/javascript", body=body)
            return
    route.abort()


def check_browser(browser):
    page = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/*", serve_fixture)
    page.goto("https://fixture.test/")
    page.add_script_tag(url="https://fixture.test/storage.js")
    page.evaluate(
        """async () => {
        await portalDB.init();
        await portalDB.put('techStudyPortal.v1', {fixture: 'synthetic'});
        await portalDB.flush();
        await portalDB.verify('techStudyPortal.v1');
        }"""
    )
    page.evaluate(
        """async () => {
        const {createExpansionHost} = await import(
            '/frontend/expansion/system/exp-gamma-host.mjs');
        window.context = {
          authorized: true, scope: 'synthetic-owner', date: '2026-12-09',
          now: Date.parse('2026-12-09T12:00:00Z'), maxAgeMs: 86400000,
          rows: [['w:ojt-trouble-03', {name: '非常用発電機の始動失敗'}]],
          deviceStatsAllowed: true, portalDB: window.portalDB,
          searchAvailable: true, summaries: [{
            featureId: 'EX08', scope: 'synthetic-owner', date: '2026-12-09',
            integrated: true, state: 'ready', count: 3, asOf: '2026-12-09T00:00:00Z'
          }], storage: {estimate: async () => ({
            usage: 123, quota: 1000
          })}
        };
        const sample = (value, measuredAt) => ({
          scope: 'synthetic-owner', status: 'measured', unit: 'bytes',
          basis: 'verified-billing-quota', environment: 'fixture', origin: 'fixture',
          value, measuredAt
        });
        context.capacity = {
          sameBillingPeriod: true,
          samples: [sample(100, '2026-12-07T00:00:00Z'),
            sample(150, '2026-12-08T00:00:00Z'), sample(200, '2026-12-09T00:00:00Z')],
          limit: sample(500, '2026-12-09T00:00:00Z')
        };
        window.routes = [];
        window.host = createExpansionHost(() => window.context, id => routes.push(id));
        window.openFeature = id => host.open(id, document.querySelector('#fixture'));
      }"""
    )
    for width in (320, 390, 768, 1200):
        page.set_viewport_size({"width": width, "height": 844})
        assert page.evaluate("openFeature('EX04')")
        page.get_by_role("button", name="非常用発電機の始動失敗").click()
        answer = "立入・操作を制限し、責任者に連絡して影響を確認する。"
        page.get_by_role("button", name=answer).click()
        page.get_by_role("button", name="記録を出力する").click()
        assert page.locator("textarea").input_value()
        checkpoint = page.locator("textarea").input_value()
        assert json.loads(checkpoint)["record"]["answers"] == ["safe"]
        assert page.evaluate("openFeature('EX04')")
        page.locator("textarea").fill(checkpoint)
        page.get_by_role("button", name="記録を復元する").click()
        page.get_by_role("heading", name="判断 2/3：技術").wait_for()
        technical = "原因未確定として追加資料と点検結果を権限者に求める。"
        page.get_by_role("button", name=technical).click()
        page.get_by_role("heading", name="判断 3/3：報告").wait_for()
        report = "確認していない復旧結果を報告し、案件を完了する。"
        page.get_by_role("button", name=report).click()
        page.get_by_role("heading", name="判断評価：要振り返り").wait_for()
        page.get_by_role("button", name="振り返りを完了する").click()
        page.get_by_text("演習内の完了。既存学習台帳には未反映。").wait_for()
        page.get_by_role("button", name="記録を出力する").click()
        completed = json.loads(page.locator("textarea").input_value())["record"]
        assert completed["completed"] is True
        assert completed["answers"] == ["safe", "alternative", "unsafe"]
        assert page.evaluate("openFeature('EX09')")
        page.get_by_text("上限到達予測：約6日（単純外挿・保証なし）").wait_for()
        meter = page.get_by_role("meter")
        assert meter.get_attribute("value") == "200"
        assert meter.get_attribute("max") == "500"
        page.get_by_role("button", name="ブラウザ容量を計測する").click()
        page.get_by_text("ブラウザ使用量：", exact=False).wait_for()
        assert "123 bytes" in page.get_by_text("ブラウザ使用量：", exact=False).inner_text()
        page.get_by_role("button", name="端末保存状態を確認する").click()
        page.get_by_text("端末全体の概算：", exact=False).wait_for()
        assert page.get_by_text("保存待ち：0件", exact=False).is_visible()
        assert page.get_by_text("復旧用記録：0件", exact=False).is_visible()
        assert "synthetic" not in page.locator("#fixture").inner_text()
        assert page.evaluate("openFeature('EX10')")
        page.get_by_role("button", name="共通横断検索").click()
        assert page.evaluate("routes.at(-1) === 'EX01'")
        page.get_by_role("button", name="詳細を開く：今日の復習候補").click()
        assert page.evaluate("routes.at(-1) === 'EX08'")
        assert page.locator("h4").count() == 5
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    measure_warm_mounts(page)
    check_checkpoint_bridge(page)
    page.evaluate("context.deviceStatsAllowed = false")
    assert page.evaluate("openFeature('EX09')")
    assert page.get_by_role("button", name="端末保存状態を確認する").count() == 0
    page.evaluate("context.scope = 'synthetic-other'; host.refresh()")
    assert page.locator("#fixture").inner_text() == ""
    page.evaluate("context.authorized = false")
    assert not page.evaluate("openFeature('EX10')")
    assert not errors, errors
    page.close()


def measure_warm_mounts(page):
    # A warm isolated mount, not production startup or end-to-end navigation.
    page.set_viewport_size({"width": 390, "height": 844})
    results = page.evaluate(
        """() => {
        const root = document.querySelector('#fixture');
        const features = ['EX04', 'EX09', 'EX10'];
        const results = {};
        for (const id of features) {
          const samples = [];
          for (let i = 0; i < 45; i++) {
            host.close();
            const start = performance.now();
            if (!openFeature(id)) throw Error('Mount rejected');
            // Include synchronous style/layout, not a paint or frame deadline.
            root.getBoundingClientRect();
            const elapsed = performance.now() - start;
            if (i >= 5) samples.push(elapsed);
          }
          results[id] = samples;
        }
        host.close();
        return results;
        }"""
    )
    summary = {}
    for feature, samples in results.items():
        assert len(samples) == 40
        assert all(math.isfinite(value) and value >= 0 for value in samples)
        ordered = sorted(samples)
        summary[feature] = {
            "n": len(ordered),
            "p50_ms": ordered[math.ceil(len(ordered) * 0.5) - 1],
            "p95_ms": ordered[math.ceil(len(ordered) * 0.95) - 1],
            "max_ms": ordered[-1],
        }
    assert set(summary) == {"EX04", "EX09", "EX10"}
    print("EXP_GAMMA_WARM_MOUNT " + json.dumps(summary, sort_keys=True))


def check_checkpoint_bridge(page):
    result = page.evaluate(
        """async () => {
        const {createCheckpointBridge} = await import(
          '/frontend/expansion/system/checkpoint-bridge.mjs');
        const lab = await import('/frontend/expansion/system/engineering-lab.mjs');
        const key = 'techStudyPortal.v1';
        const id = 'w:ojt-trouble-03';
        // Fixture-only state owner: serialize through existing portalDB.
        // Production must supply its own approved atomic state-owner adapter.
        const repo = {
          async read() {
            await portalDB.flush();
            await portalDB.verify(key);
            return portalDB.read(key).checkpoint || {status: 'empty'};
          },
          async commit(proposal) {
            await portalDB.flush();
            const state = portalDB.read(key);
            if ((state.checkpoint?.revision || 0) !== proposal.expectedRevision) {
              return {status: 'conflict'};
            }
            const checkpoint = {
              status: 'stored', revision: proposal.revision, record: proposal.record
            };
            await portalDB.put(key, {...state, checkpoint});
            await portalDB.flush();
            await portalDB.verify(key);
            return portalDB.read(key).checkpoint;
          }
        };
        context.checkpointPersistenceAllowed = true;
        context.checkpointRepository = repo;
        const bridge = createCheckpointBridge(() => context, repo);
        const initial = lab.startAttempt(id, context.scope, context.rows);
        const first = await bridge.save(initial, 0, true);
        const partial = lab.answerStage(initial, context.scope, 'safe');
        const second = await bridge.save(partial, 1, true);
        const restored = await bridge.load(id, true);
        const conflict = await bridge.save(initial, 1, true);
        return {
          first: first.status, second: second.status, restored: restored.record.answers,
          revision: restored.revision, conflict: conflict.status,
          preserved: portalDB.read(key).fixture === 'synthetic'
        };
        }"""
    )
    assert result == {
        "first": "stored",
        "second": "stored",
        "restored": ["safe"],
        "revision": 2,
        "conflict": "conflict",
        "preserved": True,
    }
    assert page.evaluate("openFeature('EX04')")
    resume = "保存記録から再開：非常用発電機の始動失敗"
    page.get_by_role("button", name=resume).click()
    page.get_by_role("heading", name="判断 2/3：技術").wait_for()
    technical = "原因未確定として追加資料と点検結果を権限者に求める。"
    page.get_by_role("button", name=technical).click()
    page.get_by_role("button", name="演習記録を保存する").click()
    page.get_by_text("保存を照合しました。").wait_for()
    assert page.get_by_text("確認済み保存版：3").is_visible()
    assert page.evaluate("openFeature('EX04')")
    page.get_by_role("button", name=resume).click()
    page.get_by_role("heading", name="判断 3/3：報告").wait_for()
    page.evaluate("context.checkpointPersistenceAllowed = false; host.refresh()")
    assert page.get_by_role("button", name="演習記録を保存する").count() == 0


def main():
    with sync_playwright() as playwright:
        for name in ("chromium", "webkit"):
            browser = getattr(playwright, name).launch(headless=True)
            try:
                check_browser(browser)
                print(f"PASS {name}: 4 viewport sizes, 3 independent features")
            finally:
                browser.close()


if __name__ == "__main__":
    main()
