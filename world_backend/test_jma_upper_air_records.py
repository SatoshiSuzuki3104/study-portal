"""Offline regression tests for direct and derived upper-air records."""

import datetime as dt
import unittest

from jma_upper_air_probe import JST
from jma_upper_air_records import records


def sounding(hour=9):
    return {
        "station_id": "47778",
        "station_name": "潮岬",
        "region": "近畿",
        "nominal_time": f"2026-01-01T{hour:02}:00:00+09:00",
        "pressure_hpa": 850,
        "source_id": "jma_upper_air",
        "data_type": "OBS",
        "raw_hash": "a" * 64,
        "source_url": "https://www.data.jma.go.jp/stats/etrn/upper/",
        "quality": "unflagged",
        "values": {
            "temperature": {"value": -0.6, "unit": "℃"},
            "geopotential_height": {"value": 1435, "unit": "m"},
            "relative_humidity": {"value": 2, "unit": "%"},
            "wind_speed": {"value": 16, "unit": "m/s"},
            "wind_direction": {"value": 298, "unit": "°"},
        },
    }


NOW = dt.datetime(2026, 1, 2, tzinfo=JST)


class RecordTests(unittest.TestCase):
    def test_observed_and_derived_distinct(self):
        rows = {r["metric_id"]: r for r in records(sounding(), NOW)}
        self.assertEqual(len(rows), 6)
        self.assertEqual(rows["UP.02"]["value_numeric"], -0.6)
        self.assertEqual(rows["UP.11"]["value_numeric"], 1435)
        self.assertEqual(rows["UP.02"]["data_type"], "OBS")
        self.assertEqual(rows["UP.07"]["data_type"], "DERIVED")
        self.assertAlmostEqual(rows["UP.07"]["value_numeric"], 285.48, places=1)
        self.assertEqual(rows["UP.02"]["valid_from"], "2026-01-01T00:00:00Z")
        self.assertEqual(rows["UP.02"]["location"]["region"], "近畿")

    def test_nominal_times_do_not_collide(self):
        morning = records(sounding(9), NOW)
        evening = records(sounding(21), NOW)
        self.assertFalse({r["record_id"] for r in morning} & {r["record_id"] for r in evening})

    def test_missing_not_substituted(self):
        row = sounding()
        del row["values"]["temperature"]
        result = {r["metric_id"] for r in records(row, NOW)}
        self.assertNotIn("UP.02", result)
        self.assertNotIn("UP.07", result)

    def test_wrong_unit_and_range_rejected(self):
        row = sounding()
        row["values"]["wind_speed"]["unit"] = "km/h"
        with self.assertRaises(ValueError):
            records(row, NOW)
        row = sounding()
        row["values"]["relative_humidity"]["value"] = 120
        with self.assertRaises(ValueError):
            records(row, NOW)

    def test_future_and_model_rejected(self):
        with self.assertRaises(ValueError):
            records(sounding(21), dt.datetime(2026, 1, 1, 10, tzinfo=JST))
        row = sounding()
        row["data_type"] = "FCST"
        with self.assertRaises(ValueError):
            records(row, NOW)


if __name__ == "__main__":
    unittest.main()
