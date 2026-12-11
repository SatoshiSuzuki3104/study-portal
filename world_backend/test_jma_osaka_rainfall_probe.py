"""Check within-day rolling sums and strict rainfall input handling."""

import datetime as dt
import unittest

import jma_osaka_rainfall_probe as probe
from test_jma_osaka_hourly import row_html


def fixture(omit=None, invalid=False, duplicate=False):
    title = "<h3>大阪（大阪府）2025年11月2日（10分ごとの値）</h3>"
    main = row_html(["時分 気圧 降水量 気温 相対湿度 風向・風速 日照"], "th")
    sub = row_html(["現地", "海面", "平均", "風向", "最大瞬間", "風向"], "th")
    rows = []
    for slot in probe.SLOTS:
        if slot == omit:
            continue
        rain = "0.5" if slot == 10 else "--"
        if slot == 20:
            rain = "×" if invalid else "0.0"
        values = [probe.clock(slot), "1000", "1010", rain, "15", "70", "1", "西", "2", "西", ""]
        rows.append(row_html(values))
        if duplicate and slot == 10:
            rows.append(row_html(values))
    return (title + "<table>" + main + sub + "".join(rows) + "</table>").encode()


class RainfallProbeTests(unittest.TestCase):
    def test_integer_half_mm_and_rejection(self):
        self.assertEqual([probe.half_mm(x) for x in ("--", "0.0", "0.5", "1.0")], [0, 0, 1, 2])
        for value in ("", "×", "1.0)", "0.1", "-1", "NaN"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                probe.half_mm(value)

    def test_rolling_window_finds_non_hourly_peak(self):
        ticks = [0] * 144
        ticks[1] = 10
        ticks[18] = 12
        result = probe.max_window(ticks, 18)
        self.assertEqual(result["value_mm"], 11)
        self.assertEqual(result["end_times_jst"], ["03:10"])
        self.assertEqual(result["window_count"], 127)
        self.assertEqual(probe.max_window(ticks, 36)["window_count"], 109)

    def test_complete_slots_and_missing_quality(self):
        day = dt.date(2025, 11, 2)
        values = probe.parse(fixture(), day)
        self.assertEqual(len(values), 144)
        self.assertEqual(values[:3], ["0.5", "0.0", "--"])
        for kwargs in ({"omit": 10}, {"duplicate": True}):
            with self.subTest(kwargs=kwargs), self.assertRaises(ValueError):
                probe.parse(fixture(**kwargs), day)
        with self.assertRaises(ValueError):
            [probe.half_mm(value) for value in probe.parse(fixture(invalid=True), day)]
        with self.assertRaises(ValueError):
            probe.parse(fixture(), day + dt.timedelta(days=1))


if __name__ == "__main__":
    unittest.main()
