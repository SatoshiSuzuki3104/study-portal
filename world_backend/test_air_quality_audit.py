import datetime as dt
import unittest
import json
from unittest.mock import MagicMock, patch
from urllib.parse import parse_qs, urlsplit
import air_quality_audit as air
from copy import deepcopy

from air_quality_audit import METRICS, ROUTES, audit, inspect, markdown_summary, summarize_runs


def row(metric="AIR.01", source="osaka_air_all_obs", kind="OBS"):
    identity = {
        "record_id": "a" * 64,
        "metric_id": metric,
        "source_id": source,
        "location_id": "station",
        "local_date": "2026-12-07",
        "data_type": kind,
    }
    payload = {
        **identity,
        "canonical_unit": "μg/m³",
        "raw_hash": "b" * 64,
        "source_url": "https://taiki.kankyo.pref.osaka.jp/status/",
        "valid_from": "2026-12-06T15:00:00Z",
        "valid_to": "2026-12-07T15:00:00Z",
        "fetched_at": "2026-12-08T00:00:00Z",
        "value_numeric": 10,
        "coverage": {"complete_time_window": True},
        "extra": {"value_available": True},
    }
    return {**identity, "payload": payload}


class AuditTests(unittest.TestCase):
    @patch.dict(
        "os.environ",
        {"WORLD_SUPABASE_URL": "https://fixture.supabase.co", "WORLD_SUPABASE_SECRET": "synthetic"},
    )
    @patch.object(air.c.OPENER, "open")
    def test_date_cursor(self, opener):
        start = dt.date(2026, 12, 7)
        end = start + dt.timedelta(days=1)

        def response(rows):
            result = MagicMock()
            result.__enter__.return_value = result
            result.status = 200
            result.read.return_value = json.dumps(rows).encode()
            return result

        first = [dict(record_id=f"{i:064x}", local_date=str(start)) for i in range(1, 251)]
        last = [dict(record_id="0" * 64, local_date=str(end))]
        opener.side_effect = [response(first), response([]), response(last)]
        self.assertEqual(list(air.fetch_rows(start, end)), first + last)
        queries = [
            parse_qs(urlsplit(call.args[0].full_url).query) for call in opener.call_args_list
        ]
        self.assertEqual(
            [q["local_date"][0] for q in queries], [f"eq.{start}", f"eq.{start}", f"eq.{end}"]
        )
        self.assertTrue(all(q["order"] == ["record_id.asc"] for q in queries))
        self.assertEqual(queries[1]["record_id"], [f"gt.{250:064x}"])
        self.assertNotIn("record_id", queries[2])
        opener.side_effect = [response([]), response(last)]
        self.assertEqual(list(air.fetch_rows(start, end)), last)
        for bad in [first[-1], dict(last[0], local_date="2026-12-09")]:
            opener.side_effect = [response(first), response([bad])]
            with self.assertRaisesRegex(ValueError, "pagination"):
                list(air.fetch_rows(start, end))

    def test_all_32_metrics_covered(self):
        self.assertEqual({m for m, _ in ROUTES}, set(METRICS))
        self.assertEqual(audit([], dt.date(2026, 12, 8))["metrics_with_valid_data"], 0)

    def test_source_and_type_mismatch(self):
        self.assertEqual(inspect(row(kind="FCST"))[0], "invalid")
        self.assertEqual(inspect(row(source="unknown"))[0], "unreviewed")

    def test_data_not_missing_at_zero(self):
        r = row()
        r["payload"]["value_numeric"] = 0
        self.assertEqual(inspect(r)[0], "numeric")
        r["payload"]["value_numeric"] = None
        self.assertEqual(inspect(r)[0], "missing")
        r["payload"]["extra"]["hourly_values"] = [None, 0]
        self.assertEqual(inspect(r)[0], "partial")

    def test_provenance_and_future(self):
        for field, value in (
            ("raw_hash", ""),
            ("canonical_unit", "ppm"),
            ("source_url", "https://example.com"),
            ("fetched_at", "2026-12-07T00:00:00Z"),
            ("value_numeric", True),
        ):
            with self.subTest(field=field):
                r = row()
                r["payload"][field] = value
                self.assertEqual(inspect(r)[0], "invalid")

    def test_forecast_separate_from_observation(self):
        obs = row()
        fcst = row(source="om_air", kind="FCST")
        fcst["payload"]["source_url"] = "https://air-quality-api.open-meteo.com/v1/air-quality"
        missing = deepcopy(obs)
        missing["payload"]["value_numeric"] = None
        result = audit([obs, fcst, missing], dt.date(2026, 12, 8))
        item = result["metrics"]["AIR.01"]
        self.assertEqual(item["valid_observation_rows"], 1)
        self.assertEqual(item["valid_forecast_rows"], 1)
        self.assertEqual(item["missing_rows"], 1)
        self.assertEqual(result["metrics_with_valid_data"], 1)

    def test_radiation_not_daily_mean(self):
        r = row("AIR.15", "nra_air_dose_obs")
        r["payload"].update(
            canonical_unit="μSv/h",
            source_url="https://radioactivity.nra.go.jp/report.pdf",
            valid_from="2026-12-07T00:00:00Z",
            valid_to="2026-12-07T01:00:00Z",
        )
        self.assertEqual(inspect(r)[0], "observation_window")

    def test_forecast_cannot_hide_missing_observation(self):
        fcst = row(source="om_air", kind="FCST")
        fcst["payload"]["source_url"] = "https://air-quality-api.open-meteo.com/v1/air-quality"
        result = audit([fcst], dt.date(2026, 12, 8))
        self.assertIn(
            {"metric": "AIR.01", "code": "no_valid_observation"},
            result["alerts"],
        )
        self.assertNotIn({"metric": "AIR.01", "code": "no_valid_data"}, result["alerts"])

    def test_stale_observation_and_run_failure(self):
        result = audit([row()], dt.date(2026, 12, 12))
        self.assertIn({"metric": "AIR.01", "code": "stale_observation"}, result["alerts"])
        history = summarize_runs(
            [
                {"source_id": "om_air", "end_at": "2026-12-07", "status": "success"},
                {"source_id": "om_air", "end_at": "2026-12-08", "status": "failed"},
            ]
        )
        self.assertEqual(history["om_air"]["status"], "failed")
        self.assertEqual(history["nra_air_dose_obs"]["status"], "unconfirmed")

    def test_selected_day_saved_and_valid_coverage_differ(self):
        missing = row("AIR.03")
        missing["payload"]["value_numeric"] = None
        forecast = row(source="om_air", kind="FCST")
        forecast["payload"]["source_url"] = "https://air-quality-api.open-meteo.com/v1/air-quality"
        result = audit([row(), missing, forecast], dt.date(2026, 12, 7))
        self.assertEqual(result["coverage"]["selected_day_saved_metrics"], 2)
        self.assertEqual(result["coverage"]["selected_day_valid_metrics"], 1)
        self.assertEqual(result["coverage"]["period_valid_observation_metrics"], 1)
        self.assertEqual(result["coverage"]["period_valid_forecast_only_metrics"], 0)
        self.assertIn("選択日保存行あり: 2/32", markdown_summary(result))
        self.assertIn("選択日有効値あり: 1/32", markdown_summary(result))

    def test_historical_observation_not_counted_as_selected_day(self):
        result = audit([row()], dt.date(2026, 12, 8))
        self.assertEqual(result["coverage"]["selected_day_saved_metrics"], 0)
        self.assertEqual(result["coverage"]["selected_day_valid_metrics"], 0)
        self.assertEqual(result["metrics_with_valid_data"], 1)


if __name__ == "__main__":
    unittest.main()
