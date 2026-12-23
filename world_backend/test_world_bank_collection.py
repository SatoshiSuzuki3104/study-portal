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


class AnnualArchive(unittest.TestCase):
    @staticmethod
    def fixture(country="JPN", code="A", years="2022,2023,2024", values="1,,0"):
        import io
        import zipfile

        output = io.BytesIO()
        with zipfile.ZipFile(output, "w") as archive:
            archive.writestr(
                "API_A_DS2_en_csv_v2_42.csv",
                '"Data Source","World Development Indicators",\n\n"Last Updated Date","2026-11-11",\n\n'
                f"Country Name,Country Code,Indicator Name,Indicator Code,{years},\n"
                f"Japan,{country},Synthetic,{code},{values},\n",
            )
        return output.getvalue()

    def test_archive_validates_japan_and_preserves_missing(self):
        import datetime as dt
        import json
        from nexus_adapters.world_bank import archive_japan

        now = dt.datetime(2026, 12, 16)
        data = json.loads(archive_japan(self.fixture(), "A", now))
        self.assertEqual([(r["date"], r["value"]) for r in data[1]], [("2022", 1), ("2024", 0)])
        for raw in [
            self.fixture("USA"),
            self.fixture(code="B"),
            self.fixture(years="2023,2023,2024"),
            self.fixture(values="1,,NaN"),
            self.fixture(values="1,2"),
        ]:
            with self.assertRaises(ValueError):
                archive_japan(raw, "A", now)
        with self.assertRaises(ValueError):
            archive_japan(self.fixture(), "A", dt.datetime(2027, 4, 1))

    def test_archive_only_fills_gaps(self):
        from unittest.mock import patch
        from nexus_adapters.world_bank import protect_existing_years

        rows = [
            {"record_id": i, "source_url": "?downloadformat=csv" if i < 2 else "api"}
            for i in range(3)
        ]
        with patch("nexus_readback.read_saved_rows", return_value=[rows[0]]) as read:
            self.assertEqual(protect_existing_years(rows), rows[1:])
            read.assert_called_once_with(rows[:2])

    def test_recovery_limits_and_holds(self):
        from unittest.mock import patch

        routes = {"s": {str(i): {"variable": str(i), "allowed": i > 0} for i in range(5)}}
        with patch(
            "nexus_adapters.world_bank.recover_archive", return_value=(b"data", "hash", "csv")
        ) as archive:
            for event, count in [("schedule", 0), ("workflow_dispatch", 3)]:
                with patch.dict("os.environ", GITHUB_EVENT_NAME=event):
                    run_annual(
                        routes,
                        "s",
                        "now",
                        5,
                        Mock(return_value="api"),
                        Mock(side_effect=TimeoutError),
                        Mock(return_value=([], [])),
                    )
                self.assertEqual(archive.call_count, count)
            self.assertEqual([call.args[0] for call in archive.call_args_list], ["1", "2", "3"])
