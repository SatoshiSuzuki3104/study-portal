"""Bounded, anonymous static Pages probes. No database or browser telemetry."""

import json
import sys
import time
import unittest
from datetime import datetime, timezone
from unittest.mock import patch
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

BASE = "https://satoshisuzuki3104.github.io/study-portal/"
LIMIT = 16384
TIMEOUT = 10
TARGETS = (
    ("index", "", b"NEXUS", b"Study%20Portal"),
    (
        "entry",
        "%E6%8A%80%E8%A1%93%E8%B3%87%E6%A0%BC%20Study%20Portal%20Ver.2.6.html",
        b"<html",
        b"NEXUS",
    ),
    ("service_worker", "sw.js", b"addEventListener", b"install"),
)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def probe(target):
    name, path, *markers = target
    start = time.monotonic()
    status = None
    size = 0
    result = "transport_error"
    try:
        req = Request(
            BASE + path,
            headers={
                "Range": f"bytes=0-{LIMIT - 1}",
                "Accept-Encoding": "identity",
                "User-Agent": "NEXUS-static-health/1",
            },
        )
        with build_opener(NoRedirect()).open(req, timeout=TIMEOUT) as response:
            status = response.status
            sample = response.read(LIMIT)
            size = len(sample)
        if status not in (200, 206):
            result = "http_error"
        elif all(marker.lower() in sample.lower() for marker in markers):
            result = "ok"
        else:
            result = "marker_missing"
    except HTTPError as exc:
        status = exc.code
        exc.close()
        result = "http_error"
    except (URLError, OSError, TimeoutError):
        result = "transport_error"
    return {
        "target": name,
        "result": result,
        "http_status": status,
        "sample_bytes": size,
        "sample_ms": round((time.monotonic() - start) * 1000),
    }


def main():
    results = [probe(target) for target in TARGETS]
    report = {
        "schema": 1,
        "checked_at": datetime.now(timezone.utc).isoformat(),
        "scope": "anonymous_static_prefix_only",
        "results": results,
    }
    with open("nexus-sre-report.json", "w", encoding="utf-8") as file:
        json.dump(report, file, indent=2)
        file.write("\n")
    print(json.dumps(report))
    return int(any(item["result"] != "ok" for item in results))


class ProbeTests(unittest.TestCase):
    def test_static_success(self):
        with patch(__name__ + ".build_opener") as opener:
            response = opener.return_value.open.return_value.__enter__.return_value
            response.status = 206
            response.read.return_value = b"NEXUS Study%20Portal"
            result = probe(TARGETS[0])
            self.assertEqual(result["result"], "ok")
            response.read.assert_called_once_with(LIMIT)
            request = opener.return_value.open.call_args.args[0]
            self.assertEqual(request.full_url, BASE)
            self.assertNotIn("Authorization", request.headers)

    def test_wrong_body(self):
        with patch(__name__ + ".build_opener") as opener:
            response = opener.return_value.open.return_value.__enter__.return_value
            response.status = 200
            response.read.return_value = b"<html>not the app</html>"
            self.assertEqual(probe(TARGETS[0])["result"], "marker_missing")

    def test_transport_failure(self):
        with patch(__name__ + ".build_opener") as opener:
            opener.return_value.open.side_effect = URLError("fixture")
            self.assertEqual(probe(TARGETS[0])["result"], "transport_error")

    def test_http_failure(self):
        with patch(__name__ + ".build_opener") as opener:
            opener.return_value.open.side_effect = HTTPError(BASE, 503, "fixture", {}, None)
            result = probe(TARGETS[0])
            self.assertEqual((result["result"], result["http_status"]), ("http_error", 503))

    def test_redirect_refused(self):
        handler = NoRedirect()
        self.assertIsNone(handler.redirect_request(None, None, 302, "", {}, "https://example.com"))


if __name__ == "__main__":
    if sys.argv[1:] == ["--self-test"]:
        unittest.main(argv=[sys.argv[0]])
    else:
        sys.exit(main())
