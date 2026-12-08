"""Offline checks for JMA detailed profiles; fixtures are synthetic."""

import datetime as dt
import unittest

from jma_detailed_sounding_probe import parse_profile
from jma_upper_air_probe import JST

WHEN = dt.datetime(2026, 9, 26, 21, tzinfo=JST)


def fixture(kind, title="潮岬 2026年9月26日21時"):
    if kind == "thermo":
        headings = ["気温(℃)", "相対湿度(%)"]
        values = [["22.9", "97"], ["-49.2", "///"]]
    else:
        headings = ["風速(m/s)", "風向(°)"]
        values = [["3", "359"], ["25", "270"]]
    rows = [
        ["気圧(hPa)", "ジオポテンシャル高度(m)", *headings, "識別符"],
        ["1002.4", "70", *values[0], "特異点"],
        ["220.3", "11793", *values[1], ""],
    ]
    table = "".join("<tr>" + "".join(f"<td>{v}</td>" for v in row) + "</tr>" for row in rows)
    return f"<h3>{title}</h3><table>{table}</table>".encode()


class DetailedSoundingTests(unittest.TestCase):
    def test_missing_humidity_is_not_zero(self):
        result = parse_profile(fixture("thermo"), "47778", WHEN, "thermo")
        self.assertEqual(len(result["levels"]), 2)
        self.assertEqual(result["levels"][0]["relative_humidity_pct"], 97)
        self.assertIsNone(result["levels"][1]["relative_humidity_pct"])
        self.assertEqual(result["data_type"], "OBS")

    def test_wind_and_temperature_stay_distinct(self):
        result = parse_profile(fixture("wind"), "47778", WHEN, "wind")
        self.assertEqual(result["levels"][0]["wind_direction_deg"], 359)
        self.assertNotIn("temperature_c", result["levels"][0])

    def test_wrong_station_and_header_rejected(self):
        with self.assertRaises(ValueError):
            parse_profile(fixture("thermo", "札幌 2026年9月26日21時"), "47778", WHEN, "thermo")
        with self.assertRaises(ValueError):
            parse_profile(fixture("wind"), "47778", WHEN, "thermo")

    def test_wrong_observation_time_rejected(self):
        with self.assertRaises(ValueError):
            parse_profile(fixture("thermo"), "47778", WHEN.replace(hour=9), "thermo")


if __name__ == "__main__":
    unittest.main()
