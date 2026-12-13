import datetime as dt
import json
import unittest

from nexus_core import UTC
from space_weather_recovery import parse

NAME = "glotec_icao_20261208T054500Z.geojson"
NOW = dt.datetime(2026, 12, 8, 6, tzinfo=UTC)


class GlotecTest(unittest.TestCase):
    def fixture(self, value=21.5, flag=2):
        target = {
            "geometry": {"type": "Point", "coordinates": [137.5, 33.75]},
            "properties": {"tec": value, "quality_flag": flag},
        }
        filler = {"geometry": {"type": "Point", "coordinates": [0, 0]}}
        return {
            "type": "FeatureCollection",
            "time_tag": "2026-12-08T05:45:00Z",
            "features": [filler] * 5183 + [target],
        }

    def test_analysis_not_observation(self):
        row = parse(json.dumps(self.fixture()).encode(), NAME, NOW)
        self.assertEqual(row["data_type"], "ANALYSIS")
        self.assertEqual(row["value_numeric"], 21.5)
        self.assertEqual(row["canonical_unit"], "TECU")
        self.assertEqual(row["local_date"], "2026-12-08")
        self.assertEqual(row["valid_from"], row["valid_to"])

    def test_bad_values_rejected(self):
        for value, flag in [(None, 2), (-1, 2), (10, 6), (10, None)]:
            with self.assertRaises(ValueError):
                parse(json.dumps(self.fixture(value, flag)).encode(), NAME, NOW)

    def test_missing_grid_rejected(self):
        data = self.fixture()
        data["features"][-1]["geometry"]["coordinates"] = [132.5, 33.75]
        with self.assertRaises(ValueError):
            parse(json.dumps(data).encode(), NAME, NOW)


if __name__ == "__main__":
    unittest.main()
