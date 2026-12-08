"""Synthetic fixtures for the read-only 10-minute extrema audit."""

import datetime as dt
import unittest

import jma_osaka_extrema_probe as probe
from test_jma_osaka_hourly import PUBLISHED, fixture, row_html


def ten_fixture(samples, omit=None, qualified=False, mismatch=False):
    title = "<h3>大阪（大阪府）2025年11月2日（10分ごとの値）</h3>"
    main = row_html(["時分 気圧 降水量 気温 相対湿度 風向・風速 日照"], "th")
    sub = row_html(["現地", "海面", "平均", "風向", "最大瞬間", "風向"], "th")
    rows = []
    for slot in range(10, 1441, 10):
        if slot == omit:
            continue
        pressure, rain, temp, _, rh, wind = samples[(slot - 1) // 60]
        if slot == 10:
            pressure, rh = "1030.1", "99"
            if qualified:
                rh = "99)"
        if slot == 60 and mismatch:
            pressure = "1020.0"
        values = [
            f"{slot // 60:02}:{slot % 60:02}",
            "1000",
            pressure,
            rain,
            temp,
            rh,
            wind,
            "西",
            "5.0",
            "西",
            "",
        ]
        rows.append(row_html(values))
    return (title + "<table>" + main + sub + "".join(rows) + "</table>").encode()


class ExtremaProbeTests(unittest.TestCase):
    def setUp(self):
        self.day = dt.date(2025, 11, 2)
        self.samples = [line.split() for line in PUBLISHED.splitlines()]
        self.hourly = fixture(self.samples)

    def test_in_between_peaks(self):
        result = probe.compare(ten_fixture(self.samples), self.hourly, self.day)
        self.assertEqual(result["WX.56"]["ten_minute_max"], 99)
        self.assertEqual(result["WX.59"]["ten_minute_max"], 1030.1)
        self.assertEqual(result["WX.56"]["peak_times_jst"], ["00:10"])
        self.assertEqual(result["WX.59"]["valid_samples"], 144)
        self.assertEqual(result["WX.48"]["status"], "hourly_only")

    def test_incomplete_qualified_or_conflicting_observation_rejected(self):
        for kwargs in ({"omit": 10}, {"qualified": True}, {"mismatch": True}):
            with self.subTest(kwargs=kwargs), self.assertRaises(ValueError):
                probe.compare(ten_fixture(self.samples, **kwargs), self.hourly, self.day)


if __name__ == "__main__":
    unittest.main()
