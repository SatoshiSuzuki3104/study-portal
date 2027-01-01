"""Hidden bird sightings on the real HOME, with synthetic rolls and blocked external network."""

from playwright.sync_api import expect

from urllib.parse import quote

ENTRY = quote("技術資格 Study Portal Ver.2.6.html")


def check_birds(browser, local, width, height, device):
    context = browser.new_context(
        viewport={"width": width, "height": height},
        is_mobile=device,
        has_touch=device,
        service_workers="block",
        reduced_motion="reduce",
    )
    context.route(
        "**/*",
        lambda route: route.continue_() if route.request.url.startswith(local) else route.abort(),
    )
    context.add_init_script(
        """sessionStorage.setItem('nexus.hiddenBirds.session.v1:guest:start',
          JSON.stringify({id:'synthetic-woodcock',species:'woodcock'}));
        sessionStorage.setItem('nexus.hiddenBirds.session.v1:guest:appearance', 'null');"""
    )
    page = context.new_page()
    bird = page.locator(".nx-hidden-bird")
    try:
        page.goto(local + ENTRY, wait_until="domcontentloaded")
        page.wait_for_function(
            "document.getElementById('storageStartup').hidden && window.portalDiscoveryContext?.()?.scope==='guest'"
        )
        expect(bird).to_be_visible()
        # Wait for the initial HOME layout to settle; still require the actual hit target.
        page.wait_for_function(
            """() => {
              const el = document.querySelector('.nx-hidden-bird');
              if (!el || el.hidden) return false;
              const box = el.getBoundingClientRect();
              return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) === el;
            }"""
        )
        bird.click(trial=True)
        # Motion reduction leaves the original pixel sprite static.
        canvas = bird.locator("canvas")
        first = canvas.evaluate("el => el.toDataURL()")
        page.wait_for_timeout(320)
        assert canvas.evaluate("el => el.toDataURL()") == first
        assert canvas.evaluate(
            "el => el.getContext('2d').getImageData(0, 0, 32, 28).data.some(x => x !== 0)"
        )
        if device:
            bird.tap()
        else:
            bird.focus()
            page.keyboard.press("Enter")
        expect(page.locator(".nx-bird-toast")).to_contain_text("累計 1回")
        expect(page.locator(".nx-bird-toast")).to_contain_text("記念の羽根")
        expect(page.locator(".nx-bird-toast")).to_contain_text("週間初発見章 獲得！")
        expect(bird).to_have_count(0)
        page.reload(wait_until="domcontentloaded")
        page.wait_for_function("document.getElementById('storageStartup').hidden")
        expect(bird).to_have_count(0)
        expected_count = 1
        if not device:
            page.evaluate("""sessionStorage.setItem('nexus.hiddenBirds.session.v1:guest:appearance',
              JSON.stringify({id:'synthetic-tit',species:'tit'}));""")
        page.locator("#themePickerTrigger").click()
        if not device:
            expect(bird).to_be_visible()
            expect(bird).to_have_attribute("aria-label", "シマエナガを観察する")
            page.emulate_media(reduced_motion="no-preference")
            sprite = bird.locator("canvas")
            original = sprite.evaluate("el => el.toDataURL()")
            page.wait_for_function(
                "initial => document.querySelector('.nx-hidden-bird canvas').toDataURL() !== initial",
                arg=original,
            )
            bird.click()
            expect(page.locator(".nx-bird-toast")).to_contain_text("累計 2回")
            expect(bird).to_have_count(0)
            page.locator("#themePickerClose").click()
            page.locator("#themePickerTrigger").click()
            expect(bird).to_have_count(0)
            expected_count = 2
        page.locator(".nx-bird-collection").click()
        journal = page.locator(".nx-bird-journal")
        expect(journal).to_contain_text(f"累計 {expected_count}回")
        expect(journal).to_contain_text("アメリカヤマシギ")
        expect(journal).to_contain_text("未発見" if device else "シマエナガ")
        expect(journal).to_contain_text("記念の羽根")
        guide = journal.get_by_role("button", name="アメリカヤマシギの詳しい解説")
        guide.click()
        detail = journal.locator(".nx-bird-guide-detail").first
        expect(detail).to_be_visible()
        expect(detail).to_contain_text("Scolopax minor")
        expect(detail).to_contain_text("NEXUSに採用した理由")
        expect(detail).to_contain_text("GIF準備中")
        expect(detail.get_by_role("link", name="実写映像候補を見る（外部）")).to_be_visible()
        guide.click()
        expect(detail).not_to_be_visible()
        journal.get_by_role("button", name="勲章コレクション").click()
        medals = journal.locator(".nx-bird-medals")
        expect(medals).to_be_visible()
        expect(medals.locator(".nx-medal-first")).to_have_count(expected_count)
        expect(medals.locator(".nx-medal-locked")).to_have_count(28 - expected_count)
        expect(medals).to_contain_text("次の勲章まであと 1回")
        expect(medals).to_contain_text("毎週月曜日 04:00")
        expect(medals).to_contain_text("翌月曜日 03:59")
        expect(medals.get_by_role("combobox", name="勲章の対象週")).to_be_visible()
        assert medals.evaluate("el => el.scrollWidth <= el.clientWidth")
        journal.get_by_role("button", name="勲章コレクション").click()
        expect(medals).not_to_be_visible()
        journal.get_by_role("checkbox").uncheck()
        expect(journal.get_by_role("checkbox")).not_to_be_checked()
        journal.get_by_role("button", name="閉じる").click()
        # Add a synthetic observation seven days earlier in the same isolated guest scope.
        page.evaluate(
            """async () => {
              const db = await new Promise((resolve, reject) => {
                const req = indexedDB.open('nexus-hidden-birds-v1');
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => reject(req.error);
              });
              await new Promise((resolve, reject) => {
                const tx = db.transaction('sightings', 'readwrite');
                tx.objectStore('sightings').add({
                  scope:'guest', id:'synthetic-previous-week', species:'woodcock',
                  foundAt: Date.now() - 7 * 86400000
                });
                tx.oncomplete = resolve;
                tx.onabort = () => reject(tx.error);
              });
              db.close();
            }"""
        )
        page.locator(".nx-bird-collection").click()
        expect(journal).to_contain_text(f"累計 {expected_count + 1}回")
        journal.get_by_role("button", name="勲章コレクション").click()
        week = medals.get_by_role("combobox", name="勲章の対象週")
        expect(week.locator("option")).to_have_count(2)
        expect(medals).to_contain_text(f"この週の観察 {expected_count}回")
        week.select_option(index=1)
        expect(medals).to_contain_text("この週の観察 1回")
        expect(medals.locator(".nx-medal-first")).to_have_count(1)
        week.select_option(index=0)
        expect(medals.locator(".nx-medal-first")).to_have_count(expected_count)
        journal.get_by_role("button", name="閉じる").click()
        page.locator("#themePickerClose").click()
        page.reload(wait_until="domcontentloaded")
        page.wait_for_function("document.getElementById('storageStartup').hidden")
        expect(bird).to_have_count(0)
        print(f"PASS hidden birds {width}×{height}")
    finally:
        context.close()


def check_bird_sync(browser):
    """Use two independent browser profiles and only the existing mock account RPC."""
    from copy import deepcopy
    import json
    from urllib.parse import parse_qs, urlsplit

    from test_storage import (
        ACCOUNT,
        APP_HOST,
        AUTH,
        CFG,
        PROJECT,
        backup_state,
        serve_portal,
        sync_device,
    )

    remote = {
        "revision": 1,
        "updated_at": "2026-12-30T00:00:00Z",
        "payload": backup_state(1, "synthetic bird-sync learning record"),
    }
    remote["payload"].pop("sel")
    original_records = deepcopy(remote["payload"]["records"])

    def cloud(route):
        url = urlsplit(route.request.url)
        headers = {
            "Access-Control-Allow-Origin": f"https://{APP_HOST}",
            "Access-Control-Allow-Headers": "authorization, apikey, content-type",
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        }
        if route.request.method == "OPTIONS":
            route.fulfill(status=204, headers=headers)
        elif url.path == "/rest/v1/study_portal_state":
            columns = parse_qs(url.query)["select"][0].split(",")
            route.fulfill(json=[{column: remote[column] for column in columns}], headers=headers)
        elif url.path == "/rest/v1/rpc/study_portal_commit":
            body = route.request.post_data_json
            if body["p_expected"] != remote["revision"]:
                route.fulfill(json={"conflict": True}, headers=headers)
            else:
                remote.update(revision=remote["revision"] + 1, payload=body["p_payload"])
                route.fulfill(json={"ok": True, "revision": remote["revision"]}, headers=headers)
        else:
            route.abort()

    def open_device(width, bird_id, species):
        context = browser.new_context(
            viewport={"width": width, "height": 950},
            service_workers="block",
            has_touch=width < 600,
            reduced_motion="reduce",
        )
        page = context.new_page()
        page.add_init_script(
            f"""
            localStorage.setItem({json.dumps(CFG)}, JSON.stringify({{url:{json.dumps(PROJECT)},key:'sb_publishable_synthetic'}}));
            localStorage.setItem({json.dumps(AUTH)}, JSON.stringify({{
              project:{json.dumps(PROJECT)},user:{{id:'synthetic',email:'bird@fixture.test'}},
              access:'synthetic',expires:Date.now()+3600000
            }}));
            sessionStorage.setItem({json.dumps("nexus.hiddenBirds.session.v1:" + ACCOUNT + ":start")},
              JSON.stringify({{id:{json.dumps(bird_id)},species:{json.dumps(species)}}}));
            sessionStorage.setItem({json.dumps("nexus.hiddenBirds.session.v1:" + ACCOUNT + ":appearance")},'null');
            """
        )
        serve_portal(page, cloud=cloud)
        page.wait_for_function("document.querySelector('#syncBadge').textContent === '同期済み'")
        return context, page

    desktop_context, desktop = open_device(1280, "pc-bird", "kingfisher")
    phone_context, phone = open_device(390, "phone-bird", "shoebill")
    try:
        # Independent discoveries before explicit cross-device sync.
        for page, name, key in (
            (desktop, "カワセミ", "bird:pc-bird"),
            (phone, "ハシビロコウ", "bird:phone-bird"),
        ):
            bird = page.locator(".nx-hidden-bird")
            expect(bird).to_have_attribute("aria-label", name + "を観察する")
            bird.click()
            expect(page.locator(".nx-bird-toast")).to_contain_text(name)
            page.wait_for_function("key => Boolean(state.birdSightings?.[key])", arg=key)
        for page in (desktop, phone, desktop):
            sync_device(page)
        assert set(remote["payload"]["birdSightings"]) == {"bird:pc-bird", "bird:phone-bird"}
        assert all(
            set(row) == {"id", "species", "foundAt"}
            for row in remote["payload"]["birdSightings"].values()
        )
        assert remote["payload"]["records"] == original_records
        # Reopening the same account scope imports remote IDs into the existing local ledger.
        for page in (desktop, phone):
            page.reload(wait_until="domcontentloaded")
            page.wait_for_function(
                "document.querySelector('#syncBadge').textContent === '同期済み'"
            )
            page.locator("#themePickerTrigger").click()
            page.locator(".nx-bird-collection").click()
            journal = page.locator(".nx-bird-journal")
            expect(journal).to_contain_text("累計 2回")
            expect(journal).to_contain_text("カワセミ")
            expect(journal).to_contain_text("ハシビロコウ")
            journal.get_by_role("button", name="閉じる").click()
            page.locator("#themePickerClose").click()
            assert page.evaluate("portalBirdHistory('guest', [])") is None
            assert page.evaluate("portalBirdHistory('another', [])") is None
        # Existing account-local IDB entries (from the pre-sync version) migrate, while guest rows do not.
        desktop.evaluate(
            """async scope => {
                const req = indexedDB.open('nexus-hidden-birds-v1', 1);
                const db = await new Promise((resolve, reject) => {
                    req.onsuccess = () => resolve(req.result);
                    req.onerror = () => reject(req.error);
                });
                await new Promise((resolve, reject) => {
                    const tx = db.transaction('sightings', 'readwrite');
                    const store = tx.objectStore('sightings');
                    store.add({scope, id:'legacy-bird',species:'woodcock',foundAt:1700000000000});
                    store.add({scope:'guest',id:'private-bird',species:'tit',foundAt:1700000000000});
                    tx.oncomplete = resolve;
                    tx.onerror = () => reject(tx.error);
                });
                db.close();
                window.dispatchEvent(new Event('nexus-discovery-context'));
            }""",
            ACCOUNT,
        )
        desktop.wait_for_function("Boolean(state.birdSightings?.['bird:legacy-bird'])")
        sync_device(desktop)
        sync_device(phone)
        sync_device(desktop)
        assert set(remote["payload"]["birdSightings"]) == {
            "bird:pc-bird",
            "bird:phone-bird",
            "bird:legacy-bird",
        }
        # Repeated normal sync does not create a new bird or touch the learning record.
        sync_device(desktop)
        assert len(remote["payload"]["birdSightings"]) == 3
        assert remote["payload"]["records"] == original_records
        print("PASS hidden birds account sync: desktop + phone, repeat sync, scope isolation")
    finally:
        phone_context.close()
        desktop_context.close()
