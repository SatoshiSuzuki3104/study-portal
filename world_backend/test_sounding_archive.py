"""Offline archive integrity regression tests."""

import copy
import datetime as dt
import unittest

from jma_upper_air_probe import JST
from sounding_archive import package, verify

NOW = dt.datetime(2026, 9, 27, tzinfo=JST)


def profile(kind):
    endpoint = "daily_uth.php" if kind == "thermo" else "daily_uwd.php"
    fields = (
        {"temperature_c": 20, "relative_humidity_pct": None}
        if kind == "thermo"
        else {"wind_speed_ms": 10, "wind_direction_deg": 180}
    )
    return {
        "station_id": "47778",
        "station_name": "潮岬",
        "region": "近畿",
        "nominal_time": "2026-09-26T21:00:00+09:00",
        "fetched_at": "2026-09-26T22:00:00+09:00",
        "kind": kind,
        "source_id": "jma_upper_air",
        "data_type": "OBS",
        "raw_hash": "a" * 64,
        "source_url": (
            "https://www.data.jma.go.jp/stats/etrn/upper/view/"
            + endpoint
            + "?point=47778&year=2026&month=9&day=26&hour=21"
        ),
        "levels": [{"pressure_hpa": 1000, "geopotential_height_m": 50, "marker": "", **fields}],
    }


class ArchiveTests(unittest.TestCase):
    def test_roundtrip_and_retrieval_identity(self):
        profiles = [profile("wind"), profile("thermo")]
        original = package(profiles, NOW)
        self.assertEqual(verify(original, NOW), original)
        profiles[0]["fetched_at"] = "2026-09-26T23:00:00+09:00"
        later = package(profiles, NOW)
        self.assertEqual(original["content_sha256"], later["content_sha256"])
        self.assertNotEqual(original["bundle_sha256"], later["bundle_sha256"])

    def test_tamper_detection(self):
        bundle = package([profile("thermo"), profile("wind")], NOW)
        altered = copy.deepcopy(bundle)
        altered["profiles"][0]["levels"][0]["temperature_c"] = 21
        with self.assertRaises(ValueError):
            verify(altered, NOW)

    def test_invalid_provenance_and_numeric(self):
        for key, value in (
            ("data_type", "FCST"),
            ("source_url", "https://example.com/"),
            ("raw_hash", "bad"),
        ):
            thermo = profile("thermo")
            thermo[key] = value
            with self.assertRaises(ValueError):
                package([thermo, profile("wind")], NOW)
        thermo = profile("thermo")
        thermo["levels"][0]["temperature_c"] = True
        with self.assertRaises(ValueError):
            package([thermo, profile("wind")], NOW)

    def test_duplicate_and_mixed_profiles(self):
        with self.assertRaises(ValueError):
            package([profile("thermo"), profile("thermo")], NOW)
        wind = profile("wind")
        wind["nominal_time"] = wind["nominal_time"].replace("21:00", "09:00")
        wind["source_url"] = wind["source_url"].replace("hour=21", "hour=9")
        with self.assertRaises(ValueError):
            package([profile("thermo"), wind], NOW)


if __name__ == "__main__":
    unittest.main()
