import datetime as dt, json, pathlib, unittest
from unittest.mock import patch
import collect as c, extra513 as e

D = dt.date(2026, 12, 7)
NOW = dt.datetime(2026, 12, 7, 3, tzinfo=c.UTC)


def fixture(src, days):
    fields = e.FIELDS[src]
    lat, lon = (34.55, 135.15) if src == "om_wave513" else (c.LAT, c.LON)
    values = {"°C": 10, "%": 50, "hPa": 1000, "W/m²": 100, "m": 1, "s": 5, "mm": 0.1}
    h = {k: [values[u]] * (24 * days) for k, (u, *_) in fields.items()}
    h["time"] = [
        (dt.datetime.combine(D, dt.time()) + dt.timedelta(hours=i)).isoformat(timespec="minutes")
        for i in range(24 * days)
    ]
    return dict(
        latitude=lat,
        longitude=lon,
        utc_offset_seconds=32400,
        hourly=h,
        hourly_units={k: v[0] for k, v in fields.items()},
    )


class Extra513(unittest.TestCase):
    def setUp(self):
        e.install()

    def test_shared_daily_sample_contract(self):
        import extra514

        def sum_values(values, pressure):
            return sum(values)

        routes = {
            "normal": ("", "", ("v", "p"), "", sum_values, 0, 700),
            "shift": ("", "", ("v", "p"), "", sum_values, 1, 700),
            "missing": ("", "", ("missing",), "", sum, 0, None),
            "below": ("", "", ("v", "low"), "", sum_values, 0, 700),
            "nonfinite": ("", "", ("v",), "", lambda values: float("nan"), 0, None),
            "undefined": ("", "", ("v",), "", lambda values: None, 0, None),
            "zero": ("", "", ("zero",), "", sum, 0, None),
        }
        hourly = {
            "v": list(range(25)),
            "p": [700] * 25,
            "missing": [None] + [1] * 24,
            "low": [699] * 25,
            "zero": [0] * 25,
        }
        expected = {"normal": 276, "shift": 300, "zero": 0}
        for module in (e, extra514):
            with (
                self.subTest(module=module.__name__),
                patch.dict(module.ROUTES, {"fixture": routes}),
            ):
                self.assertEqual(module.day_values("fixture", hourly, 0), expected)
                self.assertEqual(
                    module.day_values("fixture", hourly, 1),
                    {"normal": 300, "missing": 24, "zero": 0},
                )
                with self.assertRaises(KeyError):
                    module.day_values("fixture", {}, 0)

    def test_solar(self):
        h = fixture("om_solar513", 2)["hourly"]
        h["direct_normal_irradiance"][0] = 900
        h["direct_normal_irradiance"][24] = 200
        h["diffuse_radiation"] = [30] * 48
        v = e.day_values("om_solar513", h, 0)
        self.assertEqual(len(v), 6)
        self.assertAlmostEqual(v["SOL.01"], 2.5)
        self.assertAlmostEqual(v["SOL.04"], 30)

    def test_solar_zero(self):
        h = fixture("om_solar513", 2)["hourly"]
        h["shortwave_radiation"] = [0] * 48
        self.assertNotIn("SOL.04", e.day_values("om_solar513", h, 0))

    def test_thermo(self):
        h = fixture("om_thermo513", 1)["hourly"]
        v = e.day_values("om_thermo513", h, 0)
        self.assertEqual(len(v), 6)
        self.assertAlmostEqual(v["UP.34"], e.theta(10, 700))
        self.assertGreater(v["UP.36"], 0)
        self.assertGreater(v["UP.37"], v["UP.36"])
        self.assertEqual(v["WX.41"], 10)

    def test_theta(self):
        self.assertAlmostEqual(e.theta(0, 1000), 273.15)
        self.assertAlmostEqual(e.mix(0, 100, 1000), 3.825, places=2)

    def test_below_ground(self):
        h = fixture("om_thermo513", 1)["hourly"]
        h["surface_pressure"][2] = 800
        v = e.day_values("om_thermo513", h, 0)
        self.assertNotIn("UP.36", v)
        self.assertIn("UP.37", v)

    def test_waves(self):
        h = fixture("om_wave513", 1)["hourly"]
        h["wave_height"][0] = 4
        v = e.day_values("om_wave513", h, 0)
        self.assertEqual(len(v), 8)
        self.assertEqual(v["SEA.21"], 4)
        self.assertEqual(v["SEA.26"], 5)

    def test_balance(self):
        h = fixture("om_balance513", 2)["hourly"]
        h["temperature_2m"][0] = -2
        h["precipitation"][0] = 100
        h["precipitation"][24] = 1.1
        v = e.day_values("om_balance513", h, 0)
        self.assertEqual(len(v), 6)
        self.assertEqual(v["WX.43"], 1)
        self.assertAlmostEqual(v["WX.44"], 8.5)
        self.assertAlmostEqual(v["WX.46"], 1)

    def test_missing(self):
        h = fixture("om_wave513", 1)["hourly"]
        h["wind_wave_height"][3] = None
        v = e.day_values("om_wave513", h, 0)
        self.assertNotIn("SEA.22", v)
        self.assertNotIn("SEA.23", v)
        self.assertEqual(len(v), 6)

    def test_unit(self):
        data = fixture("om_wave513", 1)
        data["hourly_units"]["wave_height"] = "cm"
        with patch.object(c, "fetch", return_value=(data, "hash", "url")):
            with self.assertRaises(ValueError):
                e.run("om_wave513", NOW, 1)

    def test_undefined_peak_period(self):
        data = fixture("om_wave513", 1)
        for k in e.OPTIONAL_WAVE_FIELDS:
            data["hourly_units"][k] = "undefined"
            data["hourly"][k] = [None] * 24
        with patch.object(c, "fetch", return_value=(data, "hash", "url")):
            rows = e.run("om_wave513", NOW, 1)
        self.assertEqual(len(rows), 6)
        self.assertTrue(e.OPTIONAL_WAVE_METRICS.isdisjoint(r["metric_id"] for r in rows))

    def test_undefined_numeric_rejected(self):
        data = fixture("om_wave513", 1)
        data["hourly_units"]["wind_wave_peak_period"] = "undefined"
        with patch.object(c, "fetch", return_value=(data, "hash", "url")):
            with self.assertRaisesRegex(ValueError, "unit mismatch"):
                e.run("om_wave513", NOW, 1)

    def test_missing_peak_column(self):
        data = fixture("om_wave513", 1)
        del data["hourly_units"]["wind_wave_peak_period"]
        del data["hourly"]["wind_wave_peak_period"]
        with patch.object(c, "fetch", return_value=(data, "hash", "url")):
            rows = e.run("om_wave513", NOW, 1)
        self.assertEqual(len(rows), 7)
        self.assertNotIn("SEA.26", {r["metric_id"] for r in rows})

    def test_partial_main(self):
        data = fixture("om_wave513", 1)
        data["hourly_units"]["wind_wave_peak_period"] = "undefined"
        data["hourly"]["wind_wave_peak_period"] = [None] * 24
        with patch.object(c, "fetch", return_value=(data, "hash", "url")):
            rows = e.run("om_wave513", NOW, 1)
        with (
            patch.object(e, "run", return_value=rows),
            patch.object(c, "db_request", return_value=b"7") as db,
            patch.object(e, "audit_marine_rows", return_value=7) as audit,
            patch.dict(e.os.environ, {"WORLD_513_ENABLED": "true"}),
            patch.object(
                e.sys,
                "argv",
                ["extra513.py", "--source", "om_wave513", "--mode", "collect", "--days", "1"],
            ),
        ):
            e.main()
        audit.assert_called_once_with(rows)
        self.assertEqual(db.call_args.args[1]["p_run"]["status"], "partial")
        self.assertEqual(db.call_args.args[1]["p_run"]["accepted"], 7)

    def test_runs(self):
        for s in e.SOURCES:
            with (
                self.subTest(s=s),
                patch.object(
                    c,
                    "fetch",
                    return_value=(
                        fixture(s, 2 if s in ("om_solar513", "om_balance513") else 1),
                        "hash",
                        "url",
                    ),
                ) as f,
            ):
                rows = e.run(s, NOW, 1)
                self.assertEqual(len(rows), len(e.ROUTES[s]))
                self.assertTrue(
                    all(r["local_date"] == str(D) and r["data_type"] == "FCST" for r in rows)
                )
                self.assertEqual(f.call_args.args[1]["timezone"], "Asia/Tokyo")
                if s == "om_solar513":
                    self.assertEqual(f.call_args.args[1]["tilt"], 30)

    def test_catalog(self):
        root = pathlib.Path(__file__).resolve().parents[1]
        a = json.loads((root / "world500_catalog.json").read_text())
        b = json.loads((root / "world502_ledger.json").read_text())
        ids = {m["id"] for m in a["metrics"]}
        new = set().union(*(set(x) for x in e.ROUTES.values()))
        self.assertEqual(len(new), 26)
        self.assertTrue(new <= {m["id"] for m in a["metrics"] if m["supported"]})
        self.assertEqual(len(ids), len(a["metrics"]))
        self.assertEqual(ids, {r["metric_id"] for r in b})
        self.assertGreaterEqual(len(ids), 309)
        self.assertGreaterEqual(sum(x["supported"] for x in a["metrics"]), 233)


if __name__ == "__main__":
    unittest.main()
