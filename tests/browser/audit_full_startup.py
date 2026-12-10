"""Measure actual full-entry startup using isolated storage and local assets."""

import argparse
from collections import Counter
import json
import mimetypes
from pathlib import Path
from statistics import median
from urllib.parse import quote, unquote, urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
ORIGIN = "https://startup.nexus.test"
PREFIX = "/study-portal/"
ENTRY = "技術資格 Study Portal Ver.2.6.html"
URL = ORIGIN + PREFIX + quote(ENTRY)
DEFERRED = {"world500.js", "world500-catalog.js", "world-encyclopedia.js", "memory.js"}
SUFFIXES = {
    ".html",
    ".js",
    ".mjs",
    ".css",
    ".json",
    ".webmanifest",
    ".png",
    ".jpg",
    ".jpeg",
    ".webp",
    ".svg",
    ".ico",
    ".woff",
    ".woff2",
}


def audit_pair(browser, width, pair):
    context = browser.new_context(viewport={"width": width, "height": 900}, service_workers="block")
    page = context.new_page()
    errors = []
    requests = Counter()
    payload = Counter()
    blocked = Counter()

    def serve(route):
        url = urlsplit(route.request.url)
        if (
            url.scheme != "https"
            or url.netloc != urlsplit(ORIGIN).netloc
            or not url.path.startswith(PREFIX)
            or route.request.method != "GET"
        ):
            blocked["external_or_non_get"] += 1
            route.abort()
            return
        relative = unquote(url.path[len(PREFIX) :])
        path = (ROOT / relative).resolve()
        if (
            not path.is_relative_to(ROOT)
            or path.suffix.lower() not in SUFFIXES
            or not path.is_file()
        ):
            blocked["missing_or_disallowed_local"] += 1
            route.fulfill(status=404, body="")
            return
        body = path.read_bytes()
        mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        if path.suffix in (".js", ".mjs"):
            mime = "application/javascript"
        if path.suffix in (".html", ".js", ".mjs", ".css", ".json"):
            mime += "; charset=utf-8"
        requests[relative] += 1
        payload[relative] += len(body)
        route.fulfill(
            status=200, content_type=mime, headers={"Cache-Control": "no-store"}, body=body
        )

    context.route("**/*", serve)
    page.on("pageerror", lambda error: errors.append(str(error)))
    results = []
    try:
        for phase in ("fresh_storage", "same_context_reload"):
            requests.clear()
            payload.clear()
            blocked.clear()
            errors.clear()
            if phase == "fresh_storage":
                page.goto(URL, wait_until="load")
            else:
                page.reload(wait_until="load")
            page.wait_for_function(
                """() => {
                    const startup = document.getElementById('storageStartup');
                    const qual = document.getElementById('modeQual');
                    return startup?.hidden && window.portalDB?.ready &&
                        !window.portalDB.fault && qual?.getAttribute('aria-pressed') === 'true' &&
                        !document.querySelector('main').inert;
                }""",
                timeout=30000,
            )
            timing = page.evaluate(
                """() => {
                    const n = performance.getEntriesByType('navigation')[0];
                    return {
                        readyObservedMs: performance.now(),
                        domContentLoadedMs: n.domContentLoadedEventEnd,
                        navigationResponseEndMs: n.responseEnd
                    };
                }"""
            )
            assert not errors, errors
            assert requests[ENTRY] == 1, dict(requests)
            for asset in (
                "portal4.js",
                "storage.js",
                "cloud.js",
                "world-loader.js",
                "memory-loader.js",
            ):
                assert requests[asset] == 1, (asset, dict(requests))
            assert not any(requests[name] for name in DEFERRED), dict(requests)
            results.append(
                {
                    "width": width,
                    "pair": pair,
                    "phase": phase,
                    **timing,
                    "assetRequests": sum(requests.values()),
                    "assetBodyBytes": sum(payload.values()),
                    "scriptBodyBytes": sum(
                        size for name, size in payload.items() if name.endswith((".js", ".mjs"))
                    ),
                    "deferredRequests": sum(requests[name] for name in DEFERRED),
                    "blockedRequests": dict(blocked),
                    "pageErrors": len(errors),
                    "assets": dict(sorted(payload.items())),
                }
            )
    finally:
        context.close()
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--pairs", type=int, default=2, choices=range(1, 6))
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        try:
            rows = [
                row
                for width in (1200, 390)
                for pair in range(1, args.pairs + 1)
                for row in audit_pair(browser, width, pair)
            ]
            summary = []
            for width in (1200, 390):
                for phase in ("fresh_storage", "same_context_reload"):
                    group = [x for x in rows if x["width"] == width and x["phase"] == phase]
                    summary.append(
                        {
                            "width": width,
                            "phase": phase,
                            "sampleCount": len(group),
                            "medianReadyObservedMs": median(x["readyObservedMs"] for x in group),
                            "medianAssetBodyBytes": median(x["assetBodyBytes"] for x in group),
                            "medianScriptBodyBytes": median(x["scriptBodyBytes"] for x in group),
                            "deferredRequests": sum(x["deferredRequests"] for x in group),
                            "pageErrors": sum(x["pageErrors"] for x in group),
                        }
                    )
            report = {
                "browser": browser.version,
                "scope": (
                    "Full real entry, intercepted local assets, external requests blocked; "
                    "service workers blocked and HTTP cache disabled. "
                    "Reload reuses browser storage, not network cache."
                ),
                "samples": rows,
                "summary": summary,
            }
        finally:
            browser.close()
    args.output.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    print("FULL_STARTUP_AUDIT " + json.dumps(report["summary"], ensure_ascii=False))


if __name__ == "__main__":
    main()
