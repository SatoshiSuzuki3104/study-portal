"""Synthetic fixture tests; live probe is separate."""

import datetime as dt
import unittest

from jma_upper_air_probe import JST, parse


def fixture(title="潮岬 2025年8月21時 850hPa", rows=None):
    header = [
        "日",
        "ジオポテンシャル高度(m)",
        "気温(℃)",
        "相対湿度(%)",
        "風速(m/s)",
        "風向(°)",
    ]
    if rows is None:
        rows = [["1", "1500", "15.2", "///", "8", "270"]]
    table = "".join(
        "<tr>" + "".join(f"<td>{v}</td>" for v in row) + "</tr>"
        for row in [header] + rows
    )
    return f"<h3>{title}</h3><table>{table}</table>".encode()


class UpperAirProbeTests(unittest.TestCase):
    def parse(self, data):
        return parse(data, "47778", 2025, 8, 21, 850, dt.datetime(2025, 8, 2, tzinfo=JST))

    def test_observation_and_missing(self):
        row = self.parse(fixture())[0]
        self.assertEqual(row["data_type"], "OBS")
        self.assertEqual(row["region"], "近畿")
        self.assertEqual(row["nominal_time"], "2025-08-01T21:00:00+09:00")
        self.assertEqual(row["values"]["temperature"]["value"], 15.2)
        self.assertNotIn("relative_humidity", row["values"])

    def test_wrong_station(self):
        with self.assertRaises(ValueError):
            self.parse(fixture(title="館野 2025年8月21時 850hPa"))

    def test_future_and_flagged(self):
        rows = [
            ["1", "1500", "15.2)", "///", "0", "-"],
            ["2", "1500", "16", "20", "8", "270"],
        ]
        result = self.parse(fixture(rows=rows))
        self.assertEqual(len(result), 1)
        self.assertNotIn("temperature", result[0]["values"])
        self.assertEqual(result[0]["values"]["wind_speed"]["value"], 0)

    def test_invalid_range(self):
        with self.assertRaises(ValueError):
            self.parse(fixture(rows=[["1", "1500", "200", "50", "8", "270"]]))


if __name__ == "__main__":
    unittest.main()
