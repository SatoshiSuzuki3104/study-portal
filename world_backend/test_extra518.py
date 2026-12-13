import datetime as dt, json, unittest, pathlib, csv
from unittest.mock import patch
import collect as c, extra518 as e

NOW = dt.datetime(2026, 12, 7, tzinfo=c.UTC)
S = "wb_labor518"
M = "LAB.01"
e.install()


def row(y, v, code="SL.TLF.CACT.ZS", country="JPN"):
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
        self.assertIn("ILO Modelled Estimates", r["attribution"])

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

    def test_negative(self):
        rs, w = e.parse(
            "wb_population518", "SOC.27", raw(row(2024, -1.4, code="SP.POP.GROW")), "x", "u", NOW, 5
        )
        self.assertEqual(rs[0]["value_numeric"], -1.4)

    def test_identity(self):
        self.assertEqual(
            e.record(S, M, 2024, 99, NOW, "a", "x")["record_id"],
            e.record(S, M, 2024, 98, NOW, "b", "x")["record_id"],
        )

    def test_partial(self):
        def fetch(url):
            if "SL.TLF.CACT.ZS?" in url:
                return raw(row(2024, 99)), "hash"
            raise ValueError("fixture unavailable")

        with patch.object(e, "fetch", side_effect=fetch):
            rs, w = e.run(S, NOW, 5)
        self.assertEqual(len(rs), 1)
        self.assertEqual(len(w), 7)

    def test_holds(self):
        s = "wb_labor518"
        rs = [e.record(s, m, 2024, 1, NOW, "x", "u") for m in e.ROUTES[s]]
        self.assertEqual({x["metric_id"] for x in e.saveable(s, rs)}, set(e.ROUTES[s]))
        self.assertEqual(sum(r["allowed"] for g in e.ROUTES.values() for r in g.values()), 49)

    def test_url(self):
        u = e.request_url(e.ROUTES[S][M], NOW)
        self.assertIn("date=2011%3A2025", u)
        self.assertIn("source=2", u)

    def test_catalog(self):
        p = pathlib.Path(__file__).resolve().parents[1]
        a = json.loads((p / "world500_catalog.json").read_text())["metrics"]
        b = json.loads((p / "world502_ledger.json").read_text())
        ids = {x["metric_id"] for x in b}
        self.assertGreaterEqual(len(ids), 471)
        self.assertEqual(len(ids), len(b))
        self.assertEqual(len({x["name"] for x in b}), len(b))
        self.assertEqual(ids, {x["id"] for x in a})
        self.assertEqual(len(e.ROWS), 50)
        newcodes = {r[3] for r in e.ROWS}
        self.assertEqual(len(newcodes), 50)
        self.assertFalse(
            newcodes.intersection(
                v for x in b if x["parser_version"] != "5.1.8" for v in (x["variable"] or [])
            )
        )
        for s, rs in e.ROUTES.items():
            for m, r in rs.items():
                x = next(x for x in a if x["id"] == m)
                self.assertEqual(
                    (x["unit"], x["candidate_source"], x["period_type"]), (r["unit"], s, "year")
                )

    def test_all_sources_and_holds(self):
        held = set()
        for s, rs in e.ROUTES.items():
            records = [e.record(s, m, 2024, 1, NOW, "x", "u") for m in rs]
            held |= set(rs) - {r["metric_id"] for r in e.saveable(s, records)}
        self.assertEqual(held, {"ICT.04"})

    def test_reviewed_annual_permissions(self):
        for source, metric in (("wb_labor518", "LAB.03"), ("wb_agriculture518", "AGR.12")):
            record = e.record(source, metric, 2024, 1, NOW, "x", "u")
            self.assertEqual(e.saveable(source, [record]), [record])
            self.assertEqual(record["extra"]["license_reviewed_on"], "2026-12-09")
            self.assertIn("https://", record["extra"]["license_provider_url"])
            self.assertEqual(record["local_date"], "2024-12-31")
            self.assertTrue(record["extra"]["reference_only"])
        self.assertIn("FAO", record["attribution"])
        self.assertIn("CC-BY-4.0", record["attribution"])

    def test_large_and_signed(self):
        for s, m, code, v in [
            ("wb_economy518", "FIN.37", "NY.GDP.MKTP.CD", 4.1e12),
            ("wb_population518", "SOC.30", "SM.POP.NETM", -20000),
        ]:
            rs, w = e.parse(s, m, raw(row(2024, v, code=code)), "x", "u", NOW, 5)
            self.assertEqual(rs[0]["value_numeric"], v)
            self.assertFalse(w)

    def test_gross_enrollment_can_exceed_100(self):
        rs, w = e.parse(
            "wb_education518", "EDU.01", raw(row(2024, 103, code="SE.PRM.ENRR")), "x", "u", NOW, 5
        )
        self.assertEqual(rs[0]["value_numeric"], 103)
        self.assertFalse(w)


if __name__ == "__main__":
    unittest.main()
