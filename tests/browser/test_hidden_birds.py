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
        assert bird.evaluate(
            """el => {
              const box = el.getBoundingClientRect();
              return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) === el;
            }"""
        )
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
