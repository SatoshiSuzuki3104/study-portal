import unittest, datetime as dt, math, json, pathlib, copy
from unittest.mock import patch
import collect as c, extra514 as e

D = dt.date(2026, 12, 7)
NOW = dt.datetime(2026, 12, 7, 2, tzinfo=c.UTC)


def fixture(s, days=1):
    f = e.FIELDS[s]
    h = {
        "time": [
            (dt.datetime.combine(D, dt.time()) + dt.timedelta(hours=i)).isoformat(
                timespec="minutes"
            )
            for i in range(24 * days)
        ]
    }
    u = {}
    for k, (unit, lo, hi) in f.items():
        v = (
            10
            if unit in ("m/s", "°C", "μg/m³")
            else 1000
            if k == "surface_pressure"
            else 50
            if unit == "%"
            else 350
            if unit == "°"
            else 0.2
            if unit in ("m³/m³", "")
            else 1
        )
        if k.startswith("geopotential"):
            v = {925: 800, 850: 1500, 700: 3000, 500: 5500}[int(k.split("_")[-1][:-3])]
        if k == "pm10":
            v = 20
        h[k] = [v] * (24 * days)
        u[k] = unit
    return {
        "latitude": c.LAT,
        "longitude": c.LON,
        "utc_offset_seconds": 32400,
        "hourly": h,
        "hourly_units": u,
    }


class Tests(unittest.TestCase):
    def setUp(self):
        e.install()

    def test_all_routes(self):
        for s in e.SOURCES:
            with (
                self.subTest(s=s),
                patch.object(
                    c,
                    "fetch",
                    return_value=(fixture(s, 2 if s == "om_water514" else 1), "hash", "url"),
                ) as f,
            ):
                rows = e.run(s, NOW, 1)
                self.assertEqual(len(rows), len(e.ROUTES[s]))
                self.assertTrue(
                    all(
                        r["data_type"] == "FCST"
                        and r["local_date"] == str(D)
                        and r["canonical_unit"] == e.ROUTES[s][r["metric_id"]][1]
                        for r in rows
                    )
                )
                self.assertEqual(f.call_args.args[1]["timezone"], "Asia/Tokyo")

    def test_air(self):
        h = fixture("om_air514")["hourly"]
        h["pm2_5"][0] = 20
        v = e.day_values("om_air514", h, 0)
        self.assertEqual(v["AIR.16"], 20)
        self.assertAlmostEqual(v["AIR.23"], 250 / 480 * 100)

    def test_ratio_invalid(self):
        h = fixture("om_air514")["hourly"]
        h["pm10"] = [0] * 24
        self.assertNotIn("AIR.23", e.day_values("om_air514", h, 0))

    def test_wind(self):
        h = fixture("om_wind514")["hourly"]
        h["wind_speed_80m"] = [0] * 12 + [10] * 12
        v = e.day_values("om_wind514", h, 0)
        self.assertEqual(v["WND.01"], 5)
        self.assertAlmostEqual(v["WND.04"], 306.25)

    def test_direction(self):
        v = e.direction([10, 10], [350, 10], [1000, 1000])
        self.assertTrue(min(v, 360 - v) < 1e-8)
        self.assertIsNone(e.direction([0, 0], [0, 180], [1000, 1000]))
        self.assertIsNone(e.direction([10, 10], [0, 180], [1000, 1000]))

    def test_pressure_guard(self):
        h = fixture("om_stability514")["hourly"]
        h["surface_pressure"][2] = 900
        v = e.day_values("om_stability514", h, 0)
        self.assertFalse({"UP.38", "UP.40", "UP.43"} & set(v))
        self.assertIn("UP.39", v)

    def test_lapse(self):
        h = fixture("om_stability514")["hourly"]
        h["temperature_700hPa"] = [5] * 24
        h["temperature_500hPa"] = [-10] * 24
        self.assertAlmostEqual(e.day_values("om_stability514", h, 0)["UP.44"], 6)

    def test_water_boundary(self):
        h = fixture("om_water514", 2)["hourly"]
        h["precipitation"][0] = 100
        h["precipitation"][24] = 2
        v = e.day_values("om_water514", h, 0)
        self.assertEqual(v["WX.51"], 4)
        self.assertEqual(v["WX.52"], 7)
        self.assertEqual(v["WX.49"], 24)
        self.assertEqual(e.day_values("om_water514", h, 24), {})  # Shifted windows need hour 48.
        h["precipitation"][24] = None
        self.assertNotIn("WX.51", e.day_values("om_water514", h, 0))

    def test_soil_weight(self):
        h = fixture("om_soil514")["hourly"]
        h["soil_moisture_27_to_81cm"] = [0.5] * 24
        h["soil_temperature_6cm"][0] = 15
        v = e.day_values("om_soil514", h, 0)
        self.assertAlmostEqual(v["SOIL.13"], 0.4)
        self.assertEqual(v["SOIL.15"], 5)

    def test_quarantine(self):
        s = "om_wind514"
        d = fixture(s)
        d["hourly_units"]["wind_speed_80m"] = "undefined"
        h, _ = e.parse(s, d, D, D)
        v = e.day_values(s, h, 0)
        self.assertEqual(len(v), 4)
        self.assertNotIn("WND.01", v)
        self.assertNotIn("WND.04", v)

    def test_missing_column(self):
        s = "om_air514"
        d = fixture(s)
        del d["hourly"]["ozone"]
        h, _ = e.parse(s, d, D, D)
        self.assertEqual(len(e.day_values(s, h, 0)), 7)

    def test_time_rejected(self):
        s = "om_wind514"
        d = fixture(s)
        d["hourly"]["time"][0] = "2026-12-06T00:00"
        self.assertRaises(ValueError, e.parse, s, d, D, D)

    def test_catalog(self):
        p = pathlib.Path(__file__).resolve().parents[1]
        a = json.loads((p / "world500_catalog.json").read_text())
        b = json.loads((p / "world502_ledger.json").read_text())
        ids = {m["id"] for m in a["metrics"]}
        r = {x["metric_id"]: x for x in b}
        new = {m for rs in e.ROUTES.values() for m in rs}
        self.assertEqual(len(new), 30)
        self.assertGreaterEqual(len(ids), 339)
        self.assertEqual(ids, set(r))
        self.assertEqual(len(ids), len(b))
        self.assertEqual(len({m["name"] for m in a["metrics"]}), len(ids))
        self.assertGreaterEqual(sum(m["supported"] for m in a["metrics"]), 263)
        for s, rs in e.ROUTES.items():
            for m, (_, u, *_) in rs.items():
                self.assertEqual(r[m]["unit"], u)
                self.assertEqual(r[m]["routes"][0]["unit"], u)

    def test_partial_log(self):
        s = "om_wind514"
        d = fixture(s)
        d["hourly_units"]["wind_speed_80m"] = "undefined"
        with patch.object(c, "fetch", return_value=(d, "hash", "url")):
            rows = e.run(s, NOW, 1)
        with (
            patch.object(e, "run", return_value=rows),
            patch.object(c, "db_request") as db,
            patch.dict(e.os.environ, {"WORLD_514_ENABLED": "true"}),
            patch.object(
                e.sys, "argv", ["extra514.py", "--source", s, "--mode", "collect", "--days", "1"]
            ),
        ):
            e.main()
        self.assertEqual(db.call_args.args[1]["p_run"]["status"], "partial")
        self.assertEqual(db.call_args.args[1]["p_run"]["accepted"], 4)


if __name__ == "__main__":
    unittest.main()
