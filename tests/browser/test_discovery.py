"""Isolated Discovery browser regression; no production account or data access."""

import json
import re
import statistics
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import unquote, urljoin

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = (ROOT / "nexus-discovery.js").read_text(encoding="utf-8")
BACKDROP = (ROOT / "nexus-dialog-backdrop.js").read_text(encoding="utf-8")
CATALOG = (ROOT / "nexus-discovery-catalog.json").read_text(encoding="utf-8")
LAB = (ROOT / "nexus-discovery-lab.mjs").read_text(encoding="utf-8")
PLANETS = (ROOT / "assets/exoplanets/nasa-20261209.json").read_text(encoding="utf-8")
CLOUD = (ROOT / "cloud.js").read_text(encoding="utf-8")
START = CLOUD.index("  window.portalDiscoveryContext = () => {")
END = CLOUD.index("\n  };", START) + len("\n  };")
BRIDGE = CLOUD[START:END]
RESTORE_GUARD_START = CLOUD.index("  function restorePending()")
RESTORE_GUARD_END = CLOUD.index("  function restoreBlocked(", RESTORE_GUARD_START)
RESTORE_GUARD = CLOUD[RESTORE_GUARD_START:RESTORE_GUARD_END]
AI_TRANSPORT = CLOUD[
    CLOUD.index("  async function request(") : CLOUD.index("  function saveSession(")
]


def setup_page(browser, width, successful_photo_urls, automatic=True, *, context=None):
    # A fresh browser context isolates WebKit decoded-image memory caches.
    page = (
        browser.new_page(viewport={"width": width, "height": 850})
        if context is None
        else context.new_page()
    )
    # Keep the initial daily selection from depending on the CI runner's JST date.
    page.clock.set_fixed_time(datetime(2026, 12, 11, 12, tzinfo=timezone.utc))
    requests = []

    def route_request(route):
        url = route.request.url
        if url.startswith("https://fixture.test/assets/exoplanets/gallery/"):
            name = url.rsplit("/", 1)[1]
            if name in {"eso1821a.webp", "eso0515d.webp", "eso0515a.webp", "eso1024c.webp"}:
                route.fulfill(
                    path=ROOT / "assets/exoplanets/gallery" / name, content_type="image/webp"
                )
            else:
                route.abort()
            return
        requests.append(url)
        if url == "https://fixture.test/":
            route.fulfill(
                content_type="text/html",
                body='<button id="nx-discovery-open">日々の発見</button>',
            )
        elif url == "https://fixture.test/nexus-discovery-catalog.json?v=28":
            route.fulfill(content_type="application/json", body=CATALOG)
        elif url.split("/")[-1] in {
            "nexus-nature-photos.json?v=final03-photos3",
            "nexus-mountains-index.json?v=694",
            "nexus-rivers-index.json?v=final03",
            "nexus-volcanoes-catalog.json?v=694",
        }:
            route.fulfill(
                path=ROOT / url.split("/")[-1].split("?")[0],
                content_type="application/json",
            )
        elif url == "https://fixture.test/assets/exoplanets/nasa-20261209.json":
            route.fulfill(content_type="application/json", body=PLANETS)
        elif url == "https://fixture.test/nexus-discovery-lab.mjs?v=1":
            route.fulfill(content_type="text/javascript", body=LAB)
        elif (
            url.startswith("https://fixture.test/assets/discovery/")
            and url in successful_photo_urls
        ):
            route.fulfill(
                path=ROOT / "assets/discovery" / url.rsplit("/", 1)[1], content_type="image/webp"
            )
        elif unquote(url) in {unquote(value) for value in successful_photo_urls}:
            route.fulfill(
                content_type="image/svg+xml",
                body='<svg xmlns="http://www.w3.org/2000/svg" width="32" height="18"><rect width="32" height="18" fill="blue"/></svg>',
            )
        else:
            route.abort()

    page.route("**/*", route_request)
    page.goto("https://fixture.test/")
    page.evaluate("""() => {
        window.fixture = {account: null, pending: 0, transition: false, completed: null};
        window.portalDB = {
            ready: true, fault: null,
            stats: () => ({pending: fixture.pending}),
            read: key => {
                const n = fixture.completed ?? (key === 'techStudyPortal.v1' ? 1 :
                    key === 'account-A' ? 30 : 0);
                const state = {v15: {learning: Object.fromEntries(
                    Array.from({length: n}, (_, i) => [i, {
                        completed: true, completedDate: '2026-11-01'
                    }])
                )}};
                return key === 'techStudyPortal.v1' ? state : {state};
            }
        };
    }""")
    # Exercise the actual read-only bridge, with synthetic authentication state.
    page.add_script_tag(
        content="""(() => {
        const plain = x => !!x && typeof x === 'object' && !Array.isArray(x);
        const account = () => fixture.account;
        const blocked = false, pausedStorage = false;
        const install = () => {
            const session = fixture.account ? {} : null;
            const accountKey = fixture.account;
            const transition = fixture.transition;
            const meta = {revision: accountKey ? 1 : null};
            """
        + RESTORE_GUARD
        + BRIDGE
        + """
        };
        window.switchFixture = (account, transition = false) => {
            fixture.account = account;
            fixture.transition = transition;
            install();
            window.dispatchEvent(new Event('nexus-discovery-context'));
        };
        install();
    })();"""
    )
    if not automatic:
        page.evaluate("window.IntersectionObserver = undefined")
    page.add_script_tag(content=SCRIPT)
    launch = page.locator("#nx-discovery-open")
    panel = page.locator("#nx-discovery")
    return page, launch, panel, requests


def verify_backdrop_gestures(browser, width):
    context = browser.new_context(viewport={"width": width, "height": 850}, has_touch=True)
    try:
        page, launch, panel, _requests = setup_page(browser, width, set(), context=context)
        page.add_script_tag(content=BACKDROP)
        launch.click()
        panel.wait_for()
        box = panel.bounding_box()
        inside = (box["x"] + 4, box["y"] + box["height"] / 2)
        outside = (1, 1)
        assert page.evaluate("document.elementFromPoint(1, 1).id") == "nx-discovery"

        page.mouse.click(*inside)
        assert panel.is_visible()
        for start, end in ((inside, outside), (outside, inside)):
            page.mouse.move(*start)
            page.mouse.down()
            page.mouse.move(*end)
            page.mouse.up()
            assert panel.is_visible()

        panel.evaluate("""dialog => {
            for (const [type, pointerId] of [
                ['pointerdown', 11], ['pointerup', 12], ['click', 12],
                ['pointerdown', 13], ['pointercancel', 13],
                ['pointerup', 13], ['click', 13],
            ]) dialog.dispatchEvent(new PointerEvent(type, {
                bubbles: true, isPrimary: true, pointerType: 'pen',
                pointerId, clientX: 1, clientY: 1, detail: 1,
            }));
        }""")
        assert panel.is_visible()

        page.evaluate("""() => {
            const dialog = document.createElement('dialog');
            dialog.id = 'protected-fixture';
            dialog.innerHTML = '<input value="未保存の入力">';
            document.body.append(dialog);
            dialog.showModal();
        }""")
        protected = page.locator("#protected-fixture")
        page.touchscreen.tap(*outside)
        assert protected.is_visible()
        assert protected.get_by_role("textbox").input_value() == "未保存の入力"
        assert panel.is_visible()
        protected.evaluate("dialog => dialog.close()")
        protected.wait_for(state="hidden")
        protected.evaluate("""dialog => {
            dialog.id = 'themePicker';
            dialog.showModal();
        }""")
        upper = page.locator("#themePicker")
        page.touchscreen.tap(*outside)
        upper.wait_for(state="hidden")
        assert panel.is_visible()
        page.touchscreen.tap(*outside)
        panel.wait_for(state="detached")
        assert launch.evaluate("button => document.activeElement === button")

        launch.click()
        page.mouse.click(*outside)
        panel.wait_for(state="detached")
        assert launch.evaluate("button => document.activeElement === button")
        launch.click()
        panel.evaluate("""dialog => {
            for (const type of ['pointerdown', 'pointerup', 'click'])
                dialog.dispatchEvent(new PointerEvent(type, {
                    bubbles: true, isPrimary: true, pointerType: 'pen', pointerId: 14,
                    clientX: 1, clientY: 1, detail: 1,
                }));
        }""")
        panel.wait_for(state="detached")
        launch.click()
        page.keyboard.press("Escape")
        panel.wait_for(state="detached")
        launch.click()
        panel.get_by_role("button", name="閉じる", exact=True).click()
        panel.wait_for(state="detached")
    finally:
        context.close()


def verify_planet_gallery(page, panel):
    expected_gallery = {
        "PDS 70 b": ("eso1821a", "観測画像", "ESO/A. Müller et al."),
        "AB Pic b": ("eso0515d", "観測画像", "ESO"),
        "2MASS J12073346-3932539 b": ("eso0515a", "観測画像", "ESO"),
        "bet Pic b": ("eso1024c", "観測画像", "ESO/A.-M. Lagrange"),
    }
    assert panel.locator("article img").count() == 4
    assert panel.locator("article").first.locator("img").get_attribute("alt").endswith("観測画像")
    for name, (file, kind, credit) in expected_gallery.items():
        card = panel.locator("article").filter(
            has=page.get_by_role("heading", name=name, exact=True)
        )
        photo = card.locator("img")
        photo.scroll_into_view_if_needed()
        photo.evaluate("el => el.decode()")
        assert photo.evaluate(
            "el => el.naturalWidth > 0 && el.clientWidth <= el.parentElement.clientWidth"
        )
        assert photo.get_attribute("alt") == name + "：" + kind
        assert photo.get_attribute("src") == "./assets/exoplanets/gallery/" + file + ".webp"
        source = card.get_by_role("link", name=kind + "・" + credit + "（原典）", exact=True)
        assert source.get_attribute("href") == "https://www.eso.org/public/images/" + file + "/"
        license_link = card.get_by_role("link", name="CC BY 4.0", exact=True)
        assert license_link.get_attribute("href") == "https://creativecommons.org/licenses/by/4.0/"
        assert card.get_by_text("掲載用WebP変換画像", exact=True).is_visible()
        assert photo.evaluate("el => getComputedStyle(el).objectFit") == "contain"
        assert card.get_by_text("惑星表面の写真ではありません。", exact=False).is_visible()
        zoom = card.get_by_role("link", name="画像を拡大", exact=True)
        assert zoom.get_attribute("href") == photo.get_attribute("src")
        assert zoom.get_attribute("rel") == "noopener noreferrer"
        card.get_by_text("地球との大きさ比較", exact=True).click()
        assert card.locator("details .nx-discovery-art").is_visible()
    assert panel.get_by_text("直接撮像掲載4天体・未収録6,472天体", exact=False).is_visible()
    first_art = panel.locator("article").first.locator(".nx-discovery-art").first
    image = first_art.locator("img")
    image.scroll_into_view_if_needed()
    image.evaluate("el => { el.src = './assets/exoplanets/gallery/invalid.webp'; }")
    first_art.get_by_text("画像を読み込めませんでした", exact=True).wait_for()
    assert first_art.get_by_role("img", name="地球と対象惑星の同一縮尺半径比較").is_visible()
    assert first_art.locator("img").count() == 0
    search = panel.get_by_role("searchbox", name="太陽系外惑星を検索")
    search.fill("11 Com b")
    unrepresented = panel.locator("article").filter(
        has=page.get_by_role("heading", name="11 Com b", exact=True)
    )
    assert unrepresented.locator("img").count() == 0
    assert unrepresented.get_by_text("直接撮像画像未収録・大きさ比較は模式図").is_visible()
    search.fill("")
    sort = panel.get_by_role("combobox", name="惑星を並べ替える")
    sort.select_option("")
    first = panel.locator("article").first
    assert first.get_by_role("heading", name="11 Com b", exact=True).count() == 1
    sort.select_option("gallery")


def run(browser, width):
    page, launch, panel, requests = setup_page(
        browser,
        width,
        {"https://cdn.esawebb.org/archives/images/screen/weic2205a.jpg"},
        automatic=False,
    )
    assert requests == ["https://fixture.test/"]
    launch.click()
    panel.wait_for(state="visible")
    assert panel.locator("article").count() == 3
    nav_buttons = panel.locator("nav button")
    assert nav_buttons.evaluate_all("buttons => buttons.map(el => el.value)") == [
        "today",
        "V",
        "T",
        "P",
        "planets",
        "saved",
        "lab",
        "earth",
        "mountains",
        "rivers",
        "volcanoes",
    ]
    nav_buttons.evaluate_all("buttons => { fixture.navButtons = buttons; }")
    # The dialog must follow the actual application palette without reopening.
    theme_css = (ROOT / "技術資格 Study Portal Ver.2.6.html").read_text(encoding="utf-8")
    palette_rules = re.findall(
        r':root(?:\[data-theme="(?:light|green|sepia)"\])?\{[^{}]*--bg:[^{}]*\}',
        theme_css,
    )
    assert len(palette_rules) >= 4
    page.add_style_tag(content="\n".join(palette_rules))
    for theme in ("dark", "light", "green", "sepia", "dark"):
        page.evaluate("(theme) => document.documentElement.dataset.theme = theme", theme)
        assert panel.evaluate("""el => {
            const probe = document.createElement('span');
            el.append(probe);
            const checks = [
                [el, 'backgroundColor', '--bg'],
                [el, 'color', '--txt'],
                [el, 'borderTopColor', '--line'],
                [el.querySelector('article'), 'backgroundColor', '--panel'],
                [el.querySelector('h3'), 'color', '--txt'],
                [el.querySelector('nav button[aria-pressed=true]'), 'backgroundColor', '--active-bg'],
                [el.querySelector('nav button[aria-pressed=true]'), 'color', '--done-ink'],
                [el.querySelector('article a'), 'color', '--blue'],
                [el.querySelector('.nx-discovery-summary-label'), 'color', '--accent'],
            ];
            const result = checks.every(([target, property, token]) => {
                probe.style.color = 'var(' + token + ')';
                return target && getComputedStyle(target)[property] === getComputedStyle(probe).color;
            }) && getComputedStyle(el).colorScheme ===
                getComputedStyle(document.documentElement).colorScheme;
            probe.remove();
            return result;
        }"""), theme
    assert len(requests) == 2, requests
    assert panel.locator(".nx-discovery-art svg").count() == 3
    assert panel.locator(".nx-discovery-summary").count() == 3
    assert all(t.strip() for t in panel.locator(".nx-discovery-summary").all_text_contents())
    for name, count in (("絶景一覧", 100), ("技術探訪", 100), ("現象図鑑", 100)):
        panel.get_by_role("button", name=name, exact=True).click()
        assert panel.locator("article").count() == count
        assert panel.locator(".nx-discovery-art svg").count() == count
        assert panel.locator(".nx-discovery-summary").count() == count
        assert all(t.strip() for t in panel.locator(".nx-discovery-summary").all_text_contents())
        assert panel.evaluate("el => el.scrollWidth <= el.clientWidth + 1")
        if name == "絶景一覧":
            assert panel.get_by_role("button", name="観測画像を表示").count() == 100
        assert len(requests) == 2, requests
    # Verified bundled archive and synthetic mass-import exercise pagination.
    panel.get_by_role("button", name="太陽系外惑星図鑑", exact=True).click()
    panel.get_by_text("既存収録惑星6,476天体｜該当6,476天体", exact=False).wait_for()
    assert panel.locator("article").count() == 24
    assert len(requests) == 3, requests
    verify_planet_gallery(page, panel)
    search = panel.get_by_role("searchbox", name="太陽系外惑星を検索")
    method = panel.get_by_role("combobox", name="発見方法で絞り込む")
    method.evaluate("el => { el.options[0].dataset.fixtureOption = 'retained'; }")
    search.fill("TRAPPIST-1")
    assert panel.locator("article").count() == 7
    assert method.locator('option[data-fixture-option="retained"]').count() == 1
    assert panel.locator("article img").count() == 0
    earthlike = panel.locator("article").filter(
        has=page.get_by_role("heading", name="TRAPPIST-1 e", exact=True)
    )
    diagram = earthlike.get_by_role("img", name="地球と対象惑星の同一縮尺半径比較")
    diagram.wait_for(state="visible")
    assert diagram.count() == 1
    radii = diagram.locator("circle").evaluate_all("(els) => els.map(e => +e.getAttribute('r'))")
    assert abs(radii[1] / radii[0] - 0.92) < 1e-10
    earthlike.get_by_text("物理量の計算・専門解説").click()
    assert earthlike.get_by_text("重力加速度（計算値）：地球の0.818倍").is_visible()
    search.fill("Proxima Cen b")
    panel.get_by_text("物理量の計算・専門解説").click()
    assert panel.get_by_text("密度・重力・脱出速度の計算は保留。", exact=False).is_visible()
    search.fill("")
    method.select_option("Transit")
    panel.get_by_text("該当4,801天体", exact=False).wait_for()
    method.select_option("")
    radius = panel.get_by_role("combobox", name="半径で絞り込む")
    radius.select_option("earth4")
    panel.get_by_text("該当2,108天体", exact=False).wait_for()
    radius.select_option("unknown")
    panel.get_by_text("該当50天体", exact=False).wait_for()
    assert panel.get_by_text("半径不明・比較図なし", exact=True).count() == 24
    radius.select_option("")
    sort = panel.get_by_role("combobox", name="惑星を並べ替える")
    sort.select_option("sy_dist:asc")
    nearest = panel.locator("article").first
    assert nearest.get_by_role("heading", name="Proxima Cen b", exact=True).count() == 1
    panel.get_by_role("button", name="絞り込みを解除").click()
    panel.get_by_text("該当6,476天体", exact=False).wait_for()
    method.select_option("Transit")
    payload = [
        {
            "pl_name": f"Fixture {i:04d} b",
            "hostname": f"Fixture {i:04d}",
            "discoverymethod": "Synthetic method" if i == 0 else None,
        }
        for i in range(6476)
    ]
    file_input = panel.locator("input[type=file]")
    file_input.set_input_files(
        {
            "name": "fixture.json",
            "mimeType": "application/json",
            "buffer": json.dumps(payload).encode(),
        }
    )
    panel.get_by_text("端末から読み込んだデータ", exact=False).wait_for()
    assert method.input_value() == ""
    assert method.locator('option[value="Transit"]').count() == 0
    assert method.locator('option[value="Synthetic method"]').count() == 1
    assert panel.locator("article").count() == 24
    panel.get_by_role("button", name="次のページ", exact=True).click()
    assert panel.get_by_role("heading", name="Fixture 0024 b", exact=True).count() == 1
    search.fill("Fixture 6475")
    assert panel.locator("article").count() == 1
    assert panel.get_by_role("heading", name="Fixture 6475 b", exact=True).count() == 1
    search.fill("")
    file_input.set_input_files(
        {"name": "invalid.json", "mimeType": "application/json", "buffer": b'[{"pl_name":"Earth"}]'}
    )
    panel.get_by_text("JSONを読み込めませんでした。", exact=False).wait_for()
    assert panel.locator("article").count() == 24
    assert len(requests) == 3, requests
    # All three catalogs use the same attributed photo renderer.
    items = json.loads(CATALOG)
    photos = {"P30", "P36", "P40", "P59", "P89", "P91", "P94", "P95", "P96"}
    assert photos <= {item["id"] for item in items if item.get("photo")}
    for name, kind in (("技術探訪", "T"), ("現象図鑑", "P")):
        panel.get_by_role("button", name=name, exact=True).click()
        expected = [item for item in items if item["id"].startswith(kind) and item.get("photo")]
        assert expected
        assert panel.get_by_role("button", name="観測画像を表示").count() == len(expected)
        for item in expected:
            card = panel.locator("article").filter(
                has=page.get_by_role("heading", name=item["title"], exact=True)
            )
            assert card.locator("details").count() == 1
            assert card.locator(".nx-discovery-photo-credit a").count() == 2
            assert (
                card.locator(".nx-discovery-photo-credit a").first.get_attribute("href")
                == item["photo"]["source"]
            )
    panel.get_by_role("button", name="今日の3つ", exact=True).click()
    panel.get_by_role("button", name="行きたいリストに保存").click()
    panel.locator('article[data-kind="P"]').get_by_role("button", name="発見として記録").click()
    panel.get_by_role("button", name="自分だけの研究室").click()
    panel.locator(".nx-discovery-room svg").wait_for(state="visible")
    assert panel.locator("svg [data-equipment=library]").count() == 1
    assert panel.locator("svg [data-equipment=microscope]").count() == 0
    assert panel.locator("svg [data-equipment=globe]").count() == 1
    assert panel.locator("svg [data-equipment=map]").count() == 1
    panel.get_by_role("button", name="専門設備展示室").click()
    assert panel.locator("article").count() == 12
    assert panel.locator("svg [data-equipment]").count() == 0
    for name in (
        "電気・エネルギー",
        "地球・宇宙観測",
        "社会基盤・実験技術",
        "光学・材料研究",
        "機械・流体研究",
        "生命・化学研究",
        "情報・通信研究",
        "計測・環境研究",
    ):
        panel.get_by_role("button", name=name, exact=True).click()
        assert panel.locator("article").count() == 10
        assert panel.locator("svg [data-equipment]").count() == 0
        assert panel.locator(".nx-discovery-room svg").count() == 1
        assert panel.evaluate("el => el.scrollWidth <= el.clientWidth + 1")
    panel.get_by_role("button", name="基本研究室").click()
    assert nav_buttons.evaluate_all(
        "buttons => buttons.length === fixture.navButtons.length && buttons.every((el, i) => el === fixture.navButtons[i])"
    )
    assert panel.evaluate("el => el.scrollWidth <= el.clientWidth + 1")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    # A change of account dismisses the old dialog and isolates its local data.
    page.evaluate("switchFixture('account-A')")
    panel.wait_for(state="detached")
    launch.click()
    panel.get_by_role("button", name="自分だけの研究室").click()
    assert panel.locator("svg [data-equipment=microscope]").count() == 1
    assert panel.locator("svg [data-equipment=globe]").count() == 0
    assert panel.locator("svg [data-equipment=map]").count() == 0
    page.wait_for_function("localStorage.getItem('nexus.discovery.v1.account.account-A')")
    page.evaluate("switchFixture('account-B')")
    panel.wait_for(state="detached")
    launch.click()
    panel.get_by_role("button", name="自分だけの研究室").click()
    assert panel.locator("svg [data-equipment]").count() == 1
    page.wait_for_function("localStorage.getItem('nexus.discovery.v1.account.account-B')")
    page.evaluate("switchFixture(null)")
    panel.wait_for(state="detached")
    launch.click()
    panel.get_by_role("button", name="自分だけの研究室").click()
    assert panel.locator("svg [data-equipment=globe]").count() == 1
    assert panel.locator("svg [data-equipment=microscope]").count() == 0
    panel.get_by_role("button", name="閉じる").click()
    panel.wait_for(state="detached")
    assert launch.evaluate("el => document.activeElement === el")
    durations = []
    for _ in range(20):
        start = time.perf_counter()
        launch.click()
        panel.get_by_role("button", name="自分だけの研究室").click()
        panel.locator("svg").wait_for(state="visible")
        durations.append((time.perf_counter() - start) * 1000)
        panel.get_by_role("button", name="閉じる").click()
        panel.wait_for(state="detached")
        assert page.locator(".nx-discovery-room").count() == 0
    assert len(requests) == 4, requests
    keys = page.evaluate("Object.keys(localStorage).filter(k => k.startsWith('nexus.discovery'))")
    assert set(keys) == {
        "nexus.discovery.v1",
        "nexus.discovery.v1.account.account-A",
        "nexus.discovery.v1.account.account-B",
        "nexus.discovery.records.v1",
    }, keys
    print(
        json.dumps(
            {
                "viewport": width,
                "cycles": 20,
                "median_ui_ms": round(statistics.median(durations), 2),
                "residual_rooms": 0,
                "catalog_requests": 1,
                "lab_module_requests": 1,
                "external_requests": 0,
                "scope_isolation": "passed",
            }
        )
    )
    # Explicit image requests only, with synthetic response and failure (no live external fetch).
    launch.click()
    panel.get_by_role("button", name="絶景一覧", exact=True).click()
    cards = panel.locator("article")
    first = cards.nth(0)
    second = cards.nth(1)
    assert first.get_by_text("原典の要約", exact=True).count() == 1
    assert first.locator("details").count() == 1
    assert first.locator(".nx-discovery-art svg").count() == 1
    first.get_by_role("button", name="観測画像を表示").click()
    first.locator(".nx-discovery-photo").wait_for(state="visible")
    assert first.locator(".nx-discovery-photo-credit").is_visible()
    second.get_by_role("button", name="観測画像を表示").click()
    second.get_by_role("button", name="画像取得失敗・再試行").wait_for(state="visible")
    assert second.locator(".nx-discovery-art svg").count() == 1
    hubble = cards.nth(65)
    assert hubble.get_by_text("原典の解説（ESA/Hubble）", exact=True).count() == 1
    hubble.get_by_role("button", name="観測画像を表示").click()
    hubble.get_by_role("button", name="画像取得失敗・再試行").wait_for(state="visible")
    assert hubble.locator(".nx-discovery-art svg").count() == 1
    assert requests[-1] == "https://cdn.esahubble.org/archives/images/screen/potw1913a.jpg"
    nasa = cards.nth(5)
    assert nasa.get_by_text("原典の解説（NASA Earth Observatory）", exact=True).count() == 1
    nasa.get_by_role("button", name="観測画像を表示").click()
    nasa.get_by_role("button", name="画像取得失敗・再試行").wait_for(state="visible")
    assert nasa.locator(".nx-discovery-art svg").count() == 1
    assert requests[-1] == next(x["photo"]["url"] for x in json.loads(CATALOG) if x["id"] == "V06")
    planet = cards.nth(31)
    assert planet.get_by_text("原典の解説（NASA Photojournal）", exact=True).count() == 1
    planet.get_by_role("button", name="観測画像を表示").click()
    planet.get_by_role("button", name="画像取得失敗・再試行").wait_for(state="visible")
    assert planet.locator(".nx-discovery-art svg").count() == 1
    assert requests[-1] == next(x["photo"]["url"] for x in json.loads(CATALOG) if x["id"] == "V32")
    eso = cards.nth(69)
    assert eso.get_by_text("原典の解説（ESO）", exact=True).count() == 1
    eso.get_by_role("button", name="観測画像を表示").click()
    eso.get_by_role("button", name="画像取得失敗・再試行").wait_for(state="visible")
    assert eso.locator(".nx-discovery-art svg").count() == 1
    assert requests[-1] == "https://cdn.eso.org/images/screen/eso1406a.jpg"
    assert len(requests) == 10, requests
    panel.get_by_role("button", name="閉じる").click()
    panel.wait_for(state="detached")
    page.close()

    # Start a fresh context for each outcome instead of changing responses
    # for previously decoded images in the same page (WebKit memory cache).
    vistas = [x for x in json.loads(CATALOG) if x["id"].startswith("V")]
    assert len(vistas) == 100
    assert len({x["id"] for x in vistas}) == 100
    assert all(
        x.get("summary")
        and all(x.get("photo", {}).get(k) for k in ("url", "source", "credit", "license"))
        for x in vistas
    )
    page, launch, panel, requests = setup_page(browser, width, set())
    launch.click()
    panel.get_by_role("button", name="絶景一覧", exact=True).click()
    cards = panel.locator("article")
    assert cards.count() == 100
    assert len(requests) < 102, requests
    assert vistas[-1]["photo"]["url"] not in requests
    assert panel.get_by_role("button", name="観測画像を表示").count() == 0
    for index, item in enumerate(vistas):
        card = cards.nth(index)
        card.locator(".nx-discovery-art").scroll_into_view_if_needed()
        card.get_by_role("button", name="画像取得失敗・再試行").wait_for(state="visible")
        assert card.locator(".nx-discovery-art svg").count() == 1
        assert not card.locator(".nx-discovery-photo-credit").is_visible()
        assert item["photo"]["url"] in requests, item["id"]
    panel.get_by_role("button", name="閉じる").click()
    panel.wait_for(state="detached")
    page.close()
    print(json.dumps({"viewport": width, "vista_failure_cases": len(vistas)}), flush=True)

    # Independently exercise successful loading and attribution in a fresh context.
    page, launch, panel, requests = setup_page(
        browser, width, {item["photo"]["url"] for item in vistas}
    )
    launch.click()
    panel.get_by_role("button", name="絶景一覧", exact=True).click()
    assert panel.locator("article").count() == 100
    assert len(requests) < 102, requests
    assert vistas[-1]["photo"]["url"] not in requests
    for index, item in enumerate(vistas):
        card = panel.locator("article").nth(index)
        assert card.locator("h3").inner_text() == item["title"]
        card.locator(".nx-discovery-art").scroll_into_view_if_needed()
        card.locator(".nx-discovery-photo").wait_for(state="visible")
        credit = card.locator(".nx-discovery-photo-credit")
        assert credit.is_visible()
        assert item["photo"]["credit"] in credit.inner_text()
        assert (
            credit.get_by_role("link", name="画像原典・クレジット").get_attribute("href")
            == item["photo"]["source"]
        )
        license = credit.get_by_role("link", name=item["photo"]["license"], exact=True)
        assert license.count() == 1
        if item["id"] in ("V14", "V47"):
            assert license.get_attribute("href") == item["photo"]["source"]
        assert card.locator(".nx-discovery-art svg").count() == 0
        assert item["photo"]["url"] in requests, item["id"]
    print(
        json.dumps(
            {
                "viewport": width,
                "vista_success_cases": len(vistas),
                "vista_failure_cases": len(vistas),
                "mode": "mocked_network",
            }
        )
    )
    panel.get_by_role("button", name="閉じる").click()
    panel.wait_for(state="detached")
    page.close()

    # Exercise visible-area auto loading for the added facility and phenomenon photos.
    for success in (False, True):
        for name, kind in (("技術探訪", "T"), ("現象図鑑", "P")):
            added = [item for item in items if item["id"].startswith(kind) and item.get("photo")]
            urls = (
                {urljoin("https://fixture.test/", item["photo"]["url"]) for item in added}
                if success
                else set()
            )
            page, launch, panel, requests = setup_page(browser, width, urls)
            page.evaluate("""() => {
                fixture.photoObservers = new Set();
                fixture.historyObservers = new Set();
                const Observe = window.IntersectionObserver;
                window.IntersectionObserver = class extends Observe {
                    observe(target) {
                        const observers = target.matches('h3')
                            ? fixture.historyObservers : fixture.photoObservers;
                        observers.add(this);
                        super.observe(target);
                    }
                };
            }""")
            launch.click()
            panel.wait_for(state="visible")
            counts = "[fixture.photoObservers.size, fixture.historyObservers.size]"
            before = page.evaluate(counts)
            panel.get_by_role("button", name=name, exact=True).click()
            assert page.evaluate(counts) == [count + 1 for count in before]
            for item in added:
                card = panel.locator("article").filter(
                    has=page.get_by_role("heading", name=item["title"], exact=True)
                )
                card.locator(".nx-discovery-art").scroll_into_view_if_needed()
                if success:
                    card.locator(".nx-discovery-photo").wait_for(state="visible")
                    credit = card.locator(".nx-discovery-photo-credit")
                    assert credit.is_visible()
                    assert item["photo"]["credit"] in credit.inner_text()
                    if item["id"] in {"P10", "P18", "P27", "P28", "P90"}:
                        source = credit.get_by_role("link", name="画像原典・クレジット")
                        assert source.get_attribute("href") == item["photo"]["source"]
                        terms = credit.get_by_role("link", name=item["photo"]["license"])
                        assert terms.get_attribute("href") == (
                            "https://creativecommons.org/licenses/by/4.0/"
                            if item["id"] == "P18"
                            else "https://science.nasa.gov/earth/faq/"
                        )
                    if item["id"] in photos:
                        image = card.locator(".nx-discovery-photo")
                        assert image.get_attribute("alt") == item["title"] + " の実写真"
                        if item["photo"]["source"].startswith("https://www.flickr.com/"):
                            assert (
                                card.locator(".nx-discovery-art a").get_attribute("href")
                                == item["photo"]["source"]
                            )
                    if item["id"] == "P35":
                        license_link = credit.get_by_role("link", name="CC BY 2.0", exact=True)
                        assert (
                            license_link.get_attribute("href")
                            == "https://creativecommons.org/licenses/by/2.0/"
                        )
                    assert card.locator(".nx-discovery-art svg").count() == 0
                else:
                    card.get_by_role("button", name="画像取得失敗・再試行").wait_for(
                        state="visible"
                    )
                    assert card.locator(".nx-discovery-art svg").count() == 1
                    if item["id"] == "P18":
                        origin = card.get_by_role("link", name="写真の原典（ESA/Webb）")
                        expect(origin).to_be_visible()
                        expect(origin).to_have_attribute("href", item["photo"]["source"])
                        nasa = card.get_by_role("link", name="公式資料・画像を見る")
                        expect(nasa).to_have_attribute("href", item["url"])
                expected_url = urljoin("https://fixture.test/", item["photo"]["url"])
                assert unquote(expected_url) in {unquote(url) for url in requests}
            panel.get_by_role("button", name="閉じる").click()
            panel.wait_for(state="detached")
            page.close()


def run_nature_pilot(browser, width):
    """Test navigation, photo outcomes and read-only nature pilot with mocked network."""
    fuji_url = (
        "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d2/"
        "Mount_Fuji_from_Lake_Kawaguchi_s2.jpg/330px-Mount_Fuji_from_Lake_Kawaguchi_s2.jpg"
    )
    zao = "https://www.data.jma.go.jp/vois/data/sendai/212_Zaozan/212_"
    page, launch, panel, requests = setup_page(browser, width, {fuji_url, zao + "picture1.jpg"})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    launch.click()
    panel.wait_for(state="visible")
    before = page.evaluate("JSON.stringify(localStorage)")
    for tab_name, ids in (
        ("日本百名山", ["M001", "M002"]),
        ("一級河川図鑑", ["R001", "R002"]),
        ("活火山図鑑", ["M001", "V001"]),
    ):
        panel.get_by_role("button", name=tab_name, exact=True).click()
        index = panel.locator("details").filter(has_text="対象一覧を検索")
        index.locator(":scope > summary").click()
        search = index.get_by_role("searchbox")
        search.wait_for()
        count, term, hits = {
            "M002": (100, "富士山", 1),
            "R002": (109, "荒川水系", 2),
            "V001": (111, "桜島", 1),
        }[ids[-1]]
        assert index.locator("li").count() == count
        assert index.get_by_text("収録カードへ").count() == 2
        photo_count = {"M002": 74, "R002": 4, "V001": 69}[ids[-1]]
        assert index.get_by_text(f"対象写真登録 {photo_count} / {count}", exact=False).is_visible()
        index.get_by_text("詳細を見る", exact=True).first.click()
        preview = index.locator("article")
        if ids[-1] == "M002":
            assert "夢の散歩" in preview.inner_text()
            assert "2006-06-24" in preview.inner_text()
            assert preview.get_by_text("CC BY-SA 3.0", exact=True).count() == 1
        elif ids[-1] == "V001":
            assert "663highland" in preview.inner_text()
            assert "2014-08-28" in preview.inner_text()
            assert "「写真原典」で拡大" in preview.inner_text()
            link = preview.get_by_role("link", name="写真原典", exact=True)
            assert "Kamuiwakka_Falls_and_Mount_Io" in link.get_attribute("href")
            assert link.get_attribute("target") == "_blank"
        else:
            assert "河川一等兵" in preview.inner_text()
            assert "2011-05-01" in preview.inner_text()
        assert preview.get_attribute("data-dialogue-item") == "nature:" + ids[-1][0] + "101"
        search.fill(term)
        assert preview.count() == 0
        assert index.locator("li").count() == hits
        if ids[-1] == "M002":
            for mountain, terms in (
                ("北岳", "CC0 1.0"),
                ("開聞岳", "著作者によるパブリックドメイン宣言"),
            ):
                search.fill(mountain)
                index.get_by_text("詳細を見る", exact=True).click()
                assert preview.get_by_role("link", name=terms, exact=True).is_visible()
        if ids[-1] == "R002":
            assert "荒川水系（関東）" in index.inner_text()
            assert "荒川水系（北陸）" in index.inner_text()
            search.fill("北陸　荒川")
            assert index.locator("li").count() == 1
            search.fill("")
            only = index.get_by_role("checkbox", name="本川写真ありのみ")
            only.check()
            assert index.locator("ul > li").count() == photo_count
            assert index.get_by_text("収録カードへ").count() == 2
            search.fill("湧別川")
            index.get_by_text("詳細を見る", exact=True).click()
            assert "RJD" in preview.inner_text()
            assert preview.get_by_text("CC BY 3.0", exact=True).is_visible()
            only.uncheck()
            search.fill("渚滑川")
            index.get_by_text("詳細を見る", exact=True).click()
            assert "写真未収録" in preview.inner_text()
            search.fill("木曽川水系")
            assert index.get_by_text("関連施設の写真あり").is_visible()
            index.get_by_text("詳細を見る", exact=True).click()
            assert "木曽川 229 km" in preview.inner_text()
            assert (
                preview.get_by_text("川の歴史", exact=True)
                .get_attribute("href")
                .endswith("/0509_kiso_01.html")
            )
            assert "イタセンパラ" in preview.inner_text()
            assert "長良川河口堰" in preview.inner_text()
            assert (
                preview.get_by_text("主な災害（過去の記録）", exact=True)
                .get_attribute("href")
                .endswith("/0509_kiso_02.html")
            )
            assert (
                preview.get_by_text("自然環境", exact=True)
                .get_attribute("href")
                .endswith("/0509_kiso_04.html")
            )
            search.fill("渡良瀬川")
            assert "利根川水系" in index.inner_text()
        else:
            for name, author, date in (
                ("御嶽山", "Ans", "2006-02-18"),
                ("大雪山", "Noriyoshi Emura", "2015-09-16"),
                ("十勝岳", "Birdman", "2006-07-03"),
                ("乗鞍岳", "Alpsdake", "2013-08-27"),
                ("男体山", "Uraomote yamaneko", "2008-06-14"),
            ):
                search.fill(name)
                index.get_by_text("詳細を見る", exact=True).click()
                assert author in preview.inner_text()
                assert date in preview.inner_text()
                assert preview.get_by_text("CC BY-SA 3.0", exact=True).count() == 1
            search.fill("")
            only = index.get_by_role("checkbox", name="写真ありのみ")
            only.check()
            assert index.locator("ul > li").count() == photo_count
            assert index.get_by_text("収録カードへ").count() == 2
            search.fill("蔵王山")
            index.get_by_text("詳細を見る", exact=True).click()
            assert "2011-11-27" in preview.inner_text()
            assert "気象庁ホームページより" in preview.inner_text()
            assert "Wikimedia Commons" not in preview.inner_text()
            assert (
                preview.get_by_text("写真原典", exact=True).get_attribute("href")
                == zao + "index.html"
            )
            assert (
                preview.get_by_text("画像を拡大", exact=True).get_attribute("href")
                == zao + "picture1.jpg"
            )
            assert preview.get_by_text("気象庁利用条件", exact=False).get_attribute("href") == (
                "https://www.jma.go.jp/jma/kishou/info/coment.html"
            )
            preview.scroll_into_view_if_needed()
            preview.locator("img").wait_for(state="visible")
            search.fill("羅臼岳")
            assert index.locator("ul > li").count() == 1
            only.uncheck()
            index.get_by_text("詳細を見る", exact=True).click()
            assert "663highland" in preview.inner_text()
            assert "2014-08-28" in preview.inner_text()
            assert (
                preview.get_by_text("CC BY-SA 3.0", exact=True).get_attribute("href")
                == "https://creativecommons.org/licenses/by-sa/3.0/"
            )
            if ids[-1] == "V001":
                assert (
                    preview.get_by_text("気象庁の写真集", exact=False)
                    .get_attribute("href")
                    .endswith("volpictures.html#102")
                )
        index.locator(":scope > summary").click()
        cards = panel.locator("article[data-nature-id]")
        assert cards.evaluate_all("els => els.map(el => el.dataset.natureId)") == ids
        assert cards.evaluate_all("els => els.map(el => el.dataset.dialogueItem)") == [
            "nature:" + item_id for item_id in ids
        ]
        assert cards.locator("button.world500-ai-button").count() == 0
        assert panel.evaluate("el => el.scrollWidth <= el.clientWidth + 1")
        for card in cards.all():
            assert card.get_by_role("link", name="写真原典", exact=True).count() == 1
            assert card.get_by_role("link", name="公的資料・原典", exact=True).count() == 1
    fuji = panel.locator('[data-nature-id="M001"]')
    fuji.locator(".nx-discovery-art").scroll_into_view_if_needed()
    fuji.locator("img").wait_for(state="visible")
    page.wait_for_function(
        """() => {
            const img = document.querySelector('[data-nature-id="M001"] img');
            return img && img.complete && img.naturalWidth > 0;
        }"""
    )
    assert fuji.get_by_role("link", name="CC BY-SA 4.0", exact=True).count() == 1
    assert fuji_url in requests
    sakurajima = panel.locator('[data-nature-id="V001"]')
    sakurajima.locator(".nx-discovery-art").scroll_into_view_if_needed()
    sakurajima.get_by_role("button", name="取得できませんでした・再試行").wait_for()
    assert sakurajima.get_by_text("現在の状況ではない", exact=False).count() == 1
    fuji.get_by_role("button", name="富士山を日本百名山で見る").click()
    assert panel.locator('[data-nature-id="M002"]').count() == 1
    fuji.get_by_role("button", name="富士山を活火山で見る").click()
    assert panel.locator('[data-nature-id="V001"]').count() == 1
    panel.get_by_role("button", name="一級河川図鑑", exact=True).click()
    yodo = panel.locator('[data-nature-id="R001"]')
    yodo.get_by_text("関連情報・調査資料", exact=True).click()
    assert yodo.get_by_text("河川の深さ", exact=True).is_visible()
    assert yodo.get_by_text("橋梁：淀川大橋", exact=True).is_visible()
    yodo.get_by_role("button", name=re.compile(r"^信濃川｜")).click()
    assert panel.locator('[data-nature-id="R002"]').count() == 1
    assert page.evaluate("JSON.stringify(localStorage)") == before
    assert not errors, errors
    panel.get_by_role("button", name="閉じる", exact=True).click()
    panel.wait_for(state="detached")
    page.close()
    # Without IntersectionObserver, no photo is requested until a user acts.
    allowed = set()
    page, launch, panel, requests = setup_page(browser, width, allowed, automatic=False)
    launch.click()
    panel.get_by_role("button", name="日本百名山", exact=True).click()
    fuji = panel.locator('[data-nature-id="M001"]')
    assert panel.get_by_role("button", name="実写真を表示", exact=True).count() == 2
    assert not any("wikimedia.org" in url for url in requests)
    fuji.get_by_role("button", name="実写真を表示", exact=True).click()
    retry = fuji.get_by_role("button", name="取得できませんでした・再試行")
    retry.wait_for()
    assert fuji_url in requests
    allowed.add(fuji_url)
    retry.click()
    page.wait_for_function(
        """() => {
            const img = document.querySelector('[data-nature-id="M001"] img');
            return img && img.complete && img.naturalWidth > 0;
        }"""
    )
    assert requests.count(fuji_url) == 2
    yari = panel.locator('[data-nature-id="M002"]')
    assert yari.get_by_role("button", name="実写真を表示", exact=True).count() == 1
    page.close()
    print(json.dumps({"viewport": width, "nature_pilot": "passed", "network": "mocked"}))


def verify_equipment_milestone(browser):
    page, launch, panel, _requests = setup_page(browser, 390, set(), automatic=False)
    page.evaluate("fixture.completed = 249")
    launch.click()
    panel.get_by_role("button", name="自分だけの研究室").click()
    room = panel.get_by_role("button", name="電気・エネルギー", exact=True)
    room.click()
    motor = panel.locator("article").filter(
        has=page.get_by_role("heading", name="電動機模型", exact=True)
    )
    assert motor.get_by_text("解放条件：学習完了250問", exact=True).is_visible()
    assert panel.locator("svg [data-equipment=motor]").count() == 0
    page.evaluate("fixture.completed = 250")
    room.click()
    assert motor.get_by_text("研究室に設置済み", exact=True).is_visible()
    assert panel.locator("svg [data-equipment=motor]").count() == 1
    page.evaluate("fixture.completed = 0")
    room.click()
    assert panel.locator("svg [data-equipment=motor]").count() == 1
    page.close()


def verify_cross_tab_history_totals(browser):
    page, launch, panel, _ = setup_page(browser, 390, set(), automatic=False)
    launch.click()
    panel.get_by_role("button", name="今日の3つ", exact=True).click()
    facility = panel.locator('article[data-kind="T"]')
    facility.get_by_role("button", name="行きたいリストに保存").click()
    for kind in ("P", "T"):
        card = panel.locator(f'article[data-kind="{kind}"]')
        card.get_by_role("button", name="発見として記録").click()
        assert card.get_by_role("button", name="発見済み").is_visible()

    panel.get_by_role("button", name="行きたいリスト", exact=True).click()
    saved = panel.locator("article")
    saved.get_by_role("button", name="発見済み").click()
    assert "累積閲覧 1回" in saved.locator(".nx-discovery-view-count").inner_text()
    summary = panel.locator(".nx-discovery-record-summary").inner_text()
    assert "発見済み 1 / 1" in summary
    assert "累積閲覧 1回" in summary
    total = panel.locator(".nx-discovery-total-summary").inner_text()
    assert "発見 2件" in total
    assert "閲覧済み 2件" in total
    assert "累積閲覧 2回" in total
    page.close()


def verify_shared_browser_storage(browser):
    context = browser.new_context(viewport={"width": 390, "height": 850})
    first, launch_first, panel_first, _ = setup_page(browser, 390, set(), False, context=context)
    second, launch_second, panel_second, _ = setup_page(browser, 390, set(), False, context=context)
    progress_key = "nexus.discovery.v1.account.account-A"
    history_key = "nexus.discovery.records.v1.account.account-A"
    unknown = {
        "count": 4,
        "last": "2026-12-01",
        "today": 1,
        "found": True,
        "laterField": "preserve",
    }
    first.evaluate(
        """([progressKey, historyKey, unknown]) => {
            localStorage.setItem(progressKey, JSON.stringify({
                saved: ['T999'], seen: ['P999'], unlocked: ['futureLab']
            }));
            localStorage.setItem(historyKey, JSON.stringify({'P999': unknown, 'lab:futureLab': unknown}));
        }""",
        [progress_key, history_key, unknown],
    )
    for page, launch, panel in (
        (first, launch_first, panel_first),
        (second, launch_second, panel_second),
    ):
        page.evaluate("switchFixture('account-A')")
        launch.click()
        panel.get_by_role("button", name="現象図鑑", exact=True).click()
        assert "全体：発見 0件" in panel.locator(".nx-discovery-total-summary").inner_text()

    # Both tabs have loaded the same old state. Commit independent actions, including
    # the same item once per dialog opening, while the browser is offline.
    context.set_offline(True)
    first_card = panel_first.locator("article").nth(0)
    second_card = panel_second.locator("article").nth(0)
    other_card = panel_second.locator("article").nth(1)
    for card in (first_card, other_card, second_card):
        card.get_by_role("button", name="発見として記録").click()
        card.get_by_role("button", name="発見済み", exact=True).wait_for()
    second_card.get_by_role("button", name="発見済み", exact=True).click()
    context.set_offline(False)

    # Removing a known saved item from an already-open tab keeps other IDs.
    for panel in (panel_first, panel_second):
        panel.get_by_role("button", name="技術探訪", exact=True).click()
    for panel, index in ((panel_first, 0), (panel_second, 1)):
        panel.locator("article").nth(index).get_by_role(
            "button", name="行きたいリストに保存"
        ).click()
        panel.locator("article").nth(index).get_by_role("button", name="保存済み・解除").wait_for()
    first_save = panel_first.locator("article").nth(0)
    first_save.get_by_role("button", name="保存済み・解除").click()
    first_save.get_by_role("button", name="行きたいリストに保存").wait_for()

    first.close()
    second.close()
    third, launch, panel, _ = setup_page(browser, 390, set(), False, context=context)
    third.evaluate("switchFixture('account-A')")
    launch.click()
    panel.get_by_role("button", name="現象図鑑", exact=True).click()
    assert "累積閲覧 2回" in panel.locator("article").nth(0).inner_text()
    assert "累積閲覧 1回" in panel.locator("article").nth(1).inner_text()
    assert "累積閲覧 3回" in panel.locator(".nx-discovery-total-summary").inner_text()
    progress, history, guest = third.evaluate(
        """keys => keys.map(key => JSON.parse(localStorage.getItem(key)))""",
        [progress_key, history_key, "nexus.discovery.records.v1"],
    )
    assert set(progress["seen"]) == {"P999", "P01", "P02"}
    assert set(progress["saved"]) == {"T999", "T02"}
    assert progress["unlocked"] == ["futureLab"]
    assert history["P999"] == history["lab:futureLab"] == unknown
    assert history["P01"]["today"] == 2 and history["P02"]["today"] == 1
    assert guest is None
    context.close()


def verify_storage_write_retry(browser):
    page, launch, panel, _ = setup_page(browser, 390, set(), automatic=False)
    page.evaluate("""() => {
        const set = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
            if (key === 'nexus.discovery.records.v1' && window.failHistoryWrite)
                throw new DOMException('fixture quota error', 'QuotaExceededError');
            return set.call(this, key, value);
        };
        localStorage.setItem('nexus.discovery.records.v1',
            JSON.stringify({ P02: {count: 4, last: '2026-12-01', today: 1, found: true} }));
        window.failHistoryWrite = true;
    }""")
    launch.click()
    panel.get_by_role("button", name="現象図鑑", exact=True).click()
    panel.locator("article").nth(0).get_by_role("button", name="発見として記録").click()
    panel.get_by_text("端末への保存が完了していません", exact=False).wait_for()
    assert page.evaluate("""() => {
        const history = JSON.parse(localStorage.getItem('nexus.discovery.records.v1'));
        return history.P02.count === 4 && !history.P01;
    }""")
    page.evaluate("window.failHistoryWrite = false")
    panel.locator("article").nth(2).get_by_role("button", name="発見として記録").click()
    panel.get_by_text("端末への保存が完了していません", exact=False).wait_for(state="detached")
    assert page.evaluate("""() => {
        const history = JSON.parse(localStorage.getItem('nexus.discovery.records.v1'));
        return history.P02.count === 4 && history.P01.count === 1 && history.P03.count === 1;
    }""")
    page.close()


def verify_history_rollback(browser):
    page, launch, panel, _ = setup_page(browser, 390, set())
    page.evaluate("""() => localStorage.setItem('nexus.discovery.v1',
        JSON.stringify({saved: [], seen: ['P01'], unlocked: []}))""")
    launch.click()
    panel.get_by_role("button", name="現象図鑑", exact=True).click()
    first = panel.locator("article").first
    first.locator("h3").scroll_into_view_if_needed()
    page.wait_for_function("""() => {
        const entry = JSON.parse(localStorage.getItem('nexus.discovery.records.v1'))?.P01;
        return entry?.found && entry.count === 1;
    }""")
    assert first.get_by_role("button", name="発見済み").count() == 1
    first.get_by_role("button", name="発見済み").click()
    assert "累積閲覧 1回" in first.locator(".nx-discovery-view-count").inner_text()
    panel.get_by_role("button", name="閉じる").click()
    panel.wait_for(state="detached")
    # Simulate the previous release replacing its entire progress object on save.
    page.evaluate("""() => {
        const k = 'nexus.discovery.v1';
        const {saved, seen, unlocked} = JSON.parse(localStorage.getItem(k));
        localStorage.setItem(k, JSON.stringify({saved, seen, unlocked}));
    }""")
    launch.click()
    panel.get_by_role("button", name="現象図鑑", exact=True).click()
    first.locator("h3").scroll_into_view_if_needed()
    page.wait_for_function("""() =>
        JSON.parse(localStorage.getItem('nexus.discovery.records.v1'))?.P01?.count === 2
    """)
    page.evaluate("switchFixture('account-A')")
    panel.wait_for(state="detached")
    launch.click()
    panel.get_by_role("button", name="現象図鑑", exact=True).click()
    first.get_by_role("button", name="発見として記録").click()
    histories = page.evaluate("""() => {
        const key = 'nexus.discovery.records.v1';
        return [JSON.parse(localStorage.getItem(key)).P01,
                JSON.parse(localStorage.getItem(key + '.account.account-A')).P01];
    }""")
    assert [entry["count"] for entry in histories] == [2, 1]
    assert all(entry["found"] for entry in histories)
    page.close()


def verify_earth_history_privacy(browser):
    page, launch, panel, _ = setup_page(browser, 390, set(), automatic=False)
    launch.click()
    panel.get_by_role("button", name="地球の変化", exact=True).click()
    panel.get_by_label("比較対象日").fill("2026-11-08")
    csv = [
        "metric_id,local_date,data_type,source_id,location_id,value_numeric,canonical_unit,"
        "valid_from,valid_to,status,quality_flag,source_url"
    ]
    for day in range(1, 9):
        value = 29 if day == 8 else 11
        csv.append(
            f"WX.01,2026-11-{day:02},OBS,fixture-source,fixture-private-location,{value},C,"
            f"2026-11-{day:02}T00:00:00Z,2026-11-{day + 1:02}T00:00:00Z,OK,,https://fixture.test/raw"
        )
    panel.get_by_label("NEXUS観測CSVを選択").set_input_files(
        {
            "name": "fixture.csv",
            "mimeType": "text/csv",
            "buffer": "\n".join(csv).encode(),
        }
    )
    panel.locator("article").get_by_role("button", name="発見として記録").click()
    raw = page.evaluate("localStorage.getItem('nexus.discovery.records.v1')")
    [(key, entry)] = json.loads(raw).items()
    assert re.fullmatch(r"earth:[a-f0-9]{64}", key)
    assert "fixture-private-location" not in raw and "https://fixture.test/raw" not in raw
    assert entry["found"] and entry["count"] == 1
    page.close()


def verify_science_dialogue(browser, width):
    context = browser.new_context(viewport={"width": width, "height": 850}, has_touch=width < 900)
    page, launch, discovery, _requests = setup_page(browser, width, set(), context=context)
    page.add_style_tag(content=(ROOT / "portal4.css").read_text(encoding="utf-8"))
    page.evaluate("switchFixture('account-A')")
    page.add_script_tag(
        content="""(() => {
        let config = null;
        let session = null;
        window.configureFixtureAi = () => {
            config = {url: location.origin, key: 'synthetic-anon'};
            session = {project: config.url, access: 'synthetic-session', expires: Date.now() + 10000};
        };
        window.aiFixture = {calls: [], cancelled: [], status: 200, hang: false, html: false};
        const originalFetch = window.fetch;
        window.fetch = async (url, options) => {
            if (url !== location.origin + '/functions/v1/nexus-ai-insight')
                return originalFetch(url, options);
            const body = JSON.parse(options.body);
            aiFixture.calls.push({body, method: options.method, redirect: options.redirect,
                apikey: options.headers.apikey, authorization: options.headers.Authorization});
            if (aiFixture.hang) {
                await new Promise((resolve, reject) => {
                    options.signal.addEventListener('abort', () => {
                        aiFixture.cancelled.push(body.item.id);
                        reject(options.signal.reason);
                    }, {once: true});
                });
            }
            if (aiFixture.status !== 200) return Response.json({error: aiFixture.error}, {status: aiFixture.status});
            return Response.json({profile: 'discovery_dialogue', itemId: body.item.id, answer: {
                general: aiFixture.html ? '<img src=x onerror=window.aiInjected=true>' : '合成応答',
                inference: '合成の推論',
            }});
        };
        const realTimeout = window.setTimeout;
        window.setTimeout = (callback, limit, ...args) => {
            if (limit === 55000) aiFixture.expire = callback;
            return realTimeout(callback, limit, ...args);
        };
        """
        + AI_TRANSPORT
        + "\n})();"
    )
    launch.click()
    dock = discovery.locator("details.nx-discovery-ai")
    expect(dock).to_have_count(1)
    for tab, prefix in (("絶景一覧", "V"), ("技術探訪", "T"), ("現象図鑑", "P")):
        discovery.get_by_role("button", name=tab, exact=True).click()
        assert discovery.get_by_role("button", name="AIに質問する", exact=True).count() == 0
        cards = discovery.locator("article[data-dialogue-item]")
        assert set(cards.evaluate_all("(all) => all.map(card => card.dataset.dialogueItem)")) == {
            f"{prefix}{i:02}" for i in range(1, 101)
        }
    assert page.evaluate("aiFixture.calls.length") == 0
    assert discovery.locator("[data-dialogue-selected]").count() == 0
    panel = discovery.locator("#nx-discovery-ai-body")
    question = panel.get_by_role("textbox", name="質問", exact=True)
    send = panel.get_by_role("button", name="送信", exact=True)
    status = panel.get_by_role("status")

    def select(number):
        card = discovery.locator(f'article[data-dialogue-item="P{number:02}"]')
        topic = card.locator("button.nx-discovery-topic")
        if width < 900:
            topic.tap()
        else:
            topic.click()
        expect(topic).to_have_attribute("aria-pressed", "true")
        expect(discovery.locator("[data-dialogue-selected]")).to_have_count(1)
        expect(panel).to_have_attribute("data-item-id", f"P{number:02}")

    first_card = discovery.locator('article[data-dialogue-item="P01"]')
    select(1)
    panel.get_by_text("カードに戻る").click()
    assert not dock.evaluate("el => el.open")
    select(1)
    assert dock.evaluate("el => el.open")
    assert (
        first_card.evaluate("(card) => getComputedStyle(card).borderTopColor")
        == "rgb(197, 153, 69)"
    )
    if not dock.evaluate("(element) => element.open"):
        dock.locator("summary").first.tap()
    expect(question).to_be_visible()
    assert page.evaluate("aiFixture.calls.length") == 0
    question.fill("幻日はなぜ見えますか？")
    send.click()
    expect(status).to_contain_text("接続が未設定")
    expect(status).to_contain_text("質問は送信されていません")
    assert page.evaluate("aiFixture.calls.length") == 0
    page.evaluate("configureFixtureAi()")
    denied_status = page.evaluate(
        """async () => {
            try {
                await portalAskDiscovery('guest', {}, null);
            } catch (error) {
                return error.status;
            }
        }"""
    )
    assert denied_status == 401 and page.evaluate("aiFixture.calls.length") == 0
    panel.get_by_role("button", name="再試行").click()
    expect(status).to_have_text("回答を受信しました。")
    expect(panel.get_by_text("推論・不確実性", exact=True)).to_be_visible()
    expect(panel.get_by_text("原典・画像はAI未確認", exact=False)).to_be_visible()
    assert panel.evaluate("(e) => e.scrollWidth <= e.clientWidth + 1")
    assert panel.bounding_box()["width"] < width
    page.evaluate("aiFixture.html = true")
    panel.get_by_role("combobox", name="回答の詳しさ").select_option("detailed")
    panel.get_by_text("質問例", exact=True).click()
    panel.get_by_role("button", name="数式で説明できますか？").click()
    assert page.evaluate("aiFixture.calls.length") == 1
    send.click()
    expect(
        panel.get_by_text("<img src=x onerror=window.aiInjected=true>", exact=True)
    ).to_be_visible()
    assert panel.locator("img").count() == 0 and not page.evaluate("window.aiInjected")
    first, followup = page.evaluate("aiFixture.calls")
    assert first["method"] == "POST" and first["redirect"] == "error"
    assert first["apikey"] == "synthetic-anon"
    assert first["authorization"] == "Bearer synthetic-session"
    assert first["body"]["item"]["id"] == "P01"
    assert first["body"]["item"]["source"].startswith("https://")
    assert first["body"]["turns"] == []
    assert followup["body"]["depth"] == "detailed"
    assert followup["body"]["turns"] == [
        {"question": "幻日はなぜ見えますか？", "answer": "一般知識：合成応答\n推論：合成の推論"}
    ]
    assert page.evaluate("Object.keys(localStorage).every(k => !k.includes('.dialogue.'))")
    panel.get_by_role("checkbox", name="この端末に対話履歴を保存").check()
    assert page.evaluate("Object.keys(localStorage).some(k => k.includes('.dialogue.'))")
    catalog_titles = {item["id"]: item["title"] for item in json.loads(CATALOG)}
    for number in range(2, 10):
        item_id = f"P{number:02}"
        call_count = page.evaluate("aiFixture.calls.length")
        select(number)
        expect(first_card.locator("button.nx-discovery-topic")).to_have_attribute(
            "aria-pressed", "false"
        )
        assert page.evaluate("aiFixture.calls.length") == call_count
        assert panel.get_by_text("幻日はなぜ見えますか？", exact=True).count() == 0
        question.fill("この現象の原理は？")
        send.click()
        expect(status).to_have_text("回答を受信しました。")
        body = page.evaluate("aiFixture.calls.at(-1).body")
        assert body["item"]["id"] == item_id and body["turns"] == []
        assert body["item"]["title"] == catalog_titles[item_id]

    discovery.get_by_role("button", name="今日の3つ", exact=True).click()
    assert discovery.locator("[data-dialogue-selected]").count() == 0
    assert panel.get_attribute("data-item-id") is None
    expect(dock).to_have_count(1)
    discovery.get_by_role("button", name="現象図鑑", exact=True).click()
    topic = first_card.locator("button.nx-discovery-topic")
    topic.focus()
    topic.press("Enter")
    expect(dock.locator("summary").first).to_be_focused()
    expect(panel.get_by_text("幻日はなぜ見えますか？", exact=True)).to_be_visible()
    question.fill("429を試験")
    page.evaluate("aiFixture.status = 429")
    send.click()
    expect(status).to_contain_text("利用上限")
    expect(panel.get_by_text("無料枠の残回数", exact=False)).to_be_visible()
    for code, label in [
        ("application_quota_exhausted", "アプリの利用上限"),
        ("free_quota_exhausted", "Geminiの無料枠"),
    ]:
        page.evaluate("code => aiFixture.error = code", code)
        panel.get_by_role("button", name="再試行").click()
        expect(status).to_contain_text(label)
    page.evaluate("aiFixture.status = 503")
    panel.get_by_role("button", name="再試行").click()
    expect(status).to_contain_text("現在利用できません")
    page.evaluate("aiFixture.status = 502")
    panel.get_by_role("button", name="再試行").click()
    expect(status).to_contain_text("取得できません")
    page.evaluate("Object.defineProperty(navigator, 'onLine', {configurable: true, value: false})")
    request_count = page.evaluate("aiFixture.calls.length")
    panel.get_by_role("button", name="再試行").click()
    expect(status).to_contain_text("オフライン")
    assert page.evaluate("aiFixture.calls.length") == request_count
    page.evaluate("delete navigator.onLine; aiFixture.status = 200; aiFixture.hang = true")
    panel.get_by_role("button", name="再試行").click()
    expect(send).to_be_disabled()
    panel.locator("form").evaluate("(f) => f.dispatchEvent(new Event('submit', {cancelable:true}))")
    assert page.evaluate("aiFixture.calls.length") == request_count + 1
    page.evaluate("aiFixture.expire()")
    expect(status).to_contain_text("タイムアウト")
    panel.get_by_role("button", name="再試行").click()
    panel.get_by_role("button", name="取消", exact=True).click()
    expect(status).to_contain_text("取り消しました")
    panel.get_by_role("button", name="履歴クリア").click()
    assert panel.get_by_text("幻日はなぜ見えますか？", exact=True).count() == 0
    question.fill("対象切替時に取消")
    send.click()
    expect(send).to_be_disabled()
    select(2)
    assert page.evaluate("aiFixture.cancelled.at(-1)") == "P01"
    expect(send).to_be_enabled()
    assert panel.get_by_text("対象切替時に取消", exact=True).count() == 0
    assert page.evaluate("aiFixture.calls.at(-1).body.item.id") == "P01"
    page.evaluate("""() => {
        const key = 'nexus.discovery.dialogue.v1.account.' +
          encodeURIComponent(portalDiscoveryContext().scope) + ':P10';
        localStorage.setItem(key, JSON.stringify([
          {question: '保存済みの質問', answer: {general: '保存済みの応答', inference: ''}}
        ]));
    }""")
    discovery.get_by_role("button", name="閉じる", exact=True).click()
    expect(discovery).to_have_count(0)
    launch.click()
    discovery.get_by_role("button", name="現象図鑑", exact=True).click()
    select(10)
    if not dock.evaluate("(element) => element.open"):
        dock.locator("summary").first.tap()
    expect(panel.get_by_text("保存済みの質問", exact=True)).to_be_visible()
    assert page.evaluate("aiFixture.calls.at(-1).body.item.id") == "P01"
    page.evaluate("switchFixture('account-B')")
    expect(discovery).to_have_count(0)
    launch.click()
    discovery.get_by_role("button", name="現象図鑑", exact=True).click()
    select(10)
    assert panel.get_by_text("保存済みの質問", exact=True).count() == 0
    context.close()


def verify_cosmos(browser, width):
    page = browser.new_page(viewport={"width": width, "height": 850})
    assets = {
        "cosmos/index.html": "text/html",
        "cosmos/atlas.css?v=693": "text/css",
        "cosmos/atlas.mjs?v=final04-3": "text/javascript",
        "cosmos/catalog.mjs?v=final04-3": "text/javascript",
        "assets/cosmos/apollo17-blue-marble.webp": "image/webp",
        "assets/exoplanets/gallery/eso1821a.webp": "image/webp",
    }

    new_images = {
        "COS-01-002": "assets/cosmos/pia22921.jpg",
        "COS-01-008": "assets/cosmos/pia23791.jpg",
        "COS-01-009": "assets/cosmos/pia18182.jpg",
        "COS-01-010": "assets/cosmos/pia01492.jpg",
        "COS-03-002": "assets/cosmos/lspm-j0207.jpg",
    }
    assets.update({path: "image/jpeg" for path in new_images.values()})

    def serve_cosmos(route):
        prefix = "https://fixture.test/"
        path = route.request.url.removeprefix(prefix)
        if path in assets:
            route.fulfill(path=ROOT / path.split("?")[0], content_type=assets[path])
        else:
            route.abort()

    page.route("**/*", serve_cosmos)
    page.goto("https://fixture.test/cosmos/index.html")
    page.locator("#count").get_by_text("37件", exact=True).wait_for()
    assert page.locator("#primary option").count() == 17
    primary = page.locator("#primary")
    secondary = page.locator("#secondary")
    primary.select_option("COS-10-003")
    secondary.select_option("COS-01-013")
    assert "約920億光年" in page.locator("#scale-result").inner_text()
    for marker in ("#marker", "#comparison"):
        assert 0 <= page.locator(marker).evaluate("(node) => parseFloat(node.style.left)") <= 100
    primary.select_option("COS-08-001")
    secondary.select_option("COS-06-001")
    # All existing cards retain their IDs, an explanation, evidence class and source.
    cards = page.locator("#topics article")
    ids = cards.evaluate_all("(items) => items.map(item => item.dataset.topicId)")
    assert len(set(ids)) == 37
    assert new_images.keys() <= set(ids)
    for topic_id in ids:
        page.locator(f'[data-topic-id="{topic_id}"] button').click()
        detail = page.locator("#topic-detail")
        assert detail.get_by_text("科学的根拠：", exact=False).is_visible()
        figure = detail.locator("figure")
        source = figure.get_by_role("link", name="画像原典", exact=True)
        assert source.is_visible() and source.get_attribute("href").startswith("https://")
        label, credit = figure.locator("figcaption").inner_text().rsplit("｜", 1)
        assert label.strip() and credit.strip()
        if not figure.locator("img").count():
            assert figure.get_by_text("画像未収録（原典へのリンクのみ）", exact=True).is_visible()
        if topic_id in new_images:
            photo = detail.locator("figure img")
            assert (
                photo.evaluate("async img => { await img.decode(); return img.naturalWidth }")
                == 640
            )
            assert photo.get_attribute("src") == "../" + new_images[topic_id]
            assert "NASA" in detail.locator("figcaption").inner_text()
            for name in ("画像原典", "利用条件"):
                assert (
                    detail.get_by_role("link", name=name, exact=True)
                    .get_attribute("href")
                    .startswith("https://")
                )
        refs = detail.locator("ul a")
        assert refs.count() > 0
        assert all(
            url.startswith("https://")
            for url in refs.evaluate_all("(items) => items.map(a => a.href)")
        )
        page.keyboard.press("Escape")
    page.get_by_role("button", name="水星の詳細を見る", exact=True).click()
    assert page.get_by_text("赤道直径 約4,879 km", exact=True).is_visible()
    assert page.get_by_text("質量 約0.330 × 10²⁴ kg", exact=False).is_visible()
    assert page.locator('a[href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/"]').is_visible()
    page.get_by_role("button", name="約2周", exact=True).click()
    assert page.get_by_text(re.compile(r"^正解。\s*176")).is_visible()
    page.keyboard.press("Escape")
    assert page.locator("#category option").count() == 11
    page.get_by_role("button", name="月の詳細を見る", exact=True).click()
    page.get_by_role("button", name="約2.56秒", exact=True).click()
    assert page.get_by_text(re.compile(r"^正解。\s*往復")).is_visible()
    page.keyboard.press("Escape")
    page.get_by_role("button", name="太陽系外惑星の詳細を見る", exact=True).click()
    quiz = page.get_by_role("dialog")
    assert "nx-discovery-open" in quiz.get_by_role(
        "link", name="NEXUS に戻り", exact=False
    ).get_attribute("href")
    quiz.get_by_role("button", name="0.1倍", exact=True).click()
    assert quiz.get_by_text("面積比が0.01", exact=False).is_visible()
    page.keyboard.press("Escape")
    page.locator("#query").fill("重力流域　ＣＯＳ-０８-００１")
    assert page.locator("#topics article").count() == 1
    page.locator("#query").fill("ＬＡＮＩＡＫＥＡ")
    assert page.locator("#topics article").count() == 1
    page.get_by_role("button", name="ラニアケア超銀河団の詳細を見る").click()
    dialog = page.get_by_role("dialog")
    assert dialog.get_by_text("観測データに基づく速度場再構成図", exact=False).is_visible()
    assert dialog.locator("figure img").count() == 0
    assert dialog.get_by_text("画像未収録（原典へのリンクのみ）", exact=True).is_visible()
    dialog.get_by_role("button", name="+300 km/s", exact=True).click()
    assert dialog.get_by_text(re.compile(r"^正解。")).is_visible()
    page.keyboard.press("Escape")
    assert not dialog.is_visible()
    assert page.get_by_role("button", name="ラニアケア超銀河団の詳細を見る").evaluate(
        "(button) => document.activeElement === button"
    )
    page.locator("#query").fill("ブラックホール")
    page.get_by_role("button", name="ブラックホールの詳細を見る", exact=True).click()
    assert dialog.get_by_text("画像未収録（原典へのリンクのみ）", exact=True).is_visible()
    dialog.get_by_role("button", name="ブラックホール周囲の電波放射", exact=True).click()
    assert dialog.get_by_text(re.compile(r"^正解。")).is_visible()
    page.keyboard.press("Escape")
    page.locator("#query").fill("Gravitational Waves")
    assert page.locator("#topics article").count() == 1
    page.locator("#query").fill("")
    page.locator("#category").select_option("1")
    page.get_by_role("button", name="太陽系外惑星の詳細を見る").click()
    photo = dialog.get_by_role("img", name="直接撮像", exact=False)
    assert (
        photo.evaluate("async (image) => { await image.decode(); return image.naturalWidth }") > 0
    )
    dialog.get_by_role("button", name="閉じる", exact=True).click()
    page.locator("#category").select_option("0")
    # Earth was loaded during the card sweep. Exercise its first request in a fresh context.
    failed = browser.new_page(viewport={"width": width, "height": 850})
    failed.route("**/*", serve_cosmos)
    blocked = []

    def block_earth(route):
        blocked.append(route.request.url)
        route.abort()

    failed.route("**/apollo17-blue-marble.webp", block_earth)
    failed.goto("https://fixture.test/cosmos/index.html")
    failed.get_by_role("button", name="地球の詳細を見る", exact=True).click()
    fallback = failed.get_by_role("dialog")
    fallback.get_by_text("画像を取得できませんでした。", exact=True).wait_for()
    assert blocked
    assert "NASA" in fallback.locator("figcaption").inner_text()
    assert (
        fallback.get_by_role("link", name="画像原典").get_attribute("href").startswith("https://")
    )
    failed.keyboard.press("Escape")
    assert not fallback.is_visible()
    failed.close()
    page.locator("#primary").select_option("COS-06-001")
    assert "約1倍" in page.locator("#scale-result").inner_text()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        for engine in ("chromium", "webkit"):
            browser = getattr(playwright, engine).launch()
            for width in (360, 768, 1200):
                verify_cosmos(browser, width)
            for width in (390, 1200):
                print(engine)
                run(browser, width)
                run_nature_pilot(browser, width)
            run_nature_pilot(browser, 768)
            for width in (390, 768, 1200):
                verify_backdrop_gestures(browser, width)
            verify_equipment_milestone(browser)
            verify_cross_tab_history_totals(browser)
            verify_shared_browser_storage(browser)
            verify_storage_write_retry(browser)
            verify_history_rollback(browser)
            verify_earth_history_privacy(browser)
            for width in (390, 768, 1200):
                verify_science_dialogue(browser, width)
            page, launch, panel, _requests = setup_page(browser, 768, set())
            launch.click()
            cosmos_link = panel.get_by_role("link", name="COSMOS 宇宙科学図鑑", exact=True)
            expect(cosmos_link).to_have_attribute("href", "./cosmos/index.html")
            expect(cosmos_link).to_have_attribute("target", "_blank")
            panel.get_by_role("button", name="太陽系外惑星図鑑", exact=True).click()
            assert cosmos_link.get_attribute("aria-pressed") is None
            panel.get_by_text("既存収録惑星6,476天体｜該当6,476天体", exact=False).wait_for()
            verify_planet_gallery(page, panel)
            page.close()
            page, launch, panel, _requests = setup_page(browser, 390, set())
            page.route("**/nasa-20261209.json", lambda route: route.abort())
            launch.click()
            panel.get_by_role("button", name="太陽系外惑星図鑑", exact=True).click()
            status = panel.get_by_text(
                "公式収録を読み込めません。暫定データを表示しています。", exact=False
            )
            status.wait_for()
            totals = re.search(r"既存収録惑星([\d,]+)天体｜該当([\d,]+)天体", status.inner_text())
            assert totals and totals.group(1) == totals.group(2)
            panel.get_by_role("searchbox", name="太陽系外惑星を検索").fill("TRAPPIST-1")
            assert status.inner_text().count(f"既存収録惑星{totals.group(1)}天体") == 1
            assert "該当7天体" in status.inner_text()
            page.close()
            browser.close()
