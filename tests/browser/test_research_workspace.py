"""Isolated portal, synthetic daily observations and a local IndexedDB library."""

import json

from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]


def check_knowledge_discovery(engine, serve_portal):
    """Synthetic paper fixture: no external research, ChatGPT calls, or cloud writes."""
    browser = engine.launch()
    page = browser.new_page(viewport={"width": 390, "height": 844}, service_workers="block")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(30000)
    serve_portal(page)
    page.locator("#storageStartup").wait_for(state="hidden")
    home = page.locator("#paperHomeKnowledge")
    home.wait_for()
    assert home.locator(".paper-knowledge-item").count() == 6
    assert home.locator(".paper-home-knowledge-label").count() == 6
    assert home.get_by_text("研究イメージ（生成イラスト）", exact=True).is_visible()
    launch = page.locator("#nx-roadmap-launch")
    dialog = page.locator("#nx-roadmap-dialog")
    for width in (1280, 820, 390):
        page.set_viewport_size({"width": width, "height": 844})
        assert home.evaluate(
            """panel => {
              const parent = panel.parentElement.getBoundingClientRect();
              const box = panel.getBoundingClientRect();
              return Math.abs(parent.left - box.left) <= 1 &&
                Math.abs(parent.right - box.right) <= 1;
            }"""
        )
        columns = home.locator(".paper-knowledge-grid").evaluate(
            "grid => getComputedStyle(grid).gridTemplateColumns.split(' ').length"
        )
        assert columns >= 2 if width > 600 else columns == 1
        assert home.evaluate("panel => panel.scrollWidth <= panel.clientWidth + 1")
        launch.click()
        dialog.get_by_role("button", name="目次", exact=True).click()
        group = dialog.get_by_role("group", name="ページ内の移動先")
        target = group.get_by_role("button", name="知識探求のおすすめ", exact=True)
        assert target.is_visible()
        assert dialog.evaluate("node => node.scrollWidth <= node.clientWidth + 1")
        assert group.evaluate(
            "node => getComputedStyle(node).gridTemplateColumns.split(' ').length"
        ) == (3 if width >= 700 else 2)
        target.click()
        assert not dialog.is_visible()
        assert home.evaluate(
            "node => node.getBoundingClientRect().top < innerHeight && node.getBoundingClientRect().bottom > 0"
        )
        # The TOC-specific styling must not leak to the timer tab.
        launch.click()
        dialog.get_by_role("button", name="タイマー", exact=True).click()
        assert "nx-roadmap-toc" not in dialog.get_attribute("class")
        dialog.get_by_role("button", name="閉じる", exact=True).click()
    page.evaluate("""() => {
      window.testKnowledgeOpen = '';
      window.open = (url) => { window.testKnowledgeOpen = url; };
      document.execCommand = (command) => command === 'copy';
    }""")
    home.get_by_role("button", name="最新論文から新しい知識を発見", exact=False).click()
    assert page.evaluate("window.testKnowledgeOpen") == "https://chatgpt.com/"
    assert "knowledgeTopics" in page.locator("#paperPrompt").input_value()
    assert page.locator("#paperDailyResearch .paper-item").count() == 10
    row = {
        "title": "Synthetic knowledge fixture",
        "titleJa": "試験用の論文",
        "authors": ["Fixture author"],
        "year": 2025,
        "url": "https://example.org/fixture",
        "knowledgeTopics": [
            {"term": "試験用技術A", "interest": "見えなかった振動を識別できる。"},
            {"term": "試験用技術B", "interest": "異なる波の動きを区別できる。"},
        ],
    }
    packet = {"version": 1, "mode": "discover", "field": "all", "rows": [row]}
    importer = page.locator("#paperIndividualImport")

    def register(meta, url=""):
        if not importer.evaluate("node => node.open"):
            importer.locator("summary").click()
        page.locator("#paperPacket").fill(
            "STUDY_PORTAL_PAPER_META " + json.dumps(meta, ensure_ascii=False)
        )
        page.locator("#paperUrl").fill(url)
        page.locator("#paperImport").click()
        page.wait_for_function("document.getElementById('paperPacket').value === ''")

    register(packet)
    topics = page.locator("#paperKnowledgeTopics")
    assert topics.get_by_role("button", name="試験用技術A", exact=False).count() == 1
    topics.get_by_role("button", name="試験用技術A", exact=False).click()
    detail = page.locator("#paperKnowledgeDetail")
    assert "見えなかった振動を識別できる。" in detail.inner_text()
    detail.get_by_role("button", name="面白さを知る・ChatGPTへ").click()
    prompt = page.locator("#paperPrompt").input_value()
    assert "原則15枚以上" in prompt and "一問一答12～20問" in prompt
    assert "主要な数式を2～3個" in prompt and "高校レベルの式だけで済ませない" in prompt
    metadata = json.loads(prompt.split("STUDY_PORTAL_PAPER_META ", 1)[1])
    assert metadata["knowledgeTerm"] == "試験用技術A"
    metadata["rows"][0]["cards"] = [
        {"q": "合成試験問題", "a": "合成試験の答え"},
        {"q": "二つ目の問題", "a": "二つ目の答え"},
    ]
    register(metadata, "https://chatgpt.com/c/fixture-knowledge")
    detail.wait_for()
    review = detail.locator("#paperReviewBox")
    answers = {card["q"]: card["a"] for card in metadata["rows"][0]["cards"]}
    question = review.locator("#paperCardFace h3")
    first = question.inner_text()
    review.get_by_role("button", name="次へ").click()
    assert {first, question.inner_text()} == set(answers)
    review.get_by_role("button", name="前へ").click()
    assert question.inner_text() == first
    position = review.get_by_role("button", name="覚えた", exact=True).bounding_box()
    review.get_by_role("button", name="答えを表示").click()
    assert answers[first] in review.inner_text()
    assert review.get_by_role("button", name="覚えた", exact=True).bounding_box() == position
    expected = page.evaluate(
        """question => {
        const row = paperCardRows().find(row => row.c.q === question);
        return [row.id, row.cid];
    }""",
        first,
    )
    review.get_by_role("button", name="覚えた", exact=True).click()
    assert (
        page.evaluate("""() => {
        const review = Object.values(paperData().reviews)[0];
        return [review.id, review.card];
    }""")
        == expected
    )
    assert page.evaluate("Object.values(paperData().reviews).length") == 1
    assert page.evaluate("paperRows()[0][1].level") == 0
    await_save = "window.portalDB.flush()"
    page.evaluate(await_save)
    page.reload()
    page.locator("#storageStartup").wait_for(state="hidden")
    page.locator("#modeHome").click()
    assert home.locator(".paper-knowledge-item").count() == 8
    assert home.get_by_text("登録済みの知識", exact=True).count() == 2
    home.get_by_role("button", name="試験用技術A", exact=False).click()
    assert detail.locator("#paperCardFace").inner_text().find("1 / 2") >= 0
    assert page.evaluate("Object.values(paperData().reviews).length") == 1
    topics.get_by_role("button", name="試験用技術B", exact=False).click()
    assert "詳細解説の登録コードから暗記カード" in detail.locator("#paperCardFace").inner_text()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    assert not errors, errors
    browser.close()
    print(engine.name, "PASS knowledge discovery and persistent review")


def check_workspace(engine, serve_portal):
    check_knowledge_discovery(engine, serve_portal)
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
