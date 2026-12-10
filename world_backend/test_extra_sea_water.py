"""Offline regression of the official station and layer layout."""

import datetime as dt
import unittest
import urllib.error

from unittest.mock import patch

from sea_readback import audit_marine_rows, verify_saved
from sea_water import (
    STATIONS,
    STATION_DMS,
    station_coordinates,
    annual_page,
    discover,
    fiscal_year,
    parse_sheet,
    workbook_link,
)


def fixture():
    def row(label="", unit="", layer="", value=None):
        return [label, unit, layer] + [value] * len(STATIONS)

    return [
        row(),
        row("調査日：令和8年10月1日"),
        ["測定項目", "", "層", *STATIONS],
        row("採取時刻", value=dt.time(9, 11)),
        row("ＤＯ", "（mg/L）", "表", 7.2),
        row("", "", "底", 5.5),
        row("", "", "最下", 5.4),
        row("塩分", "", "表", 31.3),
        row("", "", "底", 32.88),
        row("", "", "最下", 32.8),
        row("COD", "（mg/L）", "表", 2.8),
    ]


class TestSeaWater(unittest.TestCase):
    def test_registered_coordinates(self):
        self.assertEqual(set(STATION_DMS), set(STATIONS))
        self.assertEqual(len(STATION_DMS), 15)
        self.assertAlmostEqual(station_coordinates("A-2")["latitude"], 34.53166667)
        self.assertAlmostEqual(station_coordinates("A-2")["longitude"], 135.30388889)
        self.assertEqual(station_coordinates("C-9")["longitude"], 135.14138889)
        for station in STATIONS:
            loc = station_coordinates(station)
            self.assertTrue(34 < loc["latitude"] < 35 and 135 < loc["longitude"] < 136)

    def test_fiscal_year_boundary(self):
        self.assertEqual(fiscal_year(dt.date(2027, 3, 31)), 2026)
        self.assertEqual(fiscal_year(dt.date(2027, 4, 1)), 2027)

    def test_link_from_official_heading(self):
        page = annual_page(2027)
        html = (
            '<h3>大阪府</h3><a href="/documents/999/new_water.xlsx">Excel</a>'
            '<h3>大阪市</h3><a href="/documents/999/city.xlsx">Excel</a>'
            '<a href="https://example.org/documents/999/wrong.xlsx">wrong</a>'
        )
        self.assertEqual(
            workbook_link(html, page, 2027),
            "https://www.pref.osaka.lg.jp/documents/999/new_water.xlsx",
        )
        with self.assertRaises(ValueError):
            workbook_link('<h3>大阪市</h3><a href="/documents/999/city.xlsx">Excel</a>', page, 2027)

    def test_unpublished_new_year_falls_back(self):
        def fetch(url):
            if url == annual_page(2027):
                raise urllib.error.HTTPError(url, 404, "Not found", {}, None)
            return b'<a href="/documents/123/r08_osakawan_sea_sokuhou.xlsx">Excel</a>'

        page, url, year = discover(dt.date(2027, 4, 1), fetch)
        self.assertEqual(year, 2026)
        self.assertEqual(page, annual_page(2026))
        self.assertTrue(url.endswith("r08_osakawan_sea_sokuhou.xlsx"))

    def test_readback_value_and_identity(self):
        row = {"record_id": "a", "value_numeric": 31.3, "fetched_at": "new", "raw_hash": "new"}
        old = {**row, "fetched_at": "old", "raw_hash": "old"}
        self.assertEqual(verify_saved([row], [{"record_id": "a", "payload": old}]), 1)
        with self.assertRaises(ValueError):
            verify_saved([row], [])
        with self.assertRaises(ValueError):
            verify_saved([row], [{"record_id": "a", "payload": {**old, "value_numeric": 99}}])

    def test_readback_json_events(self):
        row = {
            "record_id": "a",
            "metric_id": "SEA.01",
            "extra": {"events": [("08:30", 120)]},
        }
        actual = {"record_id": "a", "payload": {**row, "extra": {"events": [["08:30", 120]]}}}
        self.assertEqual(verify_saved([row], [actual]), 1)
        actual["payload"]["extra"]["events"][0][1] = 121
        with self.assertRaisesRegex(ValueError, "extra"):
            verify_saved([row], [actual])

    def test_marine_only_readback(self):
        sea = {"metric_id": "SEA.01", "record_id": "a"}
        weather = {"metric_id": "WX.01", "record_id": "b"}
        with patch("sea_readback.readback", return_value=1) as check:
            self.assertEqual(audit_marine_rows([weather]), 0)
            check.assert_not_called()
            self.assertEqual(audit_marine_rows([sea, weather]), 1)
            check.assert_called_once_with([sea])
        with patch("sea_readback.readback", side_effect=ValueError("mismatch")):
            with self.assertRaises(ValueError):
                audit_marine_rows([sea])

    def test_duplicate_expected_identity_rejected(self):
        row = {"record_id": "a", "value_numeric": 31.3}
        with self.assertRaises(ValueError):
            verify_saved([row, row], [{"record_id": "a", "payload": row}])

    def test_layers_and_date(self):
        result = parse_sheet("202610", fixture(), dt.date(2026, 12, 8))
        self.assertEqual(len(result), 90)
        self.assertIn(
            (dt.date(2026, 10, 1), "SEA.17", "A-2", "表", dt.time(9, 11), 31.3, "無次元"),
            result,
        )
        self.assertEqual({r[1] for r in result}, {"SEA.17", "SEA.20"})

    def test_missing_never_becomes_zero(self):
        rows = fixture()
        rows[4][3] = "－"
        rows[7][3] = "<0.5"
        result = parse_sheet("202610", rows, dt.date(2026, 12, 8))
        self.assertEqual(len(result), 88)

    def test_wrong_station_and_date_rejected(self):
        rows = fixture()
        rows[2][3] = "X-9"
        with self.assertRaises(ValueError):
            parse_sheet("202610", rows, dt.date(2026, 12, 8))
        with self.assertRaises(ValueError):
            parse_sheet("202609", fixture(), dt.date(2026, 12, 8))


if __name__ == "__main__":
    unittest.main()
