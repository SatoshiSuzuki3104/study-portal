import datetime as dt, math, json, pathlib, unittest
from unittest.mock import patch
import extra512 as e, collect as c

NOW = dt.datetime(2026, 12, 7, 5, tzinfo=c.UTC)
D = NOW.astimezone(c.JST).date()


def fixture(fields, lat=c.LAT, lon=c.LON, n=24):
    a = {
        "latitude": lat,
        "longitude": lon,
        "utc_offset_seconds": 32400,
        "hourly_units": {k: v[0] for k, v in fields.items()},
        "hourly": {
            "time": [
                (dt.datetime.combine(D, dt.time()) + dt.timedelta(hours=i)).isoformat(
                    timespec="minutes"
                )
                for i in range(n)
            ]
        },
    }
    for k, (u, lo, hi) in fields.items():
        v = {
            "°C": 10,
            "m³/m³": 0.2,
            "kPa": 1,
            "mm": 0.5,
            "hPa": 1010,
            "m/s": 10,
            "°": 180,
            "m": 5500 if "500" in k else 1500,
        }[u]
        a["hourly"][k] = [v] * n
    return a


class Test512(unittest.TestCase):
    def setUp(self):
        e.install()

    def test_soil(self):
        a = fixture(e.SOIL)
        h, _ = e.parse_grid(a, e.SOIL, D, D, c.LAT, c.LON)
        v = e.day_values("om_soil512", h, 0)
        self.assertEqual(len(v), 12)
        self.assertAlmostEqual(v["SOIL.12"], 0.2)

    def test_weighted(self):
        h = fixture(e.SOIL)["hourly"]
        h["soil_moisture_9_to_27cm"] = [0.5] * 24
        self.assertAlmostEqual(
            e.day_values("om_soil512", h, 0)["SOIL.12"], (0.2 * 9 + 0.5 * 18) / 27
        )

    def test_surface_midnight(self):
        h = fixture(e.SURFACE, n=48)["hourly"]
        h["precipitation"] = [0] * 48
        h["precipitation"][0] = 5
        h["precipitation"][24] = 1
        v = e.day_values("om_surface512", h, 0)
        self.assertEqual(v["WX.40"], 1)
        self.assertEqual(v["WX.38"], 12)

    def test_shear(self):
        h = fixture(e.UPPER)["hourly"]
        h["wind_direction_500hPa"] = [0] * 24
        h["temperature_500hPa"] = [-18] * 24
        v = e.day_values("om_shear512", h, 0)
        self.assertAlmostEqual(v["UP.31"], 20)
        self.assertAlmostEqual(v["UP.32"], 7)
        self.assertAlmostEqual(v["UP.33"], 0)

    def test_below_ground(self):
        h = fixture(e.UPPER)["hourly"]
        h["surface_pressure"] = [900] * 24
        self.assertNotIn("UP.33", e.day_values("om_shear512", h, 0))

    def test_missing(self):
        h = fixture(e.SOIL)["hourly"]
        h["soil_moisture_0_to_1cm"][2] = None
        v = e.day_values("om_soil512", h, 0)
        self.assertNotIn("SOIL.05", v)
        self.assertNotIn("SOIL.12", v)
        self.assertEqual(len(v), 10)

    def test_schema(self):
        for kind in ("unit", "time", "range", "grid"):
            a = fixture(e.SOIL)
            if kind == "unit":
                a["hourly_units"]["soil_temperature_0cm"] = "K"
            if kind == "time":
                a["hourly"]["time"][0] = "bad"
            if kind == "range":
                a["hourly"]["soil_moisture_0_to_1cm"][0] = 1.1
            if kind == "grid":
                a["latitude"] = 1
            with self.assertRaises(ValueError):
                e.parse_grid(a, e.SOIL, D, D, c.LAT, c.LON)

    def test_vorticity(self):
        grids = []
        for i, (lat, lon) in enumerate(e.POINTS):
            h = fixture(e.VORT, lat, lon)["hourly"]
            h["wind_speed_500hPa"] = [20 if i == 1 else 0] * 24
            grids.append((h, (lat, lon)))
        self.assertAlmostEqual(
            e.vort_values(grids, 0),
            20 / (6371000 * math.cos(math.radians(c.LAT)) * math.radians(1)),
            places=9,
        )
        with self.assertRaises(ValueError):
            e.vort_values([grids[0]] * 4, 0)

    def test_run(self):
        with patch.object(c, "fetch", return_value=(fixture(e.SOIL), "hash", "url")):
            r = e.run("om_soil512", NOW, 1)
            self.assertEqual(len(r), 12)
            self.assertTrue(all(x["data_type"] == "FCST" and x["local_date"] == str(D) for x in r))

    def test_catalog(self):
        p = pathlib.Path(__file__).resolve().parents[1]
        a = json.loads((p / "world500_catalog.json").read_text())
        b = json.loads((p / "world502_ledger.json").read_text())
        ids = {m["id"] for m in a["metrics"]}
        new = {m for rs in e.ROUTES.values() for m in rs if m != "UP.22"}
        self.assertEqual(len(new), 20)
        self.assertGreaterEqual(len(ids - new), 263)
        self.assertGreaterEqual(len(ids), 283)
        self.assertTrue(new <= ids)
        self.assertEqual(ids, {r["metric_id"] for r in b})
        self.assertGreaterEqual(sum(m["supported"] for m in a["metrics"]), 207)
        self.assertTrue(new <= {m["id"] for m in a["metrics"] if m["supported"]})


if __name__ == "__main__":
    unittest.main()
