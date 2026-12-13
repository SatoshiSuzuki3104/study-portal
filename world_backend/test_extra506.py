import datetime as dt, json, pathlib, unittest, math
import extra506 as e
import collect as c


class ExtraTest(unittest.TestCase):
    def setUp(self):
        e.install()
        self.day = dt.date(2026, 12, 7)
        self.now = dt.datetime(2026, 12, 7, 8, tzinfo=c.UTC)

    def test_direction(self):
        self.assertLess(min(e.direction([350, 10]), 360 - e.direction([350, 10])), 1e-8)
        self.assertIsNone(e.direction([0, 180]))
        self.assertIsNone(e.direction([0], [0]))

    def test_humidity(self):
        self.assertAlmostEqual(e.e_sat(0), 6.112)
        self.assertAlmostEqual(216.7 * e.e_sat(0) / 273.15, 4.849, places=2)

    def test_theta_e(self):
        self.assertTrue(300 < e.theta_e(10, 70) < 360)
        self.assertIsNone(e.theta_e(0, 0))

    def weather(self, s, fields, values, lat=c.LAT, lon=c.LON, days=1):
        start = self.day - dt.timedelta(days=days - 1)
        h = {
            "time": [
                f"{start + dt.timedelta(days=d)}T{i:02}:00" for d in range(days) for i in range(24)
            ]
        }
        u = {}
        for k, (unit, lo, hi) in fields.items():
            h[k] = [values[k]] * (days * 24)
            u[k] = unit[0]
        return {
            "latitude": lat,
            "longitude": lon,
            "utc_offset_seconds": 32400,
            "hourly": h,
            "hourly_units": u,
        }, start

    def test_surface(self):
        s = "om_extra_surface"
        d, start = self.weather(
            s, e.SURFACE, dict(zip(e.SURFACE, [20, 10, 1010, 4, 350, 2])), days=2
        )
        d["hourly"]["pressure_msl"][24:] = [1012] * 24
        rs = e.parse_weather(s, d, "hash", "url", self.now, start, self.day)
        m = {r["metric_id"]: r for r in rs if r["local_date"] == str(self.day)}
        self.assertEqual(set(m), set(e.ROUTES[s]))
        self.assertEqual(m["WX.14"]["value_numeric"], 2)
        self.assertEqual(m["WX.03"]["value_numeric"], 20)
        self.assertTrue(all(r["data_type"] == "FCST" for r in rs))
        self.assertTrue(1000 < m["UP.27"]["value_numeric"] < 1500)

    def test_bad_weather_unit(self):
        d, start = self.weather(
            "om_extra_surface", e.SURFACE, dict(zip(e.SURFACE, [20, 10, 1010, 4, 350, 2]))
        )
        d["hourly_units"]["temperature_2m"] = "°F"
        self.assertRaises(
            ValueError,
            e.parse_weather,
            "om_extra_surface",
            d,
            "hash",
            "url",
            self.now,
            start,
            self.day,
        )

    def test_upper_below_ground(self):
        s = "om_extra_upper"
        d, start = self.weather(s, e.UPPER, dict(zip(e.UPPER, [10, 70, 990, 350, 10, 100, 5500])))
        rs = e.parse_weather(s, d, "hash", "url", self.now, start, self.day)
        self.assertNotIn("UP.23", {r["metric_id"] for r in rs})
        self.assertEqual(len(rs), 4)

    def test_conv(self):
        s = "om_extra_conv"
        d, start = self.weather(s, e.CONV, dict(zip(e.CONV, [-40, 20])))
        rs = e.parse_weather(s, d, "hash", "url", self.now, start, self.day)
        self.assertEqual([r["value_numeric"] for r in rs], [40, 20])

    def test_air_marine(self):
        s = "om_extra_air"
        d, start = self.weather(s, e.AIR, {"us_aqi": 60})
        rs = e.parse_weather(s, d, "hash", "url", self.now, start, self.day)
        self.assertEqual(rs[0]["canonical_unit"], "US AQI")
        s = "om_extra_marine"
        d, start = self.weather(s, e.MARINE, dict(zip(e.MARINE, [350, 10, 0.4])), 34.55, 135.15)
        rs = e.parse_weather(s, d, "hash", "url", self.now, start, self.day)
        self.assertEqual(len(rs), 3)

    def test_solar_daily(self):
        raw = b"Daily Solar Data\nSunspot 10.7cm\n2026 12 06  127 93 450 0 -999 * 26 3 1 9 0 0 0\n2026 12 07  128 72 600 1 -999 * 28 3 0 13 4 0 0\n"
        rs = e.solar_daily(raw, "hash", "url", self.now, 7)
        m = {r["metric_id"]: r for r in rs}
        self.assertEqual(len(rs), 3)
        self.assertEqual(m["SW.05"]["value_numeric"], 4)
        self.assertEqual(m["SW.01"]["valid_from"], "2026-12-06T00:00:00Z")

    def test_kp(self):
        raw = json.dumps(
            [
                {"time_tag": "2026-12-07T00:00:00", "Kp": 5, "a_running": 4, "station_count": 8},
                {"time_tag": "2026-12-07T03:00:00", "Kp": 3, "a_running": 4, "station_count": 8},
                {"time_tag": "2026-12-07T06:00:00", "Kp": 9, "a_running": 4, "station_count": 8},
            ]
        ).encode()
        m = {r["metric_id"]: r for r in e.kp_series(raw, "hash", "url", self.now, 7)}
        self.assertEqual(m["SW.12"]["value_numeric"], 3)
        self.assertEqual(m["SW.15"]["value_numeric"], 1)

    def test_solar_wind(self):
        raw = json.dumps(
            [
                {
                    "time_tag": "2026-12-07T06:00:00",
                    "active": True,
                    "source": "A",
                    "proton_speed": 400,
                    "proton_density": 5,
                    "proton_temperature": 10000,
                },
                {
                    "time_tag": "2026-12-07T07:00:00",
                    "active": False,
                    "proton_speed": 700,
                    "proton_density": 10,
                    "proton_temperature": 20000,
                },
            ]
        ).encode()
        m = {
            r["metric_id"]: r for r in e.solar_wind("noaa_plasma", raw, "hash", "url", self.now, 7)
        }
        self.assertEqual(m["SW.06"]["value_numeric"], 400)
        self.assertAlmostEqual(m["SW.11"]["value_numeric"], 1.338098, places=5)

    def test_mag(self):
        raw = json.dumps(
            [
                {
                    "time_tag": "2026-12-07T06:00:00",
                    "active": True,
                    "source": "A",
                    "bt": 7,
                    "bz_gsm": -3,
                }
            ]
        ).encode()
        m = {r["metric_id"]: r for r in e.solar_wind("noaa_mag", raw, "hash", "url", self.now, 7)}
        self.assertEqual(m["SW.10"]["value_numeric"], -3)

    def test_fx(self):
        raw = b'<Envelope><Cube><Cube time="2026-12-03"><Cube currency="JPY" rate="160"/><Cube currency="USD" rate="1.2"/><Cube currency="GBP" rate="0.8"/></Cube><Cube time="2026-12-04"><Cube currency="JPY" rate="162"/><Cube currency="USD" rate="1.2"/><Cube currency="GBP" rate="0.8"/></Cube></Cube></Envelope>'
        m = {
            r["metric_id"]: r
            for r in e.fx(raw, "hash", "url", self.now, 7)
            if r["local_date"] == "2026-12-04"
        }
        self.assertEqual(m["FIN.07"]["value_numeric"], 135)
        self.assertAlmostEqual(m["FIN.23"]["value_numeric"], 1.666667)
        self.assertEqual(m["FIN.10"]["value_numeric"], 202.5)

    def test_catalog_routes(self):
        root = pathlib.Path(__file__).resolve().parents[1]
        catalog = json.loads((root / "world500_catalog.json").read_text())["metrics"]
        ids = {m["id"] for m in catalog if m["supported"]}
        self.assertGreaterEqual(len(catalog), 263)
        self.assertEqual(len({m["id"] for m in catalog}), len(catalog))
        self.assertTrue(set().union(*(set(v) for v in e.ROUTES.values())) <= ids)
        self.assertTrue({"SEA.01", "SEA.02", "SEA.03", "SEA.04", "SEA.05", "SEA.07"} <= ids)


if __name__ == "__main__":
    unittest.main()
