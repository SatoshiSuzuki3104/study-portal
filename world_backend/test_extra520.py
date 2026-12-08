import unittest, datetime as dt, json, pathlib, copy, os, sys
from unittest.mock import patch
import extra520 as e, collect as c

NOW = dt.datetime(2026, 12, 7, 12, tzinfo=c.UTC)
D = NOW.astimezone(c.JST).date()


def fixture(s):
    h = {
        "time": [
            (dt.datetime.combine(D, dt.time()) + dt.timedelta(hours=i)).isoformat(
                timespec="minutes"
            )
            for i in range(24)
        ]
    }
    u = {}
    for k, (unit, lo, hi) in e.FIELDS[s].items():
        v = (
            1000
            if k == "surface_pressure" or k == "pressure_msl"
            else 20
            if unit == "°C"
            else 50
            if unit == "%"
            else 400
            if unit == "ppm"
            else 0.2
            if unit == "m³/m³"
            else 10
        )
        h[k] = [v] * 24
        u[k] = unit
    return dict(latitude=c.LAT, longitude=c.LON, utc_offset_seconds=32400, hourly=h, hourly_units=u)


def xml(s, vals=None):
    keys = set(k for r in e.ROUTES[s].values() for k in r["keys"])
    v = {k: 4 for k in keys}
    v.update(vals or {})
    return (
        '<feed xmlns="http://www.w3.org/2005/Atom" xmlns:m="http://schemas.microsoft.com/ado/2007/08/dataservices/metadata" xmlns:d="http://schemas.microsoft.com/ado/2007/08/dataservices"><entry><content><m:properties><d:NEW_DATE>2026-12-04T00:00:00</d:NEW_DATE>'
        + "".join(f"<d:{k}>{x}</d:{k}>" for k, x in v.items())
        + "</m:properties></content></entry></feed>"
    ).encode()


def eq_fixture(events):
    return {
        "type": "FeatureCollection",
        "metadata": {"count": len(events)},
        "features": [
            {
                "id": str(i),
                "geometry": {"type": "Point", "coordinates": [135, 35, z]},
                "properties": {
                    "mag": m,
                    "time": int(dt.datetime(2026, 12, 6, 2, tzinfo=c.UTC).timestamp() * 1000),
                },
            }
            for i, (m, z) in enumerate(events)
        ],
    }


class Tests(unittest.TestCase):
    def setUp(self):
        e.install()

    def test_forecasts(self):
        for s in e.FIELDS:
            with (
                self.subTest(s=s),
                patch.object(c, "fetch", return_value=(fixture(s), "hash", "url")),
            ):
                rows, w = e.forecast(s, NOW, 1)
                self.assertEqual(len(rows), len(e.ROUTES[s]))
                self.assertFalse(w)
                self.assertTrue(all(r["data_type"] == "FCST" for r in rows))

    def test_air_missing(self):
        s = "om_air520"
        a = fixture(s)
        a["hourly_units"]["methane"] = "undefined"
        with patch.object(c, "fetch", return_value=(a, "h", "u")):
            r, w = e.forecast(s, NOW, 1)
        self.assertEqual(len(r), 5)
        self.assertTrue(w)
        self.assertNotIn("AIR.25", {x["metric_id"] for x in r})

    def test_pressure(self):
        s = "om_upper520"
        a = fixture(s)
        a["hourly"]["surface_pressure"][0] = 900
        with patch.object(c, "fetch", return_value=(a, "h", "u")):
            r, w = e.forecast(s, NOW, 1)
        self.assertEqual(len(r), 12)
        self.assertTrue(w)

    def test_date_error(self):
        s = "om_surface520"
        a = fixture(s)
        a["hourly"]["time"][0] = "2026-12-01T00:00"
        with patch.object(c, "fetch", return_value=(a, "h", "u")):
            self.assertRaises(ValueError, e.forecast, s, NOW, 1)

    def test_treasury_nom(self):
        s = "treasury_nom520"
        d = e.treasury_parse(s, xml(s, {"BC_10YEAR": 5, "BC_2YEAR": 3}))
        self.assertEqual(len(d[dt.date(2026, 12, 4)]), 15)
        self.assertEqual(d[dt.date(2026, 12, 4)]["FIN.68"], 2)

    def test_treasury_real(self):
        s = "treasury_real520"
        d = e.treasury_parse(s, xml(s, {"TC_5YEAR": -1, "TC_7YEAR": "N/A"}))
        self.assertEqual(len(d[dt.date(2026, 12, 4)]), 4)
        self.assertEqual(d[dt.date(2026, 12, 4)]["FIN.63"], -1)

    def test_treasury_no_holiday_fill(self):
        s = "treasury_nom520"
        with patch.object(e, "xml_fetch", return_value=(xml(s), "hash")):
            r, w = e.treasury(s, NOW, 4)
        self.assertEqual(len(r), 15)
        self.assertEqual({a["local_date"] for a in r}, {"2026-12-04"})

    def test_usgs(self):
        s = "usgs_world520"
        with patch.object(
            c, "fetch", return_value=(eq_fixture([(5, 10), (6, 100), (7, 400)]), "h", "u")
        ):
            r, w = e.earthquakes(s, NOW, 1)
        v = {a["metric_id"]: a["value_numeric"] for a in r}
        self.assertEqual(list(v.values()), [3, 2, 1, 1, 1, 1, 100])
        self.assertFalse(w)

    def test_usgs_zero_and_missing(self):
        with patch.object(c, "fetch", return_value=(eq_fixture([]), "h", "u")):
            r, w = e.earthquakes("usgs_japan520", NOW, 1)
        self.assertEqual([x["value_numeric"] for x in r], [0, 0])

    def test_usgs_count_reject(self):
        a = eq_fixture([])
        a["metadata"]["count"] = 1
        with patch.object(c, "fetch", return_value=(a, "h", "u")):
            self.assertRaises(ValueError, e.earthquakes, "usgs_world520", NOW, 1)

    def test_flood(self):
        def fetch(url, p):
            keys = ["river_discharge_" + k for k in ("median", "p25", "p75")]
            return (
                dict(
                    latitude=p["latitude"],
                    longitude=p["longitude"],
                    utc_offset_seconds=0,
                    daily={"time": [str(NOW.date())], **dict(zip(keys, [[50], [30], [80]]))},
                    daily_units={k: "m³/s" for k in keys},
                ),
                "hash",
                "url",
            )

        with patch.object(c, "fetch", side_effect=fetch):
            r, w = e.flood(NOW, 1)
        self.assertEqual(len(r), 8)
        self.assertEqual(r[1]["value_numeric"], 50)
        self.assertEqual(r[0]["valid_from"], "2026-12-07T00:00:00Z")
        self.assertFalse(w)

    def test_flood_duplicate_cell(self):
        old = e.RIVERS
        try:
            e.RIVERS = [old[0], ("dup", old[0][1], old[0][2], "duplicate"), *old[2:]]

            def fetch(url, p):
                ks = ["river_discharge_" + k for k in ("median", "p25", "p75")]
                return (
                    dict(
                        latitude=p["latitude"],
                        longitude=p["longitude"],
                        utc_offset_seconds=0,
                        daily={"time": [str(NOW.date())], **{k: [40] for k in ks}},
                        daily_units={k: "m³/s" for k in ks},
                    ),
                    "h",
                    "u",
                )

            with patch.object(c, "fetch", side_effect=fetch):
                r, w = e.flood(NOW, 1)
            self.assertEqual(len(r), 6)
            self.assertTrue(any("duplicate selected" in x for x in w))
        finally:
            e.RIVERS = old

    def test_probe_read_only(self):
        s = "om_surface520"
        with patch.object(c, "fetch", return_value=(fixture(s), "h", "u")):
            rows, w = e.forecast(s, NOW, 1)
        with (
            patch.object(e, "run", return_value=(rows, w)),
            patch.object(c, "db_request") as db,
            patch.object(
                sys, "argv", ["extra520.py", "--source", s, "--mode", "probe", "--days", "1"]
            ),
        ):
            e.main()
        db.assert_not_called()

    def test_catalog(self):
        p = pathlib.Path(__file__).resolve().parents[1]
        a = json.loads((p / "world500_catalog.json").read_text())
        b = json.loads((p / "world502_ledger.json").read_text())
        ids = {m["id"] for m in a["metrics"]}
        r = {m["metric_id"]: m for m in b}
        self.assertEqual(len(ids), len(b))
        self.assertEqual(ids, set(r))
        self.assertGreaterEqual(len(ids), 600)
        self.assertEqual(len({m["name"] for m in a["metrics"]}), len(ids))
        self.assertEqual(sum(map(len, e.ROUTES.values())), 73)
        for s, rs in e.ROUTES.items():
            for m, v in rs.items():
                self.assertEqual(r[m]["unit"], v["unit"])
                self.assertEqual(r[m]["routes"][0]["source_id"], s)

    def test_partial_save(self):
        s = "om_air520"
        a = fixture(s)
        a["hourly_units"]["methane"] = "undefined"
        with patch.object(c, "fetch", return_value=(a, "h", "u")):
            rows, w = e.forecast(s, NOW, 1)
        with (
            patch.object(e, "run", return_value=(rows, w)),
            patch.object(c, "db_request") as db,
            patch.dict(os.environ, {"WORLD_520_ENABLED": "true"}),
            patch.object(
                sys, "argv", ["extra520.py", "--source", s, "--mode", "collect", "--days", "1"]
            ),
        ):
            e.main()
        self.assertEqual(db.call_args.args[1]["p_run"]["accepted"], 5)
        self.assertEqual(db.call_args.args[1]["p_run"]["status"], "partial")


if __name__ == "__main__":
    unittest.main()
