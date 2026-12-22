"""Isolated portal, synthetic daily observations and a local IndexedDB library."""

import json

from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]


def check_workspace(engine, serve_portal):
    browser = engine.launch()
    page = browser.new_page(service_workers="block")
    page.set_default_timeout(30000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    serve_portal(page)
    page.locator("#storageStartup").wait_for(state="hidden")
    page.locator("#modePaper").click()
    page.locator("#paperResearchLab").wait_for()
    assert page.locator("#paperDailyResearch .paper-item").count() == 10
    priority = page.locator('#paperField optgroup[label="重点探究（研究領域・手法）"] option')
    assert priority.count() == 9
    assert "逆問題・逆解析" in priority.all_text_contents()
    assert "トライボロジー" in priority.all_text_contents()
    assert "176" in page.locator("#paperDailyResearch").inner_text()
    page.locator("#paperResearchNotes summary").first.click()
    note = {
        "version": 1,
        "question": "試験用の問い",
        "context": "",
        "findings": [],
        "unknowns": ["未確認事項"],
        "nextSteps": ["原典を確認"],
        "sources": [
            {
                "type": "技術報告書",
                "title": "合成資料",
                "publisher": "",
                "date": "",
                "url": "https://example.org/test",
                "scope": "未確認",
                "claim": "合成資料",
                "limitations": "未確認",
            }
        ],
    }
    page.locator("#paperResearchNoteInput").fill(json.dumps(note, ensure_ascii=False))
    page.get_by_text("形式検査・内容確認", exact=True).click()
    page.get_by_text("研究ライブラリに保存", exact=True).click()
    page.get_by_text("端末保存処理完了", exact=False).wait_for()
    page.reload()
    page.locator("#storageStartup").wait_for(state="hidden")
    page.locator("#modePaper").click()
    assert (
        page.evaluate("Object.values(paperData().researchNotes)[0].note.question")
        == note["question"]
    )
    # Expose the private range renderer only inside this browser fixture.
    bundle = (ROOT / "world500.js").read_text(encoding="utf-8")
    bundle = bundle.replace("  return {\n    makeCards,", "  return {\n    drawRange, makeCards,")
    bundle = bundle.replace(
        "  function chart() {",
        "  window.testDashboard = observationDashboard;\n  function chart() {",
    )
    page.route(
        "**/world500.js*",
        lambda route: route.fulfill(body=bundle, content_type="application/javascript"),
    )
    page.get_by_text("ガイド付き研究ルート", exact=True).click()
    page.locator("#paperResearchLab input[type=search]").fill("豪雨")
    page.locator("#paperResearchLab").get_by_text("世界観測を開く", exact=True).click()
    page.wait_for_function("!!window.testDashboard")
    page.evaluate("""() => {
      window.portalDiscoveryContext = () => ({scope:'fixture-account'});
      const root = document.createElement('section');
      root.dataset.chartId = 'fixture';
      document.body.append(root);
      const metric = WORLD500_CATALOG.find(m => m.supported && m.id === 'WX.01');
      const row = {metric_id:metric.id,source_id:'fixture-source',location_id:'fixture-site',
        data_type:'OBS',payload:{canonical_unit:'℃'}};
      const values = new Map(Array.from({length:64},(_,i) =>
        [new Date(Date.UTC(2024,0,i+1)).toISOString().slice(0,10), 10+Math.sin(i)]));
      const series = {id:metric.id,source:row.source_id,location:row.location_id,
        locationName:'試験地点',kind:'OBS',unit:'℃',snapshot:null,key:testDashboard.identity(row),
        values,dateMap:new Map([...values].map(([date,value])=>[date,{...row,local_date:date,
          payload:{...row.payload,value_numeric:value}}]))};
      testDashboard.drawRange(root,[series],{id:'fixture',metrics:[metric],title:'合成気温',style:'line',period:'day'},
        '2024-01-01','2024-03-04',true);
    }""")
    root = page.locator('[data-chart-id="fixture"]')
    root.get_by_text("文献探究・研究分析", exact=True).click()
    assert root.locator('select[aria-label="分析手法"] option').count() == 7
    root.get_by_text("選択系列を分析", exact=True).click()
    with page.expect_download() as event:
        root.get_by_text("再現性記録をJSONで保存", exact=True).click()
    manifest = json.loads(event.value.path().read_text(encoding="utf-8"))
    assert manifest["method"] == "autocorrelation"
    assert manifest["result"]["quality"]["completeDays"] == 64
    # A redraw must drop the previous analysis and transfer only the zoomed range.
    root.get_by_text("期間拡大", exact=True).click()
    root.get_by_label("拡大開始日").fill("2024-01-08")
    root.get_by_text("期間を拡大", exact=True).click()
    root.get_by_text("文献探究・研究分析", exact=True).click()
    assert root.get_by_text("再現性記録をJSONで保存", exact=True).is_hidden()
    root.get_by_text("このグラフから文献探究", exact=True).click()
    page.locator("#paperResearchQuestion").wait_for()
    draft = json.loads(page.locator("#paperResearchContext").input_value())
    assert draft["start"] == "2024-01-08"
    assert draft["series"][0]["source"] == "fixture-source"
    assert "records" not in draft["series"][0]
    assert not errors, errors
    browser.close()
    print(engine.name, "PASS research workspace")


if __name__ == "__main__":
    from test_storage import serve_portal

    with sync_playwright() as playwright:
        for engine in (playwright.chromium, playwright.webkit):
            check_workspace(engine, serve_portal)
