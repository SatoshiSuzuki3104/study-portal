"""Regression checks for the compatibility facade and isolated record construction."""

import datetime as dt
import unittest
from unittest.mock import patch

import collect as c
from nexus_adapters import noaa_space_weather, open_meteo, usgs_catalog
from nexus_records import build_record


class AdapterTests(unittest.TestCase):
    def setUp(self):
        self.day = dt.date(2026, 12, 8)
        self.now = dt.datetime(2026, 12, 8, 12, tzinfo=c.JST)

    def test_record_contract(self):
        location = {"id": "sample-station"}
        row = c.record(
            "om_forecast",
            "WX.01",
            self.day,
            "FCST",
            15.0,
            "℃",
            self.now,
            "fixture",
            "https://example.invalid",
            location,
            "fixture",
            snapshot="sample",
            extra={"raw_unit": "°C"},
        )
        expected = build_record(
            "om_forecast",
            "WX.01",
            self.day,
            "FCST",
            15.0,
            "℃",
            self.now,
            "fixture",
            "https://example.invalid",
            location,
            "fixture",
            snapshot="sample",
            extra={"raw_unit": "°C"},
            docs_url=c.DOC["om_forecast"],
            attribution=c.ATTR["om_forecast"],
            adapter_version=c.VERSION,
        )
        self.assertEqual(row, expected)
        self.assertEqual(
            row["record_id"],
            c.sha(["om_forecast", "WX.01", "sample-station", "2026-12-08", "FCST", "sample"]),
        )
        self.assertEqual(row["valid_from"], "2026-12-07T15:00:00Z")
        self.assertEqual(row["valid_to"], "2026-12-08T15:00:00Z")
        self.assertEqual(row["status"], "FORECAST")
        self.assertEqual(row["raw_unit"], "°C")

    def test_dynamic_source_registration(self):
        with patch.dict(c.DOC, {"test-provider": "https://example.invalid/docs"}):
            with patch.dict(c.ATTR, {"test-provider": "fixture"}):
                row = c.record(
                    "test-provider",
                    "WX.01",
                    self.day,
                    "OBS",
                    12,
                    "℃",
                    self.now,
                    "fixture",
                    "https://example.invalid",
                    {"id": "test"},
                    "fixture",
                )
        self.assertEqual(row["docs_url"], "https://example.invalid/docs")
        self.assertEqual(row["attribution"], "fixture")

    def test_weather_facade(self):
        with patch.object(open_meteo, "weather", return_value=[]) as run:
            self.assertEqual(c.weather("om_archive", self.now, 8), [])
        run.assert_called_once_with(c, "om_archive", self.now, 8, None, None)

    def test_noaa_mocked_fetch(self):
        response = ([], "hash", "https://example.invalid")
        with patch.object(c, "fetch", return_value=response) as fetch:
            with patch.object(c, "parse_noaa", return_value=["fixture"]) as parse:
                self.assertEqual(c.noaa(self.now, 7), ["fixture"])
        fetch.assert_called_once_with(c.BASE["noaa_swpc"])
        self.assertEqual(parse.call_args.args[:3], response)

    def test_usgs_error_compatibility(self):
        self.assertIs(c.USGSIncomplete, usgs_catalog.USGSIncomplete)
        with self.assertRaises(c.USGSIncomplete):
            c.parse_usgs({}, "fixture", "url", self.now, self.day, self.day)

    def test_noaa_facade(self):
        with patch.object(noaa_space_weather, "parse_noaa", return_value=[]) as parse:
            c.parse_noaa([], "hash", "url", self.now)
        parse.assert_called_once_with(c, [], "hash", "url", self.now)


if __name__ == "__main__":
    unittest.main()
