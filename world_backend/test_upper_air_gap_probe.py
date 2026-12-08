"""Regression tests for official-source gap probes."""

import datetime as dt
import unittest

from upper_air_gap_probe import JST, parse_igra_headers, parse_velocity


DAY = dt.date(2026, 1, 1)
NOW = dt.datetime(2026, 1, 2, tzinfo=JST)


def header(lfc=1500, el=9000, station="47778"):
    line = [" "] * 157
    for start, end, value in (
        (0, 1, "#"),
        (1, 12, "JAM000" + station),
        (13, 17, "2026"),
        (18, 20, "01"),
        (21, 23, "01"),
        (24, 26, "00"),
        (31, 36, "    1"),
        (103, 109, f"{lfc:6}"),
        (115, 121, f"{el:6}"),
    ):
        line[start:end] = value
    return "".join(line).encode()


class GapTests(unittest.TestCase):
    def test_observation_derived_levels(self):
        rows = list(parse_igra_headers([header(), b"level"], "47778", DAY, DAY, NOW))
        self.assertEqual([r["value"] for r in rows], [1500, 9000])
        self.assertEqual(rows[0]["data_type"], "DERIVED")
        self.assertEqual(rows[0]["nominal_time"], "2026-01-01T09:00:00+09:00")

    def test_missing_levels_are_not_zero(self):
        lines = [header(-99999, -99999), b"level"]
        rows = list(parse_igra_headers(lines, "47778", DAY, DAY, NOW))
        self.assertEqual(rows, [])

    def test_station_and_truncated_profile_rejected(self):
        with self.assertRaises(ValueError):
            list(parse_igra_headers([header(station="47646"), b"level"], "47778", DAY, DAY, NOW))
        with self.assertRaises(ValueError):
            list(parse_igra_headers([header()], "47778", DAY, DAY, NOW))

    def test_model_velocity_keeps_sign_and_missing(self):
        values = [-0.1, 0.2, None] + [0.0] * 21
        pressure = [1000, 1000, 1000, 600] + [1000] * 20
        data = {
            "utc_offset_seconds": 32400,
            "latitude": 34.75,
            "longitude": 135.5,
            "hourly_units": {"vertical_velocity_700hPa": "m/s", "surface_pressure": "hPa"},
            "hourly": {
                "time": [f"{DAY.isoformat()}T{h:02}:00" for h in range(24)],
                "vertical_velocity_700hPa": values,
                "surface_pressure": pressure,
            },
        }
        rows = parse_velocity(data, 34.71, 135.47, DAY, NOW)
        self.assertEqual(len(rows), 22)
        self.assertEqual(rows[0]["value"], -0.1)
        self.assertEqual(rows[0]["data_type"], "FCST")
        data["hourly_units"]["vertical_velocity_700hPa"] = "Pa/s"
        with self.assertRaises(ValueError):
            parse_velocity(data, 34.71, 135.47, DAY, NOW)


if __name__ == "__main__":
    unittest.main()
