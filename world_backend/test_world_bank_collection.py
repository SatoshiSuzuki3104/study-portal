import datetime as dt
import hashlib
import json
import unittest
from unittest.mock import MagicMock, Mock

from nexus_adapters.world_bank import (
    annual_request_url,
    fetch_annual,
    run_annual,
    split_annual_batch,
)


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

    def test_batch_allowlist(self):
        self.routes["other"] = {"c": {"variable": "C"}}
        fetch_annual(
            self.opener, self.base, self.routes, "5.1.8", self.base + "A;B?source=2&format=json"
        )
        self.opener.open.assert_called_once()
        self.opener.open.reset_mock()
        for indicators in ("A;C", "A;A", "A;B;C", "A;"):
            with self.assertRaisesRegex(ValueError, "source allowlist"):
                fetch_annual(self.opener, self.base, self.routes, "5.1.8", self.base + indicators)
        for query in ("", "?source=3&format=json", "?source=2&source=3&format=json", "?source=2"):
            with self.assertRaisesRegex(ValueError, "explicit source 2"):
                fetch_annual(
                    self.opener, self.base, self.routes, "5.1.8", self.base + "A;B" + query
                )
        self.opener.open.assert_not_called()

    @staticmethod
    def batch_fixture(variables, **metadata):
        # Synthetic, with null publication values retained.
        rows = [
            {"indicator": {"id": v}, "countryiso3code": "JPN", "date": str(y), "value": n}
            for v in variables
            for y, n in ((2024, 0), (2025, None))
        ]
        return json.dumps(
            [{"pages": 1, "sourceid": "2", "total": len(rows), **metadata}, rows]
        ).encode()

    def test_official_grouped_header_may_omit_sourceid(self):
        payload = json.loads(self.batch_fixture(["A", "B"]))
        del payload[0]["sourceid"]
        parts = split_annual_batch(json.dumps(payload).encode(), ["A", "B"])
        self.assertEqual(set(parts), {"A", "B"})
        self.assertEqual([r["indicator"]["id"] for r in json.loads(parts["B"])[1]], ["B", "B"])

    def test_batch_rejects_incomplete_or_crossed_identity(self):
        for raw in (
            self.batch_fixture(["A"]),
            self.batch_fixture(["A", "B", "C"]),
            self.batch_fixture(["A", "A", "B"]),
            self.batch_fixture(["A", "B"], pages=2),
            self.batch_fixture(["A", "B"], sourceid="3"),
            self.batch_fixture(["A", "B"], total=5),
            self.batch_fixture(["A", "B"]).replace(b"JPN", b"USA"),
        ):
            with self.assertRaises(ValueError):
                split_annual_batch(raw, ["A", "B"])

    def test_batch_preserves_row_identity_nulls_and_provenance(self):
        import extra516

        extra516.install()

        source = "wb_water516"
        routes = extra516.ROUTES[source]
        now = dt.datetime(2026, 12, 22, tzinfo=dt.timezone.utc)
        urls = []

        def fetch(url):
            urls.append(url)
            variables = url.split("/indicator/")[1].split("?")[0].split(";")
            raw = self.batch_fixture(variables)
            return raw, hashlib.sha256(raw).hexdigest()

        rows, warnings = run_annual(
            extra516.ROUTES,
            source,
            now,
            5,
            extra516.request_url,
            fetch,
            extra516.parse,
            batch_base=extra516.WB,
        )
        single_rows, single_warnings = run_annual(
            extra516.ROUTES, source, now, 5, extra516.request_url, fetch, extra516.parse
        )
        self.assertEqual(warnings, single_warnings)
        self.assertEqual(len(urls), (len(routes) + 3) // 4 + len(routes))
        self.assertTrue(rows)
        self.assertEqual(
            [(r["record_id"], r["value_numeric"]) for r in rows],
            [(r["record_id"], r["value_numeric"]) for r in single_rows],
        )
        for row in rows:
            self.assertEqual(
                row["raw_hash"],
                hashlib.sha256(
                    self.batch_fixture(
                        row["source_url"].split("/indicator/")[1].split("?")[0].split(";")
                    )
                ).hexdigest(),
            )
            self.assertIn(routes[row["metric_id"]]["variable"], row["source_url"])
            self.assertEqual(row["local_date"], "2024-12-31")

    def test_batch_failure_adds_only_one_request_and_keeps_individual_results(self):
        now = dt.datetime(2026, 12, 22)
        routes = {"s": {v: {"variable": v} for v in "ABCDEFGH"}}

        def url(route, now):
            return annual_request_url(self.base, route["variable"], now)

        def fetch(url):
            if ";" in url:
                raise TimeoutError("unavailable")
            return b"single", "hash"

        request = Mock(side_effect=fetch)
        parse = Mock(side_effect=lambda s, m, *_: ([m], []))
        self.assertEqual(
            run_annual(routes, "s", now, 5, url, request, parse, batch_base=self.base),
            (list("ABCDEFGH"), []),
        )
        self.assertEqual(request.call_count, 9)
        self.assertIn("A;B;C;D", request.call_args_list[0].args[0])
        self.assertIn("per_page=60", request.call_args_list[0].args[0])
        self.assertTrue(all(";" not in c.args[0] for c in request.call_args_list[1:]))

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
