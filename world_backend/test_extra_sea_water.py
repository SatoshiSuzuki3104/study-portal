"""Offline regression of the official station and layer layout."""

import datetime as dt
import unittest

from sea_water import STATIONS, parse_sheet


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
