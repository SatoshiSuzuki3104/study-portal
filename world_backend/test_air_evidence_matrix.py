import copy
import datetime as dt
import io
import json
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

from air_evidence_matrix import main, matrix, verify_osaka
from nexus_core import JST
from air_combined_audit import combined_audit


def fixture(metric="AIR.32", partial=False):
    day = dt.date(2026, 11, 30)
    start = dt.datetime.combine(day, dt.time(), JST)
    end = start + dt.timedelta(days=1)
    raw = [2] * 24
    values = [20] * 24
    quality = ["速報"] * 24
    if partial:
        raw[-1] = values[-1] = None
        quality[-1] = "未受信"
    n = 23 if partial else 24
    identity = {
        "record_id": "a" * 64,
        "metric_id": metric,
        "source_id": "osaka_air_all_obs",
        "location_id": "station",
        "local_date": day.isoformat(),
        "data_type": "OBS",
    }
    return {
        **identity,
        "payload": {
            **identity,
            "canonical_unit": "台",
            "source_url": "https://taiki.kankyo.pref.osaka.jp/report/dayreport_item/",
            "raw_hash": "b" * 64,
            "valid_from": start.isoformat(),
            "valid_to": end.isoformat(),
            "fetched_at": end.isoformat(),
            "raw_value": raw.copy(),
            "value_numeric": None if partial else 480,
            "coverage": {"valid_hours": n, "expected": 24, "complete_time_window": not partial},
            "extra": {
                "parameter_code": "TRAF",
                "aggregation": "sum",
                "conversion_factor": 10,
                "hourly_time_convention": "interval_end_1_to_24_JST",
                "hourly_raw_values": raw,
                "hourly_values": values,
                "hourly_quality": quality,
                "hourly_start_jst": day.isoformat() + "T00:00",
                "latest_end": (start + dt.timedelta(hours=n)).isoformat(),
                "latest_value": 20,
                "latest_raw": 2,
                "value_available": True,
            },
        },
    }


class EvidenceTests(unittest.TestCase):
    def test_shared_window_and_offline_consumer(self):
        row = fixture()
        day = dt.date.fromisoformat(row["local_date"])
        older = dict(row, local_date=(day - dt.timedelta(days=1)).isoformat())
        report = combined_audit(iter([older, row]), day + dt.timedelta(days=6), "abc")
        evidence = report["seven_day_evidence"]
        self.assertEqual(evidence["metrics"], matrix([row])["metrics"])
        self.assertNotIn("hourly_raw_values", json.dumps(evidence))
        with (
            tempfile.TemporaryDirectory() as directory,
            patch(
                "air_evidence_matrix.fetch_rows", side_effect=AssertionError("unexpected DB read")
            ),
        ):
            source = Path(directory) / "quality.json"
            output = Path(directory) / "audit.json"
            today = dt.datetime.now(JST).date()
            evidence.update(start=str(today - dt.timedelta(days=6)), end=str(today))
            source.write_text(json.dumps(report), encoding="utf-8")
            args = [
                "audit",
                "--quality-report",
                str(source),
                "--output",
                str(output),
                "--source-commit",
            ]
            with patch("sys.argv", args + ["abc"]), redirect_stdout(io.StringIO()):
                main()
            self.assertEqual(json.loads(output.read_text()), evidence)
            with patch("sys.argv", args + ["wrong"]), self.assertRaises(ValueError):
                main()

    def test_full_traffic_sum(self):
        self.assertEqual(verify_osaka(fixture()), "complete")

    def test_day_window_accepts_equivalent_utc(self):
        row = fixture()
        payload = row["payload"]
        for field in ("valid_from", "valid_to"):
            timestamp = dt.datetime.fromisoformat(payload[field])
            payload[field] = timestamp.astimezone(dt.UTC).isoformat()
        self.assertEqual(verify_osaka(row), "complete")

    def test_day_window_rejects_shifted_short_and_naive_bounds(self):
        for field, timestamp, reason in (
            ("valid_from", "2026-11-30T01:00:00+09:00", "day start mismatch"),
            ("valid_to", "2026-11-30T01:00:00+09:00", "day end mismatch"),
            ("valid_from", "2026-11-30T00:00:00", "day start mismatch"),
        ):
            with self.subTest(field=field, timestamp=timestamp):
                row = fixture()
                row["payload"][field] = timestamp
                with self.assertRaisesRegex(ValueError, reason):
                    verify_osaka(row)

    def test_partial_not_daily_sum(self):
        row = fixture(partial=True)
        self.assertEqual(verify_osaka(row), "partial")
        row["payload"]["value_numeric"] = 460
        with self.assertRaisesRegex(ValueError, "partial day numeric"):
            verify_osaka(row)

    def test_independent_mean(self):
        row = fixture("AIR.01")
        p = row["payload"]
        p["canonical_unit"] = "μg/m³"
        p["value_numeric"] = 2
        p["extra"].update(
            parameter_code="PM2.5",
            conversion_factor=1,
            aggregation="mean",
            hourly_values=[2] * 24,
            latest_value=2,
        )
        self.assertEqual(verify_osaka(row), "complete")
        p["value_numeric"] = 48
        with self.assertRaisesRegex(ValueError, "daily aggregate"):
            verify_osaka(row)

    def test_mutations(self):
        for key, value in (
            ("conversion_factor", 1),
            ("hourly_values", [21] * 24),
            ("hourly_quality", ["未受信"] * 24),
            ("latest_value", 99),
        ):
            with self.subTest(key=key):
                row = fixture()
                row["payload"]["extra"][key] = value
                with self.assertRaises(ValueError):
                    verify_osaka(row)

    def test_cli_writes_unverified_evidence_and_fails_for_empty_input(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "audit.json"
            with (
                patch("sys.argv", ["audit", "--output", str(output)]),
                patch("air_evidence_matrix.fetch_rows", return_value=[]),
                redirect_stdout(io.StringIO()),
                self.assertRaises(SystemExit) as raised,
            ):
                main()
            self.assertEqual(raised.exception.code, 1)
            result = json.loads(output.read_text(encoding="utf-8"))
            self.assertEqual(result["audit_status"], "unverified_no_arithmetic_evidence")
            self.assertEqual(result["total_metrics"], 32)
            self.assertEqual(result["arithmetic_verified_metrics"], 0)
            self.assertEqual(result["arithmetic_failed_rows"], 0)

    def test_cli_succeeds_with_verified_saved_cells(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "audit.json"
            with (
                patch("sys.argv", ["audit", "--output", str(output)]),
                patch("air_evidence_matrix.fetch_rows", return_value=[fixture()]),
                redirect_stdout(io.StringIO()),
            ):
                main()
            result = json.loads(output.read_text(encoding="utf-8"))
            self.assertEqual(result["audit_status"], "arithmetic_checked")
            self.assertEqual(result["arithmetic_verified_metrics"], 1)

    def test_matrix_separates_evidence_levels(self):
        row = fixture()
        wrong = copy.deepcopy(row)
        wrong["payload"]["value_numeric"] = 999
        result = matrix([row, wrong])
        self.assertEqual(result["audit_status"], "arithmetic_failed")
        self.assertEqual(result["total_metrics"], 32)
        self.assertEqual(result["valid_metrics"], 1)
        self.assertEqual(result["arithmetic_supported_metrics"], 12)
        self.assertEqual(result["arithmetic_verified_metrics"], 0)
        self.assertEqual(result["arithmetic_failed_rows"], 1)
        self.assertEqual(
            result["metrics"]["AIR.32"]["original_source_verification"],
            "not_performed_by_this_audit",
        )


if __name__ == "__main__":
    unittest.main()
