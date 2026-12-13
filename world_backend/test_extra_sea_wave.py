"""Regression of full day, units and distinct partition peak variables."""

import datetime as dt
import unittest

import collect as c
from sea_wave import records


def fixture():
    start = dt.datetime(2026, 12, 7, 15, tzinfo=c.UTC)
    lines = [
        "time,depth,latitude,longitude,wper,sper",
        "UTC,m,degrees_north,degrees_east,seconds,seconds",
    ]
    for i in range(24):
        time = c.iso(start + dt.timedelta(hours=i))
        lines.append(f"{time},0.0,34.0,135.0,3.5,6.5")
    return ("\n".join(lines) + "\n").encode()


class TestSeaWave(unittest.TestCase):
    def test_two_distinct_periods(self):
        day = dt.date(2026, 12, 8)
        rows = records(fixture(), "https://example.org", day, 1, dt.datetime.now(c.UTC))
        self.assertEqual(
            {r["metric_id"]: r["value_numeric"] for r in rows}, {"SEA.26": 3.5, "SEA.27": 6.5}
        )
        self.assertTrue(all(r["data_type"] == "FCST" for r in rows))

    def test_missing_not_substituted(self):
        raw = fixture().replace(b"3.5,6.5", b"3.5,NaN", 1)
        rows = records(raw, "https://example.org", dt.date(2026, 12, 8), 1, dt.datetime.now(c.UTC))
        self.assertEqual([r["metric_id"] for r in rows], ["SEA.26"])

    def test_wrong_grid_rejected(self):
        raw = fixture().replace(b"34.0,135.0", b"35.0,135.0", 1)
        with self.assertRaises(ValueError):
            records(raw, "https://example.org", dt.date(2026, 12, 8), 1, dt.datetime.now(c.UTC))


if __name__ == "__main__":
    unittest.main()
