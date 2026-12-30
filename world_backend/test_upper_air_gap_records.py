"""Regression tests for gap-record conversion, write gates and verified readback."""

import datetime as dt
import io
import unittest
import urllib.error
from contextlib import redirect_stdout
from unittest.mock import Mock, patch

from nexus_catalog import load_catalog

from upper_air_gap_records import (
    IGRA,
    JST,
    MODEL,
    METRICS,
    igra_records,
    main,
    model_records,
    save_rows,
    verify_saved,
)

NOW = dt.datetime(2026, 1, 1, 12, tzinfo=JST)


def forecast():
    return [
        {
            "metric_id": "UP.21",
            "source_id": MODEL,
            "data_type": "FCST",
            "unit": "m/s",
            "target_time": f"2026-01-02T{hour:02}:00:00+09:00",
            "model": "ecmwf_ifs025",
            "pressure_hpa": 700,
            "latitude": 34.75,
            "longitude": 135.5,
            "value": (hour - 12) / 100,
            "raw_hash": "a" * 64,
            "source_url": "https://api.open-meteo.com/v1/ecmwf?test=fixture",
        }
        for hour in range(24)
    ]


def sounding():
    return {
        "metric_id": "UP.28",
        "source_id": IGRA,
        "data_type": "DERIVED",
        "parent_data_type": "OBS",
        "unit": "m",
        "station_id": "47778",
        "station_name": "潮岬",
        "region": "近畿",
        "nominal_time": "2026-01-01T09:00:00+09:00",
        "height_reference": "above surface (AGL)",
        "variable": "LFCHGT",
        "value": 1500,
        "raw_hash": "b" * 64,
        "source_url": "https://www.ncei.noaa.gov/pub/data/igra/derived/derived-por/test",
    }


class GapRecordTests(unittest.TestCase):
    def test_audit_cli_requires_coverage_and_no_rejections(self):
        # Synthetic rows exercise coverage only, not provider availability.
        rows = []
        for metric in load_catalog()["metrics"]:
            if metric["id"] not in METRICS:
                continue
            row = {
                "metric_id": metric["id"],
                "source_id": "fixture",
                "data_type": "OBS",
                "location_id": "fixture",
                "local_date": "2026-01-01",
            }
            row["payload"] = {
                **row,
                "canonical_unit": metric["unit"],
                "value_numeric": 0,
                "source_url": "https://example.org/fixture",
                "raw_hash": "a" * 64,
            }
            rows.append(row)
        self.assertEqual(len(rows), 59)
        invalid = dict(rows[0], payload=dict(rows[0]["payload"], raw_hash="bad"))
        for sample, covered, rejected in (
            ([], 0, 0),
            (rows[:1], 1, 0),
            (rows, 59, 0),
            (rows + [invalid], 59, 1),
            (rows[1:] + [invalid], 58, 1),
        ):
            with (
                self.subTest(covered=covered, rejected=rejected),
                patch("sys.argv", ["audit", "--source", "audit"]),
                patch("upper_air_gap_records.db_get", return_value=sample) as read,
                redirect_stdout(io.StringIO()) as output,
            ):
                if covered == 59 and not rejected:
                    self.assertIsNone(main())
                else:
                    with self.assertRaises(SystemExit) as failure:
                        main()
                    self.assertEqual(failure.exception.code, 1)
                read.assert_called_once()
                self.assertIn(f"DB coverage {covered} / 59", output.getvalue())
                self.assertIn(f"rejected records {rejected}", output.getvalue())

    def test_audit_cli_read_failure_is_not_missing_coverage(self):
        error = urllib.error.HTTPError("https://example.org/private", 500, "private", {}, None)
        with (
            patch("sys.argv", ["audit", "--source", "audit"]),
            patch("upper_air_gap_records.db_get", side_effect=error) as read,
            redirect_stdout(io.StringIO()) as output,
            self.assertRaises(SystemExit) as failure,
        ):
            main()
        self.assertEqual(failure.exception.code, 1)
        read.assert_called_once()
        params = read.call_args.args[0]
        self.assertEqual(
            params["order"], "local_date.asc,metric_id.asc,data_type.asc,record_id.asc"
        )
        self.assertEqual(params["limit"], 500)
        self.assertEqual(
            output.getvalue().strip(), "DB audit read failed HTTP 500 offset 0 coverage unverified"
        )

    def test_complete_forecast(self):
        row = model_records(forecast(), NOW)[0]
        self.assertEqual(row["data_type"], "FCST")
        self.assertAlmostEqual(row["value_numeric"], -0.005)
        self.assertEqual(len(row["extra"]["hourly_values"]), 24)
        self.assertIsNone(row["model_run_at"])
        self.assertEqual(row["local_date"], "2026-01-02")

    def test_partial_forecast_not_fabricated(self):
        self.assertEqual(model_records(forecast()[:-1], NOW), [])
        rows = forecast()
        rows[0]["unit"] = "Pa/s"
        with self.assertRaises(ValueError):
            model_records(rows, NOW)

    def test_igra_derived_and_nominal_time(self):
        raw = sounding()
        row = igra_records([raw], NOW)[0]
        self.assertEqual(row["data_type"], "DERIVED")
        self.assertEqual(row["extra"]["parent_data_type"], "OBS")
        self.assertEqual(row["valid_from"], "2026-01-01T00:00:00Z")
        self.assertEqual(row["extra"]["height_reference"], "AGL")
        raw["value"] = -99999
        with self.assertRaises(ValueError):
            igra_records([raw], NOW)

    def test_no_write_without_approval(self):
        rows = model_records(forecast(), NOW)
        write = Mock()
        with self.assertRaises(PermissionError):
            save_rows(rows, MODEL, write=write, env={})
        write.assert_not_called()

    def test_save_and_verify(self):
        rows = model_records(forecast(), NOW)
        write = Mock(return_value=b"1")
        read = Mock(return_value=[{"record_id": rows[0]["record_id"], "payload": rows[0]}])
        self.assertEqual(
            save_rows(rows, MODEL, write=write, read=read, env={"WORLD_ENABLED_SOURCES": MODEL}),
            1,
        )
        read.assert_called_once()
        write.assert_called_once()
        tampered = dict(rows[0], value_numeric=999)
        read.return_value = [{"record_id": rows[0]["record_id"], "payload": tampered}]
        with self.assertRaises(ValueError):
            verify_saved(rows, read)


if __name__ == "__main__":
    unittest.main()
