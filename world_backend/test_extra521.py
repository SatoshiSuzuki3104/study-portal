import unittest, datetime as dt, json, pathlib, os, sys, copy
from unittest.mock import patch
import extra521 as e, collect as c

NOW = dt.datetime(2026, 12, 7, 1, tzinfo=c.UTC)
D = NOW.astimezone(c.JST).date()


def fx_fixture():
    return (
        '<Envelope><Cube><Cube time="2026-12-04"><Cube currency="JPY" rate="175"/>'
        + "".join(f'<Cube currency="{k}" rate="5"/>' for k in e.FX)
        + "</Cube></Cube></Envelope>"
    ).encode()


def marine_fixture(s):
    lat, lon = (34.55, 135.15) if s == "marine_osaka521" else (33.95, 134.95)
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
        h[k] = [90 if unit == "°" else 20 if unit == "°C" else 5 if unit == "s" else 1] * 24
        u[k] = unit
    return dict(latitude=lat, longitude=lon, utc_offset_seconds=32400, hourly=h, hourly_units=u)


def rtsw_fixture(s, n=360):
    a = dt.datetime.combine(D, dt.time(), c.JST)
    fields = e.PLASMA if s == "solar_plasma521" else e.MAG
    return [
        dict(
            time_tag=c.iso(a + dt.timedelta(minutes=i)),
            active=True,
            source="DSCOVR",
            **{
                k: 400
                if k == "proton_speed"
                else 5
                if k == "proton_density"
                else 1e5
                if k == "proton_temperature"
                else 3
                if k == "bt"
                else -2
                for k in fields
            },
        )
        for i in range(n)
    ]


def event(i, m, lat, lon):
    return dict(
        id=str(i),
        geometry=dict(type="Point", coordinates=[lon, lat, 10]),
        properties=dict(
            mag=m, time=int(dt.datetime(2026, 12, 6, 0, tzinfo=c.UTC).timestamp() * 1000)
        ),
    )


def feature(events):
    return dict(type="FeatureCollection", metadata={"count": len(events)}, features=events)


def xml(prefix, vals=None):
    vs = {f"{prefix}_{y}YEAR": 4 if prefix == "BC" else 2 for y in (5, 7, 10, 20, 30)}
    vs.update(vals or {})
    return (
        '<feed xmlns="http://www.w3.org/2005/Atom" xmlns:m="http://schemas.microsoft.com/ado/2007/08/dataservices/metadata" xmlns:d="http://schemas.microsoft.com/ado/2007/08/dataservices"><entry><content><m:properties><d:NEW_DATE>2026-12-04T00:00:00</d:NEW_DATE>'
        + "".join(f"<d:{k}>{x}</d:{k}>" for k, x in vs.items())
        + "</m:properties></content></entry></feed>"
    ).encode()


class Tests(unittest.TestCase):
    def setUp(self):
        e.install()

    def test_fx(self):
        r, w = e.fx_parse(fx_fixture(), NOW, 7, "h", "url")
        self.assertEqual(len(r), 26)
        self.assertEqual({x["value_numeric"] for x in r}, {35})
        self.assertFalse(w)
        self.assertEqual({x["local_date"] for x in r}, {"2026-12-04"})

    def test_fx_missing(self):
        r, w = e.fx_parse(
            fx_fixture().replace(b'currency="AUD" rate="5"', b'currency="AUD" rate="N/A"'),
            NOW,
            7,
            "h",
            "url",
        )
        self.assertEqual(len(r), 25)
        self.assertTrue(w)

    def test_fx_duplicate(self):
        with self.assertRaises(ValueError):
            e.fx_parse(
                fx_fixture().replace(
                    b'<Cube currency="JPY" rate="175"/>',
                    b'<Cube currency="JPY" rate="175"/><Cube currency="JPY" rate="175"/>',
                ),
                NOW,
                7,
                "h",
                "url",
            )

    def test_marine(self):
        for s in ("marine_osaka521", "marine_kii521"):
            with patch.object(c, "fetch", return_value=(marine_fixture(s), "h", "url")):
                r, w = e.marine(s, NOW, 1)
            self.assertEqual(len(r), len(e.ROUTES[s]))
            self.assertFalse(w)
            self.assertTrue(all(x["data_type"] == "FCST" for x in r))

    def test_marine_units(self):
        s = "marine_osaka521"
        a = marine_fixture(s)
        a["hourly_units"]["ocean_current_velocity"] = "km/h"
        a["hourly"]["ocean_current_velocity"] = [3.6] * 24
        a["hourly_units"]["sea_level_height_msl"] = "undefined"
        with patch.object(c, "fetch", return_value=(a, "h", "u")):
            r, w = e.marine(s, NOW, 1)
        v = {x["metric_id"]: x["value_numeric"] for x in r}
        self.assertEqual(v["SEA.39"], 1)
        self.assertEqual(v["SEA.40"], 1)
        self.assertNotIn("SEA.44", v)
        self.assertEqual(len(r), 9)
        self.assertTrue(w)

    def test_marine_date(self):
        s = "marine_kii521"
        a = marine_fixture(s)
        a["hourly"]["time"][0] = "2026-12-01T00:00"
        with patch.object(c, "fetch", return_value=(a, "h", "u")), self.assertRaises(ValueError):
            e.marine(s, NOW, 1)

    def test_circular(self):
        self.assertAlmostEqual(e.circular([350, 10]) % 360, 0, places=6)
        self.assertIsNone(e.circular([0, 180]))
        self.assertIsNone(e.circular([20, 30], [0, 0]))

    def test_solar_full(self):
        for s in ("solar_plasma521", "solar_mag521"):
            r, w = e.solar_wind(s, rtsw_fixture(s), NOW, 7, "h", "u")
            self.assertEqual(len(r), 6)
            self.assertFalse(w)
            self.assertEqual(r[0]["coverage"]["valid_samples"], 360)
            self.assertEqual(r[0]["valid_from"], "2026-12-06T15:00:00Z")
            self.assertEqual(r[0]["valid_to"], "2026-12-06T21:00:00Z")

    def test_solar_partial_and_missing(self):
        s = "solar_plasma521"
        r, w = e.solar_wind(s, rtsw_fixture(s, 340), NOW, 7, "h", "u")
        self.assertEqual(len(r), 6)
        self.assertTrue(w)
        self.assertEqual(r[0]["coverage"]["valid_samples"], 340)
        self.assertFalse(e.solar_wind(s, rtsw_fixture(s, 300), NOW, 7, "h", "u")[0])

    def test_solar_duplicate(self):
        s = "solar_mag521"
        a = rtsw_fixture(s)
        a.append(a[0])
        self.assertRaises(ValueError, e.solar_wind, s, a, NOW, 7, "h", "u")

    def test_daily_solar(self):
        text = b"Daily Solar Data Sunspot 10.7cm Optical\n2026 12 06 136 63 290 0 -999 * 2 0 0 0 0 0 0\n"
        r, w = e.solar_daily(text, NOW, 7, "h", "u")
        self.assertEqual(len(r), 9)
        self.assertEqual([a["value_numeric"] for a in r], [290, 0, 2, 0, 0, 0, 0, 0, 0])
        self.assertEqual(r[0]["valid_from"], "2026-12-06T00:00:00Z")
        r, w = e.solar_daily(text.replace(b"290 0", b"-999 0"), NOW, 7, "h", "u")
        self.assertEqual(len(r), 8)

    def test_regions(self):
        a = feature(
            [
                event(1, 5, 55, -150),
                event(2, 6, 56, -150),
                event(3, 4.8, 35, -120),
                event(4, 6, 0, 0),
            ]
        )
        with patch.object(c, "fetch", return_value=(a, "h", "u")):
            r, w = e.earthquakes(NOW, 1)
        v = {x["metric_id"]: x["value_numeric"] for x in r}
        self.assertEqual(len(r), 14)
        self.assertEqual(v["EQ.26"], 2)
        self.assertEqual(v["EQ.27"], 6)
        self.assertEqual(v["EQ.28"], 1)
        self.assertEqual(v["EQ.29"], 4.8)
        self.assertEqual(v["EQ.30"], 0)
        self.assertNotIn("EQ.31", v)

    def test_region_maximum_requires_complete_zero_window(self):
        with patch.object(c, "fetch", return_value=(feature([]), "h", "u")):
            rows, _ = e.earthquakes(NOW, 2)
        metrics = c.group_metric_rows(rows)
        self.assertEqual(len(e.undefined_region_maxima(metrics, NOW, 2)), 12)
        first, second = metrics["EQ.26"]
        for change in (
            {"value_numeric": 1},
            {"coverage": {"complete_time_window": False, "events": 0}},
            {"local_date": second["local_date"]},
        ):
            metrics["EQ.26"] = [{**first, **change}, second]
            self.assertNotIn("EQ.27", e.undefined_region_maxima(metrics, NOW, 2))
        metrics["EQ.26"] = [first]
        self.assertNotIn("EQ.27", e.undefined_region_maxima(metrics, NOW, 2))

    def test_collect_region_zero_events(self):
        args = ["extra521.py", "--source", "usgs_regions521", "--mode", "collect", "--days", "2"]
        with (
            patch.object(c, "fetch", return_value=(feature([]), "h", "u")),
            patch.object(c, "db_request") as db,
            patch.dict(os.environ, {"WORLD_521_ENABLED": "true"}),
            patch.object(sys, "argv", args),
        ):
            e.main()
        run = db.call_args.args[1]["p_run"]
        self.assertEqual((run["status"], run["accepted"]), ("success", 24))

    def test_regions_bad_count(self):
        a = feature([])
        a["metadata"]["count"] = 1
        with patch.object(c, "fetch", return_value=(a, "h", "u")), self.assertRaises(ValueError):
            e.earthquakes(NOW, 1)

    def test_cpc(self):
        for s in [s for s in e.SOURCES if s.startswith("cpc_")]:
            key = s[4:-3]
            raw = (
                f"year,month,day,{key}_index_cdas\n2026,12,04,-1.30\n2026,12,05,-999.0\n2026,12,06,0.25\n"
            ).encode()
            r, w = e.cpc_parse(s, raw, NOW, 7, "h", "u")
            self.assertEqual(len(r), 2)
            self.assertEqual(r[-1]["value_numeric"], 0.25)
            self.assertEqual(r[0]["data_type"], "ANALYSIS")
            self.assertTrue(w)

    def test_cpc_no_future(self):
        r, w = e.cpc_parse(
            "cpc_ao521", b"year,month,day,ao_index_cdas\n2026,12,08,0.3\n", NOW, 7, "h", "u"
        )
        self.assertFalse(r)

    def test_cpc_named_column_and_zero(self):
        r, w = e.cpc_parse(
            "cpc_ao521",
            "\ufeff day,year,ao_index_cdas,month,other\n06,2026,0,12,9\n05,2026,,12,9\n".encode(),
            NOW,
            7,
            "h",
            "u",
        )
        self.assertEqual(len(r), 1)
        self.assertEqual(r[0]["value_numeric"], 0)
        self.assertTrue(w)

    def test_cpc_reject_wrong_index(self):
        with self.assertRaisesRegex(ValueError, "header mismatch"):
            e.cpc_parse(
                "cpc_ao521", b"year,month,day,nao_index_cdas\n2026,12,06,0.1", NOW, 7, "h", "u"
            )

    def test_cpc_reject_forecast(self):
        with self.assertRaisesRegex(ValueError, "header mismatch"):
            e.cpc_parse(
                "cpc_ao521", b"year,month,day,ao_index_gfs\n2026,12,06,0.1", NOW, 7, "h", "u"
            )

    def test_cpc_reject_duplicate(self):
        with self.assertRaisesRegex(ValueError, "duplicate"):
            e.cpc_parse(
                "cpc_ao521",
                b"year,month,day,ao_index_cdas\n2026,12,06,0.1\n2026,12,06,0.2",
                NOW,
                7,
                "h",
                "u",
            )

    def test_cpc_reject_html_and_malformed(self):
        for raw in (b"<html>error</html>", b"year,month,day,ao_index_cdas\n2026,12,06"):
            with self.assertRaises(ValueError):
                e.cpc_parse("cpc_ao521", raw, NOW, 7, "h", "u")

    def test_cpc_current_urls(self):
        for s in [s for s in e.SOURCES if s.startswith("cpc_")]:
            key = s[4:-3]
            url = e.CPC + e.CPC_SPEC[key][1]
            self.assertIn(".cdas.", url)
            self.assertTrue(url.endswith("_current.csv"))
            raw = (f"year,month,day,{key}_index_cdas\n2026,12,06,0.2\n").encode()
            with patch.object(e, "raw_fetch", return_value=(raw, "h", url)) as fetch:
                r, w = e.run(s, NOW, 7)
            fetch.assert_called_once_with(url)
            self.assertEqual(len(r), 1)

    def test_treasury(self):
        with patch.object(
            e.prev,
            "xml_fetch",
            side_effect=[(xml("BC"), "n"), (xml("TC", {"TC_5YEAR": "N/A"}), "r")],
        ):
            r, w = e.treasury(NOW, 4)
        self.assertEqual(len(r), 4)
        self.assertTrue(all(x["value_numeric"] == 2 for x in r))
        self.assertEqual({x["local_date"] for x in r}, {"2026-12-04"})

    def test_probe(self):
        rows, w = e.fx_parse(fx_fixture(), NOW, 7, "h", "url")
        with (
            patch.object(e, "run", return_value=(rows, w)),
            patch.object(c, "db_request") as db,
            patch.object(
                sys, "argv", ["extra521.py", "--source", "ecb_cross521", "--mode", "probe"]
            ),
        ):
            e.main()
        db.assert_not_called()

    def test_collect_partial(self):
        rows, w = e.fx_parse(
            fx_fixture().replace(b'currency="AUD" rate="5"', b'currency="AUD" rate="N/A"'),
            NOW,
            7,
            "h",
            "url",
        )
        with (
            patch.object(e, "run", return_value=(rows, w)),
            patch.object(c, "db_request") as db,
            patch.dict(os.environ, {"WORLD_521_ENABLED": "true"}),
            patch.object(
                sys, "argv", ["extra521.py", "--source", "ecb_cross521", "--mode", "collect"]
            ),
        ):
            e.main()
        self.assertEqual(db.call_args.args[1]["p_run"]["accepted"], 25)
        self.assertEqual(db.call_args.args[1]["p_run"]["status"], "partial")

    def test_catalog(self):
        p = pathlib.Path(__file__).resolve().parents[1]
        a = json.loads((p / "world500_catalog.json").read_text())
        b = json.loads((p / "world502_ledger.json").read_text())
        r = {m["metric_id"]: m for m in b}
        self.assertEqual(len(r), len(b))
        self.assertGreaterEqual(len(r), 700)
        self.assertEqual({m["id"] for m in a["metrics"]}, set(r))
        self.assertEqual(len({m["name"] for m in b}), len(b))
        self.assertEqual(sum(map(len, e.ROUTES.values())), 100)
        for s, rs in e.ROUTES.items():
            for m, v in rs.items():
                self.assertEqual(r[m]["unit"], v["unit"])
                self.assertEqual(r[m]["routes"][0]["source_id"], s)
                self.assertEqual(r[m]["name"], v["name"])


if __name__ == "__main__":
    unittest.main()
