"""Real Study Portal roadmap and timer, with network blocked and synthetic time only."""

from pathlib import Path
from urllib.parse import unquote, urlsplit
import argparse

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PORTAL = ROOT / "技術資格 Study Portal Ver.2.6.html"
ORIGIN = "https://study-roadmap.test"


def serve_local(route):
    url = urlsplit(route.request.url)
    path = (ROOT / unquote(url.path).lstrip("/")).resolve()
    if url.netloc != "study-roadmap.test" or not path.is_relative_to(ROOT):
        route.abort()
    elif url.path == "/":
        route.fulfill(path=PORTAL, content_type="text/html; charset=utf-8")
    elif path.is_file():
        route.fulfill(path=path)
    else:
        route.abort()


def run_browser(browser, width):
    context = browser.new_context(viewport={"width": width, "height": 850}, service_workers="block")
    context.route("**/*", serve_local)
    page = context.new_page()
    page.goto(ORIGIN, wait_until="domcontentloaded")
    launch = page.locator("#nx-roadmap-launch")
    launch.wait_for(timeout=30000)
    launch.click()
    dialog = page.locator("#nx-roadmap-dialog")
    dialog.get_by_text("NEXUS学習を開始", exact=True).click()
    page.wait_for_function(
        "document.querySelector('#nx-roadmap-launch').classList.contains('is-running')"
    )
    page.wait_for_timeout(1300)
    dialog.get_by_text("停止・登録", exact=True).click()
    dialog.get_by_text("学習時間を保存しました", exact=True).wait_for()
    dialog.get_by_role("button", name="学習履歴", exact=True).click()
    assert dialog.get_by_text("最新の記録（30件）", exact=True).is_visible()
    assert dialog.get_by_role("button", name="修正", exact=True).count() == 1
    dialog.get_by_role("button", name="ロードマップ", exact=True).click()
    assert dialog.get_by_text("推定準備中", exact=True).count() >= 9
    assert dialog.get_by_text("二級建築士・製図", exact=True).first.is_visible()
    dialog.get_by_text("試験日・計画・取得状況を編集", exact=True).click()
    dialog.get_by_label("試験日", exact=True).fill("2030-01-20")
    dialog.get_by_label("計画開始日", exact=True).fill("2026-12-01")
    dialog.get_by_label("計画上の目標得点率（%）", exact=True).fill("75")
    dialog.get_by_text("計画を保存", exact=True).click()
    dialog.get_by_text("計画を保存しました", exact=True).wait_for()
    dialog.get_by_text("実力測定を登録", exact=True).click()
    dialog.get_by_label("得点率・評価率（%）", exact=True).fill("60")
    dialog.get_by_label("問題数／評価項目数", exact=True).fill("15")
    dialog.get_by_label("同じ試験段階の初見・制限時間付き模試、または同一条件の製図評価").check()
    dialog.get_by_text("測定結果を保存", exact=True).click()
    dialog.get_by_text("実力測定を保存しました", exact=True).wait_for()
    assert dialog.get_by_role("img", name="実測得点と計画上の目標得点率の推移").is_visible()
    bounds = dialog.bounding_box()
    assert bounds and bounds["width"] <= width
    dialog.get_by_role("button", name="タイマー", exact=True).click()
    dialog.get_by_text("ChatGPT・参考書等の外部学習を開始", exact=True).click()
    page.wait_for_function(
        "document.querySelector('#nx-roadmap-launch').classList.contains('is-running')"
    )
    page.reload(wait_until="domcontentloaded")
    launch.wait_for(timeout=30000)
    launch.click()
    dialog.get_by_text("外部学習中（アプリ移動後も開始時刻から計算）").wait_for()
    page.once("dialog", lambda prompt: prompt.accept())
    dialog.get_by_text("停止・登録", exact=True).click()
    page.wait_for_function(
        "!document.querySelector('#nx-roadmap-launch').classList.contains('is-running')"
    )
    dialog.get_by_text("閉じる", exact=True).click()
    # Pointer gesture: long press and slide into the timer item.
    rect = launch.bounding_box()
    page.mouse.move(rect["x"] + rect["width"] / 2, rect["y"] + rect["height"] / 2)
    page.mouse.down()
    page.wait_for_timeout(450)
    item = page.locator('[data-quick-action="4"]')
    item.wait_for()
    target = item.bounding_box()
    page.mouse.move(target["x"] + target["width"] / 2, target["y"] + target["height"] / 2)
    page.mouse.up()
    page.wait_for_function(
        "document.querySelector('#nx-roadmap-launch').classList.contains('is-running')"
    )
    page.wait_for_timeout(1100)
    # The browser's background/exit handler is exercised without real navigation.
    page.evaluate("window.dispatchEvent(new Event('pagehide'))")
    page.wait_for_function(
        "!document.querySelector('#nx-roadmap-launch').classList.contains('is-running')"
    )
    # Separate DB records survive navigation without modifying the old keys.
    page.reload(wait_until="domcontentloaded")
    launch.wait_for(timeout=30000)
    launch.click()
    dialog.get_by_role("button", name="学習履歴", exact=True).click()
    assert dialog.get_by_role("button", name="修正", exact=True).count() == 3
    context.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--engine", choices=("chromium", "webkit"), default="chromium")
    parser.add_argument("--executable-path", default=None)
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = getattr(playwright, args.engine).launch(executable_path=args.executable_path)
        for viewport_width in (390, 1280):
            run_browser(browser, viewport_width)
            print(f"{args.engine} {viewport_width}px: roadmap, timer, reload and gesture passed")
        browser.close()
