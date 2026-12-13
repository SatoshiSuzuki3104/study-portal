import datetime as dt, json, unittest, pathlib, csv
from unittest.mock import patch
import collect as c, extra519 as e

NOW = dt.datetime(2026, 12, 7, tzinfo=c.UTC)
S = "wb_resources519"
M = "RES.01"
e.install()


def row(y, v, code="NY.GDP.TOTL.RT.ZS", country="JPN"):
    return {"countryiso3code": country, "indicator": {"id": code}, "date": str(y), "value": v}


def raw(*rows):
    return json.dumps([{"pages": 1, "sourceid": "2"}, list(rows)]).encode()


class Annual(unittest.TestCase):
    def parse(self, *rows):
        return e.parse(S, M, raw(*rows), "hash", "url", NOW, 5)

    def test_period(self):
        rs, w = self.parse(row(2024, 99.4))
        r = rs[0]
        self.assertFalse(w)
        self.assertEqual(r["local_date"], "2024-12-31")
        self.assertEqual(r["valid_from"], "2024-01-01T00:00:00Z")
        self.assertEqual(r["valid_to"], "2025-01-01T00:00:00Z")
        self.assertTrue(r["extra"]["reference_only"])
        self.assertEqual(r["canonical_unit"], "%")
        self.assertIn("World Bank Changing Wealth of Nations", r["attribution"])

    def test_closed_year_and_null(self):
        rs, w = self.parse(row(2026, 99), row(2024, None), row(2023, 0), row(2010, 99))
        self.assertEqual([x["local_date"] for x in rs], ["2023-12-31"])
        self.assertEqual(rs[0]["value_numeric"], 0)

    def test_bad_range_partial(self):
        rs, w = self.parse(row(2024, 110), row(2023, 99), row(2022, True), row(2021, "1"))
        self.assertEqual(len(rs), 1)
        self.assertEqual(len(w), 3)

    def test_country(self):
        with self.assertRaisesRegex(ValueError, "country/indicator"):
            self.parse(row(2024, 90, country="USA"))

    def test_indicator(self):
        with self.assertRaisesRegex(ValueError, "country/indicator"):
            self.parse(row(2024, 90, code="wrong"))

    def test_pagination(self):
        with self.assertRaisesRegex(ValueError, "pagination"):
            e.parse(S, M, b'[{"pages":2},[]]', "x", "url", NOW, 5)

    def test_source(self):
        with self.assertRaisesRegex(ValueError, "source mismatch"):
            e.parse(S, M, b'[{"pages":1,"sourceid":"3"},[]]', "x", "url", NOW, 5)

    def test_duplicate(self):
        with self.assertRaisesRegex(ValueError, "duplicate"):
            self.parse(row(2024, 90), row(2024, 95))

    def test_limit(self):
        rs, w = self.parse(*[row(y, 95) for y in range(2013, 2026)])
        self.assertEqual(len(rs), 5)
        self.assertEqual(rs[0]["local_date"], "2021-12-31")

    def test_identity(self):
        self.assertEqual(
            e.record(S, M, 2024, 99, NOW, "a", "x")["record_id"],
            e.record(S, M, 2024, 98, NOW, "b", "x")["record_id"],
        )

    def test_partial(self):
        def fetch(url):
            if "NY.GDP.TOTL.RT.ZS?" in url:
                return raw(row(2024, 99)), "hash"
            raise ValueError("fixture unavailable")

        with patch.object(e, "fetch", side_effect=fetch):
            rs, w = e.run(S, NOW, 5)
        self.assertEqual(len(rs), 1)
        self.assertEqual(len(w), 5)

    def test_url(self):
        u = e.request_url(e.ROUTES[S][M], NOW)
        self.assertIn("date=2011%3A2025", u)
        self.assertIn("source=2", u)

    def test_catalog(self):
        p = pathlib.Path(__file__).resolve().parents[1]
        a = json.loads((p / "world500_catalog.json").read_text())["metrics"]
        b = json.loads((p / "world502_ledger.json").read_text())
        ids = {x["metric_id"] for x in b}
        self.assertGreaterEqual(len(ids), 527)
        self.assertEqual(len(ids), len(b))
        self.assertEqual(len({x["name"] for x in b}), len(b))
        self.assertEqual(ids, {x["id"] for x in a})
        self.assertEqual(len(e.ROWS), 56)
        newcodes = {r[3] for r in e.ROWS}
        self.assertEqual(len(newcodes), 56)
        self.assertFalse(
            newcodes.intersection(
                v for x in b if x["parser_version"] != "5.1.9" for v in (x["variable"] or [])
            )
        )
        for s, rs in e.ROUTES.items():
            for m, r in rs.items():
                x = next(x for x in a if x["id"] == m)
                self.assertEqual(
                    (x["unit"], x["candidate_source"], x["period_type"]), (r["unit"], s, "year")
                )

    def test_every_route_and_save_hold(self):
        total = allowed = 0
        for s, rs in e.ROUTES.items():
            for m, r in rs.items():
                v = max(r["lo"], min(1, r["hi"]))
                out, w = e.parse(s, m, raw(row(2024, v, code=r["variable"])), "x", "url", NOW, 5)
                self.assertFalse(w)
                self.assertEqual(len(out), 1)
                self.assertEqual(out[0]["canonical_unit"], r["unit"])
                self.assertEqual(out[0]["extra"]["source_variable"], r["variable"])
                self.assertIn(r["attr"], out[0]["attribution"])
                self.assertEqual(len(e.saveable(s, out)), int(r["allowed"]))
                total += 1
                allowed += int(r["allowed"])
        self.assertEqual((total, allowed), (56, 45))

    def test_reviewed_trade_permission(self):
        source, metric = "wb_trade519", "TRD.04"
        record = e.record(source, metric, 2024, 89.6, NOW, "x", "u")
        self.assertEqual(e.saveable(source, [record]), [record])
        self.assertIn("United Nations Trade and Development Data Hub", record["attribution"])
        self.assertEqual(record["extra"]["license_reviewed_on"], "2026-12-09")
        self.assertEqual(record["local_date"], "2024-12-31")
        self.assertTrue(record["extra"]["reference_only"])
        for held in ("TRD.05", "TRD.06", "TRD.08"):
            held_record = e.record(source, held, 2024, 1, NOW, "x", "u")
            self.assertEqual(e.saveable(source, [held_record]), [])

    def test_signed_growth(self):
        s = "wb_economy519"
        m = "FIN.43"
        rs, w = e.parse(s, m, raw(row(2024, -3, code="NY.GDP.PCAP.KD.ZG")), "x", "u", NOW, 5)
        self.assertEqual(rs[0]["value_numeric"], -3)


if __name__ == "__main__":
    unittest.main()
