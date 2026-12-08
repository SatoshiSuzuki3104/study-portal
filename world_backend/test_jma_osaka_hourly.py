"""Hourly fixtures reconstructed from JMA Osaka 2025-11-02 published columns."""

import datetime as dt
import unittest

import collect as c
import jma_osaka_hourly as hourly

# Sea-level pressure, hourly rain, temperature, dew point, RH, wind.
PUBLISHED = """
1014.1 -- 16.4 10.1 66 1.6
1014.2 -- 15.7 10.3 70 0.5
1014.4 -- 14.8 10.0 73 1.4
1014.8 -- 14.1 10.3 78 1.0
1014.7 -- 13.4 10.4 82 1.3
1014.9 -- 13.2 10.6 84 0.6
1015.0 -- 13.4 11.3 87 1.3
1015.7 -- 14.0 10.6 80 0.2
1015.8 -- 16.7 10.1 65 0.6
1015.6 -- 18.5 10.6 60 2.5
1015.0 -- 20.0 10.7 55 3.9
1014.6 -- 19.2 8.8 51 4.0
1014.1 -- 20.2 9.2 49 4.9
1013.5 -- 19.9 9.5 51 4.0
1013.6 -- 19.7 9.0 50 4.4
1013.7 -- 19.2 9.4 53 3.1
1013.9 0.0 19.0 8.9 52 3.1
1013.9 0.0 18.9 9.4 54 3.8
1014.5 0.5 18.2 9.3 56 2.6
1015.2 -- 17.8 8.1 53 1.7
1015.5 -- 17.5 7.3 51 2.7
1015.6 -- 16.9 6.4 50 1.8
1015.7 -- 17.0 5.6 47 2.8
1015.9 -- 16.7 5.0 46 3.1
""".strip()


def row_html(values, tag="td"):
    return "<tr>" + "".join(f"<{tag}>{v}</{tag}>" for v in values) + "</tr>"


def fixture(samples, station="大阪"):
    title = f"<h3>{station}（大阪府） 2025年11月2日 （1時間ごとの値）</h3>"
    headers = row_html(["時 気圧 降水量 気温 露点 蒸気圧 湿度 風向・風速 視程"], "th")
    headers += row_html(["現地", "海面", "風速", "風向", "降雪", "積雪"], "th")
    rows = []
    for hour, values in enumerate(samples, 1):
        pressure, rain, temp, dew, rh, wind = values
        fields = [str(hour), "", pressure, rain, temp, dew, "", rh, wind]
        fields += ["西", "", "", "×", "×", "", "", ""]
        rows.append(row_html(fields))
    return (title + "<table>" + headers + "".join(rows) + "</table>").encode()


class HourlyTests(unittest.TestCase):
    def setUp(self):
        self.day = dt.date(2025, 11, 2)
        self.now = dt.datetime(2025, 11, 3, 12, tzinfo=c.UTC)
        self.samples = [line.split() for line in PUBLISHED.splitlines()]

    def test_published_statistics(self):
        rows = hourly.parse(fixture(self.samples), self.day, self.now)
        actual = {row["metric_id"]: row["value_numeric"] for row in rows}
        self.assertEqual(
            actual,
            {
                "WX.40": 1,
                "WX.43": 0,
                "WX.47": 0,
                "WX.48": 11.3,
                "WX.51": 0.5,
                "WX.52": 0.5,
                "WX.56": 87,
                "WX.59": 1015.9,
                "WX.61": 1,
            },
        )
        for row in rows:
            self.assertEqual(row["data_type"], "DERIVED")
            self.assertEqual(row["source_id"], "jma_osaka_daily")
            self.assertEqual(row["location_id"], "jma-osaka-47772")
            self.assertEqual(row["coverage"]["valid_samples"], 24)

    def test_missing_is_not_zero(self):
        self.samples[0][1] = "×"
        rows = hourly.parse(fixture(self.samples), self.day, self.now)
        self.assertEqual(
            {row["metric_id"] for row in rows},
            set(hourly.ROUTES) - {"WX.40", "WX.51", "WX.52"},
        )

    def test_incomplete_or_wrong_station(self):
        for raw in (fixture(self.samples[:-1]), fixture(self.samples, "神戸")):
            with self.assertRaises(ValueError):
                hourly.parse(raw, self.day, self.now)
        with self.assertRaises(ValueError):
            hourly.parse(fixture(self.samples), self.day, dt.datetime(2025, 11, 2, tzinfo=c.UTC))

    def test_rolling_and_thresholds(self):
        values = [0.0] * 24
        values[0], values[1], values[2], values[3], values[-1] = 1, 2, 3, 4, 20
        self.assertEqual(hourly.aggregate("WX.51", values), 20)
        self.assertEqual(hourly.aggregate("WX.52", values), 20)
        self.assertEqual(hourly.aggregate("WX.40", values), 5)


if __name__ == "__main__":
    unittest.main()
