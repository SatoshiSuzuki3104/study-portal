import datetime as dt, json, pathlib, unittest
from unittest.mock import patch
import collect as c, extra515 as e

NOW = dt.datetime(2026, 12, 7, tzinfo=c.UTC)
e.install()
HEADER = "# CO2 expressed as a mole fraction in dry air, micromol/mol, abbreviated as ppm\n# year month decimal average average_unc trend trend_unc\n"
CPC_HEADER = "YR MON NINO1+2 ANOM NINO3 ANOM NINO4 ANOM NINO3.4 ANOM\n"


def wbrow(y, v, code="SP.POP.TOTL", country="JPN"):
    return {"countryiso3code": country, "indicator": {"id": code}, "date": str(y), "value": v}


def wbraw(*rows):
    return json.dumps([{"pages": 1}, list(rows)]).encode()


class Periods(unittest.TestCase):
    def test_month(self):
        rows = e.parse_gml(
            "gml_co2_monthly515",
            (HEADER + "2026 8 2026.625 425.1 0.2 424.0 0.2\n").encode(),
            "x",
            e.SOURCES["gml_co2_monthly515"][0],
            NOW,
            12,
        )
        r = rows[0]
        self.assertEqual(
            (r["metric_id"], r["local_date"], r["canonical_unit"]), ("GHG.01", "2026-08-31", "ppm")
        )
        self.assertEqual(r["extra"]["period_label"], "2026-08")
        self.assertTrue(r["extra"]["reference_only"])
        self.assertEqual(r["valid_to"], "2026-09-01T00:00:00Z")
        self.assertEqual(r["extra"]["reported_uncertainty"], 0.2)

    def test_month_missing(self):
        rows = e.parse_gml(
            "gml_co2_monthly515",
            (
                HEADER
                + "2026 8 2026.625 -999.9 -9.9 424.0 0.2\n2026 9 2026.708 425.1 -9.9 424.0 0.2\n2026 12 2026.958 426.1 .1 424.0 .2\n"
            ).encode(),
            "x",
            "x",
            NOW,
            12,
        )
        self.assertEqual(len(rows), 1)
        self.assertNotIn("reported_uncertainty", rows[0]["extra"])

    def test_wrong_unit(self):
        with self.assertRaisesRegex(ValueError, "unit"):
            e.parse_gml(
                "gml_co2_monthly515", HEADER.replace("ppm", "ppb").encode(), "x", "x", NOW, 12
            )

    def test_wrong_header(self):
        with self.assertRaisesRegex(ValueError, "header"):
            e.parse_gml("gml_co2_monthly515", b"<html>error</html>", "x", "x", NOW, 12)

    def test_annual_negative(self):
        r = e.parse_gml(
            "gml_ch4_growth515",
            b"# abbreviated as ppb\n# year ann inc unc\n2000 -1.35 0.46\n2026 2 0.1\n",
            "x",
            "x",
            NOW,
            12,
        )[0]
        self.assertEqual(r["value_numeric"], -1.35)
        self.assertEqual(r["local_date"], "2000-12-31")
        self.assertEqual(r["extra"]["period_label"], "2000")

    def test_annual_cap(self):
        raw = (
            "# abbreviated as ppm\n# year ann inc unc\n"
            + "".join(f"{y} 1.5 .2\n" for y in range(2010, 2026))
        ).encode()
        self.assertEqual(len(e.parse_gml("gml_co2_growth515", raw, "x", "x", NOW, 24)), 5)

    def test_nino(self):
        r = e.parse_nino(
            (CPC_HEADER + "2026 8 24.1 -0.5 26.4 0.2 29.0 0.4 27.2 -0.3\n").encode(),
            "x",
            e.CPC,
            NOW,
            12,
        )
        self.assertEqual(len(r), 8)
        self.assertEqual(r[7]["value_numeric"], -0.3)
        self.assertEqual(r[7]["metric_id"], "SEA.36")
        self.assertEqual(r[7]["location_id"], "nino-3.4")

    def test_nino_partial(self):
        r = e.parse_nino(
            (CPC_HEADER + "2026 8 24.1 -99.99 26.4 0.2 29.0 0.4 27.2 -0.3\n").encode(),
            "x",
            e.CPC,
            NOW,
            12,
        )
        self.assertEqual(len(r), 7)
        self.assertNotIn("SEA.30", {x["metric_id"] for x in r})

    def test_nino_duplicate(self):
        with self.assertRaisesRegex(ValueError, "duplicate"):
            e.parse_nino(
                (CPC_HEADER + "2026 8 24.1 -0.5 26.4 0.2 29.0 0.4 27.2 -0.3\n" * 2).encode(),
                "x",
                e.CPC,
                NOW,
                12,
            )

    def test_wb(self):
        r = e.parse_wb(
            "wb_soc515",
            "SOC.16",
            wbraw(wbrow(2025, 123000000), wbrow(2024, None), wbrow(2026, 124000000)),
            "x",
            "x",
            NOW,
            12,
        )
        self.assertEqual(len(r), 1)
        self.assertEqual(r[0]["extra"]["period_label"], "2025")
        self.assertEqual(r[0]["location_id"], "japan")

    def test_wb_wrong_country(self):
        with self.assertRaisesRegex(ValueError, "country"):
            e.parse_wb(
                "wb_soc515", "SOC.16", wbraw(wbrow(2025, 123, country="USA")), "x", "x", NOW, 12
            )

    def test_wb_wrong_indicator(self):
        with self.assertRaisesRegex(ValueError, "indicator"):
            e.parse_wb(
                "wb_soc515",
                "SOC.16",
                wbraw(wbrow(2025, 123, code="SP.DYN.TFRT.IN")),
                "x",
                "x",
                NOW,
                12,
            )

    def test_wb_pagination(self):
        with self.assertRaisesRegex(ValueError, "pagination"):
            e.parse_wb("wb_soc515", "SOC.16", b'[{"pages":2},[]]', "x", "x", NOW, 12)

    def test_stable_identity(self):
        a, b = e.bounds(2025)
        r = e.record("wb_soc515", "SOC.16", a, b, 123, NOW, "x", "x")
        q = e.record("wb_soc515", "SOC.16", a, b, 124, NOW, "y", "x")
        self.assertEqual(r["record_id"], q["record_id"])
        self.assertEqual(r["local_date"], "2025-12-31")

    def test_reviewed_child_mortality_route(self):
        route = e.ROUTES["wb_soc515"]["SOC.21"]
        self.assertTrue(route["allowed"])
        self.assertEqual(route["variable"], "SH.DYN.MORT")
        self.assertEqual(route["period"], "year")
        self.assertIn("UN IGME", route["attr"])

    def test_holds(self):
        self.assertEqual(
            {m for rs in e.ROUTES.values() for m, r in rs.items() if not r["allowed"]},
            {"PWR.21"},
        )

    def test_wb_partial(self):
        def fetch(url):
            if "SP.POP.TOTL?" in url:
                return wbraw(wbrow(2025, 123000000)), "x"
            raise ValueError("fixture unavailable")

        with patch.object(e, "fetch", side_effect=fetch):
            r, w = e.run("wb_soc515", NOW, 12)
        self.assertEqual(len(r), 1)
        self.assertEqual(len(w), 7)

    def test_catalog(self):
        p = pathlib.Path(__file__).resolve().parents[1]
        a = json.loads((p / "world500_catalog.json").read_text())["metrics"]
        b = json.loads((p / "world502_ledger.json").read_text())
        ids = {x["metric_id"] for x in b}
        self.assertGreaterEqual(len(ids), 371)
        self.assertEqual(len(ids), len(b))
        self.assertEqual(len({x["name"] for x in b}), len(b))
        self.assertEqual(ids, {x["id"] for x in a})
        self.assertEqual(len({m for rs in e.ROUTES.values() for m in rs}), 32)
        for s, rs in e.ROUTES.items():
            for m, r in rs.items():
                self.assertEqual(next(x for x in a if x["id"] == m)["unit"], r["unit"])


if __name__ == "__main__":
    unittest.main()
