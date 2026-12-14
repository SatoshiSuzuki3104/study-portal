import hashlib
import unittest
from unittest.mock import MagicMock, Mock

from nexus_adapters.world_bank import fetch_annual, run_annual


class AnnualCollection(unittest.TestCase):
    def setUp(self):
        self.base = "https://api.worldbank.org/v2/country/JPN/indicator/"
        self.routes = {"source": {"a": {"variable": "A"}, "b": {"variable": "B"}}}
        self.opener = Mock()
        self.response = MagicMock()
        self.response.__enter__.return_value = self.response
        self.response.status = 200
        self.response.read.return_value = b"fixture"
        self.opener.open.return_value = self.response

    def test_fetch_preserves_version_headers_timeout_and_digest(self):
        for version in ("5.1.8", "5.1.9"):
            url = self.base + "A?format=json"
            result = fetch_annual(self.opener, self.base, self.routes, version, url)
            self.assertEqual(result, (b"fixture", hashlib.sha256(b"fixture").hexdigest()))
            args, kwargs = self.opener.open.call_args
            self.assertEqual(args[0].full_url, url)
            self.assertEqual(
                args[0].get_header("User-agent"), f"StudyPortal-WorldLog/{version} noncommercial"
            )
            self.assertEqual(args[0].get_header("Accept"), "application/json")
            self.assertEqual(kwargs, {"timeout": 25})
            self.response.read.assert_called_with(1_000_001)

    def test_reject_unlisted_urls_before_network(self):
        for url in (self.base + "C", "https://example.org/A", self.base + "A/extra"):
            with self.assertRaisesRegex(ValueError, "source allowlist"):
                fetch_annual(self.opener, self.base, self.routes, "5.1.8", url)
        self.opener.open.assert_not_called()

    def test_response_size_and_status(self):
        for status, data in ((500, b"ok"), (200, b""), (200, b"x" * 1_000_001)):
            self.response.status = status
            self.response.read.return_value = data
            with self.assertRaisesRegex(ValueError, "invalid HTTP response"):
                fetch_annual(self.opener, self.base, self.routes, "5.1.9", self.base + "A")

    def test_run_preserves_order_and_partial_failures(self):
        def request_url(route, now):
            return route["variable"]

        fetch = Mock(side_effect=[(b"fixture", "hash"), ValueError("offline")])
        parse = Mock(return_value=([{"metric_id": "a"}], ["warning"]))
        result = run_annual(self.routes, "source", "now", 5, request_url, fetch, parse)
        self.assertEqual(result, ([{"metric_id": "a"}], ["warning", "b ValueError offline"]))
        parse.assert_called_once_with("source", "a", b"fixture", "hash", "A", "now", 5)

    def test_run_empty_and_parser_failure(self):
        def request_url(route, now):
            return route["variable"]

        fetch = Mock(return_value=(b"fixture", "hash"))
        parse = Mock(side_effect=[([], ["invalid"]), ValueError("x" * 200)])
        result = run_annual(self.routes, "source", "now", 5, request_url, fetch, parse)
        self.assertEqual(
            result, ([], ["invalid", "a no valid annual values", "b ValueError " + "x" * 180])
        )

    def test_request_url_error_is_not_swallowed(self):
        request_url = Mock(side_effect=ValueError("url"))
        fetch = Mock()
        with self.assertRaisesRegex(ValueError, "url"):
            run_annual(self.routes, "source", "now", 5, request_url, fetch, Mock())
        fetch.assert_not_called()
