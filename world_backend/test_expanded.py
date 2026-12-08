import unittest, datetime as dt, json, pathlib
import collect as c, expanded as x

x.install()


class TestExpanded(unittest.TestCase):
    def setUp(self):
        self.day = dt.date(2026, 12, 7)
        self.now = dt.datetime(2026, 12, 7, 3, tzinfo=c.UTC)

    def sample(self, source):
        _, _, fields, _, lat, lon, _ = x.DEFS[source]
        h = {"time": [self.day.isoformat() + f"T{i:02}:00" for i in range(24)]}
        u = {}
        for k, (_, raw, _, lo, hi, _) in fields.items():
            h[k] = [(lo + hi) / 2] * 24
            u[k] = raw
        if "surface_pressure" in h:
            h["surface_pressure"] = [1010] * 24
        return {
            "latitude": lat,
            "longitude": lon,
            "utc_offset_seconds": 32400,
            "hourly": h,
            "hourly_units": u,
        }

    def parse(self, s, d):
        return x.parse_hourly(d, "fixture-only", x.DEFS[s][0], s, self.now, self.day, self.day)

    def test_air_not_observed(self):
        a = self.parse("om_air", self.sample("om_air"))
        self.assertEqual(len(a), 8)
        self.assertTrue(all(r["data_type"] == "FCST" for r in a))
        self.assertEqual(a[0]["coverage"]["valid_hours"], 24)

    def test_missing_null(self):
        d = self.sample("om_air")
        d["hourly"]["pm2_5"] = [None] * 24
        self.assertNotIn("AIR.01", [r["metric_id"] for r in self.parse("om_air", d)])

    def test_bad_unit(self):
        d = self.sample("om_air")
        d["hourly_units"]["pm2_5"] = "ppm"
        self.assertRaises(ValueError, self.parse, "om_air", d)

    def test_bad_time(self):
        d = self.sample("om_air")
        d["hourly"]["time"][3] = "bad"
        self.assertRaises(ValueError, self.parse, "om_air", d)

    def test_bad_grid(self):
        d = self.sample("om_air")
        d["latitude"] = 10
        self.assertRaises(ValueError, self.parse, "om_air", d)

    def test_below_ground(self):
        d = self.sample("om_hourly")
        d["hourly"]["surface_pressure"] = [900] * 24
        self.assertNotIn("UP.01", [r["metric_id"] for r in self.parse("om_hourly", d)])

    def test_archive(self):
        self.assertTrue(
            all(
                r["data_type"] == "ANALYSIS"
                for r in self.parse("om_hourly_archive", self.sample("om_hourly_archive"))
            )
        )

    def test_marine(self):
        self.assertTrue(
            all(
                r["location"]["kind"] == "grid" and r["location_id"].startswith("osaka-bay")
                for r in self.parse("om_marine", self.sample("om_marine"))
            )
        )

    def test_city(self):
        d = [
            {
                "latitude": a,
                "longitude": b,
                "utc_offset_seconds": 32400,
                "daily": {
                    "time": [self.day.isoformat()],
                    "temperature_2m_max": [20],
                    "temperature_2m_min": [10],
                    "temperature_2m_mean": [15],
                },
                "daily_units": {k: "°C" for k in x.CITY},
            }
            for _, _, a, b in x.CITIES
        ]
        r = x.parse_cities(d, "fixture", "url", "om_cities", self.now, self.day, self.day)
        self.assertEqual(len(r), 39)
        self.assertEqual(len(set(z["location_id"] for z in r)), 13)
        self.assertFalse(
            any(z["metric_id"] in ("GLB.01", "GLB.02", "GLB.03", "GLB.04", "GLB.05") for z in r)
        )

    def test_catalog(self):
        p = pathlib.Path(__file__).resolve().parents[1]
        a = json.loads((p / "world502_ledger.json").read_text())
        self.assertGreaterEqual(len(a), 263)
        self.assertEqual(len({r["metric_id"] for r in a}), len(a))
        self.assertGreaterEqual(
            sum(r["implementation_state"] == "adapter_unverified" for r in a), 183
        )
        self.assertFalse(any(r["operational"] for r in a))


if __name__ == "__main__":
    unittest.main()
