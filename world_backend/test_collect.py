import datetime as dt, unittest
import collect as c
import io
import json
import os
import runpy
from pathlib import Path
import subprocess
import sys
from types import SimpleNamespace
from unittest.mock import Mock, patch
from urllib.error import HTTPError, URLError


class Test(unittest.TestCase):
    def setUp(self):
        self.now = dt.datetime(2026, 12, 7, 3, 0, tzinfo=c.UTC)
        self.day = dt.date(2026, 12, 7)

    def test_register_source_metadata_preserves_legacy_contract(self):
        sources = {
            "existing": ("new-url", "new-doc", "new-attr"),
            "added": ("unused-url", "added-doc", "added-attr"),
        }
        with (
            patch.object(c, "BASE", {"existing": "old-url"}),
            patch.object(c, "DOC", {"existing": "old-doc", "other": "keep-doc"}),
            patch.object(c, "ATTR", {"existing": "old-attr", "other": "keep-attr"}),
        ):
            self.assertIsNone(c.register_source_metadata(sources))
            c.register_source_metadata(sources)
            self.assertEqual(c.BASE, {"existing": "old-url"})
            self.assertEqual(
                c.DOC, {"existing": "new-doc", "other": "keep-doc", "added": "added-doc"}
            )
            self.assertEqual(
                c.ATTR, {"existing": "new-attr", "other": "keep-attr", "added": "added-attr"}
            )

    def test_cli_without_enabled_sources(self):
        result = subprocess.run(
            [sys.executable, str(Path(c.__file__)), "--mode", "collect"],
            env={**os.environ, "WORLD_ENABLED_SOURCES": ""},
            capture_output=True,
            text=True,
            timeout=20,
            check=True,
        )
        self.assertIn("No enabled sources.", result.stdout)

    def test_extension_logs_accepted_rows_before_a_later_batch_fails(self):
        options = SimpleNamespace(source="fixture", mode="collect", days=7)
        row = {
            "metric_id": "SEA.01",
            "local_date": "2026-12-07",
            "value_numeric": 1,
            "canonical_unit": "m",
        }
        rows = [row] * 101
        readback = Mock()
        with (
            patch.object(
                c, "db_request", side_effect=[b"97", ValueError("fixture batch failure"), b""]
            ) as db,
            patch.object(sys, "stdout", io.StringIO()),
            patch.object(sys, "stderr", io.StringIO()),
            self.assertRaises(SystemExit) as exit_context,
        ):
            c.collect_recent(
                options,
                Mock(return_value=rows),
                {"fixture": {"SEA.01": {}}},
                "fixture-version",
                empty_error="no valid rows",
                count_response=True,
                readback=readback,
            )
        self.assertEqual(exit_context.exception.code, 1)
        self.assertEqual(
            [call.args for call in db.call_args_list[:2]],
            [
                ("rpc/world500_ingest", {"p_rows": rows[:100]}),
                ("rpc/world500_ingest", {"p_rows": rows[100:]}),
            ],
        )
        self.assertEqual(db.call_args.args[0], "rpc/world500_log")
        run_log = db.call_args.args[1]["p_run"]
        self.assertEqual(run_log["status"], "failed")
        self.assertEqual(run_log["accepted"], 97)
        self.assertEqual(run_log["error"], "INVALID_DATA")
        readback.assert_not_called()

    def test_main_failure_logs_only_public_codes(self):
        marker = "SYNTHETIC_PRIVATE_RESPONSE"
        cases = (
            (HTTPError("https://fixture.invalid/" + marker, 429, marker, {}, None), "HTTP_429"),
            (HTTPError(marker, 600, marker, {}, None), "NETWORK_ERROR"),
            (URLError(marker), "NETWORK_ERROR"),
            (URLError(TimeoutError(marker)), "TIMEOUT"),
            (TimeoutError(marker), "TIMEOUT"),
            (ValueError(marker), "INVALID_DATA"),
            (RuntimeError(marker), "COLLECTION_ERROR"),
        )
        for failure, expected in cases:
            with (
                self.subTest(expected=expected, exception=type(failure).__name__),
                patch.object(sys, "argv", ["collect.py", "--mode", "collect"]),
                patch.dict(os.environ, {"WORLD_ENABLED_SOURCES": "om_forecast"}),
                patch.object(c, "get_expanded_adapter"),
                patch.object(c, "dispatch_source", side_effect=failure),
                patch.object(c, "db_request") as db,
                patch.object(c, "_failed", False, create=True),
                patch.object(sys, "stderr", io.StringIO()) as stderr,
                self.assertRaises(SystemExit) as error,
            ):
                c.main()
            self.assertEqual(error.exception.code, 1)
            db.assert_called_once()
            endpoint, body = db.call_args.args
            self.assertEqual(endpoint, "rpc/world500_log")
            self.assertEqual(body["p_run"]["error"], expected)
            self.assertEqual(body["p_run"]["accepted"], 0)
            self.assertIn(expected, stderr.getvalue())
            self.assertNotIn(marker, stderr.getvalue() + json.dumps(body))

    def test_coverage_warning_text_is_private(self):
        marker = "SYNTHETIC_PRIVATE_WARNING"
        row = {
            "metric_id": "SEA.01",
            "local_date": "2026-12-07",
            "value_numeric": 1,
            "canonical_unit": "m",
        }
        with (
            patch.object(c, "db_request") as db,
            patch.object(sys, "stdout", io.StringIO()) as stdout,
        ):
            c.collect_coverage(
                SimpleNamespace(source="fixture", mode="collect", days=7),
                Mock(return_value=([row], [marker])),
                {"fixture": {"SEA.01": {}}},
                "fixture-version",
                empty_error=lambda warnings: "no data",
            )
        endpoint, body = db.call_args.args
        self.assertEqual(endpoint, "rpc/world500_log")
        self.assertEqual(body["p_run"]["status"], "partial")
        self.assertEqual(body["p_run"]["accepted"], 1)
        self.assertEqual(body["p_run"]["error"], "PARTIAL_COVERAGE")
        self.assertNotIn(marker, stdout.getvalue() + json.dumps(body))

    def test_river_cli_sanitizes_caught_provider_failure(self):
        import river_collect as river

        marker = "SYNTHETIC_PRIVATE_PROVIDER_ERROR"
        error = HTTPError("https://fixture.invalid/" + marker, 429, marker, {}, None)
        with (
            patch.object(
                sys, "argv", ["river_collect.py", "--mode", "collect", "--group", "gauge"]
            ),
            patch.dict(os.environ, {"WORLD_RIVER_ENABLED": "true"}),
            patch.object(river, "fetch", side_effect=error),
            patch.object(c, "db_request") as db,
            patch.object(sys, "stderr", io.StringIO()) as stderr,
            self.assertRaises(SystemExit) as exit_status,
        ):
            c.run_public_cli(river.main)
        self.assertEqual(exit_status.exception.code, 1)
        self.assertEqual(stderr.getvalue().split(), [river.GAUGE, "HTTP_429"])
        db.assert_called_once()
        endpoint, payload = db.call_args.args
        self.assertEqual(endpoint, "rpc/world500_log")
        self.assertEqual(payload["p_run"]["error"], "HTTP_429")
        self.assertEqual(payload["p_run"]["status"], "failed")
        self.assertEqual(payload["p_run"]["accepted"], 0)
        self.assertNotIn(marker, json.dumps(payload))

    def test_eq_cli_suppresses_traceback_when_run_log_fails(self):
        import extra509

        marker = "SYNTHETIC_PRIVATE_WRITE_ERROR"
        error = HTTPError("https://fixture.invalid/" + marker, 503, marker, {}, None)
        with (
            patch.dict(
                os.environ,
                {"SOURCE": "jma_longperiod509", "MODE": "collect", "WORLD_509_ENABLED": "true"},
            ),
            patch.object(extra509, "install"),
            patch.object(extra509, "run", side_effect=ValueError(marker)),
            patch.object(c, "db_request", side_effect=error) as db,
            patch.object(sys, "stderr", io.StringIO()) as stderr,
            self.assertRaises(SystemExit) as exit_status,
        ):
            runpy.run_path(str(Path(c.__file__).with_name("eq_live_audit.py")), run_name="__main__")
        self.assertEqual(exit_status.exception.code, 1)
        self.assertEqual(stderr.getvalue(), "HTTP_503\n")
        db.assert_called_once()
        endpoint, payload = db.call_args.args
        self.assertEqual(endpoint, "rpc/world500_log")
        self.assertEqual(payload["p_run"]["error"], "INVALID_DATA")
        self.assertNotIn(marker, json.dumps(payload))

    def test_database_transport_enforces_public_code_allowlist(self):
        marker = "SYNTHETIC_PRIVATE_LEGACY_ERROR"
        opener = Mock()
        opener.open.return_value = io.BytesIO(b"{}")
        with (
            patch.object(c, "OPENER", opener),
            patch.dict(
                os.environ,
                {
                    "WORLD_SUPABASE_URL": "https://fixture.supabase.co",
                    "WORLD_SUPABASE_SECRET": "sb_secret_fixture",
                },
            ),
        ):
            for status, error, expected in (
                ("failed", marker, "COLLECTION_ERROR"),
                ("partial", marker, "PARTIAL_COVERAGE"),
                ("failed", "HTTP_429", "HTTP_429"),
                ("failed", "HTTP_600", "COLLECTION_ERROR"),
                ("failed", "TIMEOUT\n" + marker, "COLLECTION_ERROR"),
                ("success", None, None),
            ):
                with self.subTest(status=status, error=error):
                    opener.open.return_value = io.BytesIO(b"{}")
                    run = {"status": status, "error": error, "accepted": 7}
                    c.db_request("rpc/world500_log", {"p_run": run})
                    request = opener.open.call_args.args[0]
                    self.assertEqual(
                        json.loads(request.data), {"p_run": {**run, "error": expected}}
                    )
                    self.assertEqual(run["error"], error)

    @patch("nexus_marine_readback.readback")
    def test_recovery_readback(self, read):
        rows = [{"record_id": "a", "value_numeric": 1}]
        with patch.dict(os.environ, GITHUB_EVENT_NAME="schedule"):
            c.verify_recovery("mof_jgb10", rows)
        with patch.dict(os.environ, GITHUB_EVENT_NAME="workflow_dispatch"):
            c.verify_recovery("other", rows)
            read.assert_not_called()
            read.return_value = 1
            c.verify_recovery("era5_climate510", rows)
            read.assert_called_once_with(rows, c.OPENER, report_source=False)
            read.side_effect = ValueError("mismatch")
            with self.assertRaisesRegex(ValueError, "mismatch"):
                c.verify_recovery("mof_jgb10", rows)

    def test_marine_readback_compatibility_and_filter(self):
        import nexus_marine_readback as marine
        import sea_readback as legacy

        row = {"record_id": "fixture", "metric_id": "SEA.01", "source_id": "fixture"}
        other = {"metric_id": "WX.01"}
        reader = Mock(return_value=1)
        self.assertEqual(marine.audit_marine_rows([other], reader), 0)
        reader.assert_not_called()
        self.assertEqual(marine.audit_marine_rows([other, row], reader), 1)
        reader.assert_called_once_with([row])
        self.assertIs(legacy.verify_saved, marine.verify_saved)
        with patch.object(legacy, "readback", return_value=1) as reader:
            self.assertEqual(legacy.audit_marine_rows([other, row]), 1)
        reader.assert_called_once_with([row])

    def test_marine_readback_uses_existing_opener(self):
        import sea_readback as legacy

        row = {"record_id": "fixture", "metric_id": "SEA.01", "source_id": "fixture"}
        response = json.dumps([{"record_id": "fixture", "payload": row}]).encode()
        opener = Mock()
        opener.open.return_value = io.BytesIO(response)
        with (
            patch.dict(
                os.environ,
                {
                    "WORLD_SUPABASE_URL": "https://fixture.supabase.co",
                    "WORLD_SUPABASE_SECRET": "sb_secret_fixture",
                },
            ),
            patch.object(c, "OPENER", opener),
        ):
            self.assertEqual(legacy.readback([row]), 1)
        request = opener.open.call_args.args[0]
        self.assertEqual(request.get_method(), "GET")
        self.assertIn("/rest/v1/world500_records?", request.full_url)
        self.assertEqual(opener.open.call_args.kwargs, {"timeout": 30})

    def weather_data(self, source="om_forecast"):
        keys = c.FORECAST_FIELDS if source == "om_forecast" else c.ARCHIVE_FIELDS
        d = {
            "daily": {"time": [self.day.isoformat()]},
            "daily_units": {},
            "utc_offset_seconds": 32400,
            "latitude": 34.71,
            "longitude": 135.47,
            "elevation": 10,
        }
        for k in keys:
            d["daily"][k] = (
                [self.day.isoformat() + ("T06:50" if k == "sunrise" else "T16:50")]
                if k in ("sunrise", "sunset")
                else [10]
            )
            d["daily_units"][k] = c.FIELDS[k][2] if k in c.FIELDS else "iso8601"
        d["daily"]["temperature_2m_max"] = [15]
        d["daily"]["temperature_2m_min"] = [5]
        d["daily"]["weather_code"] = [3]
        return d

    def parse_weather(self, d, source="om_forecast", snapshot="a"):
        return c.parse_weather(
            d,
            "fake-test-only",
            "https://api.open-meteo.com/v1/forecast",
            source,
            self.now,
            self.day,
            self.day,
            snapshot,
        )

    def test_forecast_separate_from_calc(self):
        r = self.parse_weather(self.weather_data())
        self.assertEqual({x["data_type"] for x in r}, {"FCST", "CALC"})
        self.assertEqual(next(x["value_numeric"] for x in r if x["metric_id"] == "WX.07"), 10)
        self.assertTrue(all(x["issued_at"] is None for x in r))

    def test_archive_not_observation(self):
        self.assertEqual(
            {
                r["data_type"]
                for r in self.parse_weather(self.weather_data("om_archive"), "om_archive", "")
            },
            {"ANALYSIS"},
        )

    def test_wrong_units(self):
        d = self.weather_data()
        d["daily_units"]["precipitation_sum"] = "inch"
        self.assertRaises(ValueError, self.parse_weather, d)

    def test_wrong_location(self):
        d = self.weather_data()
        d["latitude"] = 35.9
        self.assertRaises(ValueError, self.parse_weather, d)

    def test_max_below_min(self):
        d = self.weather_data()
        d["daily"]["temperature_2m_max"] = [0]
        self.assertRaises(ValueError, self.parse_weather, d)

    def test_missing_not_zero(self):
        d = self.weather_data()
        d["daily"]["precipitation_sum"] = [None]
        self.assertFalse(any(r["metric_id"] == "WX.19" for r in self.parse_weather(d)))

    def test_snapshot_ids(self):
        a = self.parse_weather(self.weather_data())
        b = self.parse_weather(self.weather_data(), snapshot="b")
        self.assertNotEqual(a[0]["record_id"], b[0]["record_id"])
        self.assertEqual(a[0]["record_id"], self.parse_weather(self.weather_data())[0]["record_id"])

    def test_utc_boundary(self):
        a, b = c.span(self.day)
        self.assertEqual(c.iso(a), "2026-12-06T15:00:00Z")
        self.assertEqual(c.iso(b), "2026-12-07T15:00:00Z")

    def test_usgs_zero_and_correction(self):
        r = c.parse_usgs(
            {"type": "FeatureCollection", "metadata": {"count": 0}, "features": []},
            "test",
            "https://earthquake.usgs.gov/fdsnws/event/1/query",
            self.now,
            self.day,
            self.day,
        )
        self.assertEqual(r[0]["value_numeric"], 0)
        self.assertTrue(all(x["status"] == "NOT_APPLICABLE" for x in r[1:]))

    def test_usgs_boundary(self):
        stamp = int(dt.datetime(2026, 12, 6, 15, tzinfo=c.UTC).timestamp() * 1000)
        f = {
            "id": "test-event",
            "properties": {"mag": 5.1, "time": stamp, "place": "test only"},
            "geometry": {"type": "Point", "coordinates": [0, 0, 10]},
        }
        r = c.parse_usgs(
            {"type": "FeatureCollection", "metadata": {"count": 1}, "features": [f]},
            "test",
            "https://earthquake.usgs.gov/fdsnws/event/1/query",
            self.now,
            self.day,
            self.day,
        )
        self.assertEqual(r[0]["value_numeric"], 1)
        self.assertEqual(r[1]["value_numeric"], 5.1)

    def test_usgs_retry_logs_only_fixed_diagnostic(self):
        marker = "SYNTHETIC_PRIVATE_USGS_RESPONSE"
        first_day = self.day - dt.timedelta(days=1)
        valid = {"type": "FeatureCollection", "features": [], "metadata": {"count": 0}}
        invalid_fields = {"type": marker, "metadata": {"count": marker}}
        for field, private_value in invalid_fields.items():
            with self.subTest(field=field):
                invalid = {**valid, field: private_value}
                with (
                    patch.object(
                        c,
                        "fetch",
                        side_effect=[(data, "fixture", "url") for data in (invalid, valid, valid)],
                    ) as fetch,
                    patch.object(sys, "stderr", io.StringIO()) as stderr,
                ):
                    rows = c.usgs(self.now, 2)

                self.assertEqual(fetch.call_count, 3)
                self.assertEqual(len(rows), 8)
                self.assertEqual(
                    {row["local_date"] for row in rows}, {str(first_day), str(self.day)}
                )
                self.assertEqual(
                    stderr.getvalue(), f"usgs validation {first_day}..{self.day}: USGSIncomplete\n"
                )

    def test_usgs_truncated(self):
        self.assertRaises(
            ValueError,
            c.parse_usgs,
            {"type": "FeatureCollection", "metadata": {"count": 1}, "features": []},
            "test",
            "url",
            self.now,
            self.day,
            self.day,
        )

    def test_noaa_interval(self):
        r = c.parse_noaa(
            [
                ["time_tag", "Kp"],
                ["2026-12-06 15:00:00", "3"],
                ["2026-12-06 18:00:00", "5"],
                ["2026-12-07 03:00:00", "9"],
            ],
            "test",
            "url",
            self.now,
        )
        self.assertEqual(r[0]["value_numeric"], 5)
        self.assertEqual(r[0]["coverage"]["intervals"], 2)

    def test_noaa_wrong_schema(self):
        self.assertRaises(
            ValueError, c.parse_noaa, [["time", "unknown"], ["x", "5"]], "test", "url", self.now
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
