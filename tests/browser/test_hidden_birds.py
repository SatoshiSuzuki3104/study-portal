"""Hidden bird sightings on the real HOME, with synthetic rolls and blocked external network."""

import re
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
        shortcut = page.locator("#homePane").get_by_role("button", name="野鳥観察記録", exact=True)
        daily = page.locator(".nx-home-daily-buttons")
        expect(daily.get_by_role("button")).to_have_count(6)
        expect(daily.locator("button:disabled")).to_have_count(5)
        assert daily.evaluate("el => el.scrollWidth <= el.clientWidth")
        expect(shortcut).to_be_visible()
        assert shortcut.evaluate("el => el.getBoundingClientRect().right <= innerWidth")
        shortcut.click()
        direct = page.get_by_role("dialog", name="野鳥観察記録")
        expect(direct).to_contain_text("累計 1回")
        direct.get_by_role("button", name="閉じる").click()
        expect(direct).to_have_count(0)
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
        expect(journal.locator(".nx-bird-week b")).to_have_text(["0"] * 6 + [str(expected_count)])
        guide = journal.get_by_role("button", name="アメリカヤマシギの詳しい解説")
        guide.click()
        detail = journal.locator(".nx-bird-guide-detail").first
        expect(detail).to_be_visible()
        expect(detail).to_contain_text("Scolopax minor")
        expect(detail).to_contain_text("NEXUSに採用した理由")
        expect(detail.get_by_role("link", name="元映像を見る（外部）")).to_be_visible()
        expect(detail).to_contain_text("Rhododendrites")
        expect(detail.locator(".nx-bird-gif")).to_have_count(0)
        detail.get_by_role("button", name="実写GIFを見る").click()
        gif = detail.locator(".nx-bird-gif")
        expect(gif).to_be_visible()
        page.wait_for_function("document.querySelector('.nx-bird-gif')?.naturalWidth > 0")
        expect(gif).to_have_attribute("src", re.compile(r"/assets/bird-footage/woodcock\.gif$"))
        detail.get_by_role("button", name="停止").click()
        expect(gif).to_have_count(0)
        guide.click()
        expect(detail).not_to_be_visible()
        journal.get_by_role("button", name="勲章コレクション").click()
        medals = journal.locator(".nx-bird-medals")
        expect(medals).to_be_visible()
        expect(medals.locator(".nx-medal-first")).to_have_count(expected_count)
        expect(medals.locator(".nx-medal-locked")).to_have_count(56 - expected_count)
        expect(medals).to_contain_text("次の勲章まであと 1回")
        expect(medals).to_contain_text("毎週月曜日 04:00")
        expect(medals).to_contain_text("翌月曜日 03:59")
        expect(medals.get_by_role("combobox", name="勲章の対象週")).to_be_visible()
        assert medals.evaluate("el => el.scrollWidth <= el.clientWidth")
        first_medal = medals.get_by_role("button", name="アメリカヤマシギ 初発見章を拡大")
        coin = first_medal.locator(".nx-bird-medal")
        expect(coin).to_have_attribute("data-species", "woodcock")
        expect(coin).to_have_css("background-image", re.compile(r"medals-basic\.webp"))
        expect(coin).to_have_css("background-size", "400% 700%")
        assert coin.locator("*").count() == 0
        assert medals.locator(".nx-medal-locked[data-species]").count() == 0
        # Every row uses the same increasing tier sizes (including locked placeholders).
        # Slots keep the full tappable area even when the first medal is small.
        sizes = (
            medals.locator(".nx-bird-medal-row")
            .first.locator(".nx-bird-medal-grid .nx-bird-medal")
            .evaluate_all("nodes => nodes.map(node => node.getBoundingClientRect().width)")
        )
        assert len(sizes) == 8 and all(a < b for a, b in zip(sizes, sizes[1:]))
        button_size = first_medal.bounding_box()
        assert button_size["width"] >= 44 and button_size["height"] >= 44
        first_medal.click()
        preview = medals.locator(".nx-bird-medal-preview:visible")
        expect(preview).to_contain_text("アメリカヤマシギ · 初発見章")
        expect(preview).to_contain_text("授与機関：NEXUS")
        expect(preview).to_contain_text(re.compile(r"対象期間：.*04:00.*03:59"))
        expect(preview).to_contain_text(re.compile(r"獲得日時：.*[0-9]{2}:[0-9]{2}:[0-9]{2}（日本時間）"))
        expect(preview.locator(".nx-bird-medal[data-species='woodcock']")).to_be_visible()
        first_medal.click()
        expect(preview).to_have_count(0)
        journal.get_by_role("button", name="勲章コレクション").click()
        expect(medals).not_to_be_visible()
        if not device:
            hunt = page.evaluate("JSON.parse(localStorage.getItem('nexus.hiddenBirds.hunt:guest'))")
            assert len({row["tool"] for row in hunt["birds"]}) == 2
            assert all(row["tool"] != "home" for row in hunt["birds"])
            journal.get_by_role("button", name="ごほうびモード").click()
            journal.get_by_role("button", name="閉じる").click()
            page.locator("#themePickerClose").click()
            page.evaluate("""localStorage.setItem('nexus.hiddenBirds.hunt:guest', JSON.stringify({
              day:Math.floor((Date.now()+32400000)/86400000),
              birds:[{tool:'chronicle',id:'hunt-one',species:'tit'},
                     {tool:'cognition',id:'hunt-two',species:'woodcock'}]}))""")
            page.locator("#modeDiary").click()
            expect(bird).to_be_visible()
            page.locator("#modeQual").click()
            expect(bird).to_have_count(0)
            page.locator("#modeMemory").click()
            bird.click()
            expect(page.locator(".nx-bird-toast")).to_contain_text("★ +1")
            expect(bird).to_have_count(0)
            page.locator("#modeDiary").click()
            expect(bird).to_have_attribute("aria-label", "シマエナガを観察する")
            bird.click()
            expect(bird).to_have_count(0)
            page.locator("#modeMemory").click()
            page.locator("#modeHome").click()
            expect(bird).to_have_count(0)
            page.locator("#themePickerTrigger").click()
            page.locator(".nx-bird-collection").click()
            expect(journal).to_contain_text("今日の野鳥さがし達成！")
            expect(journal.locator(".nx-bird-week b").last).to_have_text("4")
            expect(journal).to_contain_text("★ 4")
        expect(journal).to_contain_text("記念の羽根")
        expect(journal.locator(".nx-bird-feather")).to_have_count(0)
        if not device:
            check_rewards(page, journal, bird)
        current_count = 50 if not device else expected_count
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
        expect(journal).to_contain_text(f"累計 {current_count + 1}回")
        journal.get_by_role("button", name="勲章コレクション").click()
        week = medals.get_by_role("combobox", name="勲章の対象週")
        expect(week.locator("option")).to_have_count(2)
        expect(medals).to_contain_text(f"この週の観察 {current_count}回")
        week.select_option(index=1)
        expect(medals).to_contain_text("この週の観察 1回")
        expect(medals.locator(".nx-medal-first")).to_have_count(1)
        week.select_option(index=0)
        expect(medals).to_contain_text(f"この週の観察 {current_count}回")
        if not device:
            for name, style in (
                ("白金章", "platinum"),
                ("翠玉章", "emerald"),
                ("蒼玉章", "sapphire"),
                ("虹彩章", "iridescent"),
            ):
                earned = medals.get_by_role("button", name=f"シマエナガ {name}を拡大")
                emblem = earned.locator(".nx-bird-medal")
                expect(emblem).to_have_class(f"nx-bird-medal nx-medal-{style}")
                expect(emblem).to_have_css("background-image", re.compile(r"medals-ornate\.webp"))
                expect(emblem).to_have_attribute("data-species", "tit")
            small = medals.get_by_role("button", name="シマエナガ 初発見章を拡大")
            small.click()
            small_width = preview.locator(".nx-bird-medal").bounding_box()["width"]
            ornate = medals.get_by_role("button", name="シマエナガ 虹彩章を拡大")
            ornate.click()
            assert preview.locator(".nx-bird-medal").bounding_box()["width"] > small_width
            expect(preview).to_contain_text("シマエナガ · 虹彩章")
            completed_coin = preview.locator(".nx-bird-medal[data-species='tit']")
            expect(completed_coin).to_be_visible()
            expect(completed_coin).to_have_css("background-image", re.compile(r"medals-ornate\.webp"))
            assert completed_coin.locator("*").count() == 0
            assert preview.evaluate("el => el.scrollWidth <= el.clientWidth")
            assert page.evaluate(
                """async () => {
                    const images = await Promise.all(['medals-basic', 'medals-ornate'].map(async name => {
                        const image = new Image();
                        image.src = 'assets/bird-medals/' + name + '.webp?v=2';
                        await image.decode();
                        return [image.naturalWidth, image.naturalHeight];
                    }));
                    return images.every(([w, h]) => w === 1280 && h === 2240);
                }"""
            )
            assert page.evaluate(
                """() => {
                    const species = ['woodcock', 'tit', 'kingfisher', 'hoopoe',
                        'ptarmigan', 'snowyOwl', 'shoebill'];
                    const tiers = ['first', 'bronze', 'silver', 'gold', 'platinum',
                        'emerald', 'sapphire', 'iridescent'];
                    const seen = new Set();
                    for (const [row, bird] of species.entries()) {
                        for (const [col, tier] of tiers.entries()) {
                            const coin = document.createElement('span');
                            coin.className = 'nx-bird-medal nx-medal-' + tier;
                            coin.dataset.species = bird;
                            coin.dataset.tier = tier;
                            document.body.append(coin);
                            const style = getComputedStyle(coin);
                            const atlas = col < 4 ? 'medals-basic.webp' : 'medals-ornate.webp';
                            const position = style.backgroundPosition.split(' ').map(parseFloat);
                            const expectedX = (col % 4) * 100 / 3;
                            const expectedY = row * 100 / 6;
                            const valid = style.backgroundImage.includes(atlas)
                                && style.backgroundSize === '400% 700%'
                                && Math.abs(position[0] - expectedX) < 0.01
                                && Math.abs(position[1] - expectedY) < 0.01;
                            coin.remove();
                            if (!valid) return false;
                            seen.add(atlas + ':' + position.join(','));
                        }
                    }
                    return seen.size === 56;
                }"""
            )
            ornate.click()
            expect(preview).to_have_count(0)
        journal.get_by_role("button", name="勲章コレクション").click()
        journal.get_by_role("checkbox").uncheck()
        expect(journal.get_by_role("checkbox")).not_to_be_checked()
        journal.get_by_role("button", name="閉じる").click()
        page.locator("#themePickerClose").click()
        page.reload(wait_until="domcontentloaded")
        page.wait_for_function("document.getElementById('storageStartup').hidden")
        expect(bird).to_have_count(0)
        print(f"PASS hidden birds {width}×{height}")
    finally:
        context.close()


def check_rewards(page, journal, bird):
    for count, species, encounter, motion in (
        (5, "kingfisher", "fifth", "reduce"),
        (20, "ptarmigan", "rare-8", "no-preference"),
        (50, "snowyOwl", "owl", "reduce"),
    ):
        journal.get_by_role("button", name="閉じる").click()
        page.locator("#themePickerClose").click()
        page.emulate_media(reduced_motion=motion)
        page.evaluate(
            """async ([count, species, id]) => {
              const req = indexedDB.open('nexus-hidden-birds-v1');
              const db = await new Promise(resolve => req.onsuccess = () => resolve(req.result));
              const tx = db.transaction('sightings', 'readwrite');
              const store = tx.objectStore('sightings');
              const total = store.count();
              total.onsuccess = () => {
                for (let i = total.result; i < count - 1; i++)
                  store.add({scope:'guest', id:'seed-'+i, species:'tit', foundAt:Date.now()});
              };
              await new Promise(resolve => tx.oncomplete = resolve);
              db.close();
              sessionStorage.setItem('nexus.hiddenBirds.session.v1:guest:appearance',
                JSON.stringify({id, species}));
            }""",
            [count, species, encounter],
        )
        page.locator("#themePickerTrigger").click()
        expect(bird).to_be_visible()
        bird.click()
        toast = page.locator(".nx-bird-toast")
        expect(toast).to_contain_text(f"累計 {count}回")
        expect(toast).to_contain_text("★ +3")
        if count == 5:
            expect(toast).to_contain_text("野鳥の観察者")
            expect(bird).to_have_count(0)
            page.locator(".nx-bird-collection").click()
            expect(journal).to_contain_text("★ 7")
            continue
        feather = toast.locator(".nx-bird-feather")
        expect(feather).to_be_visible()
        if count == 20:
            expect(toast).to_contain_text("レアモーション発見")
            expect(toast).to_contain_text("銀の羽根")
        else:
            expect(toast).to_contain_text("森の小さな友達")
            expect(feather).to_have_css("animation-name", "none")
            page.emulate_media(reduced_motion="no-preference")
            expect(feather).to_have_css("animation-name", "nx-bird-flourish")
        expect(bird).to_have_count(0)
        page.locator(".nx-bird-collection").click()
        expect(journal.locator(".nx-bird-feather")).to_be_visible()
        expect(journal).to_contain_text("初発見：")
        expect(journal).to_contain_text("最終発見：")


def check_bird_sync(browser):
    """Use three independent browser profiles and only the existing mock account RPC."""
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
            has_touch=width < 1000,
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
    tablet_context, tablet = open_device(820, "tablet-bird", "hoopoe")
    phone_context, phone = open_device(390, "phone-bird", "shoebill")
    try:
        # Independent discoveries before explicit cross-device sync.
        for page, name, key in (
            (desktop, "カワセミ", "bird:pc-bird"),
            (tablet, "ヤツガシラ", "bird:tablet-bird"),
            (phone, "ハシビロコウ", "bird:phone-bird"),
        ):
            bird = page.locator(".nx-hidden-bird")
            expect(bird).to_have_attribute("aria-label", name + "を観察する")
            if page is desktop:
                bird.click()
            else:
                bird.tap()
            expect(page.locator(".nx-bird-toast")).to_contain_text(name)
            page.wait_for_function("key => Boolean(state.birdSightings?.[key])", arg=key)
        for page in (desktop, tablet, phone, desktop):
            sync_device(page)
        assert set(remote["payload"]["birdSightings"]) == {
            "bird:pc-bird",
            "bird:tablet-bird",
            "bird:phone-bird",
        }
        assert all(
            set(row) == {"id", "species", "foundAt"}
            for row in remote["payload"]["birdSightings"].values()
        )
        assert remote["payload"]["records"] == original_records
        # Reopening the same account scope imports remote IDs into the existing local ledger.
        for page in (desktop, tablet, phone):
            page.reload(wait_until="domcontentloaded")
            page.wait_for_function(
                "document.querySelector('#syncBadge').textContent === '同期済み'"
            )
            page.locator("#themePickerTrigger").click()
            page.locator(".nx-bird-collection").click()
            journal = page.locator(".nx-bird-journal")
            expect(journal).to_contain_text("累計 3回")
            expect(journal).to_contain_text("ヤツガシラ")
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
            "bird:tablet-bird",
            "bird:legacy-bird",
        }
        # Repeated normal sync does not create a new bird or touch the learning record.
        sync_device(desktop)
        assert len(remote["payload"]["birdSightings"]) == 4
        assert remote["payload"]["records"] == original_records
        print(
            "PASS hidden birds account sync: desktop + tablet + phone, repeat sync, scope isolation"
        )
    finally:
        tablet_context.close()
        phone_context.close()
        desktop_context.close()

