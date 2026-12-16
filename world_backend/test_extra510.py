import unittest, datetime as dt, json
import extra510 as x, collect as c

D = dt.date(2026, 12, 1)
NOW = dt.datetime(2026, 12, 8, 12, tzinfo=c.UTC)


class Test510(unittest.TestCase):
    def setUp(self):
        x.install()

    def test_era5_publication_boundary(self):
        # Synthetic series for the same three-day collection window.
        rows = [
            {"metric_id": metric, "local_date": str(D + dt.timedelta(days=offset))}
            for metric, offsets in zip(x.ROUTES["era5_climate510"], [(0, 1, 2), (0, 1), (1,), ()])
            for offset in offsets
        ]
        audit = list(x.climate_freshness(rows, D, D + dt.timedelta(days=2)))
        self.assertEqual(
            [(status, gaps) for _, status, _, _, gaps in audit],
            [("current", 0), ("publication_window", 0), ("gap", 1), ("overdue", 2)],
        )

    def test_climate_window_at_jst_midnight(self):
        from unittest.mock import patch

        now = dt.datetime(2026, 1, 5, 15, tzinfo=c.UTC)
        with (
            patch("builtins.print") as output,
            patch.object(c, "fetch", return_value=({}, "mock", x.ARCH)) as fetch,
            patch.object(x, "daily", return_value=((34.75, 135.5), {})),
            patch.object(x, "climate_rows", return_value=[]) as build,
        ):
            x.climate(now, 1)
        self.assertEqual(output.call_count, 4)
        self.assertIn("::warning::ERA5 WX.05 overdue", output.call_args_list[0].args[0])
        self.assertEqual(fetch.call_args.args[1]["end_date"], "2026-01-01")
        self.assertEqual(build.call_args.args[2:4], (dt.date(2025, 12, 30), dt.date(2026, 1, 1)))

    def test_daily(self):
        data = {
            "latitude": 34.7,
            "longitude": 135.5,
            "utc_offset_seconds": 32400,
            "daily": {"time": [str(D)], **{k: [v] for k, v in zip(x.FIELDS, [20, 5, 12])}},
            "daily_units": {k: "°C" for k in x.FIELDS},
        }
        self.assertEqual(x.daily(data, D, D)[1][D], (20, 5, 12))
        data["daily_units"][x.FIELDS[0]] = "F"
        with self.assertRaises(ValueError):
            x.daily(data, D, D)

    def test_climate(self):
        base = {dt.date(y, 12, 1): (12, 3) for y in range(1991, 2021)}
        start = dt.date(2026, 1, 1)
        act = {start + dt.timedelta(days=i): (20, 5, 15) for i in range((D - start).days + 1)}
        rows = x.climate_rows(base, act, D, D, NOW, "mock", (34.7, 135.5), x.ARCH)
        v = {r["metric_id"]: r["value_numeric"] for r in rows}
        self.assertEqual(
            v,
            {
                "WX.05": 8,
                "WX.06": 2,
                "BIO.08": (D - start).days * 15 + 15,
                "BIO.09": (D - start).days * 5 + 5,
            },
        )

    def test_missing_baseline_and_gap(self):
        self.assertFalse(
            x.climate_rows({}, {D: (20, 5, 15)}, D, D, NOW, "mock", (34.7, 135.5), x.ARCH)
        )

    def test_lod(self):
        line = list(" " * 100)
        line[:6] = list("261201")
        line[7:15] = list(f"{(D - dt.date(1858, 11, 17)).days:8.2f}")
        line[57] = "I"
        line[79:86] = list(f"{0.25:7.4f}")
        line[86:93] = list(f"{0.01:7.4f}")
        rows = x.lod("".join(line).encode(), NOW, 14, "mock")
        self.assertEqual(rows[0]["value_numeric"], 0.25)
        self.assertEqual(rows[0]["valid_from"], "2026-12-01T00:00:00Z")
        line[57] = "P"
        self.assertFalse(x.lod("".join(line).encode(), NOW, 14, "mock"))

    def test_crypto_closed(self):
        t = dt.datetime(2026, 12, 1, 6, tzinfo=c.JST)
        item = {
            "openTime": str(int(t.timestamp() * 1000)),
            "open": "150",
            "close": "160",
            "high": "170",
            "low": "140",
        }
        raw = json.dumps({"status": 0, "data": [item]}).encode()
        rows = x.crypto(raw, "gmo_btc510", NOW, 14, "mock", x.GMO)
        self.assertEqual(rows[0]["value_numeric"], 160)
        self.assertEqual(rows[0]["local_date"], str(D))
        self.assertFalse(x.crypto(raw, "gmo_btc510", t + dt.timedelta(hours=12), 14, "mock", x.GMO))

    def test_crypto_invalid(self):
        with self.assertRaises(ValueError):
            x.crypto(b'{"status":1}', "gmo_eth510", NOW, 14, "mock", x.GMO)

    def test_renew(self):
        rows = [
            x.power.rec(
                "kansai_mix",
                f"PWR.{i:02d}",
                D,
                v,
                NOW,
                "fixture",
                x.power.MONTH,
                extra={"latest_interval_start": "2026-12-01T12:00:00+09:00"},
            )
            for i, v in zip(range(8, 14), [20, 10, 10, 40, 15, 5])
        ]
        self.assertEqual(x.renew(rows, NOW)[0]["value_numeric"], 45)
        self.assertFalse(x.renew(rows[:-1], NOW))

    def test_tide(self):
        for a, n in [
            (0, "大潮"),
            (30.99, "大潮"),
            (31, "中潮"),
            (67, "小潮"),
            (103, "長潮"),
            (115, "若潮"),
            (127, "中潮"),
            (180, "大潮"),
            (283, "長潮"),
            (295, "若潮"),
            (343, "大潮"),
            (360, "大潮"),
        ]:
            self.assertEqual(x.tide_name(a), n)


if __name__ == "__main__":
    unittest.main()
